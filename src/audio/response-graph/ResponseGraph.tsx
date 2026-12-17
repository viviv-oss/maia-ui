// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// ResponseGraph: a big frequency-response editor for EQs and filters, drawn into one canvas. Log frequency across,
// dB up. It draws what the app hands it (it does no DSP): per-node curves and a total curve, shaded ranges (a dynamic
// band's travel, moving live), spectra (pre and post analysers), and marked regions (collision hints). Nodes are the
// handles: drag to move (Shift for fine), wheel over a node for its width (Q), double-click empty space to add,
// Alt-click to switch a node on or off, double-click a node to zero its gain. Keyboard: the canvas takes focus; Tab
// and Shift-Tab pick nodes inside it, arrows move (Shift fine), [ and ] change width, Delete removes, Space or Enter
// toggles, Escape lets go.
//
// Cheap: everything fast (spectra, live shades and node offsets) comes from a `live()` callback polled by one shared
// ticker, capped at `fps` (30 by default), paused offscreen and in hidden tabs; React only re-renders on edits.
// In a plugin window (or any host whose WebKit misreports what's on screen), <html data-live="always"> keeps the live
// drawing going whatever the page's visibility says, with a timer in case animation frames stall: the host then
// decides when live data flows.
// Performance mode (prop, or <html data-performance="on">) draws at 8 fps with no glow or fills, plain lines and
// plain numbers. Reduce Motion keeps the drawing but drops the glow. Dark-first; colours from tokens or --rg-*.
// Band regions and split handles (16 Dec 2026, for ozo's lowol): `regions` colour the spans between crossover points,
// a node with `split` is a crossover handle (a full-height guide that moves only sideways, grabbed anywhere along it),
// and `follows` marks one that rides a moving value (the live `at` positions it each frame, e.g. a split following the
// played note).
import { useCallback, useEffect, useId, useRef, useState, type CSSProperties, type KeyboardEvent as ReactKeyboardEvent } from 'react';
import { captureDrag } from '../../lib/dragLock';

/* ----------------------------------------------------------------------------------------------------------------
 * Pure helpers (tested)
 * -------------------------------------------------------------------------------------------------------------- */

/** ResponseGraph's `sheen`: two to six colours swept left to right, and an optional pale core drawn over the main curve. */
export interface GraphSheen { stops: readonly string[]; core?: string }

/** What a right-click landed on: see ResponseGraph's `onContextMenu`. */
export interface GraphContextHit { id: string | number | null; freq: number; gain: number; x: number; y: number }

export interface GraphScale { width: number; height: number; minHz: number; maxHz: number; range: number }

/** x pixel for a frequency (log). */
export const freqToX = (hz: number, s: GraphScale): number => (Math.log(hz / s.minHz) / Math.log(s.maxHz / s.minHz)) * s.width;
/** Frequency for an x pixel (log), clamped to the scale. */
export const xToFreq = (x: number, s: GraphScale): number => s.minHz * (s.maxHz / s.minHz) ** Math.min(1, Math.max(0, x / s.width));
/** y pixel for a gain in dB (0 dB in the middle, +-range at the edges). */
export const dbToY = (db: number, s: GraphScale): number => s.height / 2 - (db / s.range) * (s.height / 2);
/** Gain for a y pixel, clamped to +-range. */
export const yToDb = (y: number, s: GraphScale): number => Math.max(-s.range, Math.min(s.range, ((s.height / 2 - y) / (s.height / 2)) * s.range));

/** A frequency for people: 40 Hz, 1.25 kHz, 12 kHz. */
export function formatHz(hz: number): string {
  if (hz >= 10000) return `${(hz / 1000).toFixed(1).replace(/\.0$/, '')} kHz`;
  if (hz >= 1000) return `${(hz / 1000).toFixed(2).replace(/0$/, '').replace(/\.0$/, '')} kHz`;
  return `${Math.round(hz)} Hz`;
}
/** A gain for people: +3.5 dB, -12 dB, 0 dB. */
export const formatDb = (db: number): string => `${db > 0.05 ? '+' : ''}${Math.abs(db) < 0.05 ? '0' : db.toFixed(1).replace(/\.0$/, '')} dB`;

/** The frequency grid lines for a range: 1-2-5 steps per decade. */
export function freqGrid(minHz: number, maxHz: number): { hz: number; major: boolean; label: string | null }[] {
  const out: { hz: number; major: boolean; label: string | null }[] = [];
  for (let dec = 10 ** Math.floor(Math.log10(minHz)); dec <= maxHz; dec *= 10) {
    for (const m of [1, 2, 3, 4, 5, 6, 7, 8, 9]) {
      const hz = dec * m;
      if (hz < minHz || hz > maxHz) continue;
      const labelled = m === 1 || m === 2 || m === 5;
      out.push({ hz, major: m === 1, label: labelled ? (hz >= 1000 ? `${hz / 1000}k` : `${hz}`) : null });
    }
  }
  return out;
}

