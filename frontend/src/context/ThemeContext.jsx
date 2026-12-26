import { createContext, useContext, useEffect, useState, useCallback } from 'react';

const Ctx = createContext({ theme: 'light', toggle: () => {} });
export const useTheme = () => useContext(Ctx);

const systemTheme = () => (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

export function ThemeProvider({ children }) {
  const [saved, setSaved] = useState(() => { try { return localStorage.getItem('kona-theme'); } catch { return null; } });
  const [system, setSystem] = useState(systemTheme);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-color-scheme: dark)');
    const on = () => setSystem(mq.matches ? 'dark' : 'light');
    mq.addEventListener('change', on);
    return () => mq.removeEventListener('change', on);
  }, []);

  const theme = saved || system;
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  const toggle = useCallback(() => {
    const next = theme === 'dark' ? 'light' : 'dark';
    setSaved(next);
    try { localStorage.setItem('kona-theme', next); } catch { /* storage unavailable */ }
  }, [theme]);

  return <Ctx.Provider value={{ theme, toggle }}>{children}</Ctx.Provider>;
}
