import { useState } from 'react';
import { api } from '@/lib/api';
import { useFetch } from '@/hooks/useFetch';
import { useToast } from '@/context/ToastContext';
import { dateTime, rs } from '@/lib/format';
import DataTable from '@/components/ui/DataTable';
import Modal from '@/components/ui/Modal';
import Receipt from '@/features/booking/Receipt';
import MemberNav from './MemberNav';

export default function MyBookings() {
  const { data, loading, error, reload } = useFetch('/bookings?limit=50');
  const toast = useToast();
  const [receipt, setReceipt] = useState(null);

  const show = (id) => api.get(`/bookings/${id}/receipt`).then((r) => setReceipt(r.data)).catch((e) => toast(e.message, 'err'));
  const cancel = (id) => {
    if (!window.confirm('Cancel this booking?')) return;
    api.patch(`/bookings/${id}/cancel`).then(() => { toast('Booking cancelled'); reload(); }).catch((e) => toast(e.message, 'err'));
  };

  return (
    <div className="container page">
      <MemberNav />
      <h2>My bookings</h2>
      {loading ? <p className="muted">Loading…</p> : error ? <p className="err">{error.message}</p> : (
        <DataTable
          empty="No bookings yet."
          rows={data.data}
          columns={[
            { key: 'number', label: 'Receipt' },
            { key: 'seatLabel', label: 'Seat' },
            { key: 'startTime', label: 'Start', render: (b) => dateTime(b.startTime) },
            { key: 'hours', label: 'Hours' },
            { key: 'status', label: 'Status', render: (b) => <span className={`badge ${b.status}`}>{b.status}</span> },
            { key: 'total', label: 'Total', render: (b) => rs(b.total) },
          ]}
          actions={(b) => (
            <>
              <button className="btn ghost sm" onClick={() => show(b.id)}>Receipt</button>
              {b.status === 'confirmed' && <button className="btn ghost sm" onClick={() => cancel(b.id)}>Cancel</button>}
            </>
          )}
        />
      )}
      <Modal open={!!receipt} onClose={() => setReceipt(null)} title="Receipt">
        {receipt && <Receipt receipt={receipt} onClose={() => setReceipt(null)} />}
      </Modal>
    </div>
  );
}