/** The nearest node within `radius` px of a point, or null. */
export function hitNode(nodes: readonly (Pick<GraphNode, 'id' | 'freq' | 'gain'> & { split?: boolean })[], x: number, y: number, s: GraphScale, radius = 12): GraphNode['id'] | null {
  let best: GraphNode['id'] | null = null, bd = radius * radius;
  for (const n of nodes) {
    const dx = freqToX(n.freq, s) - x, dy = dbToY(n.gain, s) - y;
    let d = dx * dx + dy * dy;
    // A split handle is grabbed anywhere along its guide line (a little behind a direct hit on a round handle).
    if (n.split && Math.abs(dx) <= 6) d = Math.min(d, dx * dx + 9);
    if (d <= bd) { bd = d; best = n.id; }
  }
  return best;
}

/** The nodes where they are drawn this frame: a node with a live position (`GraphLive.at`, by id) sits there. Pure. */
export function placeNodes<N extends Pick<GraphNode, 'id' | 'freq'>>(nodes: readonly N[], at: Readonly<Record<string, number>> | null | undefined): N[] {
  if (!at) return nodes as N[];
  return nodes.map((n) => { const f = at[String(n.id)]; return f !== undefined && Number.isFinite(f) ? { ...n, freq: f } : n; });
}

/** The spans a set of splits cuts minHz..maxHz into, low to high (n splits make n + 1 regions). Pure: for `regions`. */
export function splitRegions(splits: readonly number[], minHz = 20, maxHz = 20000): { lo: number; hi: number }[] {
  const xs = [...splits].filter((f) => Number.isFinite(f)).sort((a, b) => a - b);
  const edges = [minHz, ...xs.map((f) => Math.min(maxHz, Math.max(minHz, f))), maxHz];
  return edges.slice(0, -1).map((lo, i) => ({ lo, hi: edges[i + 1]! }));
}

/** Spoken summary of a node for screen readers. */
/** A handle's box in viewport pixels, from the canvas's own box: what a Popover's `at` takes to open beside it. `radius`
 *  is half the box (default 12, the hit radius). Pure (tested). */
export function nodeBox(n: Pick<GraphNode, 'freq' | 'gain'>, canvas: { left: number; top: number }, s: GraphScale, radius = 12) {
  const x = canvas.left + freqToX(n.freq, s), y = canvas.top + dbToY(n.gain, s);
  return { left: x - radius, top: y - radius, right: x + radius, bottom: y + radius, width: 2 * radius, height: 2 * radius };
}

/** What `onSelectedAnchor` hands over: the canvas (a Popover's `anchor`) and the selected handle's live box (its `at`). */
export interface GraphAnchor {
  element: HTMLCanvasElement;
  box: () => ReturnType<typeof nodeBox> | null;
}

export function describeNode(n: GraphNode): string {
  if (n.split) return `${n.label ?? `Split ${n.id}`}: ${formatHz(n.freq)}${n.follows ? ', following' : ''}${n.off ? ', off' : ''}`;
  return `${n.label ?? `Node ${n.id}`}: ${formatHz(n.freq)}, ${formatDb(n.gain)}${n.q !== undefined ? `, Q ${n.q.toFixed(2)}` : ''}${n.off ? ', off' : ''}${n.dynamic ? `, moving ${formatDb(n.dynamic)}` : ''}`;
}

/* ----------------------------------------------------------------------------------------------------------------
 * Types
 * -------------------------------------------------------------------------------------------------------------- */

export interface GraphNode {
  id: string | number;
  freq: number;
  /** Where the handle sits (dB). */
  gain: number;
  q?: number;
  /** Short text inside the handle (a number). */
  tag?: string;
  /** Spoken name, e.g. "Band 2, bell". */
  label?: string;
  color?: string;
  off?: boolean;
  /** dB the node is moving by right now (a dynamic band): a tick shows where its gain has gone. */
  dynamic?: number;
  /** Handles that can't move up or down (cuts, notches). */
  fixedGain?: boolean;
  /** A crossover split: drawn as a full-height guide with the handle on it, grabbed anywhere along the guide, moving
   *  only sideways (as `fixedGain`). */
  split?: boolean;
  /** The split rides a moving value (a note's fundamental): its guide is dashed and its handle ringed. Give its live
   *  place each frame in `GraphLive.at`; a drag still reports through `onMove`, and the app decides what it sets. */
  follows?: boolean;
}

/** A coloured span between splits (a band of a crossover): a faint wash in its colour and a label at the top. */
export interface GraphRegion { lo: number; hi: number; color?: string; label?: string }

export interface GraphCurve { db: ArrayLike<number>; color?: string; width?: number; /** The main curve: glows and fills. */ main?: boolean; dim?: boolean }
export interface GraphShade { lo: ArrayLike<number>; hi: ArrayLike<number>; color?: string }
export interface GraphSpectrum { freqs: ArrayLike<number>; db: ArrayLike<number>; color?: string; /** Filled (pre) or a line (post). */ fill?: boolean }
export interface GraphMark { lo: number; hi: number; label?: string; color?: string }

