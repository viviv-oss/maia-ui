// maia-ui gallery: the pieces built here after Merope (forms, overlays, size scale, Param). New in maia-ui; styles from
// merope @ snapshot/flow-engine (df1621e). Each demo is its own library card (15 Dec 2026: the one Kit card was split,
// it ran about 6,900 px tall); main.tsx lists them in SECTIONS (in the old order) and library.ts files them (SPLIT_CARDS keeps old links).
import { useCallback, useState, type CSSProperties } from 'react';
import { ShareLink, Toggle } from '../src/index';
import { OrbitField, OrbitTray, type OrbitFieldDrop, type OrbitFieldFlash, type OrbitFieldWell } from '../src/index';
import {
  DiffView, TiltCard, HoldPad, PadGrid, EffectsProvider, EffectsToggle, XYPad, Knob, PickList, ScrollArea, diffRows,
  type EffectsLevel,
} from '../src/index';
import {
  Badge, Checkbox, Combobox, ConfirmDialog, Dialog, Dropdown, Dropzone, EmptyState, GlassCard, IconButton,
  PillButton, PlusIcon, PrimaryButton, Progress, ProgressRing, RadioGroup, RangeSlider, SectionHeading, Select,
  Slider, StarIcon, Stepper, TabPanel, Table, Tabs, TextButton, ToastStack, Tooltip, useToasts,
} from '../src/index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 };

export function ButtonScaleSection() {
  const [star, setStar] = useState(false);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Button scale" meta="sm · md · lg, one baseline" />
      {(['sm', 'md', 'lg'] as const).map((size) => (
        <div key={size} style={{ ...ROW, marginTop: 12 }}>
          <PrimaryButton size={size}>Primary</PrimaryButton>
          <PillButton size={size}>Pill</PillButton>
          <PillButton size={size} pressed>Pressed</PillButton>
          <PillButton size={size} danger>Danger</PillButton>
          <IconButton size={size} aria-label="Add"><PlusIcon size={14} /></IconButton>
          <IconButton size={size} aria-label="Favourite" pressed={star} onClick={() => setStar(!star)}><StarIcon size={14} filled={star} /></IconButton>
          <TextButton size={size}>Text</TextButton>
        </div>
      ))}
    </GlassCard>
  );
}

export function FormsSection() {
  const [tab, setTab] = useState<'list' | 'grid' | 'wave'>('list');
  const [on, setOn] = useState(true);
  const [feel, setFeel] = useState<'straight' | 'swing'>('straight');
  const [bpm, setBpm] = useState<[number, number]>([90, 128]);
  const [seed, setSeed] = useState(37);
  const [lvl, setLvl] = useState(0.8);
  const [key, setKey] = useState('c');
  const [sound, setSound] = useState('');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Forms" meta="new" />
      <Tabs id="g-view" label="View" value={tab} onChange={setTab}
        tabs={[{ value: 'list', label: 'List', meta: 120 }, { value: 'grid', label: 'Grid' }, { value: 'wave', label: 'Waves' }]} />
      <TabPanel id="g-view" value={tab}><p style={{ color: 'var(--ink-dim)', fontSize: 12 }}>Panel for {tab}. Arrows move between tabs.</p></TabPanel>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(240px, 1fr))', gap: 'var(--group-gap)', marginTop: 'var(--panel-gap)' }}>
        <div>
          <Checkbox label="Follow what I play" description="Key follows the notes" checked={on} onChange={setOn} />
          <Checkbox label="Some of them" checked={false} indeterminate onChange={() => {}} />
          <RadioGroup label="Feel" value={feel} onChange={setFeel} options={[{ value: 'straight', label: 'Straight' }, { value: 'swing', label: 'Swing' }]} />
        </div>
        <div>
          <RangeSlider label="BPM" min={60} max={180} value={bpm} onChange={setBpm} defaultValue={[90, 128]} format={(n) => `${n}`} />
          <Slider label="Level" value={lvl} min={0} max={1.2} step={0.01} defaultValue={0.8} display={`${Math.round(lvl * 100)}%`} onChange={setLvl} />
          <Stepper label="Seed" value={seed} min={0} max={999} onChange={setSeed} />
        </div>
        <div>
          <Select label="Key" layout="stack" value={key} onChange={setKey} options={[{ value: 'c', label: 'C' }, { value: 'd', label: 'D' }, { value: 'e', label: 'E' }]} />
          <Combobox label="Sound" placeholder="Find a sound" value={sound} onChange={setSound}
            options={['Kick 01', 'Kick 02', 'Snare tight', 'Hat open', 'Pad warm', 'Bass sub'].map((s) => ({ value: s, label: s, hint: 'wav' }))} />
          <div style={{ ...ROW, marginTop: 12 }}>
            <Slider label="Pad" orientation="vertical" value={lvl} min={0} max={1.2} step={0.01} display={`${Math.round(lvl * 100)}`} onChange={setLvl} />
          </div>
        </div>
      </div>
    </GlassCard>
  );
}

