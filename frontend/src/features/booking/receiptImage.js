import { rs } from '@/lib/format';

/**
 * Draws a receipt onto a canvas and returns { url, width, height } (a PNG data URL).
 * PaperCrumple needs an image, so the printed bill is turned into one right here in the browser.
 */
export function receiptToImage(receipt) {
  const W = 420;
  const pad = 28;
  const line = 26;
  const rows = [
    ['c', 'KONA STUDY CAFÉ', 'title'],
    ['c', `Receipt ${receipt.number}`],
    ['c', new Date(receipt.startTime).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' })],
    ['hr'],
    ...receipt.lines.map((l) => ['r', l.label, rs(l.amount)]),
    ['hr'],
    ['r', 'Tax', rs(receipt.tax)],
    ['r', 'TOTAL', rs(receipt.total), 'bold'],
    ['hr'],
    ['c', 'Thank you. Stay as long as you like.'],
  ];
  const H = pad * 2 + rows.length * line + 18;
  const canvas = document.createElement('canvas');
  const scale = 2;
  canvas.width = W * scale;
  canvas.height = H * scale;
  const ctx = canvas.getContext('2d');
  ctx.scale(scale, scale);
  ctx.fillStyle = '#f4f0e8';
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = '#1b1b1b';
  let y = pad + 12;
  for (const [kind, a, b, flag] of rows) {
    ctx.font = `${flag === 'bold' ? '700 ' : ''}${flag === 'title' ? '20px' : '15px'} "Courier New", monospace`;
    if (kind === 'hr') {
      ctx.setLineDash([5, 4]);
      ctx.strokeStyle = '#8a8478';
      ctx.beginPath(); ctx.moveTo(pad, y - 8); ctx.lineTo(W - pad, y - 8); ctx.stroke();
    } else if (kind === 'c') {
      ctx.textAlign = 'center'; ctx.fillText(a, W / 2, y);
    } else {
      ctx.textAlign = 'left'; ctx.fillText(a.length > 26 ? `${a.slice(0, 25)}…` : a, pad, y);
      ctx.textAlign = 'right'; ctx.fillText(b, W - pad, y);
    }
    y += line;
  }
  return { url: canvas.toDataURL('image/png'), width: W, height: H };
}
