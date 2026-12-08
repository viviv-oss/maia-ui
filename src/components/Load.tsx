// New in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// New in maia-ui, 8 Dec 2026, shared by ozo and Starfield.
// - useLoad (from ozo src/ui/bits.tsx, with the interval and window-focus refresh of Starfield's Board): loads data
//   once, again when `deps` change, on `reload()`, and optionally every `every` ms and when the window gets focus.
//   Data stays on screen while it reloads; an answer that arrives after the component left, or after a newer load
//   started, is dropped.
// - useClock (from ozo fm's StationList): the time now, once every `ms`.
import { useCallback, useEffect, useRef, useState } from 'react';

export interface LoadOptions {
  /** Load again every this many ms. Off by default. */
  every?: number;
  /** Load again when the window gets focus. Off by default. */
  onFocus?: boolean;
}

export interface Loaded<T> {
  data: T | null;
  /** The last load's error message, or ''. */
  error: string;
  /** True while a load runs (also on a reload, when data is still shown). */
  loading: boolean;
  reload: () => void;
}

/** The message of whatever a promise threw. Pure. */
export const errorText = (e: unknown): string => String((e as { message?: unknown } | null)?.message ?? e);

export function useLoad<T>(fn: () => Promise<T>, deps: readonly unknown[] = [], { every, onFocus = false }: LoadOptions = {}): Loaded<T> {
  const [data, setData] = useState<T | null>(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [n, setN] = useState(0);
  const latest = useRef(fn);
  latest.current = fn;
  const reload = useCallback(() => setN((x) => x + 1), []);
  useEffect(() => {
    let live = true;
    setLoading(true);
    latest.current()
      .then((d) => { if (live) { setData(d); setError(''); } })
      .catch((e) => { if (live) setError(errorText(e)); })
      .finally(() => { if (live) setLoading(false); });
    return () => { live = false; };
  }, [...deps, n]);
  useEffect(() => {
    if (!every && !onFocus) return;
    const t = every ? setInterval(reload, every) : undefined;
    if (onFocus) window.addEventListener('focus', reload);
    return () => { if (t) clearInterval(t); if (onFocus) window.removeEventListener('focus', reload); };
  }, [every, onFocus, reload]);
  return { data, error, loading, reload };
}

/** The time now (ms), updated every `ms` (default one second). */
export function useClock(ms = 1000): number {
  const [t, setT] = useState(() => Date.now());
  useEffect(() => { const i = setInterval(() => setT(Date.now()), ms); return () => clearInterval(i); }, [ms]);
  return t;
}
