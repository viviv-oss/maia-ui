// maia-ui gallery: every token and component on one page. New in maia-ui; styles from merope @ snapshot/flow-engine (df1621e). Drafted by OpenCode (big-pickle).
import { StrictMode, useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { createRoot } from 'react-dom/client';
import '../src/styles/index.css';
import {
  ArrowUpRightIcon, Brand, CheckIcon, ChevronUpIcon, Chip, ChipRow, ChoiceList, CloseIcon, CodeBlock,
  Badge, Collapsible, ColorPicker, CopyButton, CopyIcon, Equalizer, Eyebrow, FieldBackdrop, GearIcon, GlassCard, GroupLabel,
  Help, IconButton, Keycap, LinkButton, Meter, NextIcon, Note, NumberField, OutputLog, type OutputLogStatus, PauseIcon, PillButton, PlayButton,
  PlayIcon, PlusIcon, PresetPill, PreviousIcon, PrimaryButton, ScopeFrame, SearchField, SearchIcon,
  BarDraw, SectionHeading, Select, StepPads, XYPad, Segmented, Sheet, SheetSection, ShuffleIcon, Slider, StatusPill, StopIcon,
  CommandLine, TextButton, TextField, TextLink, Toggle, Transport, VolumeIcon,
  TrackerGrid, MacroGraph, ClipLanes, SongMap, TrackerStack, TrackerBar, type GridPos, type GridSel, type Clip,
  CaptureButton, RoutingMatrix, SendKnobRow, ChannelStrip, zoomMarks, type ZoomPoint,
} from '../src/index';
import { KitSection } from './kit';
import { ThemesSection } from './themes';
import { CommandSection } from './command';
import { DockSection } from './dock';
import { LoopRingSection } from './loop-ring';
import { ModSection } from './mod';
import { SessionSection } from './session';
import { GlyphSection } from './glyph';
import { QrSection } from './qr';
import { SplitPaneSection } from './split-pane';
import { PaneToolsSection } from './pane-tools';
import { RailSection } from './rail';
import { BottomPanelSection } from './bottom-panel';
import { ContextRailSection } from './context-rail';
import { BottomTabBarSection } from './bottom-tab-bar';
import { HoloFoilSection } from './holo-foil';
import { CodeFieldSection } from './code-field';
import { PianoRollSection } from './piano-roll';
import { ScaleKeysSection } from './scale-keys';
import { PadsSection } from './pads';
import { ChordReadoutSection } from './chord-readout';
import { CaptionSection } from './caption';
import { ScrubIndexSection } from './scrub-index';
import { LinkTileSection } from './link-tile';
import { ExpandableSection } from './expandable';
import { IslandSection } from './island';
import { SiteFooterSection } from './site-footer';
import { TileGridSection } from './tile-grid';
import { TileLayoutSection } from './tile-layout';
import { ChartsSection } from './charts';
import { WorkbenchSection } from './workbench';
import { ChangeConfirmSection } from './change-confirm';
import { TourSection } from './tour';
import { DialSection } from './dial';
import { AudioDropSection } from './audio-drop';
import { FindBarSection } from './find-bar';
import { LiveInputSection } from './live-input';
import { MidiStatusSection } from './midi-status';
import { BeatPhaseSection } from './beat-phase';
import { SandboxSection } from './sandbox';
import { SliderSection } from './slider';
import { Playground } from './playground';
import { matches, parseRoute, sectionName, slugOf } from './routes';
import { ResizeGripSection } from './resize-grip';
import { DividerSection } from './divider';
import { MiniTransportSection } from './mini-transport';
import { TransportButtonSection } from './transport-button';
import { SoundLocatorSection } from './sound-locator';
import { StationSection } from './station';
import { SharedPiecesSection } from './shared-pieces';
import { MediaSection } from './media';
import { PlayOrbSection } from './play-orb';
import { BottomSheetSection } from './bottom-sheet';
import { PanelLayerSection } from './panel-layer';
import { SidePanelSection } from './side-panel';
import { ComfortSection, PanelOpacitySection } from './comfort';
import { CapabilitySection } from './capability';
import { ExperimentalSection } from './experimental';
import { SpaceSection } from './space';
import { CalendarSection } from './calendar';
import { TimeFieldSection } from './time-field';
import { StepSliderSection } from './step-slider';
import { SkeletonSection } from './skeleton';
import { PopoverSection } from './popover';
import { ErrorBoundarySection } from './error-boundary';
import { FitTextSection } from './fit-text';
import { HScrollSection } from './hscroll';
import { FormRowSection } from './form-row';
import { SyncStatusSection } from './sync-status';
import { createMoteEngine, EffectsProvider, EffectsToggle } from '../src/index';

const engine = createMoteEngine();

type TokenKind = 'colour' | 'radius' | 'ease' | 'font' | 'glass';

const TOKENS = [
  '--field', '--ink', '--ink-dim', '--ink-faint', '--hairline', '--hairline-soft',
  '--glass', '--glass-strong', '--hairline-strong', '--hairline-hover',
  '--ink-solid', '--ink-on-solid', '--live',
  '--radius-card', '--radius-panel', '--radius-sheet', '--radius-field', '--radius-pill',
  '--ease', '--font', '--mono',
  '--blur-glass', '--blur-sheet', '--shadow-card', '--shadow-sheet',
] as const;

const kindOf = (name: string): TokenKind => {
  if (name.startsWith('--radius')) return 'radius';
  if (name === '--ease') return 'ease';
  if (name === '--font' || name === '--mono') return 'font';
  if (name.startsWith('--blur') || name.startsWith('--shadow')) return 'glass';
  return 'colour';
};

const tokensOf = (kind: TokenKind) => TOKENS.filter((name) => kindOf(name) === kind);

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const monoLabel: CSSProperties = {
  display: 'block', marginTop: 8, fontFamily: 'var(--mono)', fontSize: 10,
  color: 'var(--ink-faint)', whiteSpace: 'nowrap',
};

const ICONS = [
  ['PlayIcon', PlayIcon], ['PauseIcon', PauseIcon], ['PreviousIcon', PreviousIcon],
  ['NextIcon', NextIcon], ['ChevronUpIcon', ChevronUpIcon], ['CloseIcon', CloseIcon],
  ['GearIcon', GearIcon], ['SearchIcon', SearchIcon], ['ArrowUpRightIcon', ArrowUpRightIcon],
  ['StopIcon', StopIcon], ['CopyIcon', CopyIcon], ['CheckIcon', CheckIcon],
  ['ShuffleIcon', ShuffleIcon], ['PlusIcon', PlusIcon], ['VolumeIcon', VolumeIcon],
] as const;

type Theme = 'dusk' | 'dawn' | 'midnight';
const THEMES: readonly { value: Theme; label: string }[] = [
  { value: 'dusk', label: 'Dusk' }, { value: 'dawn', label: 'Dawn' },
  { value: 'midnight', label: 'Midnight' },
];

type Density = 'comfortable' | 'compact';
const DENSITIES: readonly { value: Density; label: string }[] = [
  { value: 'comfortable', label: 'Comfortable' }, { value: 'compact', label: 'Compact' },
];

const CHIPS = [{ label: 'All', count: 12 }, { label: 'Presets', count: 4 }, { label: 'Scenes', count: 8 }] as const;

const CHOICES = [
  { id: 'idle', name: 'Idle', color: '#9fb4ff', key: '1' },
  { id: 'thinking', name: 'Thinking', color: '#c49bff', key: '2' },
  { id: 'waiting', name: 'Waiting', color: '#ffd58a', key: '3' },
  { id: 'done', name: 'Done', color: '#8affc1', key: '4' },
] as const;

function TokenLabel({ name }: { name: string }) {
  return <span style={monoLabel}>{name}</span>;
}

function TokenGroup({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div style={{ marginTop: 20 }}>
      <GroupLabel>{label}</GroupLabel>
      <div style={{ marginTop: 10 }}>{children}</div>
    </div>
  );
}

function TokensSection() {
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Tokens" meta="tokens.css" />
      <TokenGroup label="Colour">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(108px, 1fr))', gap: '18px 14px' }}>
          {tokensOf('colour').map((name) => (
            <div key={name}>
              <div style={{ width: 48, height: 48, borderRadius: 14, background: `var(${name})`, border: '1px solid var(--hairline)' }} />
              <TokenLabel name={name} />
            </div>
          ))}
        </div>
      </TokenGroup>
      <TokenGroup label="Radius">
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '20px 24px' }}>
          {tokensOf('radius').map((name) => (
            <div key={name}>
              <div style={{ width: 140, height: 84, background: 'rgba(255,255,255,0.03)', border: '1px solid var(--hairline)', borderRadius: `var(${name})` }} />
              <TokenLabel name={name} />
            </div>
          ))}
        </div>
      </TokenGroup>
      <TokenGroup label="Ease">
        <div className="gallery-ease" style={{ display: 'flex', alignItems: 'center', gap: 18 }}>
          <div style={{ width: 112, height: 26, padding: 3, border: '1px solid var(--hairline-soft)', borderRadius: 999, background: 'rgba(255,255,255,0.03)' }}>
            <span className="gallery-ease-dot" style={{ display: 'block', width: 18, height: 18, borderRadius: '50%', background: 'var(--ink)', boxShadow: '0 0 12px rgba(255,255,255,0.35)', transition: 'transform 0.6s var(--ease)' }} />
          </div>
          <span style={{ ...monoLabel, marginTop: 0 }}>--ease</span>
        </div>
      </TokenGroup>
      <TokenGroup label="Fonts">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 18 }}>
          {tokensOf('font').map((name) => (
            <div key={name}>
              <div style={{ fontFamily: `var(${name})`, fontSize: 22, letterSpacing: name === '--font' ? '-0.03em' : 0 }}>
                {name === '--font' ? 'Calm, quiet, precise' : 'const maia = "ui";'}
              </div>
              <span style={{ ...monoLabel, marginTop: 6 }}>{name}</span>
            </div>
          ))}
        </div>
      </TokenGroup>
      <TokenGroup label="Blur & shadow">
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(170px, 1fr))', gap: 16 }}>
          {tokensOf('glass').map((name) => (
            <div key={name}>
              <div
                style={{
                  height: 64, borderRadius: 16, border: '1px solid var(--hairline)', background: 'rgba(255,255,255,0.035)',
                  ...(name.startsWith('--blur')
                    ? { backdropFilter: `var(${name})`, WebkitBackdropFilter: `var(${name})` }
                    : { boxShadow: `var(${name})` }),
                }}
              />
              <TokenLabel name={name} />
            </div>
          ))}
        </div>
      </TokenGroup>
    </GlassCard>
  );
}

