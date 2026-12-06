// OfflineBadge: "Works offline" only when it is true. New in maia-ui, in the style of merope's status pill @
// snapshot/flow-engine (df1621e). Driven by the real check in src/offline.ts: a service worker controls the page and
// every asset it needs answers from the cache. Shows "Saving for offline… n/m" while caching, and nothing at all when
// there is no service worker. The explainer shows on hover, on keyboard focus and on tap.
import { useEffect, useId, useState, type ReactNode } from 'react';
import { watchOffline, type OfflineOptions, type OfflineState } from '../offline';

/** The live offline state (starts 'none'; checks only in the browser). */
export function useOfflineState(o: OfflineOptions = {}): OfflineState {
  const [s, setS] = useState<OfflineState>({ kind: 'none' });
  const { assets } = o;
  useEffect(() => watchOffline(setS, { assets }), [assets]);
  return s;
}

export interface OfflineBadgeProps extends OfflineOptions {
  /** One line on what it means, shown on hover, focus or tap. */
  explainer?: ReactNode;
  /** Show the saving progress (default true); false shows only the finished state. */
  showSaving?: boolean;
  /** For tests and galleries: a fixed state instead of the live check. */
  state?: OfflineState;
  className?: string;
}

export function OfflineBadge({ explainer, showSaving = true, state, className, assets }: OfflineBadgeProps) {
  const live = useOfflineState({ assets });
  const s = state ?? live;
  const [open, setOpen] = useState(false);
  const id = useId();
  if (s.kind === 'none' || (s.kind === 'saving' && !showSaving)) return null;
  const text = s.kind === 'ready' ? 'Works offline' : `Saving for offline… ${s.cached}/${s.total}`;
  const cls = ['offline-badge', s.kind === 'ready' ? 'is-ready' : 'is-saving', open && 'is-open', className].filter(Boolean).join(' ');
  return (
    <span className={cls} onPointerEnter={(e) => e.pointerType === 'mouse' && setOpen(true)} onPointerLeave={(e) => e.pointerType === 'mouse' && setOpen(false)}>
      <button type="button" className="offline-badge-pill" aria-describedby={explainer ? id : undefined} aria-expanded={explainer ? open : undefined}
        onClick={() => setOpen((v) => !v)} onBlur={() => setOpen(false)} onKeyDown={(e) => { if (e.key === 'Escape') setOpen(false); }}>
        <span className="offline-badge-dot" aria-hidden="true" />
        <span aria-live="polite">{text}</span>
      </button>
      {explainer ? <span id={id} role="tooltip" className="offline-badge-note" data-shown={open || undefined}>{explainer}</span> : null}
    </span>
  );
}
