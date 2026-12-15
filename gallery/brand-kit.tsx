// The maia-ui brand kit (15 Dec 2026): the design language on one long page, the way a brand presents itself. Cover,
// colour, type, surfaces, shape and space, motion, focus and states, icons, and a screen in use. Every swatch and
// sample reads the live tokens (getComputedStyle on this page's own root, kept fresh by one observer), so the
// Playground's brand switch and token edits restyle the whole page. Built from maia-ui's own parts only; the data and
// helpers are brand-kit-model.ts, the layout brand-kit.css.
import { createContext, useContext, useEffect, useRef, useState, type CSSProperties, type ReactNode, type RefObject } from 'react';
import * as maia from '../src/index';
import {
  Badge, Brand, Chip, ChipRow, CopyButton, Divider, Eyebrow, GlassCard, GroupLabel, IconButton, Keycap, Meter, Note,
  PickList, PillButton, SearchField, SectionHeading, Segmented, Slider, StatusPill, TextField, Toggle,
  GearIcon, PlayIcon, PlusIcon, SearchIcon,
} from '../src/index';
import {
  COLOUR_GROUPS, HAIRLINES, KIT_PARTS, RADII, RHYTHM, SPACES, SURFACES, TYPE_SCALE, easePath, iconExports, kitTokenNames,
  parseBezier, pick, readable, sizeCss, varChain, type KitToken,
} from './brand-kit-model';
import './brand-kit.css';

type Values = Readonly<Record<string, string>>;
const Live = createContext<Values>({});
const NAMES = kitTokenNames();

/** The page's tokens, read off its own root and re-read when a stylesheet, the root's attributes (brand, comfort,
 *  theme) or an ancestor's style changes. At most one read a frame. */
function useLiveTokens(ref: RefObject<HTMLElement | null>): Values {
  const [values, setValues] = useState<Values>({});
  useEffect(() => {
    const el = ref.current;
    if (!el || typeof getComputedStyle !== 'function') return;
    let frame = 0;
    const read = () => {
      frame = 0;
      const cs = getComputedStyle(el);
      const next: Record<string, string> = {};
      for (const n of NAMES) next[n] = cs.getPropertyValue(n).trim();
      setValues((old) => (NAMES.every((n) => old[n] === next[n]) ? old : next));
    };
    const soon = () => { if (!frame) frame = requestAnimationFrame(read); };
    read();
    const mo = new MutationObserver(soon);
    mo.observe(document.head, { childList: true, subtree: true, characterData: true });
    for (let a: HTMLElement | null = el.parentElement; a; a = a.parentElement) mo.observe(a, { attributes: true, attributeFilter: ['style', 'class', 'data-brand', 'data-theme', 'data-motion', 'data-calm', 'data-transparency'] });
    const rm = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
    rm?.addEventListener('change', soon);
    return () => { mo.disconnect(); rm?.removeEventListener('change', soon); if (frame) cancelAnimationFrame(frame); };
  }, [ref]);
  return values;
}

const useToken = (chain: readonly string[]) => pick(useContext(Live), chain);

/** A token's name and its live value, in mono. A fallback says which token it stands in for. */
function TokenLine({ chain }: { chain: readonly string[] }) {
  const t = useToken(chain);
  return (
    <span className="bk-token">
      <code className="bk-token-name">{t.name}</code>
      <code className="bk-token-value" title={t.value}>{readable(t.value)}</code>
      {t.fallback ? <span className="bk-token-fallback">for {chain[0]}</span> : null}
    </span>
  );
}

/** One numbered part of the kit. */
function Part({ n, id, title, lede, children }: { n: number; id: string; title: string; lede: string; children: ReactNode }) {
  return (
    <section className="bk-part" id={`bk-${id}`} aria-labelledby={`bk-${id}-h`}>
      <header className="bk-part-head">
        <Eyebrow>{String(n).padStart(2, '0')} · {title}</Eyebrow>
        <h2 className="bk-part-title" id={`bk-${id}-h`}>{title}</h2>
        <p className="bk-lede">{lede}</p>
      </header>
      {children}
    </section>
  );
}

