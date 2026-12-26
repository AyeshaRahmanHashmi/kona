import { useEffect, useState } from 'react';
import { rs } from '@/lib/format';
import CrumpleStage from './CrumpleStage';

/**
 * Printable receipt. `receipt` is the object from POST /bookings (.receipt) or GET /bookings/:id/receipt.
 * After the print dialog closes, the paper-crumple screen opens.
 */
export default function Receipt({ receipt, onClose }) {
  const [printed, setPrinted] = useState(false);

  useEffect(() => {
    const after = () => setPrinted(true);
    window.addEventListener('afterprint', after);
    return () => window.removeEventListener('afterprint', after);
  }, []);

  if (printed) return <CrumpleStage receipt={receipt} onBack={() => setPrinted(false)} onDone={onClose} />;

  return (
    <div>
      <div className="receipt" id="print-area">
        <h3>Kona Study Café</h3>
        <div className="c">Receipt {receipt.number}</div>
        <div className="c">{new Date(receipt.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })}</div>
        <hr />
        {receipt.lines.map((l, i) => (
          <div className="r" key={i}><span>{l.label}</span><span>{rs(l.amount)}</span></div>
        ))}
        <hr />
        <div className="r"><span>Tax</span><span>{rs(receipt.tax)}</span></div>
        <div className="r"><b>Total</b><b>{rs(receipt.total)}</b></div>
        <hr />
        <div className="c">Status: {receipt.status}</div>
        <div className="c">Thank you. Stay as long as you like.</div>
      </div>
      <div className="receipt-actions noprint">
        <button className="btn" onClick={() => window.print()}>Print receipt</button>
        <button className="btn ghost" onClick={() => setPrinted(true)}>Crumple it</button>
        <button className="btn ghost" onClick={onClose}>Close</button>
      </div>
    </div>
  );
}
