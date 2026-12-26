import { Link } from 'react-router-dom';
import { useFetch } from '@/hooks/useFetch';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { api } from '@/lib/api';
import { rs } from '@/lib/format';
import PageHead from '@/components/ui/PageHead';
import Reveal from '@/components/effects/Reveal';

export default function Memberships() {
  const { data, loading, error } = useFetch('/plans');
  const { user, reloadUser } = useAuth();
  const toast = useToast();
  const join = (p) => api.post(`/plans/${p.id}/subscribe`).then(() => { toast(`You are on ${p.name}`); reloadUser(); }).catch((e) => toast(e.message, 'err'));
  return (
    <div className="container page">
      <PageHead title="Memberships" lead="Pay as you go, or settle in for the semester." />
      {loading ? <p className="muted">Loading…</p> : error ? <p className="err">{error.message}</p> : (
        <div className="grid">
          {data.data.map((p, i) => (
            <Reveal key={p.id} delay={i * 80} className="card tilt">
              <h3>{p.name}</h3>
              <div className="price">{p.priceMonthly ? `${rs(p.priceMonthly)}/mo` : 'Free'}</div>
              <p className="muted">{p.description}</p>
              {user
                ? <button className="btn sm" disabled={user.planId === p.id} onClick={() => join(p)}>{user.planId === p.id ? 'Current plan' : `Choose ${p.name}`}</button>
                : <Link className="btn ghost sm" to="/login">Log in to join</Link>}
            </Reveal>
          ))}
        </div>
      )}
    </div>
  );
}