// ---------- 1. Cover ----------

function Cover() {
  const jump = (id: string) => document.getElementById(`bk-${id}`)?.scrollIntoView({ behavior: 'smooth', block: 'start' });
  return (
    <section className="bk-cover" id="bk-cover" aria-label="maia-ui brand kit">
      <div className="bk-wordmark"><Brand name="maia-ui" /></div>
      <p className="bk-ethos">Quiet glass on a dark field. One accent, plain words, and a control for every hand.</p>
      <Divider className="bk-cover-edge" look="spotlight" />
      <nav className="bk-jump" aria-label="Parts of the brand kit">
        <ChipRow>{KIT_PARTS.slice(1).map((p) => <Chip key={p.id} label={p.title} onClick={() => jump(p.id)} />)}</ChipRow>
      </nav>
    </section>
  );
}

// ---------- 2. Colour ----------

function Swatch({ token, as }: { token: KitToken; as: 'fill' | 'ink' }) {
  const t = useToken(token.chain);
  const paint = varChain(token.chain);
  return (
    <figure className="bk-swatch">
      {as === 'ink'
        ? <div className="bk-swatch-chip bk-swatch-ink" style={{ color: paint }} aria-hidden="true">Aa</div>
        : <div className="bk-swatch-chip" style={{ background: paint }} aria-hidden="true" />}
      <figcaption>
        <span className="bk-swatch-label">{token.label}</span>
        <TokenLine chain={token.chain} />
        <CopyButton text={`var(${t.name})`} ariaLabel={`Copy var(${t.name})`} />
      </figcaption>
    </figure>
  );
}

function ColourPart() {
  const holo = COLOUR_GROUPS.find((g) => g.id === 'holo')!;
  return (
    <Part n={2} id="colour" title="Colour" lede="A deep field, warm ink, hairline edges and one accent. Colour carries meaning, so it is spent sparingly.">
      <div className="bk-colour-grid">
        {COLOUR_GROUPS.map((g) => (
          <GlassCard key={g.id} variant="panel" className="bk-card">
            <SectionHeading title={g.title} meta={`${g.tokens.length} tokens`} />
            <p className="bk-small">{g.blurb}</p>
            {g.id === 'holo' ? <div className="bk-holo-strip" style={{ background: `linear-gradient(90deg, ${holo.tokens.map((t) => varChain(t.chain)).join(', ')})` }} aria-hidden="true" /> : null}
            <div className="bk-swatches">{g.tokens.map((t) => <Swatch key={t.chain[0]} token={t} as={g.as} />)}</div>
          </GlassCard>
        ))}
      </div>
    </Part>
  );
}

// ---------- 3. Type ----------

