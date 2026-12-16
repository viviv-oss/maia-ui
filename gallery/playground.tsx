// The Playground (gallery, 15 Dec 2026): the home page of maia-ui's workbench. On the left a Storybook-style library
// (maia-ui's TreeNav: Compose, then a folder per kind of component, with a search); pick a component and its gallery
// card stands on its own on the stage, pick a folder and its cards sit in a grid. Compose (#playground) is the panel
// builder: build a panel out of maia-ui's components, change any prop or theme token live, and see it at a phone's, a
// tablet's or any width, in each brand. The brand, the width or device frame and your token changes apply in both.
// Laid out like holo-arsenal's dock (a bar of the things you do to the whole look, then cards). Every control here is
// maia-ui's own: PropFields draws the inspector from the registry's specs. The model (registry, link, code) is
// playground-model.ts; the library's folders and routes are library.ts and routes.ts.
import { Fragment, useEffect, useLayoutEffect, useMemo, useRef, useState, useSyncExternalStore, type ComponentType, type CSSProperties, type RefObject } from 'react';
import {
  BRANDS, brandById, brandCss, brandTokens, CodeBlock, ColorPicker, CopyButton, Dial, DialField, Divider, FloatPanel, History, IconButton, LockToggle, Note,
  PanelLayer, Param, PillButton, PlayButton, PrimaryButton, PropFields, RemixBar, ResizeGrip, RestoreIcon, SectionHeading, Segmented, Select, Slider,
  CloseIcon, ChevronUpIcon, DeviceFrame, PlusIcon, Tabs, TextField, Toggle, XYPad, flipSnapshot, usePanels,
  Badge, BottomSheet, Chip, ChipRow, EffectsToggle, ErrorBoundary, Kbd, LinkButton, Popover, ScrollArea, SearchField, TreeNav,
  type FieldValue, type SheetDetent, type Slot, type Snapshots,
} from '../src/index';
import {
  DEVICE_OF, KIND_TOKENS, REGISTRY, START, WIDTHS, tokenText, tokenValue, type TokenSpec, decode, encode, entry, itemCode, move, newItem, panelCode, sanitize, tokensCode,
  type Columns, type Frame, type Item, type Kind, type PlayState, type Width,
} from './playground-model';
import {
  COMPOSE, FILTERS, filterEntries, LIB_STORE, docsFile, folderById, folderNode, libEntries, libraryTree, matchedFolders, nodeHash, placeHash, placeNode, readMemory, resolvePlace,
  stepEntry, type LibEntry, type LibMemory, type LibPlace,
} from './library';
import { folderLayout, placeCards, rowSpan } from './masonry';
import { libHash, parseRoute, type Route } from './routes';
import { SHORTCUTS, shortcutFor, type ShortcutAction, type ShortcutState } from './shortcuts';
import './playground.css';

const STORE = 'maia.playground.v1';
const HASH = '#playground';

// ---------- the tokens you can change ----------

const EASES = [
  { value: 'cubic-bezier(0.22, 0.8, 0.24, 1)', label: 'Standard' },
  { value: 'cubic-bezier(0.34, 1.4, 0.64, 1)', label: 'Springy' },
  { value: 'cubic-bezier(0.4, 0, 0.2, 1)', label: 'Even' },
  { value: 'linear', label: 'Linear' },
];
const TOKENS: TokenSpec[] = [
  { group: 'Colour', kind: 'color', id: '--accent', label: 'Accent', default: '#8fb3ff' },
  { group: 'Colour', kind: 'color', id: '--dial-arc-1', label: 'Fill start (Dial, Slider)', default: '#8fb3ff' },
  { group: 'Colour', kind: 'color', id: '--dial-arc-2', label: 'Fill middle', default: '#8fb3ff' },
  { group: 'Colour', kind: 'color', id: '--dial-arc-3', label: 'Fill end', default: '#8fb3ff' },
  { group: 'Colour', kind: 'color', id: '--dial-tip', label: 'Tip', default: '#f6f6f3' },
  { group: 'Colour', kind: 'color', id: '--field', label: 'Field', default: '#040405' },
  { group: 'Colour', kind: 'color', id: '--ink', label: 'Ink', default: '#f6f6f3' },
  { group: 'Colour', kind: 'color', id: '--focus', label: 'Focus ring', default: '#8fb3ff' },
  { group: 'Shape', kind: 'number', id: '--radius-scale', label: 'Corner roundness', min: 0, max: 2, step: 0.05, default: 1 },
  { group: 'Shape', kind: 'number', id: '--control-height', label: 'Control height', min: 24, max: 44, step: 1, unit: 'px', default: 30, suffix: 'px' },
  { group: 'Shape', kind: 'number', id: '--slider-thumb', label: 'Slider thumb', min: 12, max: 32, step: 1, unit: 'px', default: 20, suffix: 'px' },
  { group: 'Shape', kind: 'number', id: '--slider-height', label: 'Slider groove', min: 2, max: 12, step: 1, unit: 'px', default: 6, suffix: 'px' },
  { group: 'Motion', kind: 'choice', id: '--ease', label: 'Easing', options: EASES, default: EASES[0].value },
];
const HEX = /^#[0-9a-f]{6}$/i;

// ---------- one component, live ----------

const WAVES = ['sine', 'saw', 'square', 'noise'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));
const MODES = ['mono', 'poly', 'legato'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));