export function StatusOverlaysSection() {
  const { toasts, push, dismiss } = useToasts();
  const [ask, setAsk] = useState(false);
  const [info, setInfo] = useState(false);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Status and overlays" meta="new" />
      <div style={ROW}>
        <Badge>Script</Badge><Badge tone="ours" dot>Yours</Badge><Badge tone="info">Local AI</Badge><Badge tone="warn">Paid</Badge><Badge tone="error">Failed</Badge><Badge variant="outline">Outline</Badge><Badge variant="outline" color="#c9a6ff">Own colour</Badge>
        <ProgressRing label="Rendering" value={0.6} /><ProgressRing label="Waiting" />
      </div>
      <Progress label="Render" value={0.42} display="3 of 8" />
      <Progress label="Scanning" />
      <Progress label="Stems (tone ours)" value={0.7} tone="ours" />
      <Progress label="Uploading (tone info)" tone="info" />
      <Progress label="No glow" value={0.55} glow={false} />
      <div style={{ ...ROW, marginTop: 'var(--form-gap)' }}>
        <ProgressRing label="Ring" value={0.35} size={28} /><ProgressRing label="Ring ours" tone="ours" size={28} /><ProgressRing label="Ring warn" tone="warn" value={0.8} size={28} />
      </div>
      <div style={{ ...ROW, marginTop: 12 }}>
        <Dropdown label="Actions" items={[
          { heading: 'Status' },
          { id: 'idea', label: 'Idea', checked: true, onSelect: () => push({ text: 'Idea' }) },
          { id: 'mix', label: 'Mixing', checked: false, onSelect: () => push({ text: 'Mixing' }) },
          { separator: true },
          { id: 'ban', label: 'Ban', danger: true, hint: '⌫', onSelect: () => push({ text: 'Banned', tone: 'error' }) },
        ]} />
        <Tooltip content="Asks first, then runs"><PillButton>Hover me</PillButton></Tooltip>
        <PillButton onClick={() => setAsk(true)}>Confirm…</PillButton>
        <PillButton onClick={() => setInfo(true)}>Dialog…</PillButton>
        <PillButton onClick={() => push({ text: 'Saved', tone: 'ours', action: { label: 'Undo', onClick: () => {} } })}>Toast</PillButton>
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 14, marginTop: 14 }}>
        <EmptyState title="No songs yet" action={<PrimaryButton size="sm">Make one</PrimaryButton>}>Start one from a template.</EmptyState>
        <Dropzone label="Drop audio here" hint="or press to pick" accept="audio/*" multiple onFiles={(f) => push({ text: `${f.length} file(s)` })} />
      </div>
      <div style={{ marginTop: 14 }}>
        <Table label="Sounds" rowKey={(r) => r.name} rows={[{ name: 'Kick 01', key: 'C', bpm: 120 }, { name: 'Pad warm', key: 'F#m', bpm: 90 }]}
          columns={[{ key: 'name', label: 'Name', truncate: true }, { key: 'key', label: 'Key' }, { key: 'bpm', label: 'BPM', numeric: true, align: 'end' }]} />
      </div>
      <ConfirmDialog open={ask} title="Ban “wet”?" body="It disappears from every item. Undo puts it back." danger confirmLabel="Ban"
        onConfirm={() => { setAsk(false); push({ text: 'Banned wet' }); }} onCancel={() => setAsk(false)} />
      <Dialog open={info} title="About" onClose={() => setInfo(false)} closeButton actions={<PrimaryButton onClick={() => setInfo(false)}>Done</PrimaryButton>}>
        Focus stays inside; Escape closes; focus goes back to the button.
      </Dialog>
      <ToastStack toasts={toasts} onDismiss={dismiss} />
    </GlassCard>
  );
}