function TypePart() {
  return (
    <Part n={3} id="type" title="Type" lede="The system face for words, a mono face for numbers. Small caps label, never shout.">
      <div className="bk-two">
        <GlassCard variant="panel" className="bk-card">
          <SectionHeading title="Scale" meta="--font · --mono" />
          <ol className="bk-type-scale">
            {TYPE_SCALE.map((t) => (
              <li key={t.id} className="bk-type-row">
                <span className="bk-type-meta"><span className="bk-swatch-label">{t.label}</span><code className="bk-token-name">{t.size.startsWith('--') ? t.size : t.size.replace(/^clamp.*/, 'clamp(30–44px)')}</code><code className="bk-token-value">{t.font} · {t.weight}</code></span>
                <span className="bk-type-sample" style={{
                  fontFamily: `var(${t.font})`, fontSize: sizeCss(t.size), fontWeight: t.weight, letterSpacing: t.tracking,
                  textTransform: t.caps ? 'uppercase' : undefined, color: t.id === 'caption' || t.id === 'eyebrow' ? 'var(--ink-faint)' : t.id === 'small' ? 'var(--ink-dim)' : 'var(--ink)',
                  fontVariantNumeric: t.font === '--mono' ? 'tabular-nums' : undefined,
                }}>{t.sample}</span>
              </li>
            ))}
          </ol>
        </GlassCard>
        <GlassCard variant="panel" className="bk-card bk-article">
          <Eyebrow>Field notes</Eyebrow>
          <h3 className="bk-article-h">Sound you can see, controls you can trust</h3>
          <p className="bk-article-p">maia-ui is the kit behind ozo and the viviv tools: glass panels that dock to the edges, dials that glow where
            they are set, and lists that say what is picked without shouting. Every part reads its look from tokens, so a brand
            restyles the whole kit in one place and nothing forks.</p>
          <p className="bk-article-p bk-dim">It is dark by design. Light lives in the accent, the holo edge and the words that matter; everything
            else steps back. Motion is short and soft, and it stops when you ask it to.</p>
          <dl className="bk-figures">
            <div><dt>Tempo</dt><dd>124.0 <small>BPM</small></dd></div>
            <div><dt>Level</dt><dd>-6.2 <small>dB</small></dd></div>
            <div><dt>Take</dt><dd>00:42.180</dd></div>
          </dl>
          <p className="bk-caption">Caption · --text-xs · ink faint</p>
        </GlassCard>
      </div>
    </Part>
  );
}

// ---------- 4. Surfaces ----------

function SurfaceTile({ s }: { s: (typeof SURFACES)[number] }) {
  const style: CSSProperties = {
    background: varChain(s.fill.chain), borderColor: varChain(s.border), borderRadius: varChain(s.radius),
    boxShadow: s.shadow ? varChain(s.shadow) : undefined,
    backdropFilter: s.blur ? varChain(s.blur) : undefined, WebkitBackdropFilter: s.blur ? varChain(s.blur) : undefined,
  };
  return (
    <figure className="bk-surface">
      <div className="bk-surface-box" style={style}>
        <span className="bk-swatch-label">{s.label}</span>
        <span className="bk-small">{s.role}</span>
      </div>
      <figcaption>
        <TokenLine chain={s.fill.chain} />
        <TokenLine chain={s.border} />
        <TokenLine chain={s.radius} />
      </figcaption>
    </figure>
  );
}

function DockSample() {
  const [gain, setGain] = useState(0.62);
  const [sync, setSync] = useState(true);
  const [mode, setMode] = useState<'mix' | 'edit' | 'play'>('mix');
  return (
    <div className="bk-dock" role="group" aria-label="A dock panel in the dock look">
      <div className="bk-dock-head">
        <SectionHeading title="Mixer" meta="dock panel" />
        <IconButton size="sm" aria-label="Mixer settings"><GearIcon size={13} /></IconButton>
      </div>
      <Divider look="spotlight" />
      <div className="bk-dock-body">
        <div className="bk-section-box">
          <GroupLabel>Channel</GroupLabel>
          <Slider label="Gain" value={gain} min={0} max={1} step={0.01} display={`${Math.round(gain * 100)}%`} onChange={setGain} />
          <Toggle label="Sync to tempo" checked={sync} onChange={setSync} />
        </div>
        <div className="bk-section-box">
          <GroupLabel>View</GroupLabel>
          <Segmented label="View" value={mode} options={[{ value: 'mix', label: 'Mix' }, { value: 'edit', label: 'Edit' }, { value: 'play', label: 'Play' }]} onChange={setMode} />
          <div className="bk-well"><Meter value={gain * 0.9} label="Output level" /></div>
        </div>
      </div>
    </div>
  );
}

