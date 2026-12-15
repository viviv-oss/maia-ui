// maia-ui gallery: the pieces built here after Merope (forms, overlays, size scale, Param). New in maia-ui; styles from
// merope @ snapshot/flow-engine (df1621e). Each demo is its own library card (15 Dec 2026: the one Kit card was split,
// it ran about 6,900 px tall); main.tsx lists them in SECTIONS (in the old order) and library.ts files them (SPLIT_CARDS keeps old links).
import { useCallback, useEffect, useState, type CSSProperties } from 'react';
import { ShareLink } from '../src/index';
import { OutputScope, outputScopeCost, type ScopePalette } from '../src/index';
import { ClipView, type ClipRegion } from '../src/index';
import { OrbitView, Toggle, type OrbitDot } from '../src/index';
import { OrbitField, OrbitTray, type OrbitFieldDrop, type OrbitFieldFlash, type OrbitFieldWell } from '../src/index';
import { ResponseGraph } from '../src/index';
import { SpectrumBars, DiffView, TiltCard, HoldPad, PadGrid, LevelMeter, EffectsProvider, EffectsToggle, XYPad, Knob, PickList, ScrollArea, diffRows, type EffectsLevel } from '../src/index';
import {
  Badge, Checkbox, Combobox, ConfirmDialog, ControlGrid, Dialog, Dropdown, Dropzone, EmptyState, GlassCard, IconButton,
  Param, PillButton, PlusIcon, PrimaryButton, Progress, ProgressRing, RadioGroup, RangeSlider, SectionHeading, Select,
  Slider, StarIcon, Stepper, TabPanel, Table, Tabs, TextButton, ToastStack, Tooltip, useToasts, type ParamDisplay,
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

export function ParamSection() {
  const [v, setV] = useState({ glow: 0.4, drift: 0.2, speed: 1, warp: 0.65, grain: 0.1, hue: 210 });
  const set = (k: keyof typeof v) => (n: number) => setV({ ...v, [k]: n });
  const [mode, setMode] = useState<ParamDisplay>('slider');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Param and ControlGrid" meta="Sliders / Dials" />
      <ControlGrid title="Engine" columns="auto" minColumn={180} display={mode} onDisplay={setMode}>
        <Param label="Glow" value={v.glow} min={0} max={1} step={0.01} defaultValue={0.4} format={(n) => `${Math.round(n * 100)}%`} onChange={set('glow')} />
        <Param label="Drift" value={v.drift} min={0} max={1} step={0.01} defaultValue={0.2} onChange={set('drift')} />
        <Param label="Speed" value={v.speed} min={0.25} max={4} step={0.05} defaultValue={1} unit="×" onChange={set('speed')} />
        <Param label="Warp" value={v.warp} min={0} max={1} step={0.01} defaultValue={0.5} onChange={set('warp')} />
        <Param label="Grain" value={v.grain} min={0} max={1} step={0.01} defaultValue={0} onChange={set('grain')} />
        <Param label="Hue" value={v.hue} min={0} max={360} step={1} defaultValue={210} unit="°" onChange={set('hue')} />
      </ControlGrid>
      <p style={{ color: 'var(--ink-faint)', fontSize: 11, marginTop: 10 }}>Drag up or right to raise (dials take both axes and the wheel); Shift is ten times finer; double-click resets; arrows, Page Up/Down and Home/End work too.</p>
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

export function LevelMeterSection() {
  // A made-up signal so the meter moves: a slow swell with a little flutter (no audio here).
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), 80); return () => clearInterval(id); }, []);
  const rms = 0.05 + 0.25 * (0.5 + 0.5 * Math.sin(t / 9)) * (0.85 + 0.15 * Math.sin(t * 1.7));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="LevelMeter" meta="dBFS bar, peak tick, readout" />
      <div style={{ display: 'grid', gap: 10, maxWidth: 360 }}>
        <LevelMeter label="Moving level" level={rms} peak={Math.min(1, rms * 2)} />
        <LevelMeter label="Quiet" level={0.01} />
        <LevelMeter label="Hot" level={0.6} peak={0.95} />
        <LevelMeter label="Silent" level={0} />
        <LevelMeter label="No readout" level={0.2} showValue={false} />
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

