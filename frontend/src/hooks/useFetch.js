import { useEffect, useState, useCallback } from 'react';
import { api } from '@/lib/api';

/** const { data, error, loading, reload } = useFetch('/menu')  (pass null to skip) */
export function useFetch(path) {
  const [state, set] = useState({ data: null, error: null, loading: !!path });
  const load = useCallback(() => {
    if (!path) return;
    set((s) => ({ ...s, loading: true }));
    api.get(path)
      .then((data) => set({ data, error: null, loading: false }))
      .catch((error) => set({ data: null, error, loading: false }));
  }, [path]);
  useEffect(load, [load]);
  return { ...state, reload: load };
}
