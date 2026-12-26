import { Link } from 'react-router-dom';
import { useAuth } from '@/context/AuthContext';
import { useFetch } from '@/hooks/useFetch';
import { dateTime } from '@/lib/format';
import MemberNav from './MemberNav';

export default function Dashboard() {
  const { user } = useAuth();
  const { data } = useFetch('/bookings?status=confirmed&limit=50');
  const next = (data?.data || []).filter((b) => b.startTime > new Date().toISOString()).sort((a, b) => a.startTime.localeCompare(b.startTime))[0];
  return (
    <div className="container page">
      <MemberNav />
      <h2>Hello, {user.name}</h2>
      <div className="grid">
        <div className="card stat"><small>Reward points</small><div className="big">{user.points}</div><Link to="/rewards">View rewards</Link></div>
        <div className="card stat">
          <small>Next booking</small>
          {next ? <div><div className="big">{next.seatLabel}</div><div className="muted">{dateTime(next.startTime)}</div></div> : <div className="muted" style={{ marginTop: 8 }}>Nothing booked yet.</div>}
        </div>
      </div>
      <p style={{ marginTop: 24 }}><Link className="btn" to="/book">Book a seat</Link></p>
    </div>
  );
}
