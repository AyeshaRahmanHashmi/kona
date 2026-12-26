/**
 * Interactive SVG floor map. `seats` come from GET /api/availability:
 * [{ id, label, x, y, available, hourlyRate, spaceName }]. x / y are in the 600 x 350 viewBox.
 * Edit LAYOUT to match your real floor plan (rooms, tables, windows).
 */
const LAYOUT = {
  bars: [
    { x: 40, y: 18, w: 520, h: 26, label: 'Window bar', lx: 46, ly: 12 },
    { x: 40, y: 318, w: 520, h: 26, label: 'Quiet bench', lx: 46, ly: 314 },
  ],
  tables: [
    { cx: 130, cy: 185, r: 34, label: 'T1' },
    { cx: 300, cy: 185, r: 34, label: 'T2' },
    { cx: 470, cy: 185, r: 34, label: 'T3' },
  ],
};

export default function SeatMap({ seats, selectedId, onSelect, readOnly = false }) {
  const pick = (s) => { if (!readOnly && s.available) onSelect?.(s); };
  return (
    <div className="seat-map">
      <svg viewBox="0 0 600 350" role="group" aria-label="Floor map">
        {LAYOUT.bars.map((b) => (
          <g key={b.label}>
            <rect className="fl" x={b.x} y={b.y} width={b.w} height={b.h} rx="8" />
            <text className="tx" x={b.lx} y={b.ly}>{b.label}</text>
          </g>
        ))}
        {LAYOUT.tables.map((t) => (
          <g key={t.label}>
            <circle className="fl" cx={t.cx} cy={t.cy} r={t.r} />
            <text className="tx" x={t.cx} y={t.cy + 4} textAnchor="middle">{t.label}</text>
          </g>
        ))}
        {seats.map((s) => {
          const cls = `seat${!s.available ? ' taken' : ''}${selectedId === s.id ? ' selected' : ''}`;
          return (
            <g key={s.id}>
              <circle
                className={cls} cx={s.x} cy={s.y} r="11"
                tabIndex={s.available && !readOnly ? 0 : -1}
                role="button"
                aria-label={`Seat ${s.label}, ${s.available ? 'available' : 'taken'}`}
                aria-pressed={selectedId === s.id}
                onClick={() => pick(s)}
                onKeyDown={(e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); pick(s); } }}
              />
              <text className="seat-label" x={s.x} y={s.y + 3} textAnchor="middle">{s.label.replace(/^[A-Z]+/, '') || s.label}</text>
            </g>
          );
        })}
      </svg>
      <div className="legend">
        <span><i />Open</span><span><i className="t" />Taken</span><span><i className="s" />Your pick</span>
      </div>
    </div>
  );
}
