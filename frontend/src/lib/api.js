// Thin fetch wrapper. The access token lives in memory only; the refresh token is an httpOnly cookie.
// On a 401 it silently refreshes once and retries.
let accessToken = null;
let onAuthLost = () => {};
export const setAccessToken = (t) => { accessToken = t; };
export const setAuthLostHandler = (fn) => { onAuthLost = fn; };

export class ApiError extends Error {
  constructor(status, body) {
    super(body?.error?.message || `Request failed (${status})`);
    this.status = status;
    this.code = body?.error?.code;
    this.details = body?.error?.details; // [{ field, message }] on validation errors
  }
  /** One readable line for toasts: field messages when present, otherwise the main message. */
  get readable() {
    return this.details?.length ? this.details.map((d) => `${d.field}: ${d.message}`).join(' · ') : this.message;
  }
}

let refreshing = null;
export function refresh() {
  refreshing ??= fetch('/api/auth/refresh', { method: 'POST', credentials: 'include' })
    .then(async (r) => {
      if (!r.ok) throw new ApiError(r.status, await r.json().catch(() => null));
      const data = await r.json();
      accessToken = data.accessToken;
      return data;
    })
    .finally(() => { refreshing = null; });
  return refreshing;
}

export async function api(path, { method = 'GET', body, retry = true } = {}) {
  const res = await fetch('/api' + path, {
    method,
    credentials: 'include',
    headers: { ...(body && { 'Content-Type': 'application/json' }), ...(accessToken && { Authorization: `Bearer ${accessToken}` }) },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (res.status === 401 && retry && !path.startsWith('/auth/')) {
    try { await refresh(); return api(path, { method, body, retry: false }); }
    catch { accessToken = null; onAuthLost(); }
  }
  if (res.status === 204) return null;
  const data = await res.json().catch(() => null);
  if (!res.ok) throw new ApiError(res.status, data);
  return data;
}

// Shortcuts: api.get('/menu'), api.post('/bookings', {...}), api.patch(...), api.delete(...)
['get', 'post', 'patch', 'delete'].forEach((m) => {
  api[m] = (path, body) => api(path, { method: m.toUpperCase(), body });
});
