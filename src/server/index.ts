import { Hono, type Context } from 'hono';
import { serve } from '@hono/node-server';
import { context, createServer, getServerPort, reddit, redis } from '@devvit/web/server';
import {
  DAY_OFFSET_HOURS, NH_MAX, WIN_RADIUS, ONE_ATTEMPT_PER_DAY, tierIndex,
  type GameView, type InitResponse, type LeaderRow, type NHGuess,
} from '../shared/game';

const app = new Hono();
const api = new Hono();

// ---------- helpers ----------
const HOUR = 3_600_000;
const DAY = 86_400_000;
const rnd = (min: number, max: number) => Math.floor(Math.random() * (max - min + 1)) + min;

const dayOf = (offsetDays = 0) =>
  new Date(Date.now() + DAY_OFFSET_HOURS * HOUR + offsetDays * DAY).toISOString().slice(0, 10);
const msUntilReset = () => {
  const shifted = Date.now() + DAY_OFFSET_HOURS * HOUR;
  return (Math.floor(shifted / DAY) + 1) * DAY - shifted;
};

const stateKey = (day: string, userId: string) => `game:${day}:${userId}`;
const lbKey = (day: string) => `lb:${day}`;
const secretKey = (day: string) => `secret:${day}`;

async function who() {
  const { userId } = context;
  const username = await reddit.getCurrentUsername();
  if (!userId || !username) throw new Error('Please log in to play.');
  return { userId, username };
}

// One secret per day. `nx` = only set if it doesn't exist yet, so everyone gets the same number.
async function dailySecret(day: string): Promise<number> {
  const key = secretKey(day);
  await redis.set(key, String(rnd(0, NH_MAX)), { nx: true });
  return Number(await redis.get(key));
}

// Keeps each player's best score for the day. Earlier finish wins ties.
async function submitScore(day: string, username: string, score: number) {
  const prev = await redis.zScore(lbKey(day), username);
  if (prev !== undefined && Math.floor(prev) >= score) return;
  const composite = score + (1 - Math.floor(Date.now() / 1000) / 1e10);
  await redis.zAdd(lbKey(day), { member: username, score: composite });
}

async function topScores(day: string): Promise<LeaderRow[]> {
  const rows = await redis.zRange(lbKey(day), 0, 9, { by: 'rank', reverse: true });
  return rows.map((r) => ({ username: r.member, score: Math.floor(r.score) }));
}

interface State {
  guesses: NHGuess[]; startedAt: number; done: boolean; score: number; finishedMs: number;
}
const toView = (s: State): GameView => ({
  guesses: s.guesses, done: s.done, score: s.score,
  elapsedMs: s.done ? s.finishedMs : Date.now() - s.startedAt,
});
const newState = (): State => ({
  guesses: [], startedAt: Date.now(), done: false, score: 0, finishedMs: 0,
});

// ---------- game routes ----------
api.get('/init', async (c) => {
  const { userId, username } = await who();
  const day = dayOf();
  const raw = await redis.get(stateKey(day, userId));
  const body: InitResponse = {
    username,
    view: raw ? toView(JSON.parse(raw)) : null,
    leaderboard: await topScores(day),
    resetInMs: msUntilReset(),
  };
  return c.json(body);
});

// Start is idempotent while a game is unfinished (no resetting the timer).
// ONE_ATTEMPT_PER_DAY = true  -> a finished game is returned as-is (locked until tomorrow).
// ONE_ATTEMPT_PER_DAY = false -> a finished game is replaced by a fresh one (dev testing).
api.post('/start', async (c) => {
  const { userId } = await who();
  const day = dayOf();
  const key = stateKey(day, userId);
  const existing = await redis.get(key);

  if (existing) {
    const prev: State = JSON.parse(existing);
    if (!prev.done || ONE_ATTEMPT_PER_DAY) {
      return c.json({ view: toView(prev) });
    }
    // Dev mode + finished: roll a new secret so the replay is a real test.
    await redis.del(secretKey(day));
  }

  const s = newState();
  await redis.set(key, JSON.stringify(s));
  return c.json({ view: toView(s) });
});

api.post('/guess', async (c) => {
  const { userId, username } = await who();
  const day = dayOf();
  const { value } = await c.req.json<{ value: number }>();
  if (!Number.isInteger(value) || value < 0 || value > NH_MAX) {
    throw new Error(`Enter a whole number from 0 to ${NH_MAX.toLocaleString()}.`);
  }

  const raw = await redis.get(stateKey(day, userId));
  if (!raw) throw new Error("No game found for today. Reload the post to start today's number.");
  const s: State = JSON.parse(raw);
  if (s.done) throw new Error("You already found today's number. Come back tomorrow!");

  const secret = await dailySecret(day);
  const diff = Math.abs(value - secret);
  const solved = diff <= WIN_RADIUS;
  s.guesses.push({ value, tier: solved ? -1 : tierIndex(diff) });

  if (solved) {
    s.done = true;
    s.finishedMs = Date.now() - s.startedAt;
    s.score = Math.max(100, 10_000 - s.guesses.length * 100 - Math.floor(s.finishedMs / 1000) * 2);
    await submitScore(day, username, s.score);
  }
  await redis.set(stateKey(day, userId), JSON.stringify(s));
  return c.json({
    view: toView(s),
    leaderboard: s.done ? await topScores(day) : undefined,
    resetInMs: msUntilReset(),
  });
});

// ---------- daily post (used by the cron job AND the menu item) ----------
async function postDaily() {
  const day = dayOf();
  await dailySecret(day); // lock in today's random number

  const post = await reddit.submitCustomPost({
    subredditName: context.subredditName!,
    title: `Daily Number Hunt ${day}: find today's number! 🐸➡️😍`,
  });

  // Pinned comment: yesterday's answer (hidden as a spoiler) + the no-spoilers rule.
  try {
    const prev = await redis.get(secretKey(dayOf(-1)));
    const text =
      (prev ? `Yesterday's number was >!${prev}!<\n\n` : '') +
      "Please don't post today's number or hints about it. Comments that contain it are removed automatically.";
    const comment = await reddit.submitComment({ id: post.id, text });
    await comment.distinguish(true); // sticky
  } catch (err) {
    console.error('Pinned comment failed:', err);
  }
  return post;
}

app.post('/internal/scheduler/daily-post', async (c: Context) => {
  await postDaily();
  return c.json({ status: 'ok' });
});

app.post('/internal/menu/post-create', async (c: Context) => {
  const post = await postDaily();
  return c.json({ showToast: 'Daily post created!', navigateTo: post });
});

// ---------- spoiler protection ----------
app.post('/internal/triggers/comment-create', async (c: Context) => {
  const evt = await c.req.json<{ comment?: { id?: string; body?: string } }>();
  const id = evt.comment?.id as `t1_${string}` | undefined;
  const text = evt.comment?.body ?? '';
  if (!id) return c.json({ status: 'ok' });

  const secret = await redis.get(secretKey(dayOf()));
  if (secret) {
    const plain = text.replace(/(?<=\d),(?=\d{3}(?!\d))/g, ''); // "1,234" -> "1234"
    if (new RegExp(`(?<!\\d)${secret}(?!\\d)`).test(plain)) {
      try {
        await reddit.remove(id, false);
      } catch (err) {
        console.error('Could not remove spoiler comment:', err);
      }
    }
  }
  return c.json({ status: 'ok' });
});

app.route('/api', api);
app.onError((err, c) => c.json({ error: err.message }, 400));

serve({ fetch: app.fetch, createServer, port: getServerPort() });