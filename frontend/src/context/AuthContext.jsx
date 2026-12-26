import { createContext, useContext, useEffect, useState, useCallback } from 'react';
import { api, refresh, setAccessToken, setAuthLostHandler } from '@/lib/api';

const Ctx = createContext(null);
export const useAuth = () => useContext(Ctx);

export function AuthProvider({ children }) {
  const [user, setUser] = useState(null);
  const [loading, setLoading] = useState(true);

  const accept = useCallback((data) => { setAccessToken(data.accessToken); setUser(data.user); return data.user; }, []);

  useEffect(() => {
    setAuthLostHandler(() => setUser(null));
    refresh().then(accept).catch(() => {}).finally(() => setLoading(false)); // restore the session on page load
  }, [accept]);

  const value = {
    user, loading, isAdmin: user?.role === 'admin',
    login: async (email, password) => accept(await api.post('/auth/login', { email, password })),
    register: async (name, email, password) => accept(await api.post('/auth/register', { name, email, password })),
    logout: async () => { try { await api.post('/auth/logout'); } finally { setAccessToken(null); setUser(null); } },
    reloadUser: async () => { const r = await api.get('/auth/me'); setUser(r.user); },
  };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
