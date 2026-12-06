// Gallery card for MapSpacePad (Map / Space) on maia-ui's own sample points. New in maia-ui (not in merope; its
// controls @ snapshot/flow-engine (df1621e)). The Space view loads lazily, the first time Space is chosen.
import { useMemo, useState, type CSSProperties } from 'react';
import { GlassCard, MapSpacePad, PillButton, SectionHeading, exploreTarget, heardCount, visitHeat, type SpacePoint, type Vec3 } from '../src/index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)', maxWidth: 420 };
const FAMILIES = [
  { id: 'warm', label: 'Warm', x: 0.25, y: 0.35, z: 0.3 },
  { id: 'bright', label: 'Bright', x: 0.7, y: 0.75, z: 0.6 },
  { id: 'driving', label: 'Driving', x: 0.8, y: 0.3, z: 0.85 },
];
const POINTS: SpacePoint[] = [
  ...FAMILIES.map((f) => ({ ...f, w: 0.5 })),
  ...FAMILIES.flatMap((f, i) => [0, 1, 2, 3].map((k) => ({
    id: `${f.id}-${k}`, label: `${f.label} ${k + 1}`, parent: f.id,
    x: Math.min(0.97, f.x + Math.cos(k * 1.7 + i) * 0.09), y: Math.min(0.97, f.y + Math.sin(k * 1.7 + i) * 0.08), z: Math.min(1, Math.max(0, f.z + (k - 1.5) * 0.12)), w: (k + i) / 6,
  }))),
];

export function SpaceSection() {
  const [at, setAt] = useState<Vec3>({ x: 0.3, y: 0.4, z: 0.3 });
  const [log, setLog] = useState<Record<string, number>>({ 'warm-0': 900, 'warm-1': 120 });
  const [trail, setTrail] = useState<Vec3[]>([]);
  const points = useMemo(() => POINTS.map((p) => ({ ...p, heat: p.parent ? visitHeat(log[p.id] ?? 0) : undefined, loved: p.id === 'bright-2' })), [log]);
  const kids = POINTS.filter((p) => p.parent);
  const near = kids.reduce((a, b) => (Math.hypot(b.x - at.x, b.y - at.y, b.z - at.z) < Math.hypot(a.x - at.x, a.y - at.y, a.z - at.z) ? b : a));
  const move = (x: number, y: number, z: number) => { setAt({ x, y, z }); setTrail((t) => [...t.slice(-60), { x, y, z }]); };
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="MapSpacePad" meta="Map (XYPad) and Space (3D, lazy); heat, loved stars, trails, Explore" />
      <MapSpacePad label="Sample map" storageKey="maia:gallery:map-space" x={at.x} y={at.y} z={at.z} display={near.label}
        onChange={move} onCommit={() => setLog((l) => ({ ...l, [near.id]: (l[near.id] ?? 0) + 60 }))} points={points} trail={trail}
        xAxis={['slow', 'fast']} yAxis={['dark', 'bright']} zAxis={['sparse', 'dense']} wAxis={['dry', 'airy']}
        palette={['#8fb3ff', '#c79bff', '#ff9fc9', '#ffd59a']}
        footer={<span style={{ display: 'flex', gap: 8, alignItems: 'center', fontSize: 10, color: 'var(--ink-faint)' }}>
          <PillButton size="sm" onClick={() => { const t = exploreTarget(kids, log, at); if (t) move(t.x, t.y, t.z); }}>Explore</PillButton>
          {heardCount(log, kids.map((k) => k.id))} of {kids.length} heard
        </span>} />
    </GlassCard>
  );
}