function IconsSection() {
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Icons" meta="from Merope" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(96px, 1fr))', gap: 10 }}>
        {ICONS.map(([name, Icon]) => (
          <div key={name} style={{ display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8, padding: '14px 8px', border: '1px solid var(--hairline-soft)', borderRadius: 14, background: 'rgba(255,255,255,0.02)', color: 'var(--ink-dim)' }}>
            <Icon size={20} />
            <span style={{ ...monoLabel, marginTop: 0, fontSize: 9 }}>{name}</span>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}

function ButtonsSection() {
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Buttons" meta="from Merope" />
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12 }}>
        <IconButton aria-label="Settings"><GearIcon size={15} /></IconButton>
        <PillButton>Quiet action</PillButton>
        <PillButton wide style={{ width: 200, marginTop: 0 }}>Wide action</PillButton>
        <PrimaryButton style={{ marginTop: 0 }}><PlayIcon size={13} /> Play</PrimaryButton>
        <TextButton style={{ marginTop: 0 }}>Reset</TextButton>
        <TextLink href="https://example.com">Example</TextLink>
        <PresetPill index={3} name="Horizon" color="#7aa2ff" />
        <LinkButton href="#buttons" variant="pill">Link as pill</LinkButton>
        <LinkButton variant="pill" disabledReason="link coming soon">Disabled link</LinkButton>
      </div>
    </GlassCard>
  );
}

