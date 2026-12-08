export const NH_MAX = 10_000;
export const WIN_RADIUS = 0;          // 0 = exact guess required
export const DAY_OFFSET_HOURS = 0;    // shifts when a new day starts (UTC + offset)
export const ONE_ATTEMPT_PER_DAY = true; // set to true before publishing

// Closest to farthest. `within` = max distance from the secret number.
export const TIERS = [
  { label: 'Very close! 😍 ',  within: NH_MAX * 0.001, color: '#ef4444' }, // ≤ 10
  { label: 'close 🤩',    within: NH_MAX * 0.01,  color: '#f97316' }, // ≤ 100
  { label: 'Getting close 🙂', within: NH_MAX * 0.05,  color: '#d97706' }, // ≤ 500
  { label: 'Far 😕',           within: NH_MAX * 0.2,   color: '#38bdf8' }, // ≤ 2,000
  { label: 'Very far 🐸',      within: Infinity,       color: '#6366f1' }, // > 2,000
] as const;

export function tierIndex(diff: number): number {
  const i = TIERS.findIndex((t) => diff <= t.within);
  return i === -1 ? TIERS.length - 1 : i;
}

export interface LeaderRow { username: string; score: number }
export interface NHGuess { value: number; tier: number } // tier -1 = correct

export interface GameView {
  guesses: NHGuess[]; done: boolean; score: number; elapsedMs: number;
}
export interface InitResponse {
  username: string; view: GameView | null; leaderboard: LeaderRow[]; resetInMs: number;
}
export interface GuessResult {
  view: GameView; leaderboard?: LeaderRow[]; resetInMs: number;
}