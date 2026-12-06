// Offline readiness and "nothing uploaded", measured, never claimed. New in maia-ui, in the style of merope @
// snapshot/flow-engine (df1621e). No UI here: OfflineBadge (components/Offline.tsx) and AudioStatsReadout read it.
//
// Ready offline means both: a service worker controls this page, and every asset the page needs answers from the
// Cache Storage (caches.match). The asset list is the app's (its service worker's precache list, given as URLs or a
// loader), or by default every same-origin file this page actually loaded (Resource Timing) plus the page itself.
// Without a controlling service worker the state is 'none' and nothing should be shown.

export type OfflineState =
  | { kind: 'none' }
  | { kind: 'saving'; cached: number; total: number }
  | { kind: 'ready'; total: number };

export interface OfflineOptions {
  /** The URLs that must be cached (e.g. the service worker's precache list), or a loader for them. */
  assets?: readonly string[] | (() => Promise<readonly string[]>);
}

/** Pure: the state from what was found. */
export function offlineState(controlled: boolean, cached: number, total: number): OfflineState {
  if (!controlled || total <= 0) return { kind: 'none' };
  return cached >= total ? { kind: 'ready', total } : { kind: 'saving', cached, total };
}

/** The default asset list: the page and every same-origin file it loaded (no query-less duplicates, no API calls). */
export function pageAssets(entries: readonly { name: string; initiatorType?: string }[], origin: string, page: string): string[] {
  const out = new Set<string>([page.split('#')[0]]);
  for (const e of entries) {
    let u: URL;
    try { u = new URL(e.name); } catch { continue; }
    if (u.origin !== origin) continue;
    if (e.initiatorType === 'fetch' || e.initiatorType === 'xmlhttprequest' || e.initiatorType === 'beacon') continue;
    u.hash = '';
    out.add(u.href);
  }
  return [...out];
}

/** Check once: controlled by a service worker, and how many of the assets are in the cache. */
export async function checkOffline(o: OfflineOptions = {}): Promise<OfflineState> {
  if (typeof navigator === 'undefined' || !navigator.serviceWorker?.controller || typeof caches === 'undefined') return { kind: 'none' };
  const list = typeof o.assets === 'function' ? await o.assets()
    : o.assets ?? pageAssets(performance.getEntriesByType('resource') as PerformanceResourceTiming[], location.origin, location.href);
  let cached = 0;
  await Promise.all(list.map(async (u) => { try { if (await caches.match(u, { ignoreVary: true })) cached++; } catch { /* not cached */ } }));
  return offlineState(true, cached, list.length);
}

/** Watch it: re-checks every `everyMs` while saving (and on a new controller), stops once ready or while hidden. */
export function watchOffline(on: (s: OfflineState) => void, o: OfflineOptions & { everyMs?: number } = {}): () => void {
  let alive = true, t = 0, last = '';
  const run = async () => {
    if (!alive) return;
    if (typeof document !== 'undefined' && document.hidden) { t = window.setTimeout(run, o.everyMs ?? 2000); return; }
    const s = await checkOffline(o).catch((): OfflineState => ({ kind: 'none' }));
    const k = JSON.stringify(s);
    if (k !== last) { last = k; on(s); }
    if (alive && s.kind !== 'ready') t = window.setTimeout(run, s.kind === 'none' ? (o.everyMs ?? 2000) * 3 : (o.everyMs ?? 2000));
  };
  const sw = typeof navigator !== 'undefined' ? navigator.serviceWorker : undefined;
  const onCtl = () => { clearTimeout(t); void run(); };
  sw?.addEventListener?.('controllerchange', onCtl);
  void run();
  return () => { alive = false; clearTimeout(t); sw?.removeEventListener?.('controllerchange', onCtl); };
}

// ---------- requests with a body (uploads) ----------

const G = globalThis as { __maiaUploads?: { count: number; since: number } };

/** Whether a request sends a body. */
export function sendsBody(method: string | undefined, body: unknown): boolean {
  const m = (method ?? 'GET').toUpperCase();
  return m !== 'GET' && m !== 'HEAD' && body != null;
}

/** Count every request that sends a body (fetch, XHR, sendBeacon) from now on. Install as early as the page can;
 * idempotent. Returns the counter. Only counts; never blocks or changes a request. */
export function installUploadCounter(): { count: number; since: number } {
  if (G.__maiaUploads) return G.__maiaUploads;
  const c = (G.__maiaUploads = { count: 0, since: typeof performance !== 'undefined' ? performance.now() : 0 });
  if (typeof window === 'undefined') return c;
  const f = window.fetch;
  if (typeof f === 'function') {
    window.fetch = function (this: unknown, input: RequestInfo | URL, init?: RequestInit) {
      const req = typeof Request !== 'undefined' && input instanceof Request ? input : null;
      if (sendsBody(init?.method ?? req?.method, init?.body ?? (req && req.body))) c.count++;
      return f.call(this, input, init);
    } as typeof fetch;
  }
  const X = window.XMLHttpRequest?.prototype;
  if (X) {
    const open = X.open, send = X.send;
    X.open = function (this: XMLHttpRequest & { __m?: string }, method: string, ...rest: unknown[]) { this.__m = method; return (open as (...a: unknown[]) => void).call(this, method, ...rest); } as typeof X.open;
    X.send = function (this: XMLHttpRequest & { __m?: string }, body?: Document | XMLHttpRequestBodyInit | null) { if (sendsBody(this.__m, body)) c.count++; return send.call(this, body); };
  }
  const nav = navigator as Navigator & { sendBeacon?: (u: string | URL, d?: BodyInit | null) => boolean };
  if (typeof nav.sendBeacon === 'function') {
    const b = nav.sendBeacon.bind(nav);
    nav.sendBeacon = (u, d) => { if (d != null) c.count++; return b(u, d); };
  }
  return c;
}
/** Requests with a body since the counter was installed (null when it isn't). */
export const uploadsSoFar = (): number | null => G.__maiaUploads?.count ?? null;