function StatusSection() {
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Status" meta="from Merope" />
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: '16px 22px' }}>
        <Eyebrow>Live session</Eyebrow>
        <StatusPill on>Connected</StatusPill>
        <StatusPill>Offline</StatusPill>
        <Equalizer />
        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 6 }}>
          <Keycap>1</Keycap><Keycap>K</Keycap><Keycap>Esc</Keycap>
        </span>
      </div>
    </GlassCard>
  );
}

function TransportSection() {
  const [playing, setPlaying] = useState(false);
  const [track, setTrack] = useState(2);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Transport" meta="from Merope" />
      <div style={{ display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18 }}>
        <Transport
          playing={playing}
          onClick={() => setPlaying((p) => !p)}
          onPrevious={() => setTrack((t) => Math.max(1, t - 1))}
          onNext={() => setTrack((t) => t + 1)}
        />
        <PlayButton small stopKind="stop" playing={playing} onClick={() => setPlaying((p) => !p)} />
        <span style={{ ...monoLabel, marginTop: 0 }}>
          Track {String(track).padStart(2, '0')} · {playing ? 'playing' : 'paused'}
        </span>
      </div>
    </GlassCard>
  );
}

function PreferencesSection() {
  const [glass, setGlass] = useState(true);
  const [glow, setGlow] = useState(0.62);
  const [theme, setTheme] = useState<Theme>('dusk');
  const [density, setDensity] = useState<Density>('comfortable');
  const [name, setName] = useState('Maia');
  const [query, setQuery] = useState('');
  const [seed, setSeed] = useState(7);
  const [chip, setChip] = useState('All');
  const [attack, setAttack] = useState(0.24);
  const [release, setRelease] = useState(0.8);
  const [colour, setColour] = useState('#86c068');
  const reset = () => {
    setGlass(true); setGlow(0.62); setTheme('dusk'); setDensity('comfortable');
    setName('Maia'); setQuery(''); setSeed(7); setChip('All'); setAttack(0.24); setRelease(0.8);
  };
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Sheet" meta="from Merope" />
      <div style={{ display: 'flex', justifyContent: 'center' }}>
        <Sheet title="Preferences" eyebrow="Maia / Settings" style={{ width: 384 }}>
          <SheetSection title="Visual" meta="Applied live">
            <Toggle label="Glass surfaces" description="Blur the field behind every panel." checked={glass} onChange={setGlass} />
            <Slider label="Glow" value={glow} min={0} max={1} display={`${Math.round(glow * 100)}%`} onChange={setGlow} />
            <Select label="Theme" value={theme} options={THEMES} onChange={setTheme} />
            <Segmented label="Density" wide value={density} options={DENSITIES} onChange={setDensity} />
          </SheetSection>
          <SheetSection title="Fields" meta="native types">
            <TextField label="Display name" value={name} onChange={setName} placeholder="Your name" />
            <TextField label="Display name (labelStyle control)" labelStyle="control" value={name} onChange={setName} placeholder="Matches a Stepper's label" />
            <CommandLine label="Shell" prompt="maia:~$" placeholder="type a command, Enter runs it, ↑ for history" history={['palette rose', 'sudo rave']} onRun={(l) => setName(l)} />
            <ColorPicker label="Accent colour" value={colour} onChange={setColour} />
            <SearchField value={query} onChange={setQuery} placeholder="Search presets" />
            <NumberField
              label="Seed" value={seed} min={1} max={99} onChange={setSeed}
              action={<PillButton onClick={() => setSeed(1 + Math.floor(Math.random() * 99))}>Shuffle</PillButton>}
            />
            <ChipRow>
              {CHIPS.map((item) => (
                <Chip key={item.label} label={item.label} count={item.count} active={chip === item.label} onClick={() => setChip(item.label)} />
              ))}
            </ChipRow>
          </SheetSection>
          <SheetSection title="Notes" meta="quiet copy">
            <Note>Preferences apply as you change them; nothing here needs a save.</Note>
            <Help>Focus stays visible. <code>Tab</code> moves through every control.</Help>
            <CodeBlock label="Redirect URI">https://maia.local/oauth/callback</CodeBlock>
          </SheetSection>
          <SheetSection title="More">
            <Collapsible title="Tune" defaultOpen>
              <GroupLabel>Response</GroupLabel>
              <Slider label="Attack" value={attack} min={0} max={1} display={`${Math.round(attack * 1000)} ms`} onChange={setAttack} />
              <Slider label="Release" value={release} min={0} max={1} display={`${Math.round(release * 1000)} ms`} onChange={setRelease} />
            </Collapsible>
            <Collapsible title="Privacy checks" meta={<><Badge tone="ours">4 pass</Badge><Badge tone="warn">1 to look at</Badge></>}>
              <Note>The header carries badges; the button is still named by its title.</Note>
            </Collapsible>
            <CopyButton wide text='{"hello":"maia"}' label="Copy as JSON" />
            <GroupLabel>One per row: a short label, named by what it copies</GroupLabel>
            <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
              <code className="mono">mail.example.net</code><CopyButton text="mail.example.net" ariaLabel="Copy MX @ 10" />
            </div>
            <TextButton onClick={reset}>Reset</TextButton>
          </SheetSection>
        </Sheet>
      </div>
    </GlassCard>
  );
}

