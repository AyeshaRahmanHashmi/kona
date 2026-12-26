import { useCallback, useEffect, useState } from 'react';
import { api } from '@/lib/api';
import { useToast } from '@/context/ToastContext';
import { dateTime, rs } from '@/lib/format';
import AdminNav from '@/features/admin/AdminNav';
import DataTable from '@/components/ui/DataTable';
import Pager from '@/components/ui/Pager';

export default function AdminBookings() {
  const toast = useToast();
  const [rows, setRows] = useState([]);
  const [meta, setMeta] = useState(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');

  const load = useCallback(() => {
    api.get(`/bookings?page=${page}&limit=10${status ? `&status=${status}` : ''}`)
      .then((r) => { setRows(r.data); setMeta(r.meta); }).catch((e) => toast(e.message, 'err'));
  }, [page, status, toast]);
  useEffect(load, [load]);

  const setState = (id, s) => api.patch(`/bookings/${id}`, { status: s }).then(() => { toast(`Marked ${s}`); load(); }).catch((e) => toast(e.message, 'err'));
  const cancel = (id) => api.patch(`/bookings/${id}/cancel`).then(() => { toast('Cancelled'); load(); }).catch((e) => toast(e.message, 'err'));

  return (
    <div className="container page">
      <AdminNav />
      <h2>Bookings</h2>
      <div className="row" style={{ marginBottom: 14 }}>
        <label htmlFor="st">Status</label>
        <select id="st" style={{ width: 'auto' }} value={status} onChange={(e) => { setStatus(e.target.value); setPage(1); }}>
          <option value="">All</option>
          {['confirmed', 'completed', 'cancelled', 'no_show'].map((s) => <option key={s}>{s}</option>)}
        </select>
      </div>
      <DataTable
        rows={rows}
        columns={[
          { key: 'number', label: 'Receipt' },
          { key: 'userName', label: 'Member' },
          { key: 'seatLabel', label: 'Seat' },
          { key: 'startTime', label: 'Start', render: (b) => dateTime(b.startTime) },
          { key: 'status', label: 'Status', render: (b) => <span className={`badge ${b.status}`}>{b.status}</span> },
          { key: 'total', label: 'Total', render: (b) => rs(b.total) },
        ]}
        actions={(b) => b.status === 'confirmed' && (
          <>
            <button className="btn ghost sm" onClick={() => setState(b.id, 'completed')}>Complete</button>
            <button className="btn ghost sm" onClick={() => setState(b.id, 'no_show')}>No-show</button>
            <button className="btn ghost sm" onClick={() => cancel(b.id)}>Cancel</button>
          </>
        )}
      />
      <Pager meta={meta} page={page} onPage={setPage} />
    </div>
  );
}
