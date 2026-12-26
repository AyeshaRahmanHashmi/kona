import { useFetch } from '@/hooks/useFetch';
import { dateTime } from '@/lib/format';

export default function RewardsPanel() {
  const { data, loading, error } = useFetch('/rewards');
  if (loading) return <p className="muted">Loading…</p>;
  if (error) return <p className="err">{error.message}</p>;
  const pct = Math.min(100, (data.points / data.redeemAt) * 100);
  return (
    <>
      <div className="card stat" style={{ maxWidth: 460, marginBottom: 20 }}>
        <small>Your points</small>
        <div className="big">{data.points}</div>
        <p className="muted">Earn 10 points per booked hour. At {data.redeemAt} points, one hour is free.</p>
        <div className="bars"><div className="bar" style={{ width: `${pct}%` }} /></div>
      </div>
      <h3>History</h3>
      {data.ledger.length === 0 ? <p className="muted">No points yet. Book a seat to start earning.</p> : (
        <ul style={{ paddingLeft: 18 }}>
          {data.ledger.map((l) => <li key={l.id}>{l.points > 0 ? '+' : ''}{l.points} · {l.reason.replace(/_/g, ' ')} · <span className="muted">{dateTime(l.createdAt)}</span></li>)}
        </ul>
      )}
    </>
  );
}