function SurfacesPart() {
  return (
    <Part n={4} id="surfaces" title="Surfaces" lede="Five levels, back to front. A panel picks a level; it never invents its own glass.">
      <div className="bk-surface-row">{SURFACES.map((s) => <SurfaceTile key={s.id} s={s} />)}</div>
      <DockSample />
    </Part>
  );
}

// ---------- 5. Shape and space ----------

function ShapePart() {
  return (
    <Part n={5} id="shape" title="Shape and space" lede="Gently rounded, never bubbly. One rhythm of gaps, so every panel lines up with the next.">
      <div className="bk-three">
        <GlassCard variant="panel" className="bk-card">
          <SectionHeading title="Radius" meta="× --radius-scale" />
          <div className="bk-radii">
            {RADII.map((r) => (
              <figure key={r.chain[0]} className="bk-radius">
                <div className="bk-radius-box" style={{ borderRadius: varChain(r.chain) }} aria-hidden="true" />
                <figcaption><span className="bk-swatch-label">{r.label}</span><TokenLine chain={r.chain} /></figcaption>
              </figure>
            ))}
          </div>
        </GlassCard>
        <GlassCard variant="panel" className="bk-card">
          <SectionHeading title="Hairlines" meta="1 px" />
          <div className="bk-lines">
            {HAIRLINES.map((h) => (
              <figure key={h.chain[0]} className="bk-line">
                <div className="bk-line-rule" style={{ background: varChain(h.chain) }} aria-hidden="true" />
                <figcaption><span className="bk-swatch-label">{h.label}</span><TokenLine chain={h.chain} /></figcaption>
              </figure>
            ))}
            <figure className="bk-line">
              <Divider look="bead" />
              <figcaption><span className="bk-swatch-label">Divider</span><code className="bk-token-name">--divider-thickness</code></figcaption>
            </figure>
          </div>
        </GlassCard>
        <GlassCard variant="panel" className="bk-card">
          <SectionHeading title="Space and rhythm" meta="--space-* · form" />
          <div className="bk-bars">
            {[...SPACES, ...RHYTHM].map((s) => (
              <div key={s.chain[0]} className="bk-bar-row">
                <span className="bk-swatch-label">{s.label}</span>
                <span className="bk-bar" style={{ width: varChain(s.chain) }} aria-hidden="true" />
                <TokenLine chain={s.chain} />
              </div>
            ))}
          </div>
        </GlassCard>
      </div>
    </Part>
  );
}

// ---------- 6. Motion ----------

function EaseCurve() {
  const t = useToken(['--ease']);
  const b = parseBezier(t.value) ?? [0.22, 0.8, 0.24, 1];
  const p = easePath(b, 100);
  const top = (1 - p.maxY) * 100 - 6, h = (p.maxY - p.minY) * 100 + 12;
  return (
    <figure className="bk-ease">
      <svg viewBox={`-6 ${top.toFixed(1)} 112 ${h.toFixed(1)}`} role="img" aria-label={`The ease curve, cubic-bezier(${b.join(', ')})`}>
        <rect x="0" y="0" width="100" height="100" className="bk-ease-frame" />
        <line x1="0" y1="100" x2={b[0] * 100} y2={(1 - b[1]) * 100} className="bk-ease-handle" />
        <line x1="100" y1="0" x2={b[2] * 100} y2={(1 - b[3]) * 100} className="bk-ease-handle" />
        <path d={p.d} className="bk-ease-path" />
        <circle cx={b[0] * 100} cy={(1 - b[1]) * 100} r="2.2" className="bk-ease-dot" />
        <circle cx={b[2] * 100} cy={(1 - b[3]) * 100} r="2.2" className="bk-ease-dot" />
      </svg>
      <figcaption><TokenLine chain={['--ease']} /></figcaption>
    </figure>
  );
}