function Live({ item, set }: { item: Item; set: (p: Record<string, FieldValue>) => void }) {
  const p = item.props, s = (k: string) => String(p[k] ?? ''), num = (k: string) => Number(p[k] ?? 0);
  switch (item.kind) {
    case 'dial': return <DialField label={s('label')} value={num('value')} show={s('value')} size={num('size')} defaultValue={40} disabled={!!p.disabled} onChange={(v) => set({ value: v })} />;
    case 'knob': return <Param label={s('label')} value={num('value')} min={0.5} max={3} step={0.05} unit={s('unit')} defaultValue={1} variant="dial"
      look={p.look === 'line' ? 'line' : 'hardware'} layout={p.layout === 'stacked' ? 'stacked' : 'beside'} onChange={(v) => set({ value: v })} />;
    case 'slider': return <Slider look={p.look === 'line' ? 'line' : 'hardware'} label={s('label')} value={num('value')} min={0} max={100} step={1} defaultValue={60}
      display={`${num('value')}`} orientation={p.orientation === 'vertical' ? 'vertical' : 'horizontal'} origin={p.centre ? 50 : undefined} disabled={!!p.disabled} onChange={(v) => set({ value: v })} />;
    case 'select': return <Select label={s('label')} value={s('value')} options={WAVES} layout={(['stack', 'row', 'bare'] as const).find((x) => x === p.layout) ?? 'stack'} wide={!!p.wide} onChange={(v) => set({ value: v })} />;
    case 'segmented': return <Segmented label={s('label')} value={s('value')} options={MODES} showLabel={!!p.showLabel} wide={!!p.wide} onChange={(v) => set({ value: v })} />;
    case 'toggle': return <Toggle label={s('label')} description={s('description') || undefined} checked={!!p.checked} onChange={(v) => set({ checked: v })} />;
    case 'divider': return <Divider look={(['spotlight', 'lean', 'bead'] as const).find((x) => x === p.look) ?? 'spotlight'} tone={(['neutral', 'attention', 'live'] as const).find((x) => x === p.tone) ?? 'neutral'} follow={!!p.follow} />;
    case 'button': {
      const size = p.size === 'sm' ? 'sm' : undefined;
      return p.variant === 'pill' ? <PillButton size={size} danger={!!p.danger}>{s('text')}</PillButton> : <PrimaryButton size={size} danger={!!p.danger}>{s('text')}</PrimaryButton>;
    }
    case 'play': return <PlayButton playing={!!p.playing} stopKind={p.stopKind === 'stop' ? 'stop' : 'pause'} small={!!p.small} onClick={() => set({ playing: !p.playing })} />;
    case 'text': return <TextField label={s('label')} labelStyle="control" value={s('value')} placeholder={s('placeholder')} onChange={(v) => set({ value: v })} />;
    case 'color': return <ColorPicker label={s('label')} value={HEX.test(s('value')) ? s('value') : '#7cf3ff'} onChange={(v) => set({ value: v })} />;
    case 'xy': return <XYPad label={s('label')} x={num('x')} y={num('y')} display={`${num('x').toFixed(2)} · ${num('y').toFixed(2)}`} effects={false} onChange={(x, y) => set({ x: +x.toFixed(2), y: +y.toFixed(2) })} />;
    case 'heading': return <SectionHeading title={s('title')} meta={s('meta') || undefined} />;
  }
}

const WIDE: ReadonlySet<Kind> = new Set(['heading', 'divider', 'xy', 'color', 'segmented']);

// ---------- the panel you build ----------

interface PanelProps { state: PlayState; selected: string | null; onSelect: (uid: string) => void; onItem: (uid: string, p: Record<string, FieldValue>) => void; onMove: (i: number, by: number) => void; onRemove: (uid: string) => void }

function Composed({ state, selected, onSelect, onItem, onMove, onRemove }: PanelProps) {
  const { items } = state;
  return (
    <div className="pg-grid" data-columns={state.columns}>
      {items.length === 0 ? <Note>Nothing here yet: add a component from the list.</Note> : null}
      {items.map((item, i) => {
        const name = entry(item.kind).name;
        return (
          <div key={item.uid} className="pg-item" data-kind={item.kind} data-wide={WIDE.has(item.kind) || (item.kind === 'slider' && item.props.orientation !== 'vertical' && state.columns !== 'auto') || undefined}
            style={item.tokens as CSSProperties | undefined} data-selected={selected === item.uid || undefined} onPointerDownCapture={() => onSelect(item.uid)} onFocusCapture={() => onSelect(item.uid)}>
            <div className="pg-item-bar" role="group" aria-label={`${name}, place ${i + 1} of ${items.length}`}>
              <span className="pg-item-name">{name}</span>
              <IconButton size="sm" aria-label={`Move ${name} up`} title="Move up" disabled={i === 0} onClick={() => onMove(i, -1)}><ChevronUpIcon size={12} /></IconButton>
              <IconButton size="sm" className="pg-down" aria-label={`Move ${name} down`} title="Move down" disabled={i === items.length - 1} onClick={() => onMove(i, 1)}><ChevronUpIcon size={12} /></IconButton>
              <IconButton size="sm" aria-label={`Remove ${name}`} title="Remove" onClick={() => onRemove(item.uid)}><CloseIcon size={12} /></IconButton>
            </div>
            <div className="pg-item-body"><Live item={item} set={(p) => onItem(item.uid, p)} /></div>
          </div>
        );
      })}
    </div>
  );
}