function ChoiceSection() {
  const [choice, setChoice] = useState('idle');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Choice list" meta="new" />
      <ChoiceList label="Session state" choices={CHOICES} value={choice} onChange={setChoice} />
    </GlassCard>
  );
}

const DEMO_OUTPUT = ['Reading the list…', '12 items waiting', '  stg-0201  sound  waiting', '  stg-0202  patch  waiting', '  stg-0203  take   waiting', 'Done: 12 waiting, 0 approved today.'];

function OutputSection() {
  const [lines, setLines] = useState<string[]>([]);
  const [status, setStatus] = useState<OutputLogStatus>('idle');
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearInterval(timer.current), []);
  const run = () => {
    window.clearInterval(timer.current);
    setLines([]); setStatus('running');
    let i = 0;
    timer.current = window.setInterval(() => {
      const line = DEMO_OUTPUT[i++];
      if (line === undefined) { window.clearInterval(timer.current); setStatus('done'); return; }
      setLines((x) => [...x, line]);
    }, 280);
  };
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Output log" meta="new" />
      <OutputLog label="python3 stage.py list" lines={lines} status={status} statusText={status === 'done' ? 'exit 0' : undefined}
        empty="Press Run to stream a made-up command's output." actions={<PillButton size="sm" onClick={run}>Run</PillButton>} />
      <Note>Stays on the newest line while you are at the bottom; scroll up and it stops following. Only the status is announced.</Note>
    </GlassCard>
  );
}

const PAD_LANES = [
  { id: 'p1', label: 'Pulse 1', color: '#8fb3ff' },
  { id: 'p2', label: 'Pulse 2', color: '#8affc1' },
  { id: 'tri', label: 'Triangle', color: '#ffc97a' },
  { id: 'nz', label: 'Noise', color: '#f6f6f3' },
];

function StepPadsSection() {
  const [steps, setSteps] = useState<number[][]>(() => PAD_LANES.map((_, i) => Array.from({ length: 16 }, (_, s) => ((s + i) % (i + 3) === 0 ? 1 : 0))));
  const [now, setNow] = useState(0);
  const [run, setRun] = useState(false);
  useEffect(() => {
    if (!run) return;
    const t = window.setInterval(() => setNow((n) => (n + 1) % 16), 150);
    return () => window.clearInterval(t);
  }, [run]);
  const toggle = (lane: string, step: number) =>
    setSteps((all) => all.map((row, i) => (PAD_LANES[i]!.id === lane ? row.map((v, s) => (s === step ? (v ? 0 : 1) : v)) : row)));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Step pads & VU" meta="new" />
      <div style={{ display: 'flex', gap: 18, alignItems: 'stretch' }}>
        <StepPads label="Gallery pattern" lanes={PAD_LANES.map((l, i) => ({ ...l, steps: steps[i]! }))} playhead={run ? now : null} onToggle={toggle} />
        <div style={{ display: 'flex', gap: 6, height: 140 }}>
          {PAD_LANES.map((l, i) => <Meter key={l.id} label={`${l.label} level`} orientation="vertical" value={run && steps[i]![now] ? 0.9 : 0.15} peak={0.9} />)}
        </div>
      </div>
      <div style={{ marginTop: 12 }}><PillButton size="sm" pressed={run} onClick={() => setRun((r) => !r)}>{run ? 'Stop' : 'Run playhead'}</PillButton></div>
      <Note>Arrows move between pads, Space or Enter presses one. Without onToggle the grid is read-only. The vertical Meter is a channel VU.</Note>
    </GlassCard>
  );
}

function BarDrawSection() {
  const [a, setA] = useState<number[]>(() => Array.from({ length: 24 }, (_, i) => 1 / (i + 1)));
  const ghost = Array.from({ length: 24 }, (_, i) => (i % 2 === 0 ? 1 / (i + 1) : 0));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Bar draw" meta="new" />
      <BarDraw label="Gallery spectrum" values={a} ghost={ghost} dimFrom={20} onChange={setA} barLabel={(i) => `Partial ${i + 1}`} />
      <Note>Press and drag across to draw. Left and Right move between bars, Up and Down change one. The faint set behind is a ghost to compare with; bars past dimFrom are dimmed.</Note>
    </GlassCard>
  );
}