function MotionPart() {
  return (
    <Part n={6} id="motion" title="Motion" lede="One curve for everything: it starts quick and settles soft. Nothing loops for attention.">
      <div className="bk-two">
        <GlassCard variant="panel" className="bk-card">
          <SectionHeading title="The curve" meta="--ease" />
          <EaseCurve />
        </GlassCard>
        <GlassCard variant="panel" className="bk-card">
          <SectionHeading title="Hover it" meta="0.6 s · --ease" />
          <div className="bk-hover-demo" tabIndex={0} role="img" aria-label="A dot that glides across on hover or focus, on the ease curve">
            <span className="bk-hover-dot" />
          </div>
          <ul className="bk-rules">
            <li><Badge tone="info">Calm</Badge> Calm stills ambient motion (glows, drifts, the divider light); a press still answers.</li>
            <li><Badge tone="ours">Reduced motion</Badge> Reduce Motion turns movement into a quick fade, or none; nothing slides or bounces.</li>
          </ul>
        </GlassCard>
      </div>
    </Part>
  );
}

// ---------- 7. Focus and states ----------

function FocusPart() {
  const [name, setName] = useState('Night drive');
  const [chip, setChip] = useState('Scenes');
  const [row, setRow] = useState('b');
  return (
    <Part n={7} id="focus" title="Focus and states" lede="Focus is one designed holo ring, never the browser outline. A pick is a soft fill, never a side stripe.">
      <div className="bk-two">
        <GlassCard variant="panel" className="bk-card">
          <SectionHeading title="Focus ring" meta="shown held, as a key would" />
          <div className="bk-states">
            <figure className="bk-state"><div className="bk-state-stage bk-ring-btn"><PillButton tabIndex={-1}>Button</PillButton></div><figcaption><code className="bk-token-name">--focus-ring</code></figcaption></figure>
            <figure className="bk-state"><div className="bk-state-stage bk-ring-field"><TextField label="Field" value={name} onChange={setName} /></div><figcaption><code className="bk-token-name">--focus-ring</code></figcaption></figure>
            <figure className="bk-state"><div className="bk-state-stage bk-ring-row"><PickList label="Row" items={[{ id: 'a', label: 'Row with focus' }, { id: 'b', label: 'Next row' }]} onPick={() => {}} /></div><figcaption><code className="bk-token-name">--focus-ring-inset</code></figcaption></figure>
          </div>
          <Note>Press Tab anywhere on this page to see the real thing. <Keycap>Tab</Keycap> <Keycap>Shift</Keycap><Keycap>Tab</Keycap></Note>
        </GlassCard>
        <GlassCard variant="panel" className="bk-card">
          <SectionHeading title="States" meta="rest · hover · pressed · picked · disabled" />
          <div className="bk-states">
            <figure className="bk-state"><div className="bk-state-stage"><PillButton>Rest</PillButton></div><figcaption>Rest</figcaption></figure>
            <figure className="bk-state"><div className="bk-state-stage bk-hover-held"><PillButton tabIndex={-1}>Hover</PillButton></div><figcaption>Hover · --hairline-hover</figcaption></figure>
            <figure className="bk-state"><div className="bk-state-stage"><PillButton pressed>Pressed</PillButton></div><figcaption>Pressed · aria-pressed</figcaption></figure>
            <figure className="bk-state"><div className="bk-state-stage"><PillButton disabled>Disabled</PillButton></div><figcaption>Disabled · 45%</figcaption></figure>
          </div>
          <GroupLabel>Picked: a soft fill and brighter ink</GroupLabel>
          <ChipRow>{['All', 'Presets', 'Scenes'].map((c) => <Chip key={c} label={c} active={chip === c} onClick={() => setChip(c)} />)}</ChipRow>
          <PickList label="Picked row" value={row} onPick={setRow}
            items={[{ id: 'a', label: 'Kick' }, { id: 'b', label: 'Pad', meta: 'picked' }, { id: 'c', label: 'Bass' }, { id: 'd', label: 'Archived', disabled: true }]} />
        </GlassCard>
      </div>
    </Part>
  );
}

// ---------- 8. Icons ----------