function Framed(props: PanelProps) {
  const { state } = props;
  if (state.frame === 'card') return (
    <div className="glass-card panel pg-card">
      <h4 className="pg-panel-title">{state.title}</h4>
      <Composed {...props} />
    </div>
  );
  return (
    <section className="pg-dock-card" aria-label={state.title}>
      <h4 className="pg-panel-title">{state.title}</h4>
      <Divider className="pg-card-rule" />
      <Composed {...props} />
    </section>
  );
}

/** The panel floating on the page (frame "float"): a real FloatPanel in the Playground's PanelLayer. */
function Floating(props: PanelProps & { onBack: () => void }) {
  const panels = usePanels();
  const open = panels.isOpen('pg-panel');
  return (
    <>
      <div className="pg-float-note">
        <Note>{open ? 'Your panel is floating on the page: drag its header, dock it to a side, or resize it.' : 'Your panel is closed.'}</Note>
        <div className="pg-row">
          {open ? null : <PrimaryButton size="sm" onClick={() => panels.open('pg-panel')}>Open it</PrimaryButton>}
          <PillButton size="sm" onClick={props.onBack}>Back in the frame</PillButton>
        </div>
      </div>
      <FloatPanel id="pg-panel" title={props.state.title} defaultOpen defaultRect={{ x: 120, y: 140, w: 360, h: 460 }} min={{ w: 240, h: 160 }} docks={['left', 'right']}>
        <div className="pg-float-body"><Composed {...props} /></div>
      </FloatPanel>
    </>
  );
}

// ---------- the library: a card on its own, or a folder of them ----------

/** One gallery card (main.tsx's SECTIONS). */
export interface LibSection { id: string; name: string; slug: string; Comp: ComponentType }

const PHONE = '(max-width: 720px)';
const phoneQuery = () => (typeof matchMedia === 'function' ? matchMedia(PHONE) : null);
const onPhoneChange = (f: () => void) => { const q = phoneQuery(); q?.addEventListener('change', f); return () => q?.removeEventListener('change', f); };
const isPhone = () => phoneQuery()?.matches ?? false;

function loadMemory(): LibMemory {
  try { return readMemory(localStorage.getItem(LIB_STORE)); } catch { return readMemory(null); }
}

/** The route to open: the address's, or (with a bare address) the last one kept. */
function firstRoute(): Route {
  const r = parseRoute(location.hash);
  if (r.page === 'library' && !r.folder && !r.slug) { const last = loadMemory().last; if (last) return parseRoute(last); }
  return r;
}

/** The previous and next arrows beside a page's title (Alt+Up and Alt+Down do the same). */
function StepArrows({ prev, next }: { prev: LibEntry | null; next: LibEntry | null }) {
  const to = (e: LibEntry | null) => () => { if (e) location.hash = libHash(e.folder, e.slug); };
  return (
    <span className="pg-lib-step" role="group" aria-label="Previous and next component">
      <IconButton size="sm" className="pg-prev" aria-label={prev ? `Previous: ${prev.name}` : 'Previous component'} title={prev ? `${prev.name} (Alt+Up)` : undefined}
        disabled={!prev} onClick={to(prev)}><ChevronUpIcon size={12} /></IconButton>
      <IconButton size="sm" className="pg-next" aria-label={next ? `Next: ${next.name}` : 'Next component'} title={next ? `${next.name} (Alt+Down)` : undefined}
        disabled={!next} onClick={to(next)}><ChevronUpIcon size={12} /></IconButton>
    </span>
  );
}

function LibraryHead({ place, count, prev, next }: { place: LibPlace; count: number; prev: LibEntry | null; next: LibEntry | null }) {
  const f = folderById(place.folder)!;
  if (place.entry) return (
    <header className="pg-lib-head">
      <LinkButton href={libHash(f.id)} variant="plain" className="pg-lib-crumb">{f.label}</LinkButton>
      <div className="pg-lib-title"><h2 className="pg-lib-name">{place.entry.name}</h2><StepArrows prev={prev} next={next} /></div>
      <div className="pg-lib-meta"><Badge>{f.label}</Badge><code className="pg-lib-docs" title="Its docs, in the maia-ui repo">{docsFile(place.entry)}</code></div>
    </header>
  );
  return (
    <header className="pg-lib-head">
      <span className="pg-tag">Folder</span>
      <div className="pg-lib-title"><h2 className="pg-lib-name">{f.label}</h2><StepArrows prev={prev} next={next} /></div>
      <p className="pg-lib-blurb">{f.blurb} {count} {count === 1 ? 'component' : 'components'}; open one by its title.</p>
    </header>
  );
}

function LibraryBody({ place, entries, sections }: { place: LibPlace; entries: readonly LibEntry[]; sections: readonly LibSection[] }) {
  const comp = (id: string) => sections.find((s) => s.id === id)?.Comp;
  if (place.entry) {
    const Comp = comp(place.entry.id);
    return Comp ? <ErrorBoundary resetKey={place.entry.id} title={`${place.entry.name} crashed`}><div className="pg-lib-one"><Comp /></div></ErrorBoundary> : null;
  }
  return <FolderGrid list={entries.filter((e) => e.folder === place.folder)} comp={comp} />;
}

