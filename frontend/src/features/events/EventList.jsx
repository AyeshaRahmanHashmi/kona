import { Link } from 'react-router-dom';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api';
import { dateTime } from '@/lib/format';
import Reveal from '@/components/effects/Reveal';

export default function EventList() {
  const { data, loading, error } = useFetch('/events?sort=startsAt');
  const { user } = useAuth();
  const toast = useToast();
  const rsvp = (id) => api.post(`/events/${id}/rsvp`).then((r) => toast(`Spot saved. ${r.spotsLeft} left.`)).catch((e) => toast(e.message, 'err'));
  if (loading) return <p className="muted">Loading events…</p>;
  if (error) return <p className="err">{error.message}</p>;
  return (
    <div className="grid">
      {data.data.map((e, i) => (
        <Reveal key={e.id} delay={i * 60} className="card tilt">
          <h3>{e.title}</h3>
          <span className="pill">{dateTime(e.startsAt)}</span>
          <p style={{ marginTop: 10 }}>{e.description}</p>
          {user ? <button className="btn ghost sm" onClick={() => rsvp(e.id)}>Save my spot</button> : <Link to="/login">Log in to RSVP</Link>}
        </Reveal>
      ))}
    </div>
  );
}
