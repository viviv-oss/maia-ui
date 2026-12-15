// maia-ui gallery: themes. The picker previews live on a sample panel (controls, clip palette, velocity, meter, scope
// and cables); a second picker shows a per-engine override with an inherit row. New in maia-ui.
import { useMemo, useState, type CSSProperties } from 'react';
import {
  applyWirePack, ClipLanes, GlassCard, LevelMeter, PillButton, PrimaryButton, SectionHeading, Slider, ThemeImporter, ThemePicker,
  ThemeRegistry, ThemeScope, Toggle, WirePrefsPanel, type Clip, type WirePrefs, resolveThemeId, setThemeChoice, defaultThemePrefs,
  Badge, Note,
} from '../src/index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
// The card takes a folder's whole row (library.ts FULL_CARDS); its four demos sit two by two when there is room.
const BLOCKS: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 520px), 1fr))', gap: 'var(--space-5)', alignItems: 'start', marginTop: 'var(--space-4)' };
const PAIR: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 240px), 1fr))', gap: 'var(--space-5)' };
const LANES = Array.from({ length: 6 }, (_, i) => ({ id: `l${i}`, label: ['Kick', 'Bass', 'Pad', 'Lead', 'Arp', 'FX'][i] }));
const CLIPS: Clip[] = LANES.flatMap((_, li) => [0, 1].map((k) => ({
  id: `c${li}${k}`, lane: li, start: k * 8 + (li % 3), length: 4 + (li % 3), label: `${LANES[li].label} ${k + 1}`,
})));

function Sample({ engine }: { engine?: string }) {
  const [on, setOn] = useState(true);
  const [v, setV] = useState(0.6);
  const vel = (i: number) => `var(--vel-${i})`;
  return (
    <div style={{ display: 'grid', gap: 'var(--space-4)', padding: 'var(--space-4)', background: 'var(--field)', borderRadius: 'var(--radius-card)', border: '1px solid var(--hairline)' }}>
      <div style={{ display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
        <PrimaryButton size="sm">Play</PrimaryButton>
        <PillButton size="sm">Record</PillButton>
        <Badge tone="live" dot>Live</Badge>
        <Badge tone="warn">Warn</Badge>
        <Badge tone="error">Error</Badge>
        {engine ? <span style={{ color: 'var(--ink-faint)', fontSize: 'var(--text-xs)' }}>{engine}</span> : null}
      </div>
      <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 'var(--space-4)' }}>
        <Slider label="Cutoff" value={v} min={0} max={1} step={0.01} display={`${Math.round(v * 100)}%`} onChange={setV} />
        <Toggle label="Sync" checked={on} onChange={setOn} />
      </div>
      <div>
        <div style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-sm)', marginBottom: 6 }}>Clip palette (track.0 to track.11) and velocity ramp</div>
        <div style={{ display: 'flex', gap: 4 }}>
          {Array.from({ length: 12 }, (_, i) => <span key={i} style={{ flex: 1, height: 18, borderRadius: 4, background: `var(--track-${i})` }} />)}
        </div>
        <div style={{ display: 'flex', gap: 4, marginTop: 4 }}>
          {Array.from({ length: 5 }, (_, i) => <span key={i} style={{ flex: 1, height: 8, borderRadius: 3, background: vel(i) }} />)}
        </div>
      </div>
      <ClipLanes label="Arrangement" lanes={LANES} clips={CLIPS} length={20} unitWidth={22} height={22} />
      <LevelMeter label="Out" level={0.7} peak={0.85} />
      <svg viewBox="0 0 300 60" style={{ width: '100%', height: 60, borderRadius: 10, background: 'var(--surface-raised)' }} aria-label="Scope">
        {[15, 30, 45].map((y) => <line key={y} x1={0} x2={300} y1={y} y2={y} stroke="var(--scope-grid)" />)}
        <path d={`M0 30 ${Array.from({ length: 60 }, (_, i) => `L${i * 5} ${30 + Math.sin(i / 3) * 18 * Math.cos(i / 17)}`).join(' ')}`} fill="none" stroke="var(--scope-glow)" strokeWidth={6} />
        <path d={`M0 30 ${Array.from({ length: 60 }, (_, i) => `L${i * 5} ${30 + Math.sin(i / 3) * 18 * Math.cos(i / 17)}`).join(' ')}`} fill="none" stroke="var(--scope-trace)" strokeWidth={1.5} />
      </svg>
    </div>
  );
}

export function ThemesSection() {
  const registry = useMemo(() => new ThemeRegistry(), []);
  const [, bump] = useState(0);
  const [prefs, setPrefs] = useState(() => setThemeChoice(defaultThemePrefs(), 'global', 'catppuccin-mocha'));
  const [preview, setPreview] = useState<string | null>(null);
  const [enginePreview, setEnginePreview] = useState<string | null>(null);
  const [wires, setWires] = useState<WirePrefs>(() => applyWirePack('classic'));
  const has = (id: string) => registry.has(id);
  const global = registry.get(preview ?? resolveThemeId(prefs, {}, has, 'maia-dark').id)!;
  const engineId = enginePreview ?? resolveThemeId(prefs, { engine: 'demo-synth' }, has, 'maia-dark').id;
  const engine = registry.get(enginePreview ? engineId : (prefs.engines['demo-synth'] ? engineId : global.id))!;
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Themes" meta="new: ThemePicker, ThemeScope, ThemeCredits, ThemeImporter, WirePrefsPanel" />
      <Note>Hover or arrow through a scheme to preview it on the panel; Enter or click keeps it. Light schemes sit in a closed group.</Note>
      <div style={BLOCKS}>
        <section>
          <SectionHeading title="Global" meta="the whole app" />
          <div style={PAIR}>
            <ThemePicker label="Global theme" themes={registry.list()} value={prefs.global} onPreview={setPreview}
              onChange={(id) => setPrefs(setThemeChoice(prefs, 'global', id))} />
            <ThemeScope theme={global}><Sample /></ThemeScope>
          </div>
        </section>
        <section>
          <SectionHeading title="Per-engine override" meta="engine → app → global → default" />
          <div style={PAIR}>
            <ThemePicker label="Demo synth theme" compact credits={false} themes={registry.list()} value={prefs.engines['demo-synth'] ?? ''}
              inherit={{ label: `Use global (${global.name})`, theme: global }} onPreview={setEnginePreview}
              onChange={(id) => setPrefs(setThemeChoice(prefs, { engine: 'demo-synth' }, id || null))} />
            <ThemeScope theme={engine}><Sample engine={`demo synth: ${engine.name}`} /></ThemeScope>
          </div>
        </section>
        <section>
          <SectionHeading title="Cables" meta="wire prefs and packs" />
          <ThemeScope theme={global}>
            <WirePrefsPanel prefs={wires} onChange={setWires} theme={global} />
          </ThemeScope>
        </section>
        <section>
          <SectionHeading title="Import" meta="VS Code, base16, terminal" />
          <ThemeImporter onImport={(spec) => { registry.add({ ...spec, id: `custom-${spec.id}` }); bump((n) => n + 1); }} />
        </section>
      </div>
    </GlassCard>
  );
}