export function OrbitViewSection() {
  // Three voices on sine paths around the listener; the view polls them every frame (still: once per change).
  const [still, setStill] = useState(false);
  const dots = useCallback((): OrbitDot[] => {
    const t = performance.now() / 1000;
    return [
      { id: 'lead', label: 'lead', x: Math.sin(t * 0.7), z: Math.cos(t * 0.7) * 0.8, y: Math.sin(t * 1.3) },
      { id: 'pad', label: 'pad', x: Math.sin(t * 0.4 + 2) * 0.6, z: Math.cos(t * 0.4 + 2) * 0.6 },
      { id: 'bass', label: 'bass', x: Math.sin(t * 1.1 + 4) * 0.3, z: 0.5 + Math.cos(t * 1.1 + 4) * 0.3, y: -0.6 },
    ];
  }, []);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="OrbitView" meta="voices around the listener, from above; front is up; Reduce Motion holds it still" />
      <div style={{ ...ROW, gap: 22, marginTop: 12, alignItems: 'flex-start' }}>
        <OrbitView label="Space" dots={dots} still={still} />
        <OrbitView label="Space (small)" dots={dots} still={still} size={72} caption="Equal-power fallback: CPU high" />
        <div style={{ minWidth: 200 }}><Toggle label="Still" description="Draw once, no animation loop" checked={still} onChange={setStill} /></div>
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

const SCOPE_PALETTE: ScopePalette = { stops: ['#8fb3ff', '#c79bff', '#ff9bd2', '#ffc97a'], core: '#f6f6f3' };

/** A detuned saw through a sweeping filter with a slow swell, so every view has something to show (quiet passages
 *  included: the wave auto-scales). Made only when Play is pressed. */
function useDemoTone() {
  const [an, setAn] = useState<AnalyserNode | null>(null);
  const [ctx, setCtx] = useState<AudioContext | null>(null);
  const start = () => {
    const c = new AudioContext();
    const o = c.createOscillator(), o2 = c.createOscillator(), f = c.createBiquadFilter(), v = c.createGain(), a = c.createAnalyser();
    const lfo = c.createOscillator(), lg = c.createGain(), sw = c.createOscillator(), sg = c.createGain();
    o.type = 'sawtooth'; o.frequency.value = 110; o2.type = 'sawtooth'; o2.frequency.value = 110.6;
    f.type = 'lowpass'; f.frequency.value = 900; f.Q.value = 6;
    lfo.frequency.value = 0.2; lg.gain.value = 700; lfo.connect(lg).connect(f.frequency);
    v.gain.value = 0.06; sw.frequency.value = 0.07; sg.gain.value = 0.055; sw.connect(sg).connect(v.gain);
    a.fftSize = 2048;
    o.connect(f); o2.connect(f); f.connect(v).connect(a).connect(c.destination);
    [o, o2, lfo, sw].forEach((n) => n.start());
    setCtx(c); setAn(a);
  };
  const stop = () => { void ctx?.close(); setCtx(null); setAn(null); };
  useEffect(() => () => { void ctx?.close(); }, [ctx]);
  return { an, playing: !!an, start, stop };
}

/** A made-up two-bar clip: sixteen decaying noise hits, so ClipView has slices to show. */
const CLIP = (() => {
  const n = 48000 * 2, l = new Float32Array(n);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let k = 0; k < 16; k++) {
    const at = (k * n) / 16, amp = k % 4 === 0 ? 0.9 : k % 2 ? 0.35 : 0.6;
    for (let i = 0; i < n / 16; i++) l[at + i] = rnd() * amp * Math.exp(-i / (k % 4 === 0 ? 2400 : 900));
  }
  return [l];
})();
const CLIP_MARKS = Array.from({ length: 15 }, (_, i) => (i + 1) / 16);
const CLIP_REGIONS: ClipRegion[] = Array.from({ length: 16 }, (_, i) => ({
  start: i / 16, end: (i + 1) / 16,
  tint: i === 5 ? '#ff9bd2' : i === 11 ? '#ffc97a' : undefined,
  faded: i === 14,
}));

export function ClipViewSection() {
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState(3);
  const [perf, setPerf] = useState(false);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ClipView" meta="a clip's waveform: slice markers, tinted and faded regions, a selected slice, a glowing playhead; the still layer is drawn once" />
      <div style={{ ...ROW, marginBottom: 12 }}>
        <PillButton size="md" pressed={playing} onClick={() => setPlaying((p) => !p)}>{playing ? 'Stop playhead' : 'Run the playhead'}</PillButton>
        <PillButton size="md" onClick={() => setSel((s) => (s + 1) % 16)}>Select next slice</PillButton>
        <Toggle label="Performance mode" description="Flat fill, thin playhead, 8 fps" checked={perf} onChange={setPerf} />
      </div>
      <ClipView label="Example clip, sixteen slices" caption="Sixteen slices · 6 reversed (pink), 12 stuttered (gold), 15 muted" channels={CLIP} height={140}
        markers={CLIP_MARKS} regions={CLIP_REGIONS} selected={sel} palette={SCOPE_PALETTE} performance={perf} playing={playing}
        position={() => (playing ? (performance.now() / 4000) % 1 : null)} />
    </GlassCard>
  );
}

export function OutputScopeSection() {
  const tone = useDemoTone();
  const [perf, setPerf] = useState(false);
  const [cost, setCost] = useState('');
  useEffect(() => {
    if (!tone.playing) return;
    const id = setInterval(() => setCost(outputScopeCost().map((c) => `${c.label}: ${c.ms} ms × ${c.fps} fps`).join(' · ')), 1000);
    return () => clearInterval(id);
  }, [tone.playing]);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="OutputScope" meta="wave (auto-scaled, triggered, peak and RMS) · spectrum (log, peak hold) · both · waterfall; 30 fps cap, pauses offscreen" />
      <div style={{ ...ROW, marginBottom: 12 }}>
        <PillButton size="md" pressed={tone.playing} onClick={tone.playing ? tone.stop : tone.start}>{tone.playing ? 'Stop tone' : 'Play a quiet tone'}</PillButton>
        <Toggle label="Performance mode" description="One plain line at 8 fps, no glow" checked={perf} onChange={setPerf} />
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
        <OutputScope label="Output" caption="Output" live={tone.playing} sources={() => [tone.an]} height={180} palette={SCOPE_PALETTE} performance={perf} resizable storageKey="maia-gallery:scope" />
        <OutputScope label="Compact output" live={tone.playing} sources={() => [tone.an]} height={56} views={['wave', 'spectrum']} performance={perf} />
      </div>
      {cost ? <p style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-xs)', marginTop: 10 }}>Draw cost: {cost}</p> : null}
    </GlassCard>
  );
}