function CaptureSection() {
  const [on, setOn] = useState(true);
  const [held, setHeld] = useState(0);
  const [saved, setSaved] = useState('');
  useEffect(() => {
    if (!on) { setHeld(0); return; }
    const t = setInterval(() => setHeld((h) => Math.min(30, h + 1)), 1000);
    return () => clearInterval(t);
  }, [on]);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Capture" meta="new" />
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <Toggle label="Keep the last 30 seconds" checked={on} onChange={setOn} />
        <CaptureButton onCapture={() => setSaved(`Kept ${held} s`)} held={held} window={on ? 30 : 0} shortcut="Shift+R" offText="audio off, MIDI only" />
        <CaptureButton size="sm" verb="watching back" onCapture={() => setSaved('Kept the video')} held={held} window={on ? 30 : 0} label="Capture video" />
      </div>
      <Note>{saved || 'The ring fills as the look-back buffer does and glows while it listens. The caption is the button\'s description; announce the save yourself.'}</Note>
    </GlassCard>
  );
}

const R_ROWS = [{ id: 'kick', label: 'Kick', group: 'Sources' }, { id: 'pad', label: 'Pad', group: 'Sources' }, { id: 'drums', label: 'Drums bus', group: 'Buses' }, { id: 'verb', label: 'Reverb return', group: 'Buses' }];
const R_COLS = [{ id: 'drums', label: 'Drums bus', group: 'Buses' }, { id: 'verb', label: 'Reverb return', group: 'Buses' }, { id: 'master', label: 'Master', group: 'Buses' }];

function RoutingSection() {
  const [outs, setOuts] = useState<Record<string, string>>({ kick: 'drums', pad: 'master', drums: 'master', verb: 'master' });
  const [sends, setSends] = useState<Record<string, { level: number; pre: boolean }>>({ 'pad>verb': { level: -12, pre: false } });
  const [fader, setFader] = useState(0.75);
  const [mute, setMute] = useState(false);
  const [pan, setPan] = useState(0);
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), 90); return () => clearInterval(id); }, []);
  const rms = 0.08 + 0.2 * (0.5 + 0.5 * Math.sin(t / 7));
  const allowed = (r: string, c: string): true | string => (r === c ? 'a bus can’t feed itself' : r === 'drums' && c === 'verb' ? true : r === 'verb' && c === 'drums' ? true : true);
  const cell = (r: string, c: string) => {
    if (outs[r] === c) return { kind: 'out' as const };
    const s = sends[`${r}>${c}`];
    return s ? { kind: 'send' as const, level: (s.level + 60) / 66, pre: s.pre } : null;
  };
  const toggle = (r: string, c: string) => {
    const k = `${r}>${c}`;
    if (outs[r] === c) return;
    if (c === 'master' || c === 'drums') { setOuts({ ...outs, [r]: c }); return; }
    const n = { ...sends }; if (n[k]) delete n[k]; else n[k] = { level: -12, pre: false }; setSends(n);
  };
  const padSends = Object.entries(sends).filter(([k]) => k.startsWith('pad>')).map(([k, v]) => ({ id: k, label: k.split('>')[1] === 'verb' ? 'Reverb' : k, value: v.level, pre: v.pre }));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Routing" meta="new: RoutingMatrix, SendKnobRow, ChannelStrip" />
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <RoutingMatrix label="Demo routing" rows={R_ROWS} cols={R_COLS} cell={cell} allowed={allowed} onToggle={toggle}
          onMove={(r, from, to) => { if (outs[r] === from) setOuts({ ...outs, [r]: to }); }} />
        <ChannelStrip name="Pad" kind="Channel" level={mute ? { rms: 0, peak: 0 } : { rms, peak: Math.min(1, rms * 2) }}
          fader={{ value: fader, min: 0, max: 1, display: `${Math.round(fader * 100)}%`, onChange: setFader }}
          pan={{ value: pan, onChange: setPan }} mute={{ on: mute, onChange: setMute }} solo={{ on: false, onChange: () => {} }}
          sends={<SendKnobRow label="Pad sends" sends={padSends} min={-60} max={6} format={(v) => `${Math.round(v)} dB`}
            onChange={(id, v) => setSends({ ...sends, [id]: { ...sends[id]!, level: v } })} onPre={(id, pre) => setSends({ ...sends, [id]: { ...sends[id]!, pre } })} />} />
        <ChannelStrip name="Still" kind="Reduce Motion" still level={{ rms, peak: rms * 2 }} fader={{ value: 0.6, min: 0, max: 1, display: '60%', onChange: () => {} }} />
      </div>
      <Note>Click a cell to route, drag a routed cell along its row to move it. A filled dot is the main output, a ring is a send (blue: pre-fader). Refused cells are hatched and say why.</Note>
    </GlassCard>
  );
}

const NOTE_NAMES = ['C-', 'C#', 'D-', 'D#', 'E-', 'F-', 'F#', 'G-', 'G#', 'A-', 'A#', 'B-'];
const DEMO_ROWS = 32;
const demoCell = (r: number, c: number): string[] => {
  const hit = c === 0 ? r % 4 === 0 : c === 1 ? r % 8 === 2 : r % 16 === 0;
  if (!hit) return ['---', '..', '..', '...'];
  const n = [60, 64, 67, 72][(r / 4) % 4 | 0]! - (c === 2 ? 24 : 0);
  return [`${NOTE_NAMES[n % 12]}${Math.floor(n / 12) - 1}`, `0${c + 1}`, '..', c === 0 && r % 8 === 0 ? '037' : '...'];
};
const DEMO_COLS = [{ id: 'a', label: 'Pulse 1' }, { id: 'b', label: 'Pulse 2' }, { id: 'c', label: 'Triangle' }];
const DEMO_FIELDS = [{ id: 'note', label: 'Note', width: 3 }, { id: 'inst', label: 'Instrument', width: 2 }, { id: 'vol', label: 'Volume', width: 2 }, { id: 'fx', label: 'Effect', width: 3 }];

