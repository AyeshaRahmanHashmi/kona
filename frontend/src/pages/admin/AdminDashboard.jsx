import { useFetch } from '@/hooks/useFetch';
import { rs } from '@/lib/format';
import AdminNav from '@/features/admin/AdminNav';

export default function AdminDashboard() {
  const { data, loading, error } = useFetch('/admin/reports/summary?days=30');
  const t = data?.totals;
  return (
    <div className="container page">
      <AdminNav />
      <h2>Admin dashboard</h2>
      {loading ? <p className="muted">Loading…</p> : error ? <p className="err">{error.message}</p> : (
        <div className="grid">
          {[['Members', t.users], ['New members (30 days)', t.newUsers], ['Bookings (30 days)', t.bookings], ['Cancelled', t.cancelled], ['Revenue (30 days)', rs(t.revenue)]].map(([k, v]) => (
            <div className="card stat" key={k}><small>{k}</small><div className="big">{v}</div></div>
          ))}
        </div>
      )}
    </div>
  );
}