/** Fast-changing data, polled each frame. */
export interface GraphLive {
  spectra?: readonly GraphSpectrum[]; shades?: readonly GraphShade[]; curves?: readonly GraphCurve[]; marks?: readonly GraphMark[];
  dynamic?: Readonly<Record<string, number>>;
  /** Band regions that move (they replace `regions` while given). */
  regions?: readonly GraphRegion[];
  /** Live frequencies by node id: the handle is drawn, hit and dragged from there (a split that follows a note). */
  at?: Readonly<Record<string, number>>;
}

export interface ResponseGraphProps {
  label: string;
  /** The frequencies every curve and shade is sampled at. */
  freqs: ArrayLike<number>;
  nodes: readonly GraphNode[];
  curves?: readonly GraphCurve[];
  shades?: readonly GraphShade[];
  marks?: readonly GraphMark[];
  /** Band regions: coloured spans between crossover splits (see `splitRegions`). */
  regions?: readonly GraphRegion[];
  selected?: GraphNode['id'] | null;
  /** Polled each frame for spectra, moving shades and dynamic offsets. */
  live?: () => GraphLive | null;
  /** Frames per second for live data; 0 draws only on changes. Default 30 (8 in Performance mode). */
  fps?: number;
  minHz?: number;
  maxHz?: number;
  /** +- dB shown. Default 18. */
  range?: number;
  /** Spectrum floor and ceiling (dBFS). Default -96..0. */
  spectrumRange?: readonly [number, number];
  /** Pixels, or any CSS height ("100%" to fill a flex or grid cell; the drawing follows its real size). */
  height?: number | string;
  performance?: boolean;
  onSelect?(id: GraphNode['id'] | null): void;
  onMove?(id: GraphNode['id'], freq: number, gain: number): void;
  /** Width change: multiply Q by `factor`. */
  onQ?(id: GraphNode['id'], factor: number): void;
  onAdd?(freq: number, gain: number): void;
  onToggle?(id: GraphNode['id']): void;
  onRemove?(id: GraphNode['id']): void;
  /** An iridescent dress (ozo's Holo look): the main curve and the output spectrum sweep these colours left to right
   *  with a glow and a pale core, the input spectrum fills with them, and a faint perspective floor sits under the
   *  grid. Performance mode keeps the colours and drops the glow, fills and floor. */
  sheen?: GraphSheen;
  /** Right-click (or the context-menu key, Shift-F10, on the picked handle): what is under the pointer (a handle's
   *  id, or null for empty space), the frequency and gain there, and the client point to open a ContextMenu at.
   *  With it set, the browser's own menu stays shut. A right-click on a handle picks it first. */
  onContextMenu?(hit: GraphContextHit): void;
  /** Gestures start and end (for one undo step per drag). */
  onGesture?(phase: 'start' | 'end'): void;
  /** The selected handle, to open a Popover beside it (`anchor={{ current: a.element }} at={a.box}`); null with none
   *  selected. `box` reads the handle's place each time, so the popover follows it while it is dragged. */
  onSelectedAnchor?(anchor: GraphAnchor | null): void;
  className?: string;
}

/* ----------------------------------------------------------------------------------------------------------------
 * Page-wide: one ticker, the performance attribute
 * -------------------------------------------------------------------------------------------------------------- */

const pageEnv = { performance: false, reduceMotion: false, alwaysLive: false };
let envReady = false;
const renderers = new Set<{ step(now: number): boolean; wake(): void }>();
function readEnv() {
  const el = typeof document === 'undefined' ? null : document.documentElement;
  pageEnv.performance = el?.getAttribute('data-performance') === 'on';
  pageEnv.alwaysLive = el?.getAttribute('data-live') === 'always';
  const motion = el?.getAttribute('data-motion');
  pageEnv.reduceMotion = motion ? motion === 'reduce' : typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
  for (const r of renderers) r.wake();
}
function installEnv() {
  if (envReady || typeof document === 'undefined') return;
  envReady = true;
  readEnv();
  new MutationObserver(readEnv).observe(document.documentElement, { attributes: true, attributeFilter: ['data-performance', 'data-motion', 'data-live'] });
  document.addEventListener('visibilitychange', () => { for (const r of renderers) r.wake(); });
}
let raf = 0, timer: ReturnType<typeof setTimeout> | 0 = 0;
function tick(now: number) {
  if (raf) { cancelAnimationFrame(raf); raf = 0; }
  if (timer) { clearTimeout(timer); timer = 0; }
  let any = false;
  if (typeof document === 'undefined' || !document.hidden || pageEnv.alwaysLive) for (const r of renderers) if (r.step(now)) any = true;
  if (any) kick();
}
const kick = () => {
  if (raf || timer || typeof requestAnimationFrame !== 'function') return;
  raf = requestAnimationFrame(tick);
  // A stalled frame clock (a plugin window WebKit thinks is hidden) mustn't stop the live drawing.
  if (pageEnv.alwaysLive) timer = setTimeout(() => { timer = 0; tick(performance.now()); }, 40);
};

/* ----------------------------------------------------------------------------------------------------------------
 * The component
 * -------------------------------------------------------------------------------------------------------------- */

