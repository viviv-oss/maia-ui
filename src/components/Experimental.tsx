// maia-ui Experimental: the switch, the badge and the gate for experimental pieces. New in maia-ui, in the style of merope
// src/ui toggles @ snapshot/flow-engine (df1621e); the store is
// theme/experimental.ts. Docs: docs/experimental.md. No sound, no flashing, no pulsing: the "new" cue is a static glow.
import { useEffect, useSyncExternalStore, type ReactNode } from 'react';
import {
  experimentalState, markExperimentalSeen, setExperimental, subscribeExperimental, type ExperimentalItem, type ExperimentalState,
} from '../theme/experimental';
import { Toggle } from './Controls';
import { IconButton } from './Buttons';
import { FlaskIcon } from './Icons';
import { Badge } from './Forms';

/** The Experimental state, live, with its two writes. */
export function useExperimental(): ExperimentalState & { set(on: boolean): void; markSeen(id: string): void } {
  const s = useSyncExternalStore(subscribeExperimental, experimentalState, experimentalState);
  return { ...s, set: setExperimental, markSeen: markExperimentalSeen };
}

/** Marks an experimental piece seen once it is mounted (and `when` is true): its cue clears. */
export function useMarkSeen(id: string | undefined, when = true): void {
  useEffect(() => { if (id && when) markExperimentalSeen(id); }, [id, when]);
}

/** One line for a new item: "New: name · where — note". */
export const experimentalLine = (i: ExperimentalItem) => `New: ${i.name} · ${i.where}${i.note ? ` — ${i.note}` : ''}`;

export const EXPERIMENTAL_DESCRIPTION = 'Shader graph, live feeds and the wilder audio-reactive looks. Off keeps everything as it is.';

export interface ExperimentalToggleProps {
  /** row: a labelled switch with the new items listed under it (settings). icon: a flask button (a header or HUD). */
  variant?: 'row' | 'icon';
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

/** The one Experimental switch. When something new is behind it, a small static glow marks the switch and each new
 *  item gets a one-line note (row) or a line in the title (icon). */
export function ExperimentalToggle({ variant = 'row', size = 'md', className }: ExperimentalToggleProps) {
  const { on, unseen, set } = useExperimental();
  const fresh = unseen.length > 0;
  if (variant === 'icon') {
    const title = [`Experimental: ${on ? 'on' : 'off'}`, ...unseen.map(experimentalLine)].join('\n');
    return (
      <span className={className ? `exp-toggle exp-toggle-icon ${className}` : 'exp-toggle exp-toggle-icon'} data-on={on || undefined} data-new={fresh || undefined}>
        <IconButton size={size} aria-label="Experimental" pressed={on} title={title} onClick={() => set(!on)}>
          <FlaskIcon size={size === 'sm' ? 13 : size === 'lg' ? 18 : 15} />
        </IconButton>
        {fresh ? <span className="exp-glow" aria-hidden="true" /> : null}
        {fresh ? <span className="exp-sr">{unseen.length} new experimental {unseen.length === 1 ? 'piece' : 'pieces'}</span> : null}
      </span>
    );
  }
  return (
    <div className={className ? `exp-toggle exp-toggle-row ${className}` : 'exp-toggle exp-toggle-row'} data-on={on || undefined} data-new={fresh || undefined}>
      <Toggle label="Experimental" description={EXPERIMENTAL_DESCRIPTION} checked={on} onChange={set} />
      {fresh ? <span className="exp-glow" aria-hidden="true" /> : null}
      {fresh ? (
        <ul className="exp-new-list" aria-label="New behind Experimental">
          {unseen.slice(0, 5).map((i) => <li key={i.id}>{experimentalLine(i)}</li>)}
        </ul>
      ) : null}
    </div>
  );
}

/** A small "experimental" badge for anything gated by the switch, plus "new" while the piece is unseen. */
export function ExperimentalBadge({ id, label = 'experimental' }: { id?: string; label?: string }) {
  const { unseen } = useExperimental();
  const item = id ? unseen.find((i) => i.id === id) : undefined;
  return (
    <span className="exp-badges">
      <Badge variant="outline" color="var(--accent-2)" title="Behind the Experimental switch">{label}</Badge>
      {item ? <Badge color="var(--accent-2)" dot title={item.note ?? item.name}>new</Badge> : null}
    </span>
  );
}

/** Renders children only while Experimental is on; `fallback` otherwise. Opening it (on and mounted) marks `id` seen. */
export function Experimental({ id, children, fallback = null }: { id?: string; children: ReactNode; fallback?: ReactNode }) {
  const { on } = useExperimental();
  useMarkSeen(id, on);
  return <>{on ? children : fallback}</>;
}
