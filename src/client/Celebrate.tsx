import { useEffect, useState } from 'react';

const COLORS = ['#ff4500', '#22c55e', '#38bdf8', '#f97316', '#6366f1', '#facc15', '#ec4899'];

export function Confetti({ count = 80 }: { count?: number }) {
  // Lazy initializer: random values are generated once, not on every render.
  const [pieces] = useState(() =>
    Array.from({ length: count }, (_, i) => ({
      id: i,
      left: Math.random() * 100,
      delay: Math.random() * 0.9,
      dur: 2.4 + Math.random() * 1.8,
      size: 6 + Math.random() * 7,
      drift: (Math.random() - 0.5) * 180,
      round: Math.random() > 0.6,
      color: COLORS[i % COLORS.length]!,
    }))
  );

  return (
    <div className="confetti" aria-hidden>
      {pieces.map((p) => (
        <i
          key={p.id}
          style={
            {
              left: `${p.left}%`,
              width: p.size,
              height: p.round ? p.size : p.size * 0.5,
              borderRadius: p.round ? '50%' : 2,
              background: p.color,
              '--x': `${p.drift}px`,
              '--d': `${p.dur}s`,
              '--delay': `${p.delay}s`,
            } as React.CSSProperties
          }
        />
      ))}
    </div>
  );
}

export function CountUp({ to, ms = 1200 }: { to: number; ms?: number }) {
  const [n, setN] = useState(0);
  useEffect(() => {
    let raf = 0;
    const t0 = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - t0) / ms);
      setN(Math.round(to * (1 - Math.pow(1 - p, 3)))); // ease-out
      if (p < 1) raf = requestAnimationFrame(step);
    };
    raf = requestAnimationFrame(step);
    return () => cancelAnimationFrame(raf);
  }, [to, ms]);
  return <>{n.toLocaleString()}</>;
}