const ICONS = iconExports(maia as unknown as Record<string, unknown>);

function IconsPart() {
  return (
    <Part n={8} id="icons" title="Icons" lede={`${ICONS.length} line icons on a 24 grid, 1.7 stroke, round ends. They take the ink of their text.`}>
      <div className="bk-icons">
        {ICONS.map(({ id, name }) => {
          const Icon = (maia as unknown as Record<string, (p: { size?: number }) => ReactNode>)[id]!;
          return (
            <figure key={id} className="bk-icon" title={id}>
              <Icon size={20} />
              <figcaption>{name}</figcaption>
            </figure>
          );
        })}
      </div>
    </Part>
  );
}

// ---------- 9. In use ----------

function InUsePart() {
  const [q, setQ] = useState('');
  const [track, setTrack] = useState('pad');
  const [send, setSend] = useState(0.35);
  const [loop, setLoop] = useState(true);
  const [view, setView] = useState<'clips' | 'mixer'>('clips');
  return (
    <Part n={9} id="in-use" title="In use" lede="A screen made of nothing but maia-ui parts, in the dock look.">
      <div className="bk-screen">
        <GlassCard className="bk-screen-bar">
          <Brand name="ozo" />
          <div className="bk-screen-search"><SearchField value={q} onChange={setQ} placeholder="Find a sound" /></div>
          <StatusPill on>Live</StatusPill>
          <IconButton size="sm" aria-label="Play"><PlayIcon size={13} /></IconButton>
          <IconButton size="sm" aria-label="Settings"><GearIcon size={13} /></IconButton>
        </GlassCard>
        <div className="bk-screen-cards">
          <div className="bk-dock">
            <div className="bk-dock-head"><SectionHeading title="Tracks" meta="4" /><IconButton size="sm" aria-label="Add a track"><PlusIcon size={13} /></IconButton></div>
            <PickList label="Tracks" value={track} onPick={setTrack} items={[
              { id: 'kick', label: 'Kick', meta: <Badge tone="live" dot>on</Badge> }, { id: 'pad', label: 'Pad', meta: '-6 dB' },
              { id: 'bass', label: 'Bass', meta: '-9 dB' }, { id: 'vox', label: 'Vox', meta: <Badge tone="warn">clip</Badge> },
            ]} />
          </div>
          <div className="bk-dock">
            <div className="bk-dock-head"><SectionHeading title="Pad" meta="channel" /><IconButton size="sm" aria-label="Search the pad's presets"><SearchIcon size={13} /></IconButton></div>
            <div className="bk-section-box">
              <Segmented label="View" value={view} options={[{ value: 'clips', label: 'Clips' }, { value: 'mixer', label: 'Mixer' }]} onChange={setView} />
              <Slider label="Reverb send" value={send} min={0} max={1} step={0.01} display={`${Math.round(send * 100)}%`} onChange={setSend} />
              <Toggle label="Loop" description="Repeat the clip until stopped." checked={loop} onChange={setLoop} />
            </div>
            <div className="bk-well"><Meter value={0.58} peak={0.82} label="Pad level" /></div>
            <div className="bk-screen-actions"><PillButton size="sm">Duplicate</PillButton><PillButton size="sm" pressed={loop} onClick={() => setLoop((l) => !l)}>Loop</PillButton></div>
          </div>
        </div>
      </div>
    </Part>
  );
}

/** The brand kit page: every part of maia-ui's design language, live. */
export function BrandKitSection() {
  const root = useRef<HTMLDivElement>(null);
  const values = useLiveTokens(root);
  return (
    <Live.Provider value={values}>
      <div ref={root} className="brand-kit">
        <Cover />
        <ColourPart />
        <TypePart />
        <SurfacesPart />
        <ShapePart />
        <MotionPart />
        <FocusPart />
        <IconsPart />
        <InUsePart />
      </div>
    </Live.Provider>
  );
}
