import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { requestExpandedMode } from '@devvit/web/client';
import { TIERS } from '../shared/game';
import './style.css';

function Splash() {
  return (
    <div className="splash-wrap">
      <div className="splash-card">
        <div className="splash-emoji">
          <span>🐸</span><span className="arrow">➡️</span><span>😍</span>
        </div>
        <h2 className="splash-title">Crack the Number</h2>

        <div className="heat">
          {[...TIERS].reverse().map((t) => (
            <i key={t.color} style={{ background: t.color }} />
          ))}
        </div>
        <div className="heat-labels"><span>Very far</span><span>Very close</span></div>

        <button className="primary cta" onClick={(e) => requestExpandedMode(e.nativeEvent, 'game')}>
          Play
        </button>
        <p className="muted">Fewer guesses and less time = higher score.</p>
      </div>
    </div>
  );
}

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <Splash />
  </StrictMode>
);