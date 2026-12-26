import { useCallback, useEffect, useMemo, useState } from 'react';
import { api } from '@/lib/api';
import { useAuth } from '@/context/AuthContext';
import { useToast } from '@/context/ToastContext';
import { CLOSE_HOUR, OPEN_HOUR, REDEEM_POINTS } from '@/lib/constants';
import { pad, rs, tomorrow } from '@/lib/format';
import Field from '@/components/ui/Field';
import Modal from '@/components/ui/Modal';
import SeatMap from '@/features/booking/SeatMap';
import Receipt from '@/features/booking/Receipt';
import MemberNav from './MemberNav';

export default function BookSeat() {
  const { user, reloadUser } = useAuth();
  const toast = useToast();
  const [date, setDate] = useState(tomorrow());
  const [hour, setHour] = useState(11);
  const [hours, setHours] = useState(1);
  const [redeem, setRedeem] = useState(false);
  const [seats, setSeats] = useState([]);
  const [sel, setSel] = useState(null);
  const [busy, setBusy] = useState(false);
  const [receipt, setReceipt] = useState(null);

  const maxHour = CLOSE_HOUR - hours;
  const startHour = Math.min(hour, maxHour);
  const startIso = useMemo(() => new Date(`${date}T${pad(startHour)}:00:00`).toISOString(), [date, startHour]);

  const load = useCallback(() => {
    api.get(`/availability?startTime=${encodeURIComponent(startIso)}&hours=${hours}`)
      .then((r) => { setSeats(r.data); setSel((s) => (s && r.data.find((x) => x.id === s.id && x.available) ? s : null)); })
      .catch((e) => toast(e.message, 'err'));
  }, [startIso, hours, toast]);
  useEffect(load, [load]);

  const rate = sel?.hourlyRate || 0;
  const discount = redeem ? rate : 0;
  const net = rate * hours - discount;
  const total = Math.round(net * 1.08);

  const confirm = async () => {
    setBusy(true);
    try {
      const r = await api.post('/bookings', { seatId: sel.id, startTime: startIso, hours, redeemPoints: redeem || undefined });
      toast(`Seat ${r.data.seatLabel} booked`);
      setReceipt(r.receipt);
      setSel(null); setRedeem(false);
      load(); reloadUser();
    } catch (e) {
      toast(e.readable || e.message, 'err');
    } finally { setBusy(false); }
  };

  return (
    <div className="container page">
      <MemberNav />
      <h2>Book a seat</h2>
      <div className="book-layout">
        <div>
          <div className="row" style={{ marginBottom: 14 }}>
            <Field label="Date" type="date" value={date} min={new Date().toISOString().slice(0, 10)} onChange={(e) => setDate(e.target.value)} />
            <Field as="select" label="Start" value={startHour} onChange={(e) => setHour(+e.target.value)}>
              {Array.from({ length: maxHour - OPEN_HOUR + 1 }, (_, i) => OPEN_HOUR + i).map((h) => <option key={h} value={h}>{pad(h)}:00</option>)}
            </Field>
            <Field as="select" label="Hours" value={hours} onChange={(e) => setHours(+e.target.value)}>
              {[1, 2, 3, 4, 5, 6].map((h) => <option key={h}>{h}</option>)}
            </Field>
          </div>
          <SeatMap seats={seats} selectedId={sel?.id} onSelect={setSel} />
        </div>
        <aside className="card" aria-live="polite">
          {sel ? (
            <>
              <h3>Seat {sel.label}</h3>
              <p className="muted">{sel.spaceName} · {rs(sel.hourlyRate)}/hour</p>
              <p>{pad(startHour)}:00 for {hours} h</p>
              {user.points >= REDEEM_POINTS && (
                <label style={{ display: 'block', marginBottom: 12 }}>
                  <input type="checkbox" checked={redeem} onChange={(e) => setRedeem(e.target.checked)} /> Use {REDEEM_POINTS} points for a free hour
                </label>
              )}
              <div className="price">{rs(total)}</div>
              <small className="muted">Includes 8% tax</small>
              <p style={{ marginTop: 14 }}><button className="btn" onClick={confirm} disabled={busy}>Confirm booking</button></p>
            </>
          ) : <p className="muted">Pick an open seat on the map.</p>}
        </aside>
      </div>
      <Modal open={!!receipt} onClose={() => setReceipt(null)} title="Receipt">
        {receipt && <Receipt receipt={receipt} onClose={() => setReceipt(null)} />}
      </Modal>
    </div>
  );
}