interface Palette { resolve(c: string): string; grid: string; gridMajor: string; text: string; accent: string; dim: string; spectrumPre: string; spectrumPost: string; mark: string; bg: string; focus: string }
function readPalette(el: Element): Palette {
  const cs = getComputedStyle(el);
  const v = (name: string, d: string) => cs.getPropertyValue(name).trim() || d;
  const accent = v('--rg-accent', v('--accent', '#7cc4ff'));
  // Canvas can't read CSS variables: resolve "var(--name)" (and "var(--name, fallback)") once per palette read.
  const cache = new Map<string, string>();
  const resolve = (c: string): string => {
    if (!c.startsWith('var(')) return c;
    let r = cache.get(c);
    if (r === undefined) {
      const m = /^var\(\s*(--[\w-]+)\s*(?:,\s*(.+))?\)$/.exec(c);
      r = (m && cs.getPropertyValue(m[1]!).trim()) || m?.[2]?.trim() || accent;
      cache.set(c, r);
    }
    return r;
  };
  return {
    resolve,
    grid: v('--rg-grid', v('--hairline-soft', 'rgba(255,255,255,0.06)')), gridMajor: v('--rg-grid-major', v('--hairline', 'rgba(255,255,255,0.12)')),
    text: v('--rg-text', v('--ink-faint', 'rgba(255,255,255,0.45)')), accent, dim: v('--rg-dim', v('--ink-dim', 'rgba(255,255,255,0.6)')),
    spectrumPre: v('--rg-spectrum-pre', 'rgba(150,160,180,0.16)'), spectrumPost: v('--rg-spectrum-post', accent),
    mark: v('--rg-mark', v('--error', '#ff6b6b')), bg: v('--rg-bg', 'transparent'), focus: v('--focus', accent),
  };
}

