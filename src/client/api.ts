import type { GameView, GuessResult, InitResponse } from '../shared/game';

async function call<T>(path: string, body?: unknown): Promise<T> {
  const res = await fetch(`/api${path}`, body === undefined ? undefined : {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(body),
  });
  const data = await res.json();
  if (!res.ok) throw new Error(data.error ?? 'Something went wrong');
  return data as T;
}

export const api = {
  init: () => call<InitResponse>('/init'),
  start: () => call<{ view: GameView }>('/start', {}),
  guess: (value: number) => call<GuessResult>('/guess', { value }),
};