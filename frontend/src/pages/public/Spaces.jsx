import { useMemo } from 'react';
import { useFetch } from '@/hooks/useFetch';
import { rs, tomorrow, pad } from '@/lib/format';
import PageHead from '@/components/ui/PageHead';
import Reveal from '@/components/effects/Reveal';
import SeatMap from '@/features/booking/SeatMap';

export default function Spaces() {
  const spaces = useFetch('/spaces');
  const start = useMemo(() => new Date(`${tomorrow()}T${pad(11)}:00:00`).toISOString(), []);
  const seats = useFetch(`/availability?startTime=${encodeURIComponent(start)}&hours=1`);
  return (
    <div className="container page">
      <PageHead title="Spaces" lead="Three kinds of corner, each with power and Wi-Fi." />
      {spaces.loading ? <p className="muted">Loading…</p> : spaces.error ? <p className="err">{spaces.error.message}</p> : (
        <div className="grid">
          {spaces.data.data.map((s, i) => (
            <Reveal key={s.id} delay={i * 80} className="card tilt">
              <h3>{s.name}</h3>
              <p className="muted">{s.description}</p>
              <span className="pill">{rs(s.hourlyRate)} / hour</span>
            </Reveal>
          ))}
        </div>
      )}
      <h3 style={{ marginTop: 40 }}>Floor plan</h3>
      <Reveal>{seats.data && <SeatMap seats={seats.data.data} readOnly />}</Reveal>
    </div>
  );
}
