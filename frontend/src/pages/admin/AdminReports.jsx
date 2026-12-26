import { useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useFetch } from '@/hooks/useFetch';
import { dateTime, rs } from '@/lib/format';
import AdminNav from '@/features/admin/AdminNav';
import DataTable from '@/components/ui/DataTable';
import Pager from '@/components/ui/Pager';

export default function AdminReports() {
  const { data, loading, error } = useFetch('/admin/reports/summary?days=30');
  const [logs, setLogs] = useState({ data: [], meta: null });
  const [page, setPage] = useState(1);
  useEffect(() => { api.get(`/admin/audit-logs?page=${page}&limit=10`).then(setLogs).catch(() => {}); }, [page]);
  const max = Math.max(1, ...(data?.daily || []).map((d) => d.revenue));
  return (
    <div className="container page">
      <AdminNav />
      <h2>Reports</h2>
      {loading ? <p className="muted">Loading…</p> : error ? <p className="err">{error.message}</p> : (
        <div className="grid" style={{ alignItems: 'start' }}>
          <div className="card bars">
            <h3>Daily revenue</h3>
            {data.daily.length === 0 && <p className="muted">No bookings in this period.</p>}
            {data.daily.map((d) => (
              <div className="bar-row" key={d.date}>
                <span style={{ width: 84 }}>{d.date.slice(5)}</span>
                <div className="bar" style={{ width: `${(d.revenue / max) * 100}%`, minWidth: 4 }} />
                <span>{rs(d.revenue)}</span>
              </div>
            ))}
          </div>
          <div className="card">
            <h3>By space</h3>
            {data.byZone.map((z) => <div className="row" key={z.space} style={{ justifyContent: 'space-between' }}><span>{z.space}</span><span>{z.hours} h · {rs(z.revenue)}</span></div>)}
            <h3 style={{ marginTop: 18 }}>Top menu items</h3>
            {data.topMenuItems.length === 0 && <p className="muted">None yet.</p>}
            {data.topMenuItems.map((m) => <div className="row" key={m.name} style={{ justifyContent: 'space-between' }}><span>{m.name}</span><span>{m.qty}</span></div>)}
          </div>
        </div>
      )}
      <div className="toolbar"><h3 style={{ margin: 0 }}>Audit log</h3></div>
      <DataTable
        rows={logs.data}
        columns={[
          { key: 'createdAt', label: 'When', render: (l) => dateTime(l.createdAt) },
          { key: 'actorEmail', label: 'Who' }, { key: 'action', label: 'Action' }, { key: 'entity', label: 'Entity' }, { key: 'entityId', label: 'Id' },
        ]}
      />
      <Pager meta={logs.meta} page={page} onPage={setPage} />
    </div>
  );
}
