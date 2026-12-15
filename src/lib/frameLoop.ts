// maia-ui frame loop for live canvases (OutputScope, ClipView, BufferWave). New in maia-ui (not in merope), in the style
// of merope @ snapshot/flow-engine (df1621e). One requestAnimationFrame ticker for every live canvas on the page, one
// IntersectionObserver for visibility, and the comfort and Performance attributes on <html> read once and kept current.
// Each canvas registers a FrameClient; the ticker calls step(now) and stops when none wants frames.

export interface FrameClient {
  /** Draw if due. Return true while more frames are wanted. */
  step(now: number): boolean;
  /** Something changed (comfort, tab visibility): draw again soon. */
  wake(): void;
  /** On screen or not. */
  setVisible(v: boolean): void;
}

/** The page's display settings, as <html> attributes (maia-ui comfort) or the OS say. */
export const frameEnv = { reduceMotion: false, calm: false, performance: false };

const clients = new Set<FrameClient>();
let installed = false;
function readEnv() {
  const el = typeof document === 'undefined' ? null : document.documentElement;
  const mq = typeof matchMedia === 'function' ? matchMedia('(prefers-reduced-motion: reduce)') : null;
  const motion = el?.getAttribute('data-motion');
  frameEnv.reduceMotion = motion ? motion === 'reduce' : !!mq?.matches;
  frameEnv.calm = el?.getAttribute('data-calm') === 'on';
  const perf = el?.getAttribute('data-performance') ?? el?.getAttribute('data-perf');
  frameEnv.performance = perf === 'on' || perf === 'true';
  for (const c of clients) c.wake();
}
function install() {
  if (installed || typeof document === 'undefined') return;
  installed = true;
  readEnv();
  if (typeof MutationObserver === 'function') {
    new MutationObserver(readEnv).observe(document.documentElement, { attributes: true, attributeFilter: ['data-motion', 'data-calm', 'data-performance', 'data-perf'] });
  }
  if (typeof matchMedia === 'function') matchMedia('(prefers-reduced-motion: reduce)').addEventListener?.('change', readEnv);
  document.addEventListener('visibilitychange', () => { for (const c of clients) c.wake(); });
}

let raf = 0;
function tick(now: number) {
  raf = 0;
  let any = false;
  if (typeof document === 'undefined' || !document.hidden) for (const c of clients) if (c.step(now)) any = true;
  if (any) raf = requestAnimationFrame(tick);
}
/** Make sure the ticker runs (after a wake). */
export function kickFrames() { if (!raf && typeof requestAnimationFrame === 'function') raf = requestAnimationFrame(tick); }

let io: IntersectionObserver | null = null;
const byEl = new WeakMap<Element, FrameClient>();

/** Register a canvas's client: ticks, comfort changes and visibility. Returns the unregister function. */
export function addFrameClient(el: Element, c: FrameClient): () => void {
  install();
  clients.add(c);
  if (typeof IntersectionObserver === 'function') {
    io ??= new IntersectionObserver((es) => { for (const e of es) byEl.get(e.target)?.setVisible(e.isIntersecting); });
    byEl.set(el, c);
    io.observe(el);
  }
  return () => { clients.delete(c); io?.unobserve(el); };
}

/** Every registered client (for cost reports). */
export const frameClients = (): ReadonlySet<FrameClient> => clients;
