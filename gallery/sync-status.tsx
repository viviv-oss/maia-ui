// SyncStatus is new in maia-ui (15 Dec 2026). Gallery card: pick a state, open it for good, add or drop the action and
// the auto line. With the action on, pressing it syncs for a moment and lands fresh.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, Segmented, Toggle } from '../src/index';
import { SyncStatus } from '../src/components/SyncStatus';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
type State = 'fresh' | 'stale' | 'never' | 'failed' | 'syncing';
const STATES: readonly { value: State; label: string }[] = [
  { value: 'fresh', label: 'Fresh' }, { value: 'stale', label: 'Stale' }, { value: 'never', label: 'Never' },
  { value: 'failed', label: 'Failed' }, { value: 'syncing', label: 'Syncing' },
];
/** A time for each state, relative to when it was picked. */
const atFor = (s: State) => (s === 'never' ? null : s === 'stale' ? Date.now() - 12 * 60_000 : s === 'failed' ? Date.now() - 2 * 3_600_000 : Date.now() - 20_000);

export function SyncStatusSection() {
  const [state, setState] = useState<State>('fresh');
  const [at, setAt] = useState<number | null>(() => atFor('fresh'));
  const [expanded, setExpanded] = useState(false), [withAction, setWithAction] = useState(true), [withAuto, setWithAuto] = useState(true);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const pick = (s: State) => { clearTimeout(timer.current); setState(s); setAt(atFor(s)); };
  const sync = () => {
    setState('syncing');
    timer.current = setTimeout(() => { setAt(Date.now()); setState('fresh'); }, 1200);
  };
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="SyncStatus" meta="a freshness dot that opens into when it last synced, and a refresh" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <Segmented label="State" value={state} options={STATES} onChange={pick} />
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, minHeight: 56, padding: '8px 0' }}>
        <SyncStatus at={at} loading={state === 'syncing'} error={state === 'failed'} expanded={expanded}
          auto={withAuto ? 'every 30s' : undefined} action={withAction ? 'Refresh' : undefined} onSync={sync} />
      </div>
      <div style={{ display: 'grid', gap: 8, marginTop: 12 }}>
        <Toggle label="Expanded" description="Always open, not only on hover or focus." checked={expanded} onChange={setExpanded} />
        <Toggle label="Refresh action" description="A button that syncs; off, a status only." checked={withAction} onChange={setWithAction} />
        <Toggle label="Auto line" description="Adds “auto every 30s” after the time." checked={withAuto} onChange={setWithAuto} />
      </div>
    </GlassCard>
  );
}