export function EffectsSection() {
  const [pt, setPt] = useState({ x: 0.35, y: 0.6 });
  const [v, setV] = useState(0.45);
  const [k, setK] = useState(0.6);
  const col = (level: EffectsLevel) => (
    <EffectsProvider engine={null} level={level}>
      <div style={{ minWidth: 0 }}>
        <div className="pane-group-title">{level}</div>
        <XYPad label={`Place (${level})`} x={pt.x} y={pt.y} display={`${Math.round(pt.x * 100)} · ${Math.round(pt.y * 100)}`} onChange={(x, y) => setPt({ x, y })} />
        <Slider label="Level" value={v} min={0} max={1} step={0.01} defaultValue={0.45} display={`${Math.round(v * 100)}%`} onChange={setV} />
        <div style={{ ...ROW, marginTop: 'var(--form-gap)' }}>
          <Knob label="Space" value={k} min={0} max={1} step={0.01} display={`${Math.round(k * 100)}%`} onChange={setK} />
          <ProgressRing label="Busy" size={28} /><ProgressRing label="Ring" value={v} size={28} tone="ours" />
        </div>
        <Progress label="Render" value={v} tone="ours" />
        <Progress label="Scanning" />
      </div>
    </EffectsProvider>
  );
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Effects" meta="engine layers: off, subtle, full" />
      <div style={{ ...ROW, marginBottom: 'var(--form-gap)' }}><EffectsToggle label="Effects everywhere" /></div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 190px), 1fr))', gap: 'var(--group-gap)' }}>
        {col('off')}{col('subtle')}{col('full')}
      </div>
      <p style={{ color: 'var(--ink-faint)', fontSize: 11, marginTop: 'var(--form-gap)' }}>
        This gallery registers maia-ui's small 2D engine; apps can register a Holo or Iris adapter instead. Each column pins its level; the toggle sets the rest of the page. Reduce Motion turns them all off.
      </p>
    </GlassCard>
  );
}

export function ScrollAreaSection() {
  const looks = Array.from({ length: 40 }, (_, i) => ({ id: `l${i}`, label: ['Aurora', 'Bloom', 'Cinder', 'Drift', 'Ember', 'Fathom', 'Glass', 'Halo'][i % 8] + ` ${Math.floor(i / 8) + 1}`, icon: i % 5 === 0 ? '★' : undefined, meta: i % 7 === 0 ? 'new' : undefined }));
  const [pick, setPick] = useState('l3');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ScrollArea and PickList" meta="drawn scrollbar, both directions" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 'var(--group-gap)' }}>
        <ScrollArea label="Looks" maxHeight={260} focusable={false}>
          <PickList label="Looks" items={looks} value={pick} onPick={setPick} />
        </ScrollArea>
        <ScrollArea label="Wide table" direction="both" maxHeight={260}>
          <div style={{ width: 900, display: 'grid', gridTemplateColumns: 'repeat(9, 1fr)', gap: 8 }}>
            {Array.from({ length: 90 }, (_, i) => <span key={i} style={{ padding: 10, border: '1px solid var(--hairline-soft)', borderRadius: 8, fontSize: 11, color: 'var(--ink-dim)' }}>cell {i + 1}</span>)}
          </div>
        </ScrollArea>
      </div>
    </GlassCard>
  );
}