function TrackerSection() {
  const [cursor, setCursor] = useState<GridPos>({ row: 0, col: 0, field: 0 });
  const [sel, setSel] = useState<GridSel | null>(null);
  const [play, setPlay] = useState<number | null>(null);
  const [vol, setVol] = useState<number[]>([15, 14, 12, 10, 8, 8, 6, 4]);
  const [loop, setLoop] = useState<number | null>(4);
  const [rel, setRel] = useState<number | null>(6);
  const [arp, setArp] = useState<number[]>([0, 4, 7, 12]);
  const [clips, setClips] = useState<Clip[]>([
    { id: 'a0', lane: 0, start: 0, length: 64, label: '00', repeatEvery: 32, notes: [{ t: 0, len: 4, pitch: 60 }, { t: 4, len: 4, pitch: 64 }, { t: 8, len: 4, pitch: 67 }, { t: 12, len: 4, pitch: 72 }] },
    { id: 'a1', lane: 0, start: 64, length: 32, label: '01', notes: [{ t: 0, len: 8, pitch: 72 }, { t: 8, len: 8, pitch: 71 }] },
    { id: 'b0', lane: 1, start: 32, length: 64, label: '02', fx: [{ t: 0, v: 0.2 }, { t: 16, v: 0.6 }, { t: 32, v: 1 }] },
  ]);
  const [sid, setSid] = useState<string | null>(null);
  const [aloop, setALoop] = useState<{ start: number; end: number } | null>(null);
  useEffect(() => {
    if (play === null) return;
    const t = window.setInterval(() => setPlay((p) => ((p ?? 0) + 1) % DEMO_ROWS), 120);
    return () => window.clearInterval(t);
  }, [play === null]);
  const key = (e: React.KeyboardEvent<HTMLDivElement>) => {
    const m: Record<string, [number, number]> = { ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1] };
    const d = m[e.key];
    if (!d) return;
    e.preventDefault();
    setCursor((c) => {
      let f = c.field + d[1], col = c.col;
      if (f < 0) { col = Math.max(0, col - 1); f = col === c.col ? 0 : DEMO_FIELDS.length - 1; }
      if (f >= DEMO_FIELDS.length) { col = Math.min(DEMO_COLS.length - 1, col + 1); f = col === c.col ? DEMO_FIELDS.length - 1 : 0; }
      return { row: Math.min(DEMO_ROWS - 1, Math.max(0, c.row + d[0])), col, field: f };
    });
  };
  const map = [0, 1, 2].map((c) => ({ label: DEMO_COLS[c]!.label, values: Array.from({ length: 96 }, (_, r) => (demoCell(r % DEMO_ROWS, c)[0] !== '---' ? 1 : 0.1)) }));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Tracker" meta="new" />
      <TrackerStack>
      <TrackerBar label="Transport">
        <PlayButton playing={play !== null} stopKind="stop" onClick={() => setPlay(play === null ? 0 : null)} />
        <Note>A made-up pattern. Click a field, drag or Shift-click to select, arrows move the cursor.</Note>
      </TrackerBar>
      <SongMap label="Gallery song map" lanes={map} playhead={play} lens={{ start: 0, end: DEMO_ROWS }} marks={[32, 64]} onSeek={(u) => setPlay(u % DEMO_ROWS)} />
      <TrackerGrid label="Gallery pattern" columns={DEMO_COLS} fields={DEMO_FIELDS} rows={DEMO_ROWS} cell={demoCell} cursor={cursor}
        selection={sel} playRow={play} focusRow={play ?? cursor.row} height={280} onCursor={setCursor} onSelect={setSel} onKeyDown={key} />
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-5)' }}>
        <MacroGraph label="Volume macro" values={vol} min={0} max={15} onChange={setVol} loop={loop} release={rel} onLoop={setLoop} onRelease={setRel} />
        <MacroGraph label="Arp macro" values={arp} min={-12} max={12} bipolar onChange={setArp} format={(v) => `${v > 0 ? '+' : ''}${v} st`} />
      </div>
      <Note>Macros: draw with the pointer; click the strip for the loop, Shift-click for the release; L and R on a focused step.</Note>
      <ClipLanes label="Gallery arrangement" lanes={[{ id: 'a', label: 'Pulse 1' }, { id: 'b', label: 'Pulse 2', color: 'var(--warn)' }]} length={160} unitWidth={4}
        ruler={[0, 16, 32, 48, 64, 80, 96, 112, 128, 144].map((at, i) => ({ at, label: String(i + 1) }))}
        clips={clips.map((c) => ({ ...c, selected: c.id === sid }))} playhead={play} loop={aloop} snap={16}
        onSelect={(id) => setSid(id)} onLoop={setALoop} onSeek={(u) => setPlay(u % DEMO_ROWS)}
        onMove={(id, lane, start) => setClips((cs) => cs.map((c) => (c.id === id ? { ...c, lane, start } : c)))}
        onResize={(id, length) => setClips((cs) => cs.map((c) => (c.id === id ? { ...c, length } : c)))}
        onDuplicate={(id) => setClips((cs) => { const c = cs.find((x) => x.id === id)!; return [...cs, { ...c, id: `${id}+${cs.length}`, start: c.start + c.length }]; })}
        onDelete={(id) => setClips((cs) => cs.filter((c) => c.id !== id))} />
      <Note>Arrangement: drag a clip to move it, its right edge to repeat it; arrows move, Shift+arrows resize, Cmd+D duplicates, Delete removes. Drag on the ruler for a loop.</Note>
      </TrackerStack>
    </GlassCard>
  );
}

