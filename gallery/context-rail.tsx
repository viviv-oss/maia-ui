// Gallery card for ContextRail (new in maia-ui): a floating stack of tab rows that grows as you dive.
import { useState, type CSSProperties } from 'react';
import { ContextRail, GlassCard, SectionHeading, railDigit, type ContextRailItem, type ContextRailLevel } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const dot = (c: string) => <svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><circle cx="7" cy="7" r="4.5" fill="none" stroke={c} strokeWidth="1.5" /></svg>;
const PLACES: ContextRailItem[] = [
  { id: 'center', label: 'Command Center', icon: dot('currentColor') },
  { id: 'agents', label: 'Agents', icon: dot('currentColor'), badge: 3 },
  { id: 'sites', label: 'Sites', icon: dot('currentColor') },
  { id: 'streams', label: 'Streams', icon: dot('currentColor') },
];
const TABS: Record<string, ContextRailItem[]> = {
  agents: [{ id: 'live', label: 'Live' }, { id: 'jobs', label: 'Jobs' }, { id: 'models', label: 'Local Models', disabled: true, hint: 'Coming' }],
  sites: [{ id: 'deploys', label: 'Deploys' }, { id: 'cloudflare', label: 'Cloudflare' }, { id: 'gate', label: 'Gate', disabled: true, hint: 'Coming' }],
};
const VIEWS: Record<string, ContextRailItem[]> = {
  cloudflare: [{ id: 'pages', label: 'Pages' }, { id: 'analytics', label: 'Analytics' }, { id: 'dns', label: 'DNS' }],
};

export function ContextRailSection() {
  const [path, setPath] = useState<string[]>(['sites', 'cloudflare']);
  const levels: ContextRailLevel[] = [{ label: 'Places', items: PLACES, activeId: path[0] }];
  if (TABS[path[0]]) levels.push({ label: PLACES.find((p) => p.id === path[0])!.label, items: TABS[path[0]], activeId: path[1] });
  if (path[1] && VIEWS[path[1]]) levels.push({ label: path[1], items: VIEWS[path[1]], activeId: path[2] });
  const select = (li: number, id: string) => setPath([...path.slice(0, li), id]);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Context rail" meta="ContextRail" />
      <p style={{ fontSize: 12, color: 'var(--ink-dim)', margin: '0 0 12px' }}>
        One row per level, growing downwards as you dive; rows above the last two fold to the path (hover or focus one to open it). Arrows, Home and End move inside a row,
        Escape goes up a level, and the first row takes Cmd+1 to 9 (click here first). A dimmed tab is not built yet.
      </p>
      <div tabIndex={-1} onKeyDown={(e) => { const it = (e.metaKey || e.ctrlKey) ? railDigit(e.key, PLACES) : null; if (it) { e.preventDefault(); setPath([it.id]); } }} style={{ minHeight: 190, outline: 'none' }}>
        <ContextRail label="Gallery places and views" levels={levels} onSelect={select} onUp={() => setPath((p) => p.slice(0, -1))} />
        <p style={{ fontSize: 12, color: 'var(--ink-faint)', textAlign: 'center' }}>Path: {path.join(' › ') || 'none'}</p>
      </div>
    </GlassCard>
  );
}