export function DiffViewSection() {
  const before = '# Station notes\nThe stream runs on port 5847.\nKeys live in the Keychain as viviv-stream-key.\nMail ideas to someone@example.org.\nIt plays your own music.\n<!-- private -->\nA note only for you.\n<!-- /private -->\nThat is all.';
  const after = '# Station notes\nThe stream runs on a local port.\nKeys live in the key store as [key store item].\nMail ideas to [email].\nIt plays your own music.\nThat is all.';
  const [fold, setFold] = useState(false);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="DiffView" meta="side by side, line by line" />
      <div style={{ ...ROW, marginBottom: 10 }}><PillButton size="sm" pressed={fold} onClick={() => setFold(!fold)}>Fold unchanged</PillButton></div>
      <DiffView label="Private and public copies" leftLabel="Private" rightLabel="Public" rows={diffRows(before, after)} context={fold ? 1 : 0} />
    </GlassCard>
  );
}

export function HoldPadSection() {
  const [log, setLog] = useState('Hold a pad (or press Q, W, E)');
  const pad = (name: string) => (held: boolean) => setLog(`${name} ${held ? 'held' : 'released'}`);
  const [xy, setXy] = useState({ x: 0.5, y: 0.7 });
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="HoldPad" meta="on only while held, snaps back on release" />
      <div style={{ maxWidth: 480 }}>
        <PadGrid label="Performance pads" columns={4}>
          <HoldPad label="Echo freeze" hint="CC 21" hotkey="q" onHold={pad('Echo freeze')} />
          <HoldPad label="Wash" hint="Note C3" hotkey="w" onHold={pad('Wash')} />
          <HoldPad label="Crush" hint="Listening…" learning hotkey="e" onHold={pad('Crush')} />
          <HoldPad label="Tape stop" hint="Not mapped" held onHold={pad('Tape stop')} />
        </PadGrid>
        <XYPad label="Performance XY (hold to engage)" x={xy.x} y={xy.y} display={`${Math.round(xy.x * 100)} · ${Math.round(xy.y * 100)}`}
          onChange={(x, y) => setXy({ x, y })} onHold={pad('XY pad')} xAxis={['1/4', '1/32']} yAxis={['dry', 'full']} />
        <p style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-sm)' }}>{log}</p>
      </div>
    </GlassCard>
  );
}

export function ShareLinkSection() {
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ShareLink" meta="open it on a phone: link, Copy, QR" />
      <div style={{ display: 'grid', gap: 14 }}>
        <ShareLink url="https://box.tail0000.ts.net:5847/" label="dev server" defaultOpen />
        <ShareLink url="https://box.tail0000.ts.net:1112/#/parcels" label="docs" compact />
      </div>
    </GlassCard>
  );
}