export function ResponseGraph(props: ResponseGraphProps) {
  const { label, height = 320, className } = props;
  const canvas = useRef<HTMLCanvasElement>(null);
  const ref = useRef(props);
  ref.current = props;
  const [focusId, setFocusId] = useState<GraphNode['id'] | null>(null);
  const descId = useId();
  const [said, setSaid] = useState('');
  const drag = useRef<{ id: GraphNode['id']; x: number; y: number; freq: number; gain: number } | null>(null);
  const redraw = useRef<() => void>(() => {});
  // The live node positions as last drawn, so a pointer finds a moving handle where it is seen.
  const liveAt = useRef<Readonly<Record<string, number>> | null>(null);
  const shown = () => placeNodes(ref.current.nodes, liveAt.current);

  // The renderer: draws from `ref.current` and the live callback.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    installEnv();
    const g = c.getContext('2d');
    if (!g) return;
    let pal = readPalette(c), w = 0, h = 0, dpr = 1, last = 0, visible = true, dirty = true;
    const resize = () => {
      dpr = Math.min(2, devicePixelRatio || 1);
      const r = c.getBoundingClientRect();
      w = Math.max(1, Math.round(r.width)); h = Math.max(1, Math.round(r.height));
      c.width = w * dpr; c.height = h * dpr;
      pal = readPalette(c);
      dirty = true; kick();
    };
    const ro = new ResizeObserver(resize); ro.observe(c); resize();
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver((es) => { visible = es.some((e) => e.isIntersecting); if (visible) kick(); }) : null;
    io?.observe(c);
    const r = {
      wake() { dirty = true; kick(); },
      step(now: number): boolean {
        const p = ref.current, perf = p.performance ?? pageEnv.performance;
        const fps = perf ? Math.min(8, p.fps ?? 30) : p.fps ?? 30;
        const wantsLive = !!p.live && fps > 0 && (visible || pageEnv.alwaysLive);
        if (!dirty && !wantsLive) return false;
        if (!dirty && now - last < 1000 / fps) return true;
        last = now; dirty = false;
        liveAt.current = draw(g, p, w, h, dpr, pal, perf, pageEnv.reduceMotion, focusRef.current);
        return wantsLive;
      },
    };
    renderers.add(r);
    redraw.current = () => r.wake();
    kick();
    return () => { renderers.delete(r); ro.disconnect(); io?.disconnect(); };
  }, []);
  const focusRef = useRef<GraphNode['id'] | null>(null);
  focusRef.current = props.selected ?? focusId;
  // Any prop change redraws.
  useEffect(() => { redraw.current(); });

  // The selected handle's anchor, handed over when the selection changes.
  const chosen = props.selected ?? focusId;
  useEffect(() => {
    const c = canvas.current, tell = ref.current.onSelectedAnchor;
    if (!tell) return;
    if (!c || chosen === null || chosen === undefined) { tell(null); return; }
    tell({
      element: c,
      box: () => {
        const p = ref.current, n = placeNodes(p.nodes, liveAt.current).find((q) => q.id === chosen), r = c.getBoundingClientRect();
        if (!n || !r.width) return null;
        return nodeBox(n, r, { width: r.width, height: r.height, minHz: p.minHz ?? 20, maxHz: p.maxHz ?? 20000, range: p.range ?? 18 });
      },
    });
  }, [chosen]);

  const scale = (): GraphScale => {
    const c = canvas.current!, r = c.getBoundingClientRect();
    return { width: r.width, height: r.height, minHz: props.minHz ?? 20, maxHz: props.maxHz ?? 20000, range: props.range ?? 18 };
  };
  const at = (e: { clientX: number; clientY: number }) => { const r = canvas.current!.getBoundingClientRect(); return { x: e.clientX - r.left, y: e.clientY - r.top }; };
  const select = (id: GraphNode['id'] | null) => { setFocusId(id); props.onSelect?.(id); const n = props.nodes.find((x) => x.id === id); setSaid(n ? describeNode(n) : ''); };

  const onPointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (e.button !== 0) return;  // right-click is the context menu's, not a drag
    const s = scale(), { x, y } = at(e), id = hitNode(shown(), x, y, s);
    canvas.current?.focus();
    if (id === null) { select(null); return; }
    if (e.altKey) { props.onToggle?.(id); return; }
    select(id);
    const n = shown().find((q) => q.id === id)!;
    drag.current = { id, x, y, freq: n.freq, gain: n.gain };
    captureDrag(e, { target: canvas.current });
    props.onGesture?.('start');
  };
  const onPointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const d = drag.current;
    if (!d) return;
    const s = scale(), { x, y } = at(e), k = e.shiftKey ? 0.2 : 1;
    const nx = freqToX(d.freq, s) + (x - d.x) * k, ny = dbToY(d.gain, s) + (y - d.y) * k;
    const n = props.nodes.find((q) => q.id === d.id);
    const flat = n?.fixedGain || n?.split;
    props.onMove?.(d.id, xToFreq(nx, s), flat ? n!.gain : yToDb(ny, s));
    if (e.shiftKey) { d.x = x; d.y = y; d.freq = xToFreq(nx, s); d.gain = flat ? d.gain : yToDb(ny, s); }
  };
  const onPointerUp = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drag.current) return;
    drag.current = null;
    canvas.current?.releasePointerCapture(e.pointerId);
    props.onGesture?.('end');
  };
  const onDoubleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    const s = scale(), { x, y } = at(e), id = hitNode(shown(), x, y, s);
    if (id !== null) { const n = props.nodes.find((q) => q.id === id)!; if (!n.fixedGain && !n.split) props.onMove?.(id, n.freq, 0); return; }
    props.onAdd?.(xToFreq(x, s), yToDb(y, s));
  };
  const onContextMenu = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!props.onContextMenu) return;
    e.preventDefault();
    const s = scale(), { x, y } = at(e), id = hitNode(shown(), x, y, s);
    if (id !== null) select(id);
    const n = id === null ? null : shown().find((q) => q.id === id)!;
    props.onContextMenu({ id, freq: n ? n.freq : xToFreq(x, s), gain: n ? n.gain : yToDb(y, s), x: e.clientX, y: e.clientY });
  };
  // Wheel needs a non-passive listener to stop the page scrolling while it changes a node's width.
  useEffect(() => {
    const c = canvas.current;
    if (!c) return;
    const onWheel = (e: WheelEvent) => {
      const p = ref.current;
      const r = c.getBoundingClientRect();
      const s: GraphScale = { width: r.width, height: r.height, minHz: p.minHz ?? 20, maxHz: p.maxHz ?? 20000, range: p.range ?? 18 };
      const id = hitNode(placeNodes(p.nodes, liveAt.current), e.clientX - r.left, e.clientY - r.top, s, 28) ?? p.selected ?? focusRef.current;
      if (id === null || id === undefined || !p.onQ) return;
      e.preventDefault();
      p.onQ(id, 2 ** (-e.deltaY / (e.shiftKey ? 2400 : 600)));
    };
    c.addEventListener('wheel', onWheel, { passive: false });
    return () => c.removeEventListener('wheel', onWheel);
  }, []);

  const onKeyDown = (e: ReactKeyboardEvent<HTMLCanvasElement>) => {
    const nodes = shown(), cur = props.selected ?? focusId;
    const i = nodes.findIndex((n) => n.id === cur);
    if (e.key === 'Tab' && nodes.length) {
      const j = e.shiftKey ? i - 1 : i + 1;
      if (j < 0 || j >= nodes.length) { select(null); return; } // let focus leave the canvas at either end
      e.preventDefault(); select(nodes[j]!.id); return;
    }
    if (i < 0) return;
    if (props.onContextMenu && (e.key === 'ContextMenu' || (e.key === 'F10' && e.shiftKey))) {
      e.preventDefault();
      const n = nodes[i]!, r = canvas.current!.getBoundingClientRect(), s = scale();
      props.onContextMenu({ id: n.id, freq: n.freq, gain: n.gain, x: r.left + freqToX(n.freq, s), y: r.top + dbToY(n.gain, s) });
      return;
    }
    const n = nodes[i]!, fine = e.shiftKey;
    const step = { hz: fine ? 2 ** (1 / 48) : 2 ** (1 / 12), db: fine ? 0.1 : 0.5 };
    const r = props.range ?? 18;
    let handled = true;
    switch (e.key) {
      case 'ArrowLeft': props.onMove?.(n.id, Math.max(props.minHz ?? 20, n.freq / step.hz), n.gain); break;
      case 'ArrowRight': props.onMove?.(n.id, Math.min(props.maxHz ?? 20000, n.freq * step.hz), n.gain); break;
      case 'ArrowUp': if (!n.fixedGain && !n.split) props.onMove?.(n.id, n.freq, Math.min(r, n.gain + step.db)); break;
      case 'ArrowDown': if (!n.fixedGain && !n.split) props.onMove?.(n.id, n.freq, Math.max(-r, n.gain - step.db)); break;
      case '[': props.onQ?.(n.id, fine ? 0.97 : 0.85); break;
      case ']': props.onQ?.(n.id, fine ? 1.03 : 1 / 0.85); break;
      case 'Delete': case 'Backspace': props.onRemove?.(n.id); select(null); break;
      case ' ': case 'Enter': props.onToggle?.(n.id); break;
      case 'Escape': select(null); break;
      default: handled = false;
    }
    if (handled) { e.preventDefault(); setSaid(describeNode(n)); }
  };

  const style: CSSProperties = { height };
  return (
    <div className={`response-graph focus-ring-box${className ? ` ${className}` : ''}`} style={style}>
      <canvas
        ref={canvas} className="response-graph-canvas" tabIndex={0} role="application"
        aria-label={`${label}. Drag a handle to move it, scroll for width, double-click to add, Alt-click to switch one off. Tab picks handles, arrows move, brackets change width, Delete removes.`}
        aria-describedby={descId}
        onPointerDown={onPointerDown} onPointerMove={onPointerMove} onPointerUp={onPointerUp} onPointerCancel={onPointerUp}
        onDoubleClick={onDoubleClick} onKeyDown={onKeyDown} onContextMenu={onContextMenu}
      />
      <span id={descId} className="response-graph-said" aria-live="polite">{said}</span>
    </div>
  );
}

