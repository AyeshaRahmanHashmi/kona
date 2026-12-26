export const rs = (n) => `Rs ${Number(n || 0).toLocaleString('en-US')}`;
export const dateTime = (iso) => new Date(iso).toLocaleString([], { dateStyle: 'medium', timeStyle: 'short' });
export const cap = (s) => (s ? s[0].toUpperCase() + s.slice(1) : '');
export const pad = (n) => String(n).padStart(2, '0');
/** ISO string -> value for <input type="datetime-local"> in the browser's timezone */
export const toLocalInput = (iso) => {
  const d = new Date(iso);
  d.setMinutes(d.getMinutes() - d.getTimezoneOffset());
  return d.toISOString().slice(0, 16);
};
export const fromLocalInput = (v) => new Date(v).toISOString();
export const tomorrow = () => new Date(Date.now() + 86400000).toISOString().slice(0, 10);