/** A folder's cards, balanced: columns of at least LIB_MIN px, each card dropped into the shortest column (gallery/
 *  masonry.ts), wide ones across two. It measures the cards (layout size, so a device frame's scale does not matter)
 *  and places them on a grid of thin rows; until it has measured, the CSS lays them out in plain rows. A card whose
 *  content is wider than one column is widened too, so nothing gets squeezed. */
const LIB_MIN = 360, LIB_GAP = 18;
const sameHeights = (a: Record<string, number>, b: Record<string, number>) => {
  const ka = Object.keys(a), kb = Object.keys(b);
  return ka.length === kb.length && ka.every((k) => a[k] === b[k]);
};

function FolderGrid({ list, comp }: { list: readonly LibEntry[]; comp: (id: string) => ComponentType | undefined }) {
  const grid = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [heights, setHeights] = useState<Record<string, number>>({});
  const [grown, setGrown] = useState<ReadonlySet<string>>(() => new Set());
  const ids = list.map((e) => e.id).join(' ');
  useLayoutEffect(() => {
    const el = grid.current;
    if (!el) return;
    const cards = () => [...el.children].filter((c): c is HTMLElement => c instanceof HTMLElement && !!c.dataset.card);
    const measure = () => {
      const w = el.clientWidth;
      setWidth((old) => (old === w ? old : w));
      const next: Record<string, number> = {};
      const over: string[] = [];
      for (const c of cards()) {
        next[c.dataset.card!] = c.offsetHeight;
        if (c.scrollWidth > c.clientWidth + 1) over.push(c.dataset.card!);
      }
      setHeights((old) => (sameHeights(old, next) ? old : next));
      if (over.length) setGrown((old) => (over.every((id) => old.has(id)) ? old : new Set([...old, ...over])));
    };
    measure();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    for (const c of cards()) ro.observe(c);
    return () => ro.disconnect();
  }, [ids]);

  const wide = (e: LibEntry) => e.wide || grown.has(e.id);
  const ready = width > 0 && list.every((e) => heights[e.id] !== undefined);
  const rows = list.map((e) => rowSpan(heights[e.id] ?? 0, LIB_GAP));
  // The column count comes from each card's own wide-ness (not what grew when measured), so it never feeds back.
  const layout = folderLayout(list.map((e, i) => ({ rows: rows[i]!, wide: e.wide, full: e.full })), width, LIB_MIN, LIB_GAP);
  const cols = layout.cols;
  const { spots } = layout.allWide ? layout : placeCards(list.map((e, i) => ({ rows: rows[i]!, wide: wide(e), full: e.full })), cols);
  return (
    <div ref={grid} className="pg-lib-grid" data-masonry={ready || undefined} data-columns={cols}
      style={ready ? { gridTemplateColumns: `repeat(${cols}, minmax(0, 1fr))` } : undefined}>
      {list.map((e, i) => {
        const Comp = comp(e.id), at = spots[i]!;
        return (
          <article key={e.id} className="pg-lib-card" aria-label={e.name} data-card={e.id} data-wide={wide(e) || undefined}
            style={ready ? { gridColumn: `${at.col} / span ${at.span}`, gridRow: `${at.row} / span ${rows[i]}` } : undefined}>
            <h3 className="pg-lib-card-title"><LinkButton href={libHash(e.folder, e.slug)} variant="plain" title={`Open ${e.name} on its own`}>{e.name}</LinkButton></h3>
            {Comp ? <ErrorBoundary resetKey={e.id} title={`${e.name} crashed`}><Comp /></ErrorBoundary> : null}
          </article>
        );
      })}
    </div>
  );
}

// ---------- the playground ----------

function initial(): PlayState {
  const h = location.hash.startsWith(`${HASH}/`) ? decode(location.hash.slice(HASH.length + 1)) : null;
  if (h) return h;
  try { const s = localStorage.getItem(STORE); if (s) return sanitize(JSON.parse(s)); } catch { /* none kept */ }
  return START;
}

export function Playground({ sections }: { sections: readonly LibSection[] }) {
  return <PanelLayer page="playground" storageKey="maia.playground.panels.v1" cssVars={false}><PlaygroundBody sections={sections} /></PanelLayer>;
}

