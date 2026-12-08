import { useEffect, useState } from 'react';
import { api } from './api';
import { NH_MAX, TIERS, ONE_ATTEMPT_PER_DAY } from '../shared/game';
import type { GameView, LeaderRow } from '../shared/game';
import { StartModal } from './StartModal';
import { Leaderboard } from './Leaderboard';
import { Confetti, CountUp } from './Celebrate';


const fmt = (ms: number) => {
  const m = Math.max(0, Math.floor(ms / 60000));
  return `${Math.floor(m / 60)}h ${m % 60}m`;
};

export function NumberHunt(props: {
  initial: GameView | null; initialBoard: LeaderRow[]; initialResetMs: number;
}) {
  const [view, setView] = useState<GameView | null>(props.initial);
  const [board, setBoard] = useState(props.initialBoard);
  const [resetMs, setResetMs] = useState(props.initialResetMs);
  const [started, setStarted] = useState(false);
  const [busy, setBusy] = useState(false);
  const [input, setInput] = useState('');
  const [error, setError] = useState('');
  const [now, setNow] = useState(() => Date.now());
  const [t0, setT0] = useState(() => Date.now() - (props.initial?.elapsedMs ?? 0));
  const [justWon, setJustWon] = useState(false);

  const inProgress = !!view && !view.done;
  const running = started && inProgress;

  useEffect(() => {
    if (!running) return;
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, [running]);

  async function start() {
    if (inProgress) { setStarted(true); return; }
    setBusy(true);
    try {
      const r = await api.start();
      setView(r.view);
      setT0(Date.now() - r.view.elapsedMs);
      setNow(Date.now());
      setError('');
      setStarted(true);
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  async function submit() {
    if (busy || input === '') return;
    setBusy(true); setError('');
    try {
      const r = await api.guess(Number(input));
      setView(r.view);
      if (r.view.done) setJustWon(true);
      setResetMs(r.resetInMs);
      if (r.leaderboard) setBoard(r.leaderboard);
      setInput('');
    } catch (e) { setError((e as Error).message); }
    setBusy(false);
  }

  const tierOf = (tier: number) =>
    tier === -1 ? { label: 'Correct! 🎉', color: '#22c55e' } : TIERS[tier]!;

  // Already finished today: show the result, no pop-up needed.
  if (view?.done) {
  const secs = Math.floor(view.elapsedMs / 1000);
  return (
    <div className="app win">
      {justWon && <Confetti />}
      <div className="trophy">🏆</div>
      <h1 className="win-title">You cracked it!</h1>
      <p className="muted">Today's number is found</p>

      <div className="score-card">
        <span className="score-label">SCORE</span>
        <div className="score"><CountUp to={view.score} /></div>
      </div>

      <div className="stats3">
        <div className="stat" style={{ animationDelay: '.3s' }}><b>{view.guesses.length}</b><span>guesses</span></div>
        <div className="stat" style={{ animationDelay: '.45s' }}><b>{secs}s</b><span>time</span></div>
        <div className="stat" style={{ animationDelay: '.6s' }}><b>{fmt(resetMs)}</b><span>next number</span></div>
      </div>

      <Leaderboard rows={board} />

      {/* {!ONE_ATTEMPT_PER_DAY && (
        <button
          className="primary"
          disabled={busy}
          onClick={async () => {
            setBusy(true);
            try {
              const r = await api.start();
              setView(r.view);
              setT0(Date.now() - r.view.elapsedMs);
              setNow(Date.now());
              setInput('');
              setError('');
              setJustWon(false);
              setStarted(true);
            } catch (e) { setError((e as Error).message); }
            setBusy(false);
          }}
        >
          Play again (dev)
        </button>
      )} */}
      {error && <p className="err">{error}</p>}
    </div>
  );
}

  if (!started) {
    return (
      <StartModal
        title="Crack the Number"
        rules={[
          `Everyone is hunting the same secret number from 0 to ${NH_MAX.toLocaleString()}.`,
          'You only see how close you are, from 🐸 (very far) to 😍 (very close).',
          'Fewer guesses and less time = a higher score.',
          ...(inProgress ? ['Your timer has been running since you first started today.'] : []),
        ]}
        button={inProgress ? 'Continue' : 'Start'}
        busy={busy}
        onStart={start}
      />
    );
  }

  if (!view) return null;

  const secs = Math.max(0, Math.floor((now - t0) / 1000));
  const last = view.guesses[view.guesses.length - 1];
  const history = [...view.guesses].reverse();

  return (
    <div className="app">
      <div className="top">
        <h1>Crack the Number</h1>
        <div className="stats"><span>🎯 {view.guesses.length}</span><span>⏱ {secs}s</span></div>
      </div>

      {last && (
        <div className="chip" style={{ background: tierOf(last.tier).color }}>
          <span>{last.value.toLocaleString()}</span><span>{tierOf(last.tier).label}</span>
        </div>
      )}

      <div className="row">
        <input
          inputMode="numeric"
          placeholder={`0 – ${NH_MAX.toLocaleString()}`}
          value={input}
          onChange={(e) => setInput(e.target.value.replace(/\D/g, '').slice(0, String(NH_MAX).length))}
          onKeyDown={(e) => e.key === 'Enter' && submit()}
        />
        <button className="primary" disabled={busy || input === ''} onClick={submit}>Guess</button>
      </div>
      {error && <p className="err">{error}</p>}

      <div className="hist">
        {history.slice(1).map((g, i) => (
          <div key={i} className="chip small" style={{ background: tierOf(g.tier).color }}>
            <span>{g.value.toLocaleString()}</span><span>{tierOf(g.tier).label}</span>
          </div>
        ))}
      </div>
    </div>
  );
}