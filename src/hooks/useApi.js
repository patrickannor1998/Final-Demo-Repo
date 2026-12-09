import { useCallback, useEffect, useRef, useState } from 'react';
import { api } from '../services/api';

// ---------- data hook ----------
export function useApi(path) {
  const [state, setState] = useState({ data: null, error: null, loading: !!path });
  const mounted = useRef(true);
  useEffect(() => { mounted.current = true; return () => { mounted.current = false; }; }, []);
  const load = useCallback(async () => {
    if (!path) return;
    setState((s) => ({ ...s, loading: true, error: null }));
    try {
      const data = await api(path);
      if (mounted.current) setState({ data, error: null, loading: false });
    } catch (e) {
      if (mounted.current) setState({ data: null, error: e.message, loading: false });
    }
  }, [path]);
  useEffect(() => { load(); }, [load]);
  return { ...state, reload: load, setData: (fn) => setState((s) => ({ ...s, data: typeof fn === 'function' ? fn(s.data) : fn })) };
}