function SignalSection() {
  const [level, setLevel] = useState(0.64);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    ctx.clearRect(0, 0, w, h);
    const count = 48;
    const gap = 3;
    const barWidth = (w - gap * (count - 1)) / count;
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1);
      const wave = 0.42 + 0.3 * Math.sin(t * Math.PI * 2.4) + 0.16 * Math.sin(t * 13.7);
      const barHeight = Math.max(6, Math.min(h - 16, wave * (h - 16)));
      const alpha = 0.1 + (0.4 * (i % 9)) / 8;
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.roundRect(i * (barWidth + gap), h - 10 - barHeight, Math.max(1, barWidth), barHeight, Math.min(3, barWidth / 2));
      ctx.fill();
    }
  }, []);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Meter & scope" meta="new" />
      <Slider label="Level" value={level} min={0} max={1} step={0.01} display={`${Math.round(level * 100)}%`} onChange={setLevel} />
      <div style={{ marginTop: 10 }}><Meter value={level} label="Level" /></div>
      <div style={{ marginTop: 18 }}>
        <ScopeFrame label="Spectrum" height={120} canvasRef={canvasRef} />
      </div>
    </GlassCard>
  );
}

// Parents always show; their children fade in as the thumb comes near (zoomMarks).
const ZOOM_POINTS: ZoomPoint[] = [
  { id: 'house', label: 'House', x: 0.35, y: 0.55 }, { id: 'deep', label: 'Deep house', x: 0.28, y: 0.45, parent: 'house' },
  { id: 'tech', label: 'Tech house', x: 0.42, y: 0.62, parent: 'house' }, { id: 'acid', label: 'Acid', x: 0.4, y: 0.4, parent: 'house' },
  { id: 'dnb', label: 'Drum and bass', x: 0.85, y: 0.45 }, { id: 'liquid', label: 'Liquid', x: 0.8, y: 0.6, parent: 'dnb' },
  { id: 'neuro', label: 'Neurofunk', x: 0.9, y: 0.3, parent: 'dnb' }, { id: 'ambient', label: 'Ambient', x: 0.1, y: 0.7 },
  { id: 'drone', label: 'Drone', x: 0.06, y: 0.55, parent: 'ambient' },
];

function PadCard() {
  const [pt, setPt] = useState({ x: 0.4, y: 0.6 });
  const [zpt, setZpt] = useState({ x: 0.3, y: 0.5 });
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="XY pad" meta="new" />
      <XYPad label="Place" x={pt.x} y={pt.y} display={`${Math.round(pt.x * 100)} · ${Math.round(pt.y * 100)}`}
        onChange={(x, y) => setPt({ x, y })} xAxis={['calm', 'driving']} yAxis={['warm', 'synthetic']}
        marks={[{ id: 'a', label: 'Ambient', x: 0.1, y: 0.35 }, { id: 't', label: 'Techno', x: 0.8, y: 0.6 }]} />
      <SectionHeading title="XY pad, semantic zoom" meta="zoomMarks" />
      <XYPad label="Genre" x={zpt.x} y={zpt.y} display={`${Math.round(zpt.x * 100)} · ${Math.round(zpt.y * 100)}`}
        onChange={(x, y) => setZpt({ x, y })} xAxis={['slow', 'fast']} yAxis={['dark', 'bright']} marks={zoomMarks(ZOOM_POINTS, zpt)} />
    </GlassCard>
  );
}

const SECTIONS = ([
  ['TokensSection', TokensSection],
  ['ComfortSection', ComfortSection],
  ['PanelOpacitySection', PanelOpacitySection],
  ['CapabilitySection', CapabilitySection],
  ['ExperimentalSection', ExperimentalSection],
  ['ThemesSection', ThemesSection],
  ['IconsSection', IconsSection],
  ['ButtonsSection', ButtonsSection],
  ['StatusSection', StatusSection],
  ['TransportSection', TransportSection],
  ['PreferencesSection', PreferencesSection],
  ['ChoiceSection', ChoiceSection],
  ['OutputSection', OutputSection],
  ['StepPadsSection', StepPadsSection],
  ['BarDrawSection', BarDrawSection],
  ['CaptureSection', CaptureSection],
  ['RoutingSection', RoutingSection],
  ['TrackerSection', TrackerSection],
  ['SignalSection', SignalSection],
  ['PadCard', PadCard],
  ['KitSection', KitSection],
  ['CommandSection', CommandSection],
  ['DockSection', DockSection],
  ['LoopRingSection', LoopRingSection],
  ['ModSection', ModSection],
  ['SessionSection', SessionSection],
  ['GlyphSection', GlyphSection],
  ['QrSection', QrSection],
  ['SplitPaneSection', SplitPaneSection],
  ['PaneToolsSection', PaneToolsSection],
  ['RailSection', RailSection],
  ['BottomPanelSection', BottomPanelSection],
  ['ContextRailSection', ContextRailSection],
  ['BottomTabBarSection', BottomTabBarSection],
  ['HoloFoilSection', HoloFoilSection],
  ['CodeFieldSection', CodeFieldSection],
  ['PianoRollSection', PianoRollSection],
  ['ScaleKeysSection', ScaleKeysSection],
  ['PadsSection', PadsSection],
  ['ChordReadoutSection', ChordReadoutSection],
  ['CaptionSection', CaptionSection],
  ['ScrubIndexSection', ScrubIndexSection],
  ['LinkTileSection', LinkTileSection],
  ['ExpandableSection', ExpandableSection],
  ['IslandSection', IslandSection],
  ['SiteFooterSection', SiteFooterSection],
  ['TileGridSection', TileGridSection],
  ['TileLayoutSection', TileLayoutSection],
  ['ChartsSection', ChartsSection],
  ['WorkbenchSection', WorkbenchSection],
  ['ChangeConfirmSection', ChangeConfirmSection],
  ['TourSection', TourSection],
  ['DialSection', DialSection],
  ['SliderSection', SliderSection],
  ['AudioDropSection', AudioDropSection],
  ['FindBarSection', FindBarSection],
  ['LiveInputSection', LiveInputSection],
  ['MidiStatusSection', MidiStatusSection],
  ['BeatPhaseSection', BeatPhaseSection],
  ['SandboxSection', SandboxSection],
  ['ResizeGripSection', ResizeGripSection],
  ['DividerSection', DividerSection],
  ['MiniTransportSection', MiniTransportSection],
  ['TransportButtonSection', TransportButtonSection],
  ['SoundLocatorSection', SoundLocatorSection],
  ['StationSection', StationSection],
  ['SharedPiecesSection', SharedPiecesSection],
  ['MediaSection', MediaSection],
  ['PlayOrbSection', PlayOrbSection],
  ['BottomSheetSection', BottomSheetSection],
  ['PanelLayerSection', PanelLayerSection],
  ['SidePanelSection', SidePanelSection],
  ['SpaceSection', SpaceSection],
  ['CalendarSection', CalendarSection],
  ['TimeFieldSection', TimeFieldSection],
  ['StepSliderSection', StepSliderSection],
  ['SkeletonSection', SkeletonSection],
  ['PopoverSection', PopoverSection],
  ['ErrorBoundarySection', ErrorBoundarySection],
  ['FitTextSection', FitTextSection],
  ['HScrollSection', HScrollSection],
  ['FormRowSection', FormRowSection],
  ['SyncStatusSection', SyncStatusSection],
] as const).map(([id, Comp]) => { const name = sectionName(id); return { name, slug: slugOf(name), Comp }; });