function PlaygroundBody({ sections }: { sections: readonly LibSection[] }) {
  const [state, setState] = useState<PlayState>(initial);
  const [selected, setSelected] = useState<string | null>(state.items[1]?.uid ?? null);
  const [tab, setTab] = useState<'item' | 'tokens' | 'code'>('item');
  const [locks, setLocks] = useState<Set<string>>(new Set());
  const [slot, setSlot] = useState<Slot>('A');
  const [slots, setSlots] = useState<Snapshots<PlayState>>({ A: null, B: null });
  const history = useMemo(() => new History<PlayState>(), []);
  const [, bump] = useState(0);
  const change = (next: PlayState) => { history.record(state); setState(next); bump((n) => n + 1); };
  const patch = (p: Partial<PlayState>) => change({ ...state, ...p });

  // Where you are: the library (a folder or one card) or Compose (the panel builder).
  const entries = useMemo(() => libEntries(sections.map((s) => s.id)), [sections]);
  const [route, setRoute] = useState<Route>(firstRoute);
  const [memory, setMemory] = useState<LibMemory>(loadMemory);
  const [query, setQuery] = useState('');
  const [detent, setDetent] = useState<SheetDetent>('peek');
  const phone = useSyncExternalStore(onPhoneChange, isPhone, () => false);
  const compose = route.page === 'playground';
  const place = route.page === 'library' ? resolvePlace(route, entries) : null;
  const here = place ? placeHash(place) : HASH;
  const remember = (p: Partial<LibMemory>) => setMemory((m) => ({ ...m, ...p }));
  useEffect(() => {
    // The Playground stays mounted now, so a #playground/<data> link opened in this tab (pasted, or Back) loads its panel
    // here; before, the page remounted and initial() read it.
    const on = () => {
      const r = firstRoute();
      if (r.page === 'playground' && r.data) { const d = decode(r.data); if (d) setState(d); }
      setRoute(r); scrollTo(0, 0);
    };
    addEventListener('hashchange', on);
    return () => removeEventListener('hashchange', on);
  }, []);
  // A library address is made whole (an old #/<slug> link gets its folder), kept as the last place, and its folder opens.
  useEffect(() => {
    if (place && !place.missing && location.hash !== here) window.history.replaceState(null, '', `${location.pathname}${location.search}${here}`);
    setMemory((m) => {
      const f = place ? folderNode(place.folder) : null;
      return { ...m, last: here, open: f && !m.open.includes(f) ? [...m.open, f] : m.open };
    });
  }, [here, place?.missing]);
  useEffect(() => { try { localStorage.setItem(LIB_STORE, JSON.stringify(memory)); } catch { /* storage full or off */ } }, [memory]);

  const merged = useMemo(() => brandTokens(state.brand, state.tokens), [state.brand, state.tokens]);
  // The brand and your changes go on :root, as a brand's stylesheet would, so menus and popovers get them too.
  useEffect(() => {
    let el = document.getElementById('pg-brand') as HTMLStyleElement | null;
    if (!el) { el = document.createElement('style'); el.id = 'pg-brand'; document.head.append(el); }
    el.textContent = brandCss(merged, ':root');
    document.documentElement.dataset.brand = state.brand;
  }, [merged, state.brand]);
  useEffect(() => () => { document.getElementById('pg-brand')?.remove(); delete document.documentElement.dataset.brand; }, []);
  // Kept as you go: in this browser, and (in Compose) in the address, so a reload or a copied link opens the same panel.
  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* storage full or off */ }
    if (compose) window.history.replaceState(null, '', `${location.pathname}${location.search}${HASH}/${encode(state)}`);
  }, [state, history, compose]);

  const item = state.items.find((i) => i.uid === selected) ?? null;
  const setItem = (uid: string, p: Record<string, FieldValue>) => change({ ...state, items: state.items.map((i) => (i.uid === uid ? { ...i, props: { ...i.props, ...p } } : i)) });
  const add = (k: Kind) => { const it = newItem(k); history.cut(); change({ ...state, items: [...state.items, it] }); setSelected(it.uid); setTab('item'); };
  const remove = (uid: string) => { history.cut(); change({ ...state, items: state.items.filter((i) => i.uid !== uid) }); if (selected === uid) setSelected(null); };
  const reorder = (i: number, by: number) => { history.cut(); change({ ...state, items: move(state.items, i, by) }); };
  const setToken = (id: string, v: string) => change({ ...state, tokens: { ...state.tokens, [id]: v } });
  const resetToken = (id: string) => { const t = { ...state.tokens }; delete t[id]; change({ ...state, tokens: t }); };
  const setItemToken = (uid: string, id: string, v: string | null) => change({ ...state, items: state.items.map((i) => {
    if (i.uid !== uid) return i;
    const t = { ...(i.tokens ?? {}) };
    if (v === null) delete t[id]; else t[id] = v;
    return { ...i, tokens: t };
  }) });

  // Remix: new shapes and a new run of colours along the fills, leaving locked tokens as they are.
  const remix = () => {
    const t = { ...state.tokens };
    const r = (lo: number, hi: number, step: number) => Math.round((lo + Math.random() * (hi - lo)) / step) * step;
    const hue = Math.random() * 360;
    const hsl = (h: number, sat = 0.85, l = 0.7) => {
      const a = sat * Math.min(l, 1 - l);
      const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
      return `#${f(0)}${f(8)}${f(4)}`;
    };
    const next: Record<string, string> = {
      '--radius-scale': String(r(0.3, 1.8, 0.05)), '--control-height': `${r(26, 40, 1)}px`, '--slider-thumb': `${r(14, 28, 1)}px`, '--slider-height': `${r(3, 10, 1)}px`,
      '--dial-arc-1': hsl(hue), '--dial-arc-2': hsl(hue + 45), '--dial-arc-3': hsl(hue + 90), '--accent': hsl(hue + 45),
    };
    for (const [k, v] of Object.entries(next)) if (!locks.has(k)) t[k] = v;
    history.cut(); change({ ...state, tokens: t });
  };

  const copyLink = () => {
    const tail = compose ? `${HASH}/${encode(state)}` : here;
    void navigator.clipboard?.writeText(`${location.origin}${location.pathname}${location.search}${tail}`).catch(() => {});
  };
  const brand = brandById(state.brand);
  const panelProps: PanelProps = { state, selected, onSelect: setSelected, onItem: setItem, onMove: reorder, onRemove: remove };

  // The stage's width: Compose keeps its own in the panel's state; the library keeps its own (it fits the stage at first).
  const libWidth = memory.width;
  const width: Width | 'fit' = compose ? state.width : libWidth;
  const free = compose ? state.free : memory.free;
  const deviceOn = compose ? state.device : memory.device;
  const widthPx = width === 'fit' ? null : width === 'free' ? free : WIDTHS[width].px;
  const frameStyle: CSSProperties = widthPx ? { width: widthPx } : { width: '100%' };
  const device = deviceOn && width !== 'free' && width !== 'fit' && !(compose && state.frame === 'float') ? DEVICE_OF[width] : null;
  const setWidth = (w: Width | 'fit') => { if (compose) { if (w !== 'fit') patch({ width: w }); } else remember({ width: w }); };
  const setFree = (px: number) => { if (compose) patch({ free: px }); else remember({ free: px }); };
  const widthOptions = [...(compose ? [] : [{ value: 'fit' as const, label: 'Fit' }]), ...(Object.keys(WIDTHS) as Width[]).map((w) => ({ value: w, label: WIDTHS[w].label }))];
  const widthWord = width === 'fit' ? 'fits the stage' : WIDTHS[width].label.toLowerCase();

  const panel = state.frame === 'float' ? <Floating {...panelProps} onBack={() => patch({ frame: 'dock' })} /> : <Framed {...panelProps} />;
  const shown = compose ? panel : place ? <LibraryBody place={place} entries={entries} sections={sections} /> : null;

  // The tree: Compose, then the folders. A search opens every folder with a match.
  const tree = libraryTree(filterEntries(entries, memory.filter), query);
  const treeOpen = query.trim() || memory.filter !== 'all' ? matchedFolders(tree) : memory.open;
  const picked = compose ? COMPOSE : place ? placeNode(place) : null;
  const go = (id: string) => { const to = nodeHash(id, entries); if (location.hash !== to) location.hash = to; if (phone) setDetent('peek'); };
  const nav = (
    <>
      <div className="pg-search"><SearchField value={query} onChange={setQuery} placeholder={`Search ${entries.length} components`} label="Search the components" /></div>
      <div className="pg-filter" role="group" aria-label="Show">
        <ChipRow>
          {FILTERS.map((f) => (
            <Chip key={f.id} label={f.label} count={f.id === 'all' ? undefined : filterEntries(entries, f.id).length} active={memory.filter === f.id}
              onClick={() => remember({ filter: f.id, open: f.id === 'all' ? memory.open : [] })} />
          ))}
        </ChipRow>
      </div>
      <TreeNav label="Components" nodes={tree} open={treeOpen} selected={picked} onSelect={go}
        onOpenChange={(open) => { if (!query.trim()) remember({ open }); }} empty={`Nothing matches “${query}”.`} />
    </>
  );
  const hereName = compose ? 'Compose' : place?.entry ? place.entry.name : folderById(place?.folder)?.label ?? '';

  // The view and its shortcuts (gallery/shortcuts.ts): full screen hides the tree, the bar and the inspector; S and A
  // hide the sidebar and the inspector on their own. All three are kept in the library's memory.
  const full = memory.full;
  const sideOn = memory.sidebar && !full;
  const inspectOn = memory.inspector && !full;
  const [help, setHelp] = useState(false);
  const helpAnchor = useRef<HTMLElement>(null);
  const [wantSearch, setWantSearch] = useState(0);
  const prev = stepEntry(entries, compose ? null : place, -1);
  const next = stepEntry(entries, compose ? null : place, 1);
  const stepTo = (e: LibEntry | null) => { if (e) { const to = libHash(e.folder, e.slug); if (location.hash !== to) location.hash = to; } };
  const act = (a: ShortcutAction) => {
    if (a === 'prev') stepTo(prev);
    else if (a === 'next') stepTo(next);
    else if (a === 'full') remember({ full: !full });
    else if (a === 'leaveFull') remember({ full: false });
    // In full screen, S and A leave it with that panel showing.
    else if (a === 'sidebar') remember({ sidebar: full || !memory.sidebar, full: false });
    else if (a === 'inspector') remember({ inspector: full || !memory.inspector, full: false });
    else if (a === 'help') setHelp((h) => !h);
    else if (a === 'search') {
      // The search lives in the sidebar (or the phone's sheet): bring it back, then focus it once it is drawn.
      remember({ full: false, sidebar: true });
      if (phone) setDetent('full');
      setWantSearch((n) => n + 1);
    }
  };
  const keys = useRef<{ state: ShortcutState; act: (a: ShortcutAction) => void }>({ state: { full, help }, act });
  keys.current = { state: { full, help }, act };
  useEffect(() => {
    const on = (e: KeyboardEvent) => {
      const a = shortcutFor(e, keys.current.state);
      if (!a) return;
      // F, S and A are bare letters with no browser default: let every other window listener have them first (a pad
      // grid's computer keys switched on after this mounted registers later and runs after us), then act only if none did.
      if (a === 'full' || a === 'sidebar' || a === 'inspector') {
        setTimeout(() => { if (!e.defaultPrevented) keys.current.act(a); });
        return;
      }
      e.preventDefault();
      keys.current.act(a);
    };
    addEventListener('keydown', on);
    return () => removeEventListener('keydown', on);
  }, []);
  useEffect(() => {
    if (!wantSearch) return;
    const id = requestAnimationFrame(() => {
      const input = document.querySelector<HTMLInputElement>('.pg-search input');
      input?.focus(); input?.select();
    });
    return () => cancelAnimationFrame(id);
  }, [wantSearch]);
  const helpButton = (
    <span ref={helpAnchor as RefObject<HTMLSpanElement>} className="pg-help-anchor">
      <IconButton size="sm" className="pg-help" aria-label="Keyboard shortcuts" title="Keyboard shortcuts (?)" pressed={help} aria-haspopup="dialog"
        onClick={() => setHelp((h) => !h)}><span aria-hidden="true">?</span></IconButton>
    </span>
  );

  const tokensPane = (
    <>
      <Note>{brand.note} Your changes go over it; Remix leaves locked ones alone.</Note>
      {(['Colour', 'Shape', 'Motion'] as const).map((g) => (
        <div key={g} className="pg-token-group">
          <h3 className="pg-h">{g}</h3>
          <PropFields fields={TOKENS.filter((t) => t.group === g)} values={Object.fromEntries(TOKENS.map((t) => [t.id, tokenValue(t, merged)]))}
            onChange={(id, v) => setToken(id, tokenText(TOKENS.find((t) => t.id === id)!, v))}
            trailing={(f) => (
              <span className="pg-token-tools">
                {f.id in state.tokens ? <IconButton size="sm" aria-label={`Put ${f.label} back to the brand's`} title="Back to the brand's" onClick={() => resetToken(f.id)}><RestoreIcon size={12} /></IconButton> : null}
                <LockToggle label={f.label} locked={locks.has(f.id)} onChange={(on) => setLocks((l) => { const s = new Set(l); if (on) s.add(f.id); else s.delete(f.id); return s; })} />
              </span>
            )} />
        </div>
      ))}
    </>
  );

  return (
    <div className="pg" data-mode={compose ? 'compose' : 'library'} data-phone={phone || undefined} data-full={full || undefined}>
      {full ? (
        <div className="pg-full-tools" role="group" aria-label="Full screen">
          {helpButton}
          <IconButton size="sm" aria-label="Leave full screen" title="Leave full screen (Esc or F)" onClick={() => remember({ full: false })}><CloseIcon size={12} /></IconButton>
        </div>
      ) : (<>
      <header className="pg-bar">
        <div className="pg-bar-group pg-title">
          <h1>maia-ui</h1>
          <span className="pg-tag">{compose ? 'Compose' : 'Library'}</span>
        </div>
        <div className="pg-bar-group"><span className="pg-tag">Brand</span>
          <Segmented label="Brand" value={state.brand} options={BRANDS.map((b) => ({ value: b.id, label: b.name }))} onChange={(b) => patch({ brand: b })} />
        </div>
        <div className="pg-bar-group"><span className="pg-tag">Width</span>
          <Segmented label="Preview width" value={width} options={widthOptions} onChange={setWidth} />
          {compose ? null : <PillButton size="sm" pressed={memory.device} disabled={width === 'fit' || width === 'free'} title="In an iPhone, iPad or Mac frame (phone, tablet and desktop)"
            onClick={() => remember({ device: !memory.device })}>Device</PillButton>}
        </div>
        <div className="pg-bar-group pg-tools">
          <RemixBar onRemix={remix} canUndo={history.canUndo} canRedo={history.canRedo} size="sm"
            onUndo={() => { const v = history.undo(state); if (v) setState(v); bump((n) => n + 1); }}
            onRedo={() => { const v = history.redo(state); if (v) setState(v); bump((n) => n + 1); }}
            slot={slot} onSlot={(to) => { const r = flipSnapshot(slots, state, slot, to); setSlots(r.slots); setSlot(to); setState(r.show); }}
            onCopyLink={copyLink} onReset={() => { history.cut(); change(START); setSelected(START.items[1].uid); }} />
          <EffectsToggle />
          {helpButton}
        </div>
      </header>
      <Divider className="pg-bar-rule" />
      </>)}
      <Popover open={help} anchor={helpAnchor} onClose={() => setHelp(false)} matchWidth={false} align="end" maxHeight={440} label="Keyboard shortcuts" className="pg-keys">
        <h2 className="pg-h">Keyboard shortcuts</h2>
        <dl className="pg-keys-list">
          {SHORTCUTS.map((k) => (
            <div key={k.label} className="pg-keys-row">
              <dt>{k.chords.map((c, i) => <Fragment key={c}>{i ? <span className="pg-keys-or">or</span> : null}<Kbd chord={c} /></Fragment>)}</dt>
              <dd>{k.label}</dd>
            </div>
          ))}
        </dl>
        <p className="pg-keys-note">They wait while you type in a field.</p>
      </Popover>

      <div className="pg-body" data-side={sideOn && !(phone && !compose) ? 'on' : 'off'} data-inspect={inspectOn ? 'on' : 'off'}>
        {(phone && !compose) || !sideOn ? null : (
          <div className="pg-left">
            {phone ? null : (
              <nav className="pg-side pg-nav" aria-label="Library">
                <ScrollArea label="Components" focusable={false} maxHeight={compose ? '42vh' : 'calc(100vh - 120px)'}>
                  <div className="pg-nav-body">{nav}</div>
                </ScrollArea>
              </nav>
            )}
            {compose ? (
              <aside className="pg-side pg-add" aria-label="Add and arrange">
                <h2 className="pg-h">Add</h2>
                <div className="pg-add-list">
                  {REGISTRY.map((e) => <PillButton key={e.kind} size="sm" onClick={() => add(e.kind)} aria-label={`Add a ${e.name}`}><PlusIcon size={11} /> {e.name}</PillButton>)}
                </div>
                <h2 className="pg-h">Panel</h2>
                <div className="pg-fields">
                  <TextField label="Title" labelStyle="control" value={state.title} onChange={(v) => patch({ title: v })} />
                  <Segmented label="Frame" showLabel wide value={state.frame} options={[{ value: 'dock', label: 'Dock card' }, { value: 'card', label: 'Glass card' }, { value: 'float', label: 'Float' }] as { value: Frame; label: string }[]} onChange={(f) => patch({ frame: f })} />
                  <Toggle label="Device frame" description="Phone, tablet and desktop in an iPhone, iPad or Mac frame, at its real width, scaled to fit" checked={state.device} onChange={(on) => patch({ device: on })} />
                  <Segmented label="Columns" showLabel wide value={state.columns} options={[{ value: '1', label: 'One' }, { value: '2', label: 'Two' }, { value: 'auto', label: 'Fit' }] as { value: Columns; label: string }[]} onChange={(c) => patch({ columns: c })} />
                </div>
              </aside>
            ) : null}
          </div>
        )}

        <main className="pg-stage" aria-label="Preview">
          {place ? <LibraryHead place={place} count={entries.filter((e) => e.folder === place.folder).length} prev={prev} next={next} /> : null}
          {place?.missing ? <Note>Nothing in the library is called “{place.missing}”, so here is the {folderById(place.folder)?.label} folder.</Note> : null}
          <p className="pg-ruler">{device ? 'In a device frame' : widthPx ? `${widthPx} px` : 'Full width'} · {widthWord} · {brand.name}</p>
          {device ? (
            <div className="pg-device"><DeviceFrame device={device} title={compose ? state.title : hereName}><div className="pg-screen">{shown}</div></DeviceFrame></div>
          ) : (
            <div className="pg-frame" style={frameStyle} data-width={width}>
              {shown}
              {width === 'free' ? <ResizeGrip label="Resize the preview" edge="right" value={free} min={280} max={1600} defaultValue={compose ? 560 : 720} onChange={(px) => setFree(Math.round(px))} /> : null}
            </div>
          )}
        </main>

        {!inspectOn ? null : compose ? (
          <aside className="pg-side pg-inspect" aria-label="Inspector">
            <Tabs label="Inspector" id="pg-inspect" wide value={tab} onChange={setTab}
              tabs={[{ value: 'item', label: item ? entry(item.kind).name : 'Component' }, { value: 'tokens', label: 'Tokens' }, { value: 'code', label: 'Code' }]} />
            <div className="tab-panel pg-tab" role="tabpanel" id="pg-inspect-panel" aria-labelledby={`pg-inspect-tab-${tab}`}>
              {tab === 'item' ? (item ? (
                <>
                  <PropFields fields={entry(item.kind).fields} values={item.props} onChange={(id, v) => setItem(item.uid, { [id]: v })} />
                  <h3 className="pg-h">Its tokens</h3>
                  <Note>Set on this {entry(item.kind).name.toLowerCase()} alone, over the brand's.</Note>
                  <PropFields fields={KIND_TOKENS[item.kind]} values={Object.fromEntries(KIND_TOKENS[item.kind].map((t) => [t.id, tokenValue(t, item.tokens ?? {}, merged)]))}
                    onChange={(id, v) => setItemToken(item.uid, id, tokenText(KIND_TOKENS[item.kind].find((t) => t.id === id)!, v))}
                    trailing={(f) => (item.tokens && f.id in item.tokens
                      ? <IconButton size="sm" aria-label={`Put ${f.label} back to the brand's`} title="Back to the brand's" onClick={() => setItemToken(item.uid, f.id, null)}><RestoreIcon size={12} /></IconButton> : null)} />
                  <CodeBlock label="This one">{itemCode(item)}</CodeBlock>
                </>
              ) : <Note>Press any component in the panel to change it here.</Note>) : null}
              {tab === 'tokens' ? tokensPane : null}
              {tab === 'code' ? (
                <>
                  <div className="pg-code-head"><h3 className="pg-h">Panel</h3><CopyButton text={() => panelCode(state)} label="Copy JSX" /></div>
                  <CodeBlock>{panelCode(state)}</CodeBlock>
                  <div className="pg-code-head"><h3 className="pg-h">Tokens</h3><CopyButton text={() => tokensCode(state)} label="Copy CSS" /></div>
                  <CodeBlock>{tokensCode(state)}</CodeBlock>
                </>
              ) : null}
            </div>
          </aside>
        ) : (
          <aside className="pg-side pg-inspect" aria-label="Tokens">
            <h2 className="pg-h">Tokens</h2>
            <div className="pg-tab">
              {tokensPane}
              <div className="pg-code-head"><h3 className="pg-h">CSS</h3><CopyButton text={() => tokensCode(state)} label="Copy CSS" /></div>
              <CodeBlock>{tokensCode(state)}</CodeBlock>
            </div>
          </aside>
        )}
      </div>

      {phone && !full ? (
        <BottomSheet label="Components" detent={detent} onDetent={setDetent}
          peek={<><span className="pg-sheet-now">{hereName}</span><PillButton size="sm" onClick={() => setDetent(detent === 'peek' || detent === 'hidden' ? 'full' : 'peek')}>{detent === 'full' || detent === 'half' ? 'Close' : 'Browse'}</PillButton></>}>
          <div className="pg-sheet-nav">{nav}</div>
        </BottomSheet>
      ) : null}
    </div>
  );
}
