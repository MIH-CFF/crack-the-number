import { useEffect, useState } from 'react';
import { api } from './api';
import type { InitResponse } from '../shared/game';
import { NumberHunt } from './NumberHunt';

export function App() {
  const [data, setData] = useState<InitResponse | null>(null);
  const [error, setError] = useState('');

  useEffect(() => {
    api.init().then(setData).catch((e) => setError(e.message));
  }, []);

  if (error) return <div className="app"><p className="err">{error}</p></div>;
  if (!data) return <div className="app"><p>Loading…</p></div>;

  return <NumberHunt initial={data.view} initialBoard={data.leaderboard} initialResetMs={data.resetInMs} />;
}