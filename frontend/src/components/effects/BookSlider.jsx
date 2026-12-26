import { useState } from 'react';

/** 3D book slider. items: [{ title, tag, color }]. Click a book or use the arrows / arrow keys. */
export default function BookSlider({ items, onSelect }) {
  const [i, setI] = useState(0);
  const n = items.length;
  const go = (d) => setI((v) => (v + d + n) % n);
  return (
    <div onKeyDown={(e) => { if (e.key === 'ArrowLeft') go(-1); if (e.key === 'ArrowRight') go(1); }}>
      <div className="shelf" role="group" aria-label="Book slider">
        {items.map((b, k) => {
          const d = k - i;
          return (
            <button
              key={b.title}
              className="book"
              aria-label={b.title}
              onClick={() => { setI(k); onSelect?.(b, k); }}
              style={{
                animationDelay: `${k * 0.4}s`,
                zIndex: 9 - Math.abs(d),
                transform: `translateX(${d * 92}px) translateZ(${d ? -Math.abs(d) * 50 : 90}px) rotateY(${d < 0 ? 55 : d > 0 ? -55 : 0}deg)`,
              }}
            >
              <span className="cv" style={{ background: b.color }}>
                <small>{b.tag}</small>
                <span>{b.title}</span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="shelf-controls">
        <button className="btn ghost sm" onClick={() => go(-1)} aria-label="Previous book">‹</button>
        <span aria-live="polite">{items[i]?.title}</span>
        <button className="btn ghost sm" onClick={() => go(1)} aria-label="Next book">›</button>
      </div>
    </div>
  );
}