/* ----------------------------------------------------------------------------------------------------------------
 * Drawing (plain canvas)
 * -------------------------------------------------------------------------------------------------------------- */

function path(g: CanvasRenderingContext2D, freqs: ArrayLike<number>, db: ArrayLike<number>, s: GraphScale, toY: (v: number) => number): void {
  let started = false;
  for (let i = 0; i < freqs.length; i++) {
    const f = freqs[i]!;
    if (f < s.minHz * 0.98 || f > s.maxHz * 1.02) continue;
    const x = freqToX(f, s), y = toY(db[i]!);
    if (!started) { g.moveTo(x, y); started = true; } else g.lineTo(x, y);
  }
}

/** A left-to-right gradient through the sheen's stops (cached per width, since the colours rarely change). */
let sheenCache: { key: string; grad: CanvasGradient } | null = null;
function sheenGradient(g: CanvasRenderingContext2D, sheen: GraphSheen, w: number, alpha = 1): CanvasGradient {
  const key = `${w}|${alpha}|${sheen.stops.join(',')}`;
  if (sheenCache?.key === key) return sheenCache.grad;
  const grad = g.createLinearGradient(0, 0, w, 0), n = sheen.stops.length;
  sheen.stops.forEach((c, i) => grad.addColorStop(n > 1 ? i / (n - 1) : 0, alpha >= 1 ? c : `color-mix(in srgb, ${c} ${Math.round(alpha * 100)}%, transparent)`));
  sheenCache = { key, grad };
  return grad;
}

/** The Holo floor: rays from a vanishing point at the middle, under the bottom third, and a few cross lines. */
function drawFloor(g: CanvasRenderingContext2D, w: number, h: number, colour: string): void {
  const top = h * 0.64, vx = w / 2;
  g.save();
  g.strokeStyle = colour; g.lineWidth = 1; g.globalAlpha = 0.5;
  for (let i = -8; i <= 8; i++) { g.beginPath(); g.moveTo(vx + i * (w / 40), top); g.lineTo(vx + i * (w / 7), h); g.stroke(); }
  for (let k = 1; k <= 4; k++) { const y = top + (h - top) * (k / 4) ** 1.7; g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke(); }
  g.restore();
}

