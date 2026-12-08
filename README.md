# 🐸➡️😍 Crack the Number

**A daily number-hunting game for Reddit.** Every day at **00:00 UTC** a new secret number is chosen and a fresh post goes up. Everyone hunts the **same** number. There is a heat meter that tells you how close you are. Find it in as few guesses and as little time as you can, and climb the daily leaderboard.

Built with Reddit's Developer Platform (Devvit Web).

## Links

| | |
|---|---|
| App listing | https://developers.reddit.com/apps/crack-the-number |
| Test subreddit | https://www.reddit.com/r/crack_the_number_dev/ |
| Demo post | https://www.reddit.com/r/crack_the_number_dev/s/n5JWCfp5xZ|
| Demo video | https://youtu.be/v1Xl0Fwlnl8|

## How to play

1. Open the daily post and tap **Play**.
2. Read the start card and press **Start**. Your timer begins now.
3. Type a whole number from **0 to 10,000** and press **Guess** (or Enter).
4. Check the heat meter to see how close that guess was:

   | Heat | Distance from the secret number |
   |---|---|
   | 😍 Very close | within 10 |
   | 🤩 Close | within 100 |
   | 🙂 Getting close | within 500 |
   | 😕 Far | within 2,000 |
   | 🐸 Very far | more than 2,000 |

5. Keep guessing until you hit the **exact** number.
6. Your score, rank and the daily leaderboard appear, with a countdown to tomorrow's number.

**Tip:** start with spread-out guesses (for example 2,500, 5,000 and 7,500) to find the hot zone, then zoom in.

**One attempt per day.** Everyone gets the same number, so the game is fair. Reloading the post does not reset your timer.

## Scoring

```
score = max(100, 10,000 − 100 × guesses − 2 × seconds)
```

Example: 12 guesses in 90 seconds → 10,000 − 1,200 − 180 = **8,620**.

Fewer guesses and less time mean a higher score. If two players have the same score, the one who finished first ranks higher.

## Features

- **Daily shared secret:** one random number per day (0–10,000), chosen on the server and never sent to your browser.
- **Heat meter:** five colour-coded tiers with emojis, from 🐸 (very far) to 😍 (very close).
- **Automatic daily post:** a scheduled job creates the new post at 00:00 UTC.
- **Daily leaderboard:** top 10 players of the day.
- **Spoiler protection:** comments that contain today's number are removed automatically.
- **Pinned comment:** each new post gets a sticky comment that reveals yesterday's number as a spoiler.
- **Polished UI:** an inline splash card in the feed, a full-screen game, a start pop-up, a live timer, confetti and a count-up score on the win screen.
- **Light and dark mode:** follows the viewer's theme.

## How it works

| Part | What it does |
|---|---|
| **Splash (inline)** | A small card in the feed with the heat scale and a **Play** button that opens the expanded game. |
| **Game (expanded)** | React UI: start pop-up, guessing screen, win screen and leaderboard. |
| **Server (Hono)** | Picks the daily secret, scores guesses, keeps the clock and the leaderboard. |
| **Redis (Devvit)** | Stores the daily secret, each player's game state and a sorted-set leaderboard per day. |
| **Scheduler** | A cron task (`0 0 * * *`, UTC) creates the daily post. |
| **Trigger** | `onCommentCreate` removes spoiler comments. |

Anti-cheat: the secret number lives only on the server. The client sends guesses and receives a heat tier. The timer also runs on the server, so reloading or refreshing does not reset it.

## Tech stack

[Devvit Web](https://developers.reddit.com/) · [React](https://react.dev/) · [Vite](https://vite.dev/) · [Hono](https://hono.dev/) · [TypeScript](https://www.typescriptlang.org/) · Redis and Scheduler from Devvit · plain CSS

## Project structure

```
devvit.json            App config: entry points, menu item, scheduler, triggers
src/
  client/
    splash.html/.tsx   Inline feed card
    game.html/.tsx     Expanded game entry
    App.tsx            Loads game state
    NumberHunt.tsx     Game screens
    StartModal.tsx     Start pop-up
    Leaderboard.tsx    Daily top 10
    Celebrate.tsx      Confetti and count-up animation
    api.ts             Calls the server
    style.css          Styles
  server/
    index.ts           API, daily post job, spoiler trigger
  shared/
    game.ts            Constants, heat tiers and types
```

## Configuration

Everything you may want to tune is in `src/shared/game.ts`:

| Constant | Meaning |
|---|---|
| `NH_MAX` | Highest possible number (default 10,000) |
| `WIN_RADIUS` | 0 = exact guess required |
| `TIERS` | Heat tier labels, colours and distances |
| `DAY_OFFSET_HOURS` | Shifts the day boundary from 00:00 UTC |
| `ONE_ATTEMPT_PER_DAY` | `true` for the published game, `false` to allow replays while testing |

## Moderator setup

1. Install the app on your subreddit.
2. Use the subreddit menu **⋯ → Create today's Number Hunt post** to create the first post.
3. After that, a new post is created automatically every day at 00:00 UTC.
4. Make sure the app account has permission to manage posts and comments. It needs this to pin the comment and remove spoilers.

## Development

> Requires Node 22.

```bash
npm install
npm run dev          # live playtest on your test subreddit
npm run build        # build client and server
npm run type-check   # type check, lint and format
npm run deploy       # upload a new version
npm run launch       # publish the app for review
```
