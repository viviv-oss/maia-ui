// Gallery card for Sandbox (new in maia-ui): three made-up settings to Remix, undo, flip between A and B, lock, and drag
// out onto the page as floating widgets (compact FloatPanels in a PanelLayer).
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { PrimaryButton, PropFields, fieldDefaults, type FieldSpec, type FieldValues, ControlGrid, DragOutGrip, FloatPanel, GlassCard, History, LockToggle, PanelLayer, Param, RemixBar, SectionHeading, WidgetHome, flipSnapshot, usePanels, type Slot, type Snapshots } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
type Look = Record<'zoom' | 'turn' | 'depth', number>;
const START: Look = { zoom: 1, turn: 0, depth: 1 };
const SPEC = { zoom: { label: 'Zoom', min: 0.5, max: 3, step: 0.05, unit: '×' }, turn: { label: 'Turn', min: -180, max: 180, step: 1, unit: '°' }, depth: { label: 'Depth', min: 0, max: 2, step: 0.01, unit: '' } } as const;
type Key = keyof Look;
const KEYS = Object.keys(SPEC) as Key[];

export function SandboxSection() {
  return <><PlaygroundCard /><PanelLayer page="gallery-sandbox" storageKey="maia.gallery.sandbox.v1" cssVars={false}><Sandbox /></PanelLayer></>;
}

// PropFields: a spec of settings as data, drawn with maia-ui's controls (the Playground's inspector is this).
const PROP_SPEC: FieldSpec[] = [
  { kind: 'number', id: 'size', label: 'Size', min: 32, max: 120, step: 2, unit: 'px', default: 64 },
  { kind: 'number', id: 'turn', label: 'Turn', min: 0, max: 1, step: 0.01, default: 0.4, control: 'dial' },
  { kind: 'choice', id: 'look', label: 'Look', options: [{ value: 'hardware', label: 'Hardware' }, { value: 'line', label: 'Line' }], control: 'segmented' },
  { kind: 'bool', id: 'glow', label: 'Glow', default: true },
  { kind: 'color', id: 'accent', label: 'Accent', default: '#7cf3ff' },
];

/** The way into the Playground, with PropFields shown on its own. */
function PlaygroundCard() {
  const [values, setValues] = useState<FieldValues>(() => fieldDefaults(PROP_SPEC));
  return (
    <GlassCard variant="panel" style={{ ...CARD, marginBottom: 'var(--space-5)' }}>
      <SectionHeading title="Playground" meta="build a panel from any component, change its props and the brand's tokens live, preview it at a phone's, a tablet's or any width" />
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap', marginBottom: 16 }}>
        <PrimaryButton size="sm" onClick={() => { location.hash = '#playground'; }}>Open the Playground</PrimaryButton>
        <span style={{ color: 'var(--ink-dim)' }}>Generic, holo, ozo and viviv: the same components, only tokens change. Saved in this browser and in a link.</span>
      </div>
      <SectionHeading title="PropFields" meta="settings as data, drawn with maia-ui's own controls" />
      <div style={{ maxWidth: 360 }}><PropFields fields={PROP_SPEC} values={values} onChange={(id, v) => setValues((x) => ({ ...x, [id]: v }))} /></div>
    </GlassCard>
  );
}

function Sandbox() {
  const [look, setLook] = useState<Look>(START);
  const [locks, setLocks] = useState<Set<Key>>(new Set());
  const [slot, setSlot] = useState<Slot>('A');
  const [slots, setSlots] = useState<Snapshots<Look>>({ A: null, B: null });
  const history = useMemo(() => new History<Look>(), []);
  const [, bump] = useState(0);
  const panel = useRef<HTMLDivElement>(null);
  const panels = usePanels();
  const change = (next: Look) => { history.record(look); setLook(next); bump((n) => n + 1); };
  const remix = () => {
    const next = { ...look };
    for (const k of KEYS) if (!locks.has(k)) { const s = SPEC[k]; next[k] = Math.round((s.min + Math.random() * (s.max - s.min)) / s.step) * s.step; }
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
          {KEYS.map((k) => (panels.isOpen(k)
            ? <WidgetHome key={k} label={SPEC[k].label} onReturn={() => panels.close(k)} />
            : <div key={k} style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
                <DragOutGrip label={SPEC[k].label} within={() => panel.current?.getBoundingClientRect() ?? null} onOut={(at) => panels.open(k, at)} />
                {param(k)}
                <LockToggle label={SPEC[k].label} locked={locks.has(k)} onChange={(on) => setLocks((l) => { const n = new Set(l); if (on) n.add(k); else n.delete(k); return n; })} />
              </div>))}
        </ControlGrid>
      </div>
      {KEYS.map((k, i) => (
        <FloatPanel key={k} id={k} title={SPEC[k].label} defaultRect={{ x: 24 + i * 24, y: 120 + i * 24, w: 196, h: 104 }} min={{ w: 160, h: 84 }} docks={[]} sheet={false} compact>
          <div style={{ padding: '2px 10px 8px' }}>{param(k)}</div>
        </FloatPanel>
      ))}
    </GlassCard>
  );
}