/** Search and a chip per section; a chip opens that section on its own (#/<slug>), All brings the page back. */
function Sections() {
  const [route, setRoute] = useState(() => parseRoute(location.hash));
  const [query, setQuery] = useState('');
  useEffect(() => { const on = () => setRoute(parseRoute(location.hash)); addEventListener('hashchange', on); return () => removeEventListener('hashchange', on); }, []);
  const one = route.page === 'gallery' && route.section ? SECTIONS.find((x) => x.slug === route.section) ?? null : null;
  const found = SECTIONS.filter((x) => matches(x.name, query));
  const shown = one ? [one] : found;
  return (
    <>
      <nav className="gallery-nav" aria-label="Sections">
        <SearchField value={query} onChange={setQuery} placeholder={`Search ${SECTIONS.length} sections`} label="Search the sections" />
        <ChipRow>
          <Chip label="All" count={found.length} active={!one} onClick={() => { location.hash = ''; }} />
          {found.map((x) => <Chip key={x.slug} label={x.name} active={one?.slug === x.slug} onClick={() => { location.hash = `#/${x.slug}`; }} />)}
        </ChipRow>
      </nav>
      {shown.length ? shown.map(({ slug, Comp }) => <div key={slug} id={slug} className="gallery-section"><Comp /></div>) : <Note>No section matches “{query}”.</Note>}
    </>
  );
}

function Gallery() {
  return (
    <>
      <style>{`.gallery-ease:hover .gallery-ease-dot { transform: translateX(86px); }
.gallery-nav { position: sticky; top: 0; z-index: 5; display: grid; gap: 8px; margin: 0 -12px 20px; padding: 10px 12px; border-radius: var(--radius-card); background: var(--glass-strong); backdrop-filter: var(--blur-glass); border: 1px solid var(--hairline-soft); }
.gallery-nav .chip-row { flex-wrap: nowrap; overflow-x: auto; scrollbar-width: thin; padding-bottom: 2px; }
.gallery-section { scroll-margin-top: 120px; }`}</style>
      <FieldBackdrop />
      <div style={{ position: 'relative', zIndex: 1, maxWidth: 1080, margin: '0 auto', padding: '48px 28px' }}>
        <header style={{ marginBottom: 28 }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 16 }}>
            <Brand name="maia-ui" />
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              <PrimaryButton size="sm" onClick={() => { location.hash = '#playground'; }}>Playground</PrimaryButton>
              <EffectsToggle />
            </div>
          </div>
          <h1 style={{ fontSize: 44, fontWeight: 500, letterSpacing: '-0.04em', margin: '18px 0 8px' }}>Gallery</h1>
          <p style={{ fontSize: 14, lineHeight: 1.6, color: 'var(--ink-dim)', maxWidth: 520 }}>
            Tokens and components, taken from Merope. This page shows every one of them.
          </p>
        </header>
        <Sections />
      </div>
    </>
  );
}

/** The gallery, or the Playground at #playground (the hash also carries the Playground's panel, so a link opens it). */
function Root() {
  const at = () => parseRoute(location.hash).page === 'playground';
  const [play, setPlay] = useState(at);
  useEffect(() => {
    const on = () => { setPlay(at()); scrollTo(0, 0); };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  return play ? <Playground /> : <Gallery />;
}

const root = document.getElementById('root');
if (!root) throw new Error('Missing #root');
createRoot(root).render(
  <StrictMode>
    <EffectsProvider engine={engine}>
      <Root />
    </EffectsProvider>
  </StrictMode>,
);