function draw(g: CanvasRenderingContext2D, p: ResponseGraphProps, w: number, h: number, dpr: number, pal: Palette, perf: boolean, reduceMotion: boolean, focus: GraphNode['id'] | null | undefined): Readonly<Record<string, number>> | null {
  const s: GraphScale = { width: w, height: h, minHz: p.minHz ?? 20, maxHz: p.maxHz ?? 20000, range: p.range ?? 18 };
  const live = p.live?.() ?? null;
  const [spLo, spHi] = p.spectrumRange ?? [-96, 0];
  const yDb = (v: number) => dbToY(v, s);
  const ySp = (v: number) => h - ((Math.max(spLo, Math.min(spHi, v)) - spLo) / (spHi - spLo)) * h;
  g.setTransform(dpr, 0, 0, dpr, 0, 0);
  g.clearRect(0, 0, w, h);
  if (pal.bg !== 'transparent') { g.fillStyle = pal.bg; g.fillRect(0, 0, w, h); }
  g.font = '10px ui-sans-serif, system-ui, sans-serif';
  g.lineWidth = 1;
  const sheen = p.sheen && p.sheen.stops.length ? p.sheen : null;
  if (sheen && !perf) drawFloor(g, w, h, pal.grid);

  // Grid.
  for (const line of freqGrid(s.minHz, s.maxHz)) {
    const x = Math.round(freqToX(line.hz, s)) + 0.5;
    g.strokeStyle = line.major ? pal.gridMajor : pal.grid;
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    if (line.label) { g.fillStyle = pal.text; g.fillText(line.label, x + 3, h - 4); }
  }
  const stepDb = s.range > 18 ? 6 : 3;
  for (let d = -s.range; d <= s.range; d += stepDb) {
    const y = Math.round(yDb(d)) + 0.5;
    g.strokeStyle = d === 0 ? pal.gridMajor : pal.grid;
    g.beginPath(); g.moveTo(0, y); g.lineTo(w, y); g.stroke();
    if (d !== -s.range && d % (stepDb * 2) === 0) { g.fillStyle = pal.text; g.fillText(`${d > 0 ? '+' : ''}${d}`, 3, y - 3); }
  }

  // Band regions (behind the spectra): a wash in each band's colour, fading down, and its label at the top.
  for (const r of live?.regions ?? p.regions ?? []) {
    const x0 = freqToX(Math.max(s.minHz, r.lo), s), x1 = freqToX(Math.min(s.maxHz, r.hi), s);
    if (!(x1 > x0)) continue;
    const col = pal.resolve(r.color ?? pal.accent);
    if (perf) { g.fillStyle = col; g.globalAlpha = 0.05; g.fillRect(x0, 0, x1 - x0, h); }
    else {
      const grad = g.createLinearGradient(0, 0, 0, h);
      grad.addColorStop(0, col); grad.addColorStop(1, 'transparent');
      g.fillStyle = grad; g.globalAlpha = 0.1; g.fillRect(x0, 0, x1 - x0, h);
    }
    g.globalAlpha = 1;
    if (r.label && x1 - x0 > 28) {
      g.save(); g.beginPath(); g.rect(x0, 0, x1 - x0 - 4, h); g.clip();
      g.fillStyle = col; g.fillText(r.label, x0 + 6, 14); g.restore();
    }
  }

  // Spectra (behind everything else).
  for (const sp of live?.spectra ?? []) {
    g.beginPath(); path(g, sp.freqs, sp.db, s, ySp);
    if (sp.fill && !perf) {
      g.lineTo(w, h); g.lineTo(0, h); g.closePath();
      if (sheen && !sp.color) { g.fillStyle = sheenGradient(g, sheen, w); g.globalAlpha = 0.13; g.fill(); g.globalAlpha = 1; }
      else { g.fillStyle = pal.resolve(sp.color ?? pal.spectrumPre); g.fill(); }
    } else if (sheen && !sp.color) {
      g.strokeStyle = sheenGradient(g, sheen, w); g.globalAlpha = sp.fill ? 0.5 : 0.75; g.lineWidth = 1.25; g.stroke(); g.globalAlpha = 1; g.lineWidth = 1;
    } else {
      g.strokeStyle = pal.resolve(sp.color ?? pal.spectrumPost); g.globalAlpha = sp.fill ? 0.5 : 0.7; g.stroke(); g.globalAlpha = 1;
    }
  }

  // Marks (collision hints).
  for (const m of [...(p.marks ?? []), ...(live?.marks ?? [])]) {
    const x0 = freqToX(Math.max(s.minHz, m.lo), s), x1 = freqToX(Math.min(s.maxHz, m.hi), s);
    g.fillStyle = pal.resolve(m.color ?? pal.mark); g.globalAlpha = perf ? 0.12 : 0.1; g.fillRect(x0, 0, x1 - x0, h); g.globalAlpha = 1;
    g.strokeStyle = pal.resolve(m.color ?? pal.mark); g.globalAlpha = 0.6; g.beginPath(); g.moveTo(x0, 0); g.lineTo(x1, 0); g.lineWidth = 3; g.stroke(); g.lineWidth = 1; g.globalAlpha = 1;
    if (m.label) { g.fillStyle = pal.resolve(m.color ?? pal.mark); g.fillText(m.label, x0 + 3, 14); }
  }

  // Shades (a dynamic band's travel).
  for (const sh of [...(p.shades ?? []), ...(live?.shades ?? [])]) {
    g.beginPath();
    path(g, p.freqs, sh.hi, s, yDb);
    for (let i = p.freqs.length - 1; i >= 0; i--) g.lineTo(freqToX(p.freqs[i]!, s), yDb(sh.lo[i]!));
    g.closePath();
    g.fillStyle = pal.resolve(sh.color ?? pal.accent); g.globalAlpha = perf ? 0.14 : 0.2; g.fill(); g.globalAlpha = 1;
  }

  // Curves: dim per-node first, the main one last.
  const curves = [...(p.curves ?? []), ...(live?.curves ?? [])].sort((a, b) => Number(!!a.main) - Number(!!b.main));
  for (const c of curves) {
    g.beginPath(); path(g, p.freqs, c.db, s, yDb);
    const sheened = !!sheen && c.main && !c.color;
    g.strokeStyle = sheened ? sheenGradient(g, sheen!, w) : pal.resolve(c.color ?? (c.main ? pal.accent : pal.dim));
    g.lineWidth = c.width ?? (c.main ? (sheened ? 2.5 : 2) : 1);
    g.globalAlpha = c.dim ? 0.45 : 1;
    if (c.main && !perf && !reduceMotion) { g.shadowColor = sheened ? pal.resolve(sheen!.stops[1] ?? sheen!.stops[0]!) : g.strokeStyle as string; g.shadowBlur = sheened ? 14 : 10; }
    g.stroke();
    g.shadowBlur = 0; g.globalAlpha = 1; g.lineWidth = 1;
    if (sheened && sheen!.core && !perf) { g.strokeStyle = sheen!.core; g.globalAlpha = 0.55; g.lineWidth = 0.75; g.stroke(); g.globalAlpha = 1; g.lineWidth = 1; }
    if (c.main && !perf) {
      g.lineTo(freqToX(s.maxHz, s), yDb(0)); g.lineTo(freqToX(s.minHz, s), yDb(0)); g.closePath();
      g.fillStyle = sheened ? sheenGradient(g, sheen!, w) : g.strokeStyle as string; g.globalAlpha = sheened ? 0.09 : 0.07; g.fill(); g.globalAlpha = 1;
    }
  }

  // Nodes (where they are this frame: a following split rides its live place).
  const dyn = live?.dynamic ?? {};
  const placed = placeNodes(p.nodes, live?.at);
  // Split guides first, under every handle.
  for (const n of placed) {
    if (!n.split) continue;
    const x = Math.round(freqToX(n.freq, s)) + 0.5, col = pal.resolve(n.color ?? pal.accent);
    g.strokeStyle = col; g.globalAlpha = n.off ? 0.3 : 0.55; g.lineWidth = n.id === focus ? 1.5 : 1;
    if (n.follows) g.setLineDash([4, 3]);
    g.beginPath(); g.moveTo(x, 0); g.lineTo(x, h); g.stroke();
    g.setLineDash([]); g.globalAlpha = 1; g.lineWidth = 1;
  }
  for (const n of placed) {
    const x = freqToX(n.freq, s), y = yDb(n.gain), col = pal.resolve(n.color ?? pal.accent);
    const moving = dyn[String(n.id)] ?? n.dynamic ?? 0;
    if (Math.abs(moving) > 0.05) {
      const y2 = yDb(n.gain + moving);
      g.strokeStyle = col; g.lineWidth = 3; g.globalAlpha = 0.8;
      g.beginPath(); g.moveTo(x, y); g.lineTo(x, y2); g.stroke();
      g.globalAlpha = 1; g.lineWidth = 1;
      g.beginPath(); g.arc(x, y2, 3, 0, Math.PI * 2); g.fillStyle = col; g.fill();
    }
    g.beginPath(); g.arc(x, y, 8, 0, Math.PI * 2);
    if (n.off) { g.strokeStyle = col; g.globalAlpha = 0.5; g.lineWidth = 1.5; g.stroke(); g.globalAlpha = 1; g.lineWidth = 1; }
    else {
      g.fillStyle = col;
      if (!perf && !reduceMotion && n.id === focus) { g.shadowColor = col; g.shadowBlur = 12; }
      g.fill(); g.shadowBlur = 0;
    }
    if (n.follows && n.id !== focus) { g.beginPath(); g.arc(x, y, 11.5, 0, Math.PI * 2); g.strokeStyle = col; g.globalAlpha = 0.6; g.lineWidth = 1.25; g.stroke(); g.globalAlpha = 1; g.lineWidth = 1; }
    if (n.id === focus) { g.beginPath(); g.arc(x, y, 12, 0, Math.PI * 2); g.strokeStyle = pal.focus; g.lineWidth = 2; g.stroke(); g.lineWidth = 1; }
    if (n.tag) { g.fillStyle = n.off ? col : '#0b0d12'; g.font = 'bold 9px ui-sans-serif, system-ui, sans-serif'; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText(n.tag, x, y + 0.5); g.textAlign = 'start'; g.textBaseline = 'alphabetic'; g.font = '10px ui-sans-serif, system-ui, sans-serif'; }
  }
  // Plain numbers for the focused node in Performance mode (and always on keyboard focus).
  const f = placed.find((n) => n.id === focus);
  if (f) {
    const text = f.split ? formatHz(f.freq) : `${formatHz(f.freq)}  ${formatDb(f.gain)}${f.q !== undefined ? `  Q ${f.q.toFixed(2)}` : ''}`;
    const x = Math.min(w - g.measureText(text).width - 8, Math.max(4, freqToX(f.freq, s) + 14)), y = Math.max(14, yDb(f.gain) - 14);
    g.fillStyle = perf ? pal.dim : pal.accent; g.fillText(text, x, y);
  }
  return live?.at ?? null;
}
