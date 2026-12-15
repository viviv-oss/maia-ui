// Gallery card for Sandbox (new in maia-ui): three made-up settings to Remix, undo, flip between A and B, lock, and drag
// out onto the page as floating widgets.
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { ControlGrid, DragOutGrip, FloatWidget, GlassCard, History, LockToggle, Param, RemixBar, SectionHeading, WidgetHome, flipSnapshot, type Slot, type Snapshots } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
type Look = Record<'zoom' | 'turn' | 'depth', number>;
const START: Look = { zoom: 1, turn: 0, depth: 1 };
const SPEC = { zoom: { label: 'Zoom', min: 0.5, max: 3, step: 0.05, unit: '×' }, turn: { label: 'Turn', min: -180, max: 180, step: 1, unit: '°' }, depth: { label: 'Depth', min: 0, max: 2, step: 0.01, unit: '' } } as const;
type Key = keyof Look;

export function SandboxSection() {
  const [look, setLook] = useState<Look>(START);
  const [locks, setLocks] = useState<Set<Key>>(new Set());
  const [slot, setSlot] = useState<Slot>('A');
  const [slots, setSlots] = useState<Snapshots<Look>>({ A: null, B: null });
  const [out, setOut] = useState<Partial<Record<Key, { x: number; y: number }>>>({});
  const history = useMemo(() => new History<Look>(), []);
  const [, bump] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const change = (next: Look) => { history.record(look); setLook(next); bump((n) => n + 1); };
  const remix = () => {
    const next = { ...look };
    for (const k of Object.keys(SPEC) as Key[]) if (!locks.has(k)) { const s = SPEC[k]; next[k] = Math.round((s.min + Math.random() * (s.max - s.min)) / s.step) * s.step; }
    history.cut(); change(next);
  };
  const param = (k: Key) => { const s = SPEC[k]; return <Param label={s.label} value={look[k]} min={s.min} max={s.max} step={s.step} unit={s.unit} defaultValue={START[k]} onChange={(v) => change({ ...look, [k]: v })} variant="dial" look="hardware" layout="beside" />; };
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Sandbox" meta="Remix keeps locked settings; Undo takes a whole drag back; A and B are two versions; drag a grip out to float a control" />
      <RemixBar captions onRemix={remix} canUndo={history.canUndo} canRedo={history.canRedo}
        onUndo={() => { const v = history.undo(look); if (v) setLook(v); bump((n) => n + 1); }}
        onRedo={() => { const v = history.redo(look); if (v) setLook(v); bump((n) => n + 1); }}
        slot={slot} onSlot={(to) => { const r = flipSnapshot(slots, look, slot, to); setSlots(r.slots); setSlot(to); setLook(r.show); }}
        onReset={() => change(START)} />
      <div ref={panel}>
        <ControlGrid columns={3}>
          {(Object.keys(SPEC) as Key[]).map((k) => (out[k]
            ? <WidgetHome key={k} label={SPEC[k].label} onReturn={() => setOut(({ [k]: _, ...rest }) => rest)} />
            : <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <DragOutGrip label={SPEC[k].label} within={() => panel.current?.getBoundingClientRect() ?? null} onOut={(at) => setOut((o) => ({ ...o, [k]: at }))} />
                {param(k)}
                <LockToggle label={SPEC[k].label} locked={locks.has(k)} onChange={(on) => setLocks((l) => { const n = new Set(l); on ? n.add(k) : n.delete(k); return n; })} />
              </div>))}
        </ControlGrid>
      </div>
      {(Object.keys(out) as Key[]).map((k) => (
        <FloatWidget key={k} label={SPEC[k].label} at={out[k]!} onMove={(at) => setOut((o) => ({ ...o, [k]: at }))} onReturn={() => setOut(({ [k]: _, ...rest }) => rest)}
          avoid={() => (Object.keys(out) as Key[]).filter((j) => j !== k).map((j) => ({ x: out[j]!.x, y: out[j]!.y, w: 200, h: 90 }))}>
          {param(k)}
        </FloatWidget>
      ))}
    </GlassCard>
  );
}