export function SpectrumBarsSection() {
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), 60); return () => clearInterval(id); }, []);
  const levels = Array.from({ length: 10 }, (_, i) => 0.2 + 0.7 * Math.abs(Math.sin(t / 7 + i * 0.6)) * (1 - i / 14));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="SpectrumBars" meta="CSS bars from an analyser (bandLevels), idle state" />
      <div style={{ display: 'flex', gap: 24, alignItems: 'center' }}>
        <SpectrumBars levels={levels} label="Moving level" />
        <SpectrumBars levels={levels} height={28} />
        <SpectrumBars levels={[]} count={10} active={false} />
      </div>
    </GlassCard>
  );
}

/** Analytic RBJ peaking-bell magnitude in dB, for the gallery only (an app passes its own curves). */
function bellDb(f0: number, g: number, q: number, hz: number, sr = 48000): number {
  const A = 10 ** (g / 40), w0 = (2 * Math.PI * f0) / sr, al = Math.sin(w0) / (2 * q), cs = Math.cos(w0), w = (2 * Math.PI * hz) / sr;
  const mag = (c0: number, c1: number, c2: number) => Math.hypot(c0 + c1 * Math.cos(w) + c2 * Math.cos(2 * w), c1 * Math.sin(w) + c2 * Math.sin(2 * w));
  return 20 * Math.log10(mag(1 + al * A, -2 * cs, 1 - al * A) / mag(1 + al / A, -2 * cs, 1 - al / A));
}
const RG_FREQS = Array.from({ length: 240 }, (_, i) => 20 * 1000 ** (i / 239));

export function ResponseGraphSection() {
  const [nodes, setNodes] = useState([
    { id: 1, freq: 90, gain: 3, q: 0.8, on: true }, { id: 2, freq: 900, gain: -4, q: 2, on: true }, { id: 3, freq: 6000, gain: 2, q: 1, on: true },
  ]);
  const [sel, setSel] = useState<string | number | null>(2);
  const [perf, setPerf] = useState(false);
  const curve = (n: (typeof nodes)[number], extra = 0) => RG_FREQS.map((hz) => (n.on ? bellDb(n.freq, n.gain + extra, n.q, hz) : 0));
  const per = nodes.map((n) => curve(n));
  const total = RG_FREQS.map((_, i) => per.reduce((a, c) => a + c[i]!, 0));
  const set = (id: string | number, f: (n: (typeof nodes)[number]) => Partial<(typeof nodes)[number]>) => setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, ...f(n) } : n)));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ResponseGraph" meta="EQ editor: drag, scroll for width, double-click to add, Alt-click off; Tab, arrows, [ ], Delete; a live shaded range" />
      <ResponseGraph label="Example EQ" freqs={RG_FREQS} height={240} performance={perf} selected={sel} onSelect={setSel}
        nodes={nodes.map((n) => ({ id: n.id, freq: n.freq, gain: n.gain, q: n.q, tag: String(n.id), label: `Band ${n.id}`, off: !n.on, color: `var(--track-${n.id})` }))}
        curves={[...per.map((db, i) => ({ db, dim: true, color: `var(--track-${nodes[i]!.id})` })), { db: total, main: true }]}
        live={() => {
          // Band 2 behaves like a dynamic band: it dips a little further and back, every two seconds.
          const t = (performance.now() / 2000) % 1, move = -4 * Math.sin(Math.PI * t) ** 2;
          const n = nodes[1]!;
          return { shades: [{ lo: curve(n, -4), hi: curve(n), color: 'var(--track-2)' }], dynamic: { 2: move } };
        }}
        marks={[{ lo: 60, hi: 120, label: 'Kick masks here' }]}
        onMove={(id, freq, gain) => set(id, () => ({ freq, gain }))}
        onQ={(id, k) => set(id, (n) => ({ q: Math.min(18, Math.max(0.1, n.q * k)) }))}
        onToggle={(id) => set(id, (n) => ({ on: !n.on }))}
        onRemove={(id) => setNodes((ns) => ns.filter((n) => n.id !== id))}
        onAdd={(freq, gain) => setNodes((ns) => ns.length >= 8 ? ns : [...ns, { id: Math.max(0, ...ns.map((n) => n.id)) + 1, freq, gain, q: 1, on: true }])}
      />
      <div style={{ ...ROW, marginTop: 10 }}><Toggle label="Performance mode (this card)" checked={perf} onChange={setPerf} /></div>
    </GlassCard>
  );
}
