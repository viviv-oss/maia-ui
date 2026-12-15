// SyncStatus is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// SyncStatus is new in maia-ui (15 Dec 2026).
// A freshness dot that opens into "Synced 3m ago · auto every 30s · Refresh", in the holo dock look: a small pill holding a
// glowing dot, the words tucked away beside it. Hover, keyboard focus or `expanded` eases the words open and gives the pill
// a faint fill and a hairline edge. The tone says how fresh the data is: syncing (the holo spectrum, pulsing), failed or
// never synced (bad), older than `staleMs` (warn), otherwise good.
// With an `action` it is a button ("Refresh: Synced 3m ago"), disabled and aria-busy while syncing; without one it is a
// status only. It is deliberately not a live region, so a screen reader never hears "13s ago, 14s ago…".
// It re-renders every second for the first minute, every 15 s up to an hour, then every minute. Under reduced motion,
// Calm or Performance mode: no pulse and no transitions (sync-status.css).
import { useEffect, useState, type CSSProperties } from 'react';

export type SyncTone = 'busy' | 'bad' | 'warn' | 'good';

/** Data older than this (ms) reads as stale. Five minutes. */
export const SYNC_STALE_MS = 300_000;

/** How long ago `t` was, at `now`: "just now" under 5 s, then "12s ago", "3m ago", "7h ago", "2d ago". */
export function syncAgo(t: number, now: number = Date.now()): string {
  const s = Math.max(0, Math.round((now - t) / 1000));
  if (s < 5) return 'just now';
  if (s < 60) return `${s}s ago`;
  if (s < 3600) return `${Math.floor(s / 60)}m ago`;
  if (s < 86400) return `${Math.floor(s / 3600)}h ago`;
  return `${Math.floor(s / 86400)}d ago`;
}

export interface SyncState {
  /** When it last synced (ms since the epoch), or null for never. */
  at: number | null;
  loading?: boolean;
  error?: boolean;
  /** Older than this reads as stale. Default SYNC_STALE_MS (5 minutes). */
  staleMs?: number;
}

/** The tone: syncing -> busy; failed or never synced -> bad; older than staleMs -> warn; otherwise good. */
export function syncTone({ at, loading, error, staleMs = SYNC_STALE_MS }: SyncState, now: number = Date.now()): SyncTone {
  if (loading) return 'busy';
  if (error || !at) return 'bad';
  return now - at > staleMs ? 'warn' : 'good';
}

/** What it says: "Syncing…", "Sync failed · last 2h ago", "Sync failed", "Synced 3m ago" or "Not synced yet". */
export function syncWhat({ at, loading, error }: SyncState, now: number = Date.now()): string {
  if (loading) return 'Syncing…';
  if (error) return at ? `Sync failed · last ${syncAgo(at, now)}` : 'Sync failed';
  return at ? `Synced ${syncAgo(at, now)}` : 'Not synced yet';
}

/** The full line before the action: what it says, then " · auto every 30s" when it syncs on its own (not while syncing). */
export function syncWords(state: SyncState & { auto?: string }, now: number = Date.now()): string {
  const what = syncWhat(state, now);
  return state.auto && !state.loading ? `${what} · auto ${state.auto}` : what;
}

/** How soon to re-render for data `age` ms old: every 1 s for the first minute, every 15 s up to an hour, then every 60 s. */
export function syncTickMs(age: number): number {
  return age < 60_000 ? 1000 : age < 3_600_000 ? 15_000 : 60_000;
}

export interface SyncStatusProps {
  /** When it last synced (ms since the epoch), or null for never. */
  at: number | null;
  /** Syncing now: the dot pulses in the holo spectrum, the button is disabled and aria-busy. */
  loading?: boolean;
  /** The last sync failed. */
  error?: boolean;
  /** Older than this reads as stale. Default 300000 (5 minutes). */
  staleMs?: number;
  /** How it syncs on its own, said after the time: "every 30s" gives " · auto every 30s". */
  auto?: string;
  /** The button's word ("Refresh"). Set, it is a button that calls onSync; unset, a status only. */
  action?: string;
  onSync?: () => void;
  /** Always open (the words showing), not only on hover or focus. */
  expanded?: boolean;
  className?: string;
  style?: CSSProperties;
}

export function SyncStatus({ at, loading = false, error = false, staleMs = SYNC_STALE_MS, auto, action, onSync, expanded = false, className, style }: SyncStatusProps) {
  const [now, setNow] = useState(() => Date.now());
  // Tick while there is a time to count from; each render schedules the next one, so the gap widens as the data ages.
  useEffect(() => {
    if (!at) return;
    const id = setTimeout(() => setNow(Date.now()), syncTickMs(Date.now() - at));
    return () => clearTimeout(id);
  }, [at, now]);

  const state = { at, loading, error, staleMs, auto };
  const tone = syncTone(state, now);
  const what = syncWhat(state, now);
  const words = syncWords(state, now);
  const cls = ['sync-status', className].filter(Boolean).join(' ');
  const inner = (
    <>
      <i className="sync-status-dot" aria-hidden="true" />
      <span className="sync-status-words">
        <span>{words}</span>
        {action && !loading ? <b>{action}</b> : null}
      </span>
    </>
  );

  if (action) {
    return (
      <button type="button" className={cls} style={style} data-tone={tone} data-open={expanded || undefined} title={words}
        disabled={loading} aria-busy={loading || undefined} aria-label={`${action}: ${what}`} onClick={onSync}>
        {inner}
      </button>
    );
  }
  return (
    <span className={cls} style={style} data-tone={tone} data-open={expanded || undefined} title={words}>
      {inner}
    </span>
  );
}
