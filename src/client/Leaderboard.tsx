import type { LeaderRow } from '../shared/game';

export function Leaderboard({ rows }: { rows: LeaderRow[] }) {
  if (!rows.length) return null;
  return (
    <div className="board">
      <strong>🏆 Today's top players</strong>
      <ol>
        {rows.map((r, i) => (
          <li key={r.username}><span>{i + 1}. u/{r.username}</span><b>{r.score}</b></li>
        ))}
      </ol>
    </div>
  );
}