export function TiltCardSection() {
  // The tile only leans; the light on it is the app's own layer, driven by the --tilt-x / --tilt-y / --tilt-on vars.
  const tile: CSSProperties = { width: 96, height: 120, borderRadius: 14, display: 'grid', placeItems: 'center', background: 'var(--glass-strong)', border: '1px solid var(--hairline)', fontWeight: 600 };
  const light: CSSProperties = { position: 'absolute', inset: 0, borderRadius: 14, pointerEvents: 'none', opacity: 'var(--tilt-on)', background: 'radial-gradient(circle at calc(var(--tilt-x) * 100%) calc(var(--tilt-y) * 100%), color-mix(in srgb, var(--ink) 22%, transparent), transparent 60%)' };
  const [last, setLast] = useState('rest');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="TiltCard" meta="leans toward the pointer, springs back; drag on touch; gentle tilt on keyboard focus" />
      <div style={{ ...ROW, gap: 22, marginTop: 12 }}>
        <TiltCard label="Plain tile" onTilt={(t) => setLast(t.active ? `${t.source} ${t.rx.toFixed(0)}°, ${t.ry.toFixed(0)}°` : 'rest')} style={{ borderRadius: 14 }}>
          <div style={tile}>Hover</div>
        </TiltCard>
        <TiltCard label="Tile with a light layer" max={18} lift={10} style={{ borderRadius: 14 }}>
          <div style={tile}>Light</div><div style={light} />
        </TiltCard>
        <TiltCard label="Still tile" reducedMotion style={{ borderRadius: 14 }}>
          <div style={tile}>Still</div><div style={light} />
        </TiltCard>
        <span className="effects-note" aria-live="off">{last}</span>
      </div>
    </GlassCard>
  );
}

const FIELD_WELLS: OrbitFieldWell[] = [{ hole: 0.08, rings: [
  { outer: 1, gates: [0, 0.25, 0.5, 0.75], label: '4/4' },
  { outer: 0.66, gates: [0, 0.2, 0.4, 0.6, 0.8], label: '5:4' },
  { outer: 0.38, gates: Array.from({ length: 7 }, (_, i) => i / 7), label: '7/8' },
] }];

const FIELD_TOKENS = [{ value: 'red', label: 'Coin', hue: 0.1 }, { value: 'blue', label: 'Planet', hue: 0.45 }, { value: 'gold', label: 'Comet', hue: 0.85 }];

export function OrbitFieldSection() {
  // Bodies spiral in (speeding up as they fall), and each gate they pass flashes; drop more from the tray.
  const [bodies, setBodies] = useState([{ id: 'a', hue: 0.1, r0: 0.95, th0: 0, born: 0 }]);
  const [armed, setArmed] = useState<string | null>(null);
  const [live, setLive] = useState(true);
  const [perf, setPerf] = useState(false);
  const flashList = useState<OrbitFieldFlash[]>([])[0];
  const pos = useCallback(() => {
    const now = performance.now() / 1000;
    return bodies.map((b) => {
      const t = (now - b.born) % 12, r = Math.max(0.09, b.r0 - t * 0.075);
      return { id: b.id, well: 0, r, theta: b.th0 + t * 0.25 * (b.r0 / r) ** 1.5, hue: b.hue, size: 1 };
    });
  }, [bodies]);
  const onDrop = (d: OrbitFieldDrop) => {
    setBodies((x) => [...x.slice(-5), { id: `${d.payload}-${x.length}-${Date.now()}`, hue: FIELD_TOKENS.find((t) => t.value === d.payload)?.hue ?? 0, r0: d.r, th0: d.theta, born: performance.now() / 1000 }]);
    setArmed(null);
  };
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="OrbitField and OrbitTray" meta="a top-down well: rings, gates, a hole, bodies with trails; drag a token in, or press one and flick; 30 fps cap, plain dots in Performance mode" />
      <div style={{ ...ROW, marginBottom: 12 }}>
        <Toggle label="Live" description="Animate the bodies" checked={live} onChange={setLive} />
        <Toggle label="Performance mode" description="Plain dots at 6 fps" checked={perf} onChange={setPerf} />
      </div>
      <OrbitTray label="Bodies to drop" tokens={FIELD_TOKENS} armed={armed} onArm={setArmed} />
      <OrbitField label="Gallery well" wells={FIELD_WELLS} bodies={pos} flashes={() => flashList} live={live} height={300} performance={perf}
        armed={armed} onDrop={onDrop} caption={armed ? 'Press in the well and flick' : '4/4 · 5:4 · 7/8 rings'} />
    </GlassCard>
  );
}
