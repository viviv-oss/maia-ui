// PaneTools (new in maia-ui, in the style of merope's controls @ snapshot/flow-engine): the controls for a page that fills one pane (a frame, a review pane): ZoomControl with
// pinch / ctrl+wheel zoom for just that pane, CollapseCard (a card whose header folds it), FloatingBar (a bar that
// stays in view while the pane scrolls) and PaneOverlay (a focus pop-up centred in the pane, not the window).
// Brand-neutral, dark by the tokens, quiet under Reduce Motion.
import { useEffect, useId, useLayoutEffect, useRef, useState, type CSSProperties, type MouseEvent, type ReactNode } from 'react';
import { ChevronUpIcon, CloseIcon, NextIcon, PreviousIcon } from './Icons';
import { IconButton, PillButton, PrimaryButton } from './Buttons';
import { Segmented } from './Controls';
import { Keycap, Meter } from './Extras';
import { inside } from '../inside';

export const ZOOM_MIN = 0.5;
export const ZOOM_MAX = 3;
export const ZOOM_STEPS = [0.5, 0.67, 0.8, 0.9, 1, 1.1, 1.25, 1.5, 1.75, 2, 2.5, 3];

/** Keep a zoom level inside [ZOOM_MIN, ZOOM_MAX] and to two places; NaN is 1. */
export function clampZoom(z: number): number {
  return Number.isFinite(z) ? Math.round(Math.min(ZOOM_MAX, Math.max(ZOOM_MIN, z)) * 100) / 100 : 1;
}
/** The next preset above (dir 1) or below (dir -1) the current zoom. */
export function stepZoom(z: number, dir: 1 | -1): number {
  const next = dir > 0 ? ZOOM_STEPS.find((s) => s > z + 0.001) : [...ZOOM_STEPS].reverse().find((s) => s < z - 0.001);
  return clampZoom(next ?? z);
}
/** The zoom after a wheel event with ctrl held (a trackpad pinch arrives as one): smooth, 1 % per delta unit, capped. */
export function wheelZoom(z: number, deltaY: number): number {
  return clampZoom(z * Math.exp(-Math.max(-60, Math.min(60, deltaY)) * 0.01));
}
/** The zoom that makes content `natural` px wide fill `avail` px (a pane with fixed-width columns), kept in range. */
export function fitZoom(natural: number, avail: number): number {
  return natural > 0 && avail > 0 ? clampZoom(avail / natural) : 1;
}
/** A first zoom for a pane `width` px wide, before anyone chose one: 1 up to 1500 px, 1.25 from 1500, 1.5 from 2000. */
export function defaultZoom(width: number): number {
  return width >= 2000 ? 1.5 : width >= 1500 ? 1.25 : 1;
}
export function zoomLabel(z: number): string { return `${Math.round(z * 100)}%`; }

/** Pinch (ctrl+wheel, and Safari's gesture events) and ⌘/Ctrl + - 0 on the document it runs in, calling onZoom. It stops
 *  the browser zooming the whole page. Attach it inside the pane's own document (a frame), so a neighbour is untouched. */
export function usePinchZoom(zoom: number, onZoom: (z: number) => void, target?: HTMLElement | null) {
  const z = useRef(zoom); z.current = zoom;
  const set = useRef(onZoom); set.current = onZoom;
  useEffect(() => {
    const el: HTMLElement | Document = target ?? document;
    const wheel = (e: Event) => { const w = e as WheelEvent; if (!w.ctrlKey) return; w.preventDefault(); set.current(wheelZoom(z.current, w.deltaY)); };
    let base = 1;
    const start = (e: Event) => { e.preventDefault(); base = z.current; };
    const change = (e: Event) => { e.preventDefault(); set.current(clampZoom(base * ((e as unknown as { scale: number }).scale || 1))); };
    const key = (e: Event) => {
      const k = e as KeyboardEvent;
      if (!(k.metaKey || k.ctrlKey) || k.altKey) return;
      if (k.key === '=' || k.key === '+') { k.preventDefault(); set.current(stepZoom(z.current, 1)); }
      else if (k.key === '-') { k.preventDefault(); set.current(stepZoom(z.current, -1)); }
      else if (k.key === '0') { k.preventDefault(); set.current(1); }
    };
    el.addEventListener('wheel', wheel, { passive: false });
    el.addEventListener('gesturestart', start);
    el.addEventListener('gesturechange', change);
    document.addEventListener('keydown', key);
    return () => { el.removeEventListener('wheel', wheel); el.removeEventListener('gesturestart', start); el.removeEventListener('gesturechange', change); document.removeEventListener('keydown', key); };
  }, [target]);
}

/** A media query as state (false on the server and until it is known). */
export function useMedia(query: string): boolean {
  const get = () => (typeof matchMedia === 'function' ? matchMedia(query).matches : false);
  const [on, setOn] = useState(get);
  useEffect(() => {
    if (typeof matchMedia !== 'function') return;
    const m = matchMedia(query);
    const f = () => setOn(m.matches);
    f();
    m.addEventListener('change', f);
    return () => m.removeEventListener('change', f);
  }, [query]);
  return on;
}
/** A narrow pane (a phone): pass it to ZoomControl `compact`, and use it to drop what a thumb cannot use. */
export const useNarrow = (maxWidth = 640) => useMedia(`(max-width: ${maxWidth}px)`);
/** A device with no hover (a touch screen): keyboard hints mean nothing there. */
export const useTouch = () => useMedia('(hover: none)');

export interface OverflowMenuProps {
  children: ReactNode;
  label?: string;
  /** Open downwards (for a bar at the top of the pane); the default opens upwards. */
  down?: boolean;
  className?: string;
}
/** A small ⋯ button that opens a menu of secondary actions. A click on an action, a click outside or Escape closes it. */
export function OverflowMenu({ children, label = 'More', down = false, className }: OverflowMenuProps) {
  const [more, setMore] = useState(false);
  const menu = useRef<HTMLDivElement>(null);
  useEffect(() => {
    if (!more) return;
    const close = (e: Event) => { if (!inside(e, menu.current)) setMore(false); };
    const esc = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setMore(false); } };
    addEventListener('pointerdown', close, true);
    addEventListener('keydown', esc, true);
    return () => { removeEventListener('pointerdown', close, true); removeEventListener('keydown', esc, true); };
  }, [more]);
  return (
    <div className={`pick-bar-more${className ? ` ${className}` : ''}`} ref={menu} data-down={down || undefined}>
      <IconButton size="sm" aria-label={label} aria-haspopup="true" aria-expanded={more} title={label} onClick={() => setMore(!more)}><span aria-hidden="true">⋯</span></IconButton>
      {more ? <div className="pick-bar-menu" role="group" aria-label={`${label} actions`} onClick={() => setMore(false)}>{children}</div> : null}
    </div>
  );
}

export interface ZoomControlProps {
  zoom: number;
  onZoom: (z: number) => void;
  /** The zoom "fit" goes to (default 1). */
  fit?: number;
  label?: string;
  /** Fit to width / height buttons: the page measures its content and calls onZoom with the level it works out. */
  onFitWidth?: () => void;
  onFitHeight?: () => void;
  /** Narrow panes: only − 100% + and a ⋯ menu holding Fit and the fit buttons (and `more`). */
  compact?: boolean;
  /** Extra items for the compact ⋯ menu. */
  more?: ReactNode;
}
/** − 100 % + Fit: the pane's zoom. The percentage button also resets to Fit. */
export function ZoomControl({ zoom, onZoom, fit = 1, label = 'Zoom', onFitWidth, onFitHeight, compact = false, more }: ZoomControlProps) {
  return (
    <div className="zoom-control" role="group" aria-label={label}>
      <IconButton size="sm" aria-label="Zoom out" title="Zoom out (⌘ −)" disabled={zoom <= ZOOM_MIN} onClick={() => onZoom(stepZoom(zoom, -1))}>
        <span aria-hidden="true">−</span>
      </IconButton>
      <output className="zoom-control-value" aria-live="polite">{zoomLabel(zoom)}</output>
      <IconButton size="sm" aria-label="Zoom in" title="Zoom in (⌘ +)" disabled={zoom >= ZOOM_MAX} onClick={() => onZoom(stepZoom(zoom, 1))}>
        <span aria-hidden="true">+</span>
      </IconButton>
      {compact ? (
        <OverflowMenu label="Zoom options" down>
          <PillButton size="sm" disabled={zoom === fit} onClick={() => onZoom(fit)}>Fit</PillButton>
          {onFitWidth ? <PillButton size="sm" onClick={onFitWidth}>Fit Width</PillButton> : null}
          {onFitHeight ? <PillButton size="sm" onClick={onFitHeight}>Fit Height</PillButton> : null}
          {more}
        </OverflowMenu>
      ) : (
        <>
          <PillButton size="sm" title="Back to fit (⌘ 0)" disabled={zoom === fit} onClick={() => onZoom(fit)}>Fit</PillButton>
          {onFitWidth ? <PillButton size="sm" title="Zoom so the design fills the width" onClick={onFitWidth}>Fit Width</PillButton> : null}
          {onFitHeight ? <PillButton size="sm" title="Zoom so a design fills the height" onClick={onFitHeight}>Fit Height</PillButton> : null}
        </>
      )}
    </div>
  );
}

export interface CollapseCardProps {
  id?: string;
  title: ReactNode;
  /** A line under the title. */
  note?: ReactNode;
  open: boolean;
  onOpen: (open: boolean) => void;
  /** Controls at the right of the header (they do not toggle the card). */
  actions?: ReactNode;
  /** `data-*` style marks: picked, default. */
  marks?: Record<string, string | boolean | undefined>;
  className?: string;
  children: ReactNode;
}
/** A distinct card with a header that folds it. Controlled, so a page can collapse or expand them all. */
export function CollapseCard({ id, title, note, open, onOpen, actions, marks, className, children }: CollapseCardProps) {
  const uid = useId();
  const bodyId = `${uid}-body`;
  const data: Record<string, string> = {};
  for (const [k, v] of Object.entries(marks ?? {})) if (v) data[`data-${k}`] = v === true ? '' : String(v);
  return (
    <section id={id} className={`collapse-card${className ? ` ${className}` : ''}`} data-open={open} {...data}>
      <header className="collapse-card-head">
        <button type="button" className="collapse-card-toggle" aria-expanded={open} aria-controls={bodyId} onClick={() => onOpen(!open)}>
          <span className="collapse-card-chevron" aria-hidden="true"><ChevronUpIcon size={14} /></span>
          <span className="collapse-card-title">{title}</span>
        </button>
        {note ? <span className="collapse-card-note">{note}</span> : null}
        {actions ? <span className="collapse-card-actions">{actions}</span> : null}
      </header>
      <div className="collapse-card-body" id={bodyId} hidden={!open}>{children}</div>
    </section>
  );
}

export interface FloatingBarProps {
  label: string;
  /** Where it sits in the pane (default bottom). */
  edge?: 'top' | 'bottom';
  children: ReactNode;
  className?: string;
}
/** A glass bar stuck to the top or bottom of the pane that scrolls, always in view. Wrap its controls in it. */
export function FloatingBar({ label, edge = 'bottom', children, className }: FloatingBarProps) {
  return <div className={`floating-bar${className ? ` ${className}` : ''}`} data-edge={edge} role="toolbar" aria-label={label}>{children}</div>;
}

export interface PaneOverlayProps {
  open: boolean;
  title: ReactNode;
  onClose: () => void;
  /** Step to the previous / next item (arrow keys too). Leave out for none. */
  onPrev?: () => void;
  onNext?: () => void;
  /** "2 of 3" and the like, between the arrows. */
  position?: ReactNode;
  /** Controls in the header, before the arrows. */
  actions?: ReactNode;
  /** Scales the content (the pane's zoom). */
  zoom?: number;
  /** Under the scrolling body, always in view (a pick bar). */
  footer?: ReactNode;
  children: ReactNode;
}
/** A focus pop-up centred in the pane it is rendered in (a frame's page is that pane; elsewhere give the parent
 *  position: relative and it covers the parent): Escape or the backdrop closes, ← → step through items. */
export function PaneOverlay({ open, title, onClose, onPrev, onNext, position, actions, zoom = 1, footer, children }: PaneOverlayProps) {
  const box = useRef<HTMLDivElement>(null);
  const cbs = useRef({ onClose, onPrev, onNext }); cbs.current = { onClose, onPrev, onNext };
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    box.current?.focus();
    const key = (e: KeyboardEvent) => {
      // A dialog opened from inside the pop-up (Record picks) keeps its own Escape and arrows.
      if ([...document.querySelectorAll('dialog[open], [aria-modal="true"]')].some((d) => d !== box.current)) return;
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || t.getAttribute?.('role') === 'textbox');
      if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); cbs.current.onClose(); }
      else if (!typing && e.key === 'ArrowLeft' && cbs.current.onPrev) { e.preventDefault(); cbs.current.onPrev(); }
      else if (!typing && e.key === 'ArrowRight' && cbs.current.onNext) { e.preventDefault(); cbs.current.onNext(); }
    };
    addEventListener('keydown', key, true);
    return () => { removeEventListener('keydown', key, true); if (before && document.contains(before)) before.focus(); };
  }, [open]);
  if (!open) return null;
  const style = { '--pane-zoom': zoom } as CSSProperties;
  return (
    <div className="pane-overlay" onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}>
      <div className="pane-overlay-box" ref={box} role="dialog" aria-modal="true" aria-label={typeof title === 'string' ? title : undefined} tabIndex={-1}>
        <header className="pane-overlay-head">
          <b className="pane-overlay-title">{title}</b>
          {actions}
          {onPrev || onNext ? (
            <span className="pane-overlay-steps">
              <IconButton size="sm" aria-label="Previous" title="Previous (←)" disabled={!onPrev} onClick={onPrev}><PreviousIcon size={14} /></IconButton>
              {position ? <span className="pane-overlay-pos">{position}</span> : null}
              <IconButton size="sm" aria-label="Next" title="Next (→)" disabled={!onNext} onClick={onNext}><NextIcon size={14} /></IconButton>
            </span>
          ) : null}
          <IconButton size="sm" aria-label="Close" title="Close (Esc)" onClick={onClose}><CloseIcon size={14} /></IconButton>
        </header>
        <div className="pane-overlay-body" style={style}>{children}</div>
        {footer ? <footer className="pane-overlay-foot">{footer}</footer> : null}
      </div>
    </div>
  );
}

// ---------------------------------------------------------------- SlideDeck: one slide at a time, fitted to the pane

/** The scale that fits content of `h` px (laid out at the stage's width) into `stageH`: never above 1, never below 0.3. */
export function fitScale(h: number, stageH: number): number {
  return h > 0 && stageH > 0 ? Math.max(0.3, Math.min(1, stageH / h)) : 1;
}
/** Where a key leads from slide i of n: the new index, 'exit' (Escape), or null when the key does nothing. */
export function deckKey(key: string, i: number, n: number): number | 'exit' | null {
  if (key === 'Escape') return 'exit';
  if (['ArrowRight', 'ArrowDown', 'PageDown', ' ', 'Enter'].includes(key)) return Math.min(n - 1, i + 1);
  if (['ArrowLeft', 'ArrowUp', 'PageUp', 'Backspace'].includes(key)) return Math.max(0, i - 1);
  if (key === 'Home') return 0;
  if (key === 'End') return n - 1;
  return null;
}

export interface DeckSlide {
  id: string;
  /** Small caps line above the title (the variant id, the context). */
  kicker?: ReactNode;
  title: ReactNode;
  content: ReactNode;
  /** Under the stage, outside the fit: a notes field. */
  notes?: ReactNode;
}
export interface SlideDeckProps {
  label: string;
  slides: DeckSlide[];
  index: number;
  onIndex: (i: number) => void;
  /** Escape or the exit button. */
  onExit: () => void;
  /** Extra zoom on top of the fit (1 = just fitted; above 1 the stage scrolls). */
  zoom?: number;
  /** Controls in the bar, before the arrows. */
  actions?: ReactNode;
  /** A row under the bar: tabs to jump between the parts of the deck (a Segmented of Overview, A, B, C). */
  tabs?: ReactNode;
  /** At the bottom over the foot: a pick sheet. */
  sheet?: ReactNode;
}
/** A slide deck in the pane (the look of viviv-docs' deck: the deep ground, a progress strip, arrow keys): a bar with
 *  title, count and arrows; one slide fitted to the stage so it needs no scrolling; a notes slot; a foot with the
 *  progress meter and the keys. ← → Space Home End step, Escape exits. Typing in a field keeps its keys. */
export function SlideDeck({ label, slides, index, onIndex, onExit, zoom = 1, actions, tabs, sheet }: SlideDeckProps) {
  const [notesOpen, setNotesOpen] = useState(false);
  const n = slides.length;
  const i = Math.min(Math.max(0, index), Math.max(0, n - 1));
  const slide = slides[i];
  const cb = useRef({ onIndex, onExit, i, n }); cb.current = { onIndex, onExit, i, n };
  const stage = useRef<HTMLDivElement>(null);
  const inner = useRef<HTMLDivElement>(null);
  const [box, setBox] = useState<{ s: number; w: number; h: number }>({ s: 1, w: 0, h: 0 });
  useEffect(() => {
    const key = (e: KeyboardEvent) => {
      const t = e.target as HTMLElement | null;
      const typing = !!t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT' || t.isContentEditable || t.getAttribute?.('role') === 'textbox');
      if ([...document.querySelectorAll('dialog[open], [aria-modal="true"]')].some((d) => !d.classList.contains('slide-deck'))) return;
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      if (typing) { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); t!.blur(); } return; }
      if ((e.key === ' ' || e.key === 'Enter') && t?.closest('button, a, [role="switch"], [role="radio"]')) return;
      const to = deckKey(e.key, cb.current.i, cb.current.n);
      if (to === null) return;
      e.preventDefault(); e.stopPropagation();
      if (to === 'exit') cb.current.onExit(); else cb.current.onIndex(to);
    };
    addEventListener('keydown', key, true);
    return () => removeEventListener('keydown', key, true);
  }, []);
  // Fit: lay the slide out at the stage's width, and scale it down until it fits the height. A few passes settle it,
  // since a narrower scale means a wider layout, which is shorter.
  useLayoutEffect(() => {
    const st = stage.current, el = inner.current;
    if (!st || !el) return;
    let raf = 0;
    const run = () => {
      const cs = getComputedStyle(st);
      const W = st.clientWidth - parseFloat(cs.paddingLeft || '0') - parseFloat(cs.paddingRight || '0'), H = st.clientHeight;
      if (!W || !H) return;
      let f = 1, h = 0;
      for (let k = 0; k < 4; k++) {
        el.style.width = `${W / f}px`;
        h = el.offsetHeight;
        const nf = fitScale(h, H);
        if (Math.abs(nf - f) < 0.005) break;
        f = nf;
      }
      const s = f * zoom;
      el.style.width = `${W / s}px`;
      h = el.offsetHeight;
      setBox((b) => (Math.abs(b.s - s) < 0.001 && b.w === W && Math.abs(b.h - h * s) < 1 ? b : { s, w: W, h: h * s }));
    };
    const again = () => { cancelAnimationFrame(raf); raf = requestAnimationFrame(run); };
    run();
    const ro = new ResizeObserver(again);
    ro.observe(st); ro.observe(el);
    return () => { ro.disconnect(); cancelAnimationFrame(raf); };
  }, [i, zoom, slide?.id]);
  if (!slide) return null;
  return (
    <div className="slide-deck" role="dialog" aria-modal="true" aria-label={label}>
      <header className="slide-deck-bar">
        <span className="slide-deck-title">{slide.kicker ? <span className="slide-deck-kicker">{slide.kicker}</span> : null}{slide.title}</span>
        {actions}
        <span className="slide-deck-count" aria-live="polite">{i + 1} / {n}</span>
        <IconButton size="sm" aria-label="Previous slide" title="Previous (←)" disabled={i === 0} onClick={() => onIndex(i - 1)}><PreviousIcon size={14} /></IconButton>
        <IconButton size="sm" aria-label="Next slide" title="Next (→)" disabled={i >= n - 1} onClick={() => onIndex(i + 1)}><NextIcon size={14} /></IconButton>
        <IconButton size="sm" aria-label="Leave the deck" title="Back to the stacked view (Esc)" onClick={onExit}><CloseIcon size={14} /></IconButton>
      </header>
      {tabs ? <div className="slide-deck-tabs">{tabs}</div> : null}
      <div className="slide-deck-stage" ref={stage}>
        <div className="slide-deck-fit" style={{ width: box.w || undefined, height: box.h || undefined }}>
          <div className="slide-deck-inner" ref={inner} key={slide.id} style={{ transform: `scale(${box.s})` }}>{slide.content}</div>
        </div>
      </div>
      {slide.notes && notesOpen ? <div className="slide-deck-notes">{slide.notes}</div> : null}
      {sheet}
      <footer className="slide-deck-foot">
        <Meter value={n > 1 ? (i + 1) / n : 1} label={`Slide ${i + 1} of ${n}`} />
        {slide.notes ? <PillButton size="sm" pressed={notesOpen} onClick={() => setNotesOpen(!notesOpen)}>{notesOpen ? 'Hide Slide Note' : 'Slide Note'}</PillButton> : null}
        <span className="slide-deck-hint kbd-hint"><Keycap>←</Keycap><Keycap>→</Keycap> step <Keycap>Esc</Keycap> back</span>
      </footer>
    </div>
  );
}

// ---------------------------------------------------------------- NoteField: a big, growing note box with quick tags

/** `phrase` added to the end of a note: after a comma, or on its own at the start; never twice in a row. */
export function addPhrase(note: string, phrase: string): string {
  const t = note.replace(/\s+$/, '');
  if (!t) return phrase;
  if (t.toLowerCase().endsWith(phrase.toLowerCase())) return note;
  return /[.!?:;,]$/.test(t) ? `${t} ${phrase}` : `${t}, ${phrase}`;
}
export const NOTE_TAGS = ['bigger', 'smaller', 'calmer', 'more colour', 'keep', 'drop'];

export interface NoteFieldProps {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder?: string;
  /** Lines tall when open (default 4). */
  rows?: number;
  /** Quick tags under the note; each appends its words to the note itself. Pass NOTE_TAGS, or your own. */
  tags?: string[];
  /** One line until it has focus, then it opens to `rows` (for a bar). */
  expandOnFocus?: boolean;
  /** Called on ⌘ Enter or Ctrl Enter in the box. */
  onSubmit?: () => void;
  className?: string;
}
/** A wide note box several lines tall that grows with what is typed and can be resized by its corner, in a font that
 *  follows the control size (--control-text). Quick tags are plain buttons that add words to the note; nothing else is stored. */
export function NoteField({ label, value, onChange, placeholder, rows = 4, tags, expandOnFocus = false, onSubmit, className }: NoteFieldProps) {
  const id = useId();
  const ta = useRef<HTMLTextAreaElement>(null);
  const [focused, setFocused] = useState(false);
  const open = !expandOnFocus || focused || value.includes('\n') || value.length > 40;
  useLayoutEffect(() => {
    const el = ta.current;
    if (!el) return;
    el.style.height = 'auto';
    const min = parseFloat(getComputedStyle(el).lineHeight) * (open ? rows : 1) + 18;
    el.style.height = `${Math.max(min, el.scrollHeight + 2)}px`;
  }, [value, open, rows]);
  return (
    <div className={`note-field${className ? ` ${className}` : ''}`} data-open={open}>
      <label className="note-field-label" htmlFor={id}>{label}</label>
      <span className="focus-ring-box note-field-box"><textarea id={id} ref={ta} className="note-field-input" rows={open ? rows : 1} value={value} placeholder={placeholder}
        onChange={(e) => onChange(e.target.value)} onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
        onKeyDown={(e) => { if (onSubmit && e.key === 'Enter' && (e.metaKey || e.ctrlKey)) { e.preventDefault(); onSubmit(); } }} /></span>
      {tags?.length ? (
        <div className="note-field-tags" role="group" aria-label={`Quick tags for ${label}`}>
          {tags.map((t) => <PillButton key={t} size="sm" onMouseDown={(e) => e.preventDefault()} onClick={() => onChange(addPhrase(value, t))}>{t}</PillButton>)}
        </div>
      ) : null}
    </div>
  );
}

// ---------------------------------------------------------------- PickBar: one pick control for every place

export interface PickBarVariant { id: string; name: string }
export type PickKind = 'pick' | 'picks' | 'feedback' | 'none';
export interface PickAction {
  kind: PickKind;
  /** The one button's words: always says what a click does, or what is missing. */
  label: string;
  disabled: boolean;
  /** The variants this sends: the chosen ones, or the open one when none is chosen. */
  picks: string[];
}
/** What the one primary button does, from what is picked, which variant is open, and whether a note is typed:
 *  one picked (or one open and none picked) → "Pick B and Send"; several → "Send 2 Picks"; no pick but a note →
 *  "Send Feedback"; nothing → a disabled button that says what is missing. Never a dead button without a reason. */
export function pickAction(chosen: string[], current: string | undefined, note: string): PickAction {
  if (chosen.length > 1) return { kind: 'picks', label: `Send ${chosen.length} Picks`, disabled: false, picks: chosen };
  if (chosen.length === 1) return { kind: 'pick', label: `Pick ${chosen[0]} and Send`, disabled: false, picks: chosen };
  if (current) return { kind: 'pick', label: `Pick ${current} and Send`, disabled: false, picks: [current] };
  if (note.trim()) return { kind: 'feedback', label: 'Send Feedback', disabled: false, picks: [] };
  return { kind: 'none', label: 'Pick a Variant or Write a Note', disabled: true, picks: [] };
}

export interface PickBarProps {
  label: string;
  variants: PickBarVariant[];
  /** The picked ids. */
  chosen: string[];
  /** The default among them (one of chosen, or ''). */
  def: string;
  onToggle: (id: string) => void;
  onDefault: (id: string) => void;
  /** The primary button was pressed (or ⌘ Enter in the note); `action` says what it means. The page picks and records. */
  onSend: (action: PickAction) => void;
  /** The note, on its own row under the chips beside the button. Leave out onNote (or showNote false) for a bar without one;
   *  the button then sits in the chip row, and `note` still decides whether Send Feedback is possible. */
  note?: string;
  onNote?: (v: string) => void;
  showNote?: boolean;
  /** The note box's label and placeholder. */
  noteLabel?: string;
  notePlaceholder?: string;
  /** The variant being looked at (a pop-up, a slide): its chip gets a ring, and one click picks it. */
  current?: string;
  /** Secondary actions, behind a small ⋯ button. */
  overflow?: ReactNode;
  className?: string;
}
/** The one pick control: variant chips (A B C) that toggle a pick with a clear picked state, a Default control only when
 *  more than one is picked, the note on its own row, and ONE big primary button whose label follows the state (see
 *  pickAction), never dead without saying why. Secondary actions live behind ⋯. Used in the header, the floating bar, the
 *  focus pop-up and the deck, so they cannot drift. */
export function PickBar({ label, variants, chosen, def, onToggle, onDefault, onSend, note = '', onNote, showNote = true, noteLabel = 'Feedback', notePlaceholder = 'Say what you like or don\'t like. There is no wrong answer; a pick is not needed to send it.', current, overflow, className }: PickBarProps) {
  const action = pickAction(chosen, current, note);
  const send = () => { if (!action.disabled) onSend(action); };
  const withNote = showNote && !!onNote;
  const [noteOpen, setNoteOpen] = useState(false);
  const hasNote = note.trim().length > 0;
  const button = <PrimaryButton size="sm" className="pick-bar-send" disabled={action.disabled} title={action.disabled ? action.label : `${action.label} (⌘ Enter in the note)`} onClick={send}>{action.label}</PrimaryButton>;
  return (
    <div className={`pick-bar pick-bar-sheet${className ? ` ${className}` : ''}`} role="group" aria-label={label}>
      <div className="pick-bar-row">
        <div className="pick-bar-chips" role="group" aria-label="Pick">
          {variants.map((v) => (
            <button key={v.id} type="button" className="pick-chip" aria-pressed={chosen.includes(v.id)} data-current={current === v.id || undefined} title={`${v.id} · ${v.name}`} onClick={() => onToggle(v.id)}>
              <span className="pick-chip-mark" aria-hidden="true">{chosen.includes(v.id) ? '✓' : ''}</span>{v.id}
            </button>
          ))}
        </div>
        {chosen.length > 1 ? <Segmented label="Default" value={def} options={chosen.map((id) => ({ value: id, label: `★ ${id}` }))} onChange={onDefault} /> : null}
        <span className="pick-bar-grow" />
        {overflow ? <OverflowMenu>{overflow}</OverflowMenu> : null}
        {withNote ? <PillButton size="sm" pressed={noteOpen} aria-expanded={noteOpen} onClick={() => setNoteOpen(!noteOpen)}>{noteOpen ? 'Hide Note' : hasNote ? 'Note ●' : 'Add a Note'}</PillButton> : null}
        {button}
      </div>
      {withNote && noteOpen ? (
        <div className="pick-bar-body">
          <NoteField className="pick-bar-note" label={noteLabel} value={note} onChange={onNote!} rows={3} placeholder={notePlaceholder} tags={NOTE_TAGS} onSubmit={send} />
        </div>
      ) : null}
    </div>
  );
}

/** A tinted tile with a mark inside: the thumbnail of a list card. `hue` (0-360) tints it, so a project always looks the same. */
export function ThumbTile({ hue, children, width = 64, className }: { hue: number; children: ReactNode; width?: number; className?: string }) {
  return <span className={`thumb-tile${className ? ` ${className}` : ''}`} style={{ width, height: Math.round(width * 0.72), ['--thumb-hue' as string]: hue }} aria-hidden="true">{children}</span>;
}

export interface ThumbCardProps {
  /** A link (the card is an <a>) or, without it, a button. */
  href?: string;
  onClick?: (e: MouseEvent<HTMLElement>) => void;
  thumb: ReactNode;
  title: ReactNode;
  /** A dim line under the title. */
  meta?: ReactNode;
  /** The status chip, at the end of the title line. */
  badge?: ReactNode;
  /** Tags and other small things, under the meta line. */
  tags?: ReactNode;
  /** The card is the one open (a ring and aria-current). */
  selected?: boolean;
  /** Extra data attributes for the page (a key to focus it by, say). */
  dataKey?: string;
  className?: string;
}
/** One card of a thumbnail list: the thumbnail left, then the title with its status chip, a dim line, tags. A link or a button. */
export function ThumbCard({ href, onClick, thumb, title, meta, badge, tags, selected, dataKey, className }: ThumbCardProps) {
  const body = (
    <>
      {thumb}
      <span className="thumb-card-body">
        <span className="thumb-card-top"><b className="thumb-card-title">{title}</b>{badge}</span>
        {meta ? <span className="thumb-card-meta">{meta}</span> : null}
        {tags ? <span className="thumb-card-tags">{tags}</span> : null}
      </span>
    </>
  );
  const common = { className: `thumb-card${className ? ` ${className}` : ''}`, 'data-on': selected || undefined, 'data-key': dataKey, 'aria-current': selected ? ('true' as const) : undefined, onClick };
  return href ? <a href={href} {...common}>{body}</a> : <button type="button" {...common}>{body}</button>;
}

export interface ThumbRailProps {
  /** Bring the full column back. */
  onExpand: () => void;
  expandLabel?: string;
  children: ReactNode;
  /** At the foot of the rail (a Focus button, say). */
  footer?: ReactNode;
}
/** The slim form of a list column: an expand button over a column of small thumbnail buttons. */
export function ThumbRail({ onExpand, expandLabel = 'Expand the list', children, footer }: ThumbRailProps) {
  return (
    <div className="thumb-rail">
      <IconButton size="sm" aria-label={expandLabel} title={expandLabel} onClick={onExpand}><span aria-hidden="true">›</span></IconButton>
      {children}
      <span className="pick-bar-grow" />
      {footer}
    </div>
  );
}

/** A small thumbnail button for a ThumbRail. */
export function ThumbRailItem({ label, selected, onClick, children }: { label: string; selected?: boolean; onClick: () => void; children: ReactNode }) {
  return <button type="button" className="thumb-rail-item" data-on={selected || undefined} aria-label={label} title={label} onClick={onClick}>{children}</button>;
}

export interface FilmstripItem {
  id: string;
  /** Under the thumbnail. */
  label: string;
  /** The little picture of the slide (a ThumbTile, a screenshot, a scaled stage). */
  thumb?: ReactNode;
  /** A small mark at the corner (a tick for a pick, a dot for a note). */
  mark?: ReactNode;
}
export interface FilmstripProps {
  items: FilmstripItem[];
  /** The id of the current slide. */
  value: string;
  onChange: (id: string) => void;
  /** Down one side (default) or along the bottom. */
  /** A column, a row, or a grid of tiles (as many across as fit at `--filmstrip-tile`, default 112 px) that scrolls down. */
  orientation?: 'vertical' | 'horizontal' | 'grid';
  label?: string;
  className?: string;
}
/** A filmstrip of slides: one small button per slide, the current one ringed and scrolled into view, with "2 / 7" progress
 *  as the first thing a screen reader hears. The deck's map: what comes next, and where you are. */
export function Filmstrip({ items, value, onChange, orientation = 'vertical', label = 'Slides', className }: FilmstripProps) {
  const at = Math.max(0, items.findIndex((i) => i.id === value));
  const cur = useRef<HTMLButtonElement>(null);
  useEffect(() => { cur.current?.scrollIntoView?.({ block: 'nearest', inline: 'nearest' }); }, [value]);
  return (
    <div className={`filmstrip${className ? ` ${className}` : ''}`} data-orientation={orientation} role="group" aria-label={`${label}, ${at + 1} of ${items.length}`}>
      {items.map((it, i) => (
        <button key={it.id} ref={it.id === value ? cur : undefined} type="button" className="filmstrip-item" aria-current={it.id === value ? 'true' : undefined} aria-label={`${i + 1}, ${it.label}`} title={it.label} onClick={() => onChange(it.id)}>
          <span className="filmstrip-thumb">{it.thumb}{it.mark ? <span className="filmstrip-mark">{it.mark}</span> : null}</span>
          <span className="filmstrip-label"><span className="filmstrip-n">{i + 1}</span>{it.label}</span>
        </button>
      ))}
    </div>
  );
}

export type DeviceKind = 'iphone' | 'ipad-744' | 'ipad-1024' | 'ipad-1133' | 'mac' | 'window';
/** The real layout size of each device, its words, and the bezel around the screen. `window` is any other piece: its own width, a title bar. */
export const DEVICES: Record<DeviceKind, { w: number; h: number; label: string; bezel: number }> = {
  iphone: { w: 390, h: 844, label: 'iPhone · 390', bezel: 10 },
  'ipad-744': { w: 744, h: 1024, label: 'iPad · 744', bezel: 14 },
  'ipad-1024': { w: 1024, h: 768, label: 'iPad · 1024', bezel: 14 },
  'ipad-1133': { w: 1133, h: 744, label: 'iPad · 1133', bezel: 14 },
  mac: { w: 1440, h: 900, label: 'Mac · 1440', bezel: 0 },
  window: { w: 0, h: 0, label: 'Window', bezel: 0 },
};
/** Which device a place's name means: "iPhone home screen" → iphone, "iPad mini portrait 744" → ipad-744, "Mac window" → mac. A name that lists
 *  several ("Mac, iPad and iPhone") draws its own frames: 'multi'. No device word: null. */
export function deviceFromText(text: string): DeviceKind | 'multi' | null {
  const t = text.toLowerCase();
  const phone = /\biphone\b|\bphone\b/.test(t), pad = /\bipad\b/.test(t), mac = /\bmac\b|\bdesktop\b/.test(t);
  if (Number(phone) + Number(pad) + Number(mac) > 1) return 'multi';
  if (phone) return 'iphone';
  if (pad) return /1133|pro/.test(t) ? 'ipad-1133' : /1024|landscape/.test(t) ? 'ipad-1024' : 'ipad-744';
  if (mac) return 'mac';
  return null;
}
/** Scale a frame to its container: never above 1. */
export const frameScale = (available: number, frameWidth: number) => (frameWidth > 0 && available > 0 ? Math.min(1, available / frameWidth) : 1);

export interface DeviceFrameProps {
  device: DeviceKind;
  /** Shown above the frame; defaults to the device's ("iPad · 744"). */
  label?: ReactNode;
  /** The title in a Mac or window title bar. */
  title?: ReactNode;
  children: ReactNode;
  className?: string;
}
/** A dark device frame: an iPhone, an iPad (744, 1024 or 1133 wide), a Mac window with a title bar, or a plain window at the piece's own
 *  width. The layout inside runs at the device's real width and the whole frame scales down to fit its container; what overflows the
 *  screen is clipped, so nothing spills into the next piece. Labelled with the place and size. */
export function DeviceFrame({ device, label, title, children, className }: DeviceFrameProps) {
  const spec = DEVICES[device];
  const outer = useRef<HTMLDivElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(1);
  const [h, setH] = useState(0);
  const natural = spec.w === 0;
  const frameW = natural ? 0 : spec.w + spec.bezel * 2;
  useLayoutEffect(() => {
    const o = outer.current, b = body.current;
    if (!o || !b) return;
    const fit = () => {
      const next = natural ? 1 : frameScale(o.clientWidth, frameW);
      setK(next);
      setH(b.offsetHeight * next);
    };
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(o); ro.observe(b);
    return () => ro.disconnect();
  }, [natural, frameW]);
  const bar = device === 'mac' || device === 'window';
  return (
    <figure className={`device${className ? ` ${className}` : ''}`} data-device={device}>
      <figcaption className="device-label">{label ?? spec.label}</figcaption>
      <div className="device-outer" ref={outer} style={h ? { height: h } : undefined}>
        <div className="device-body" ref={body} style={{ width: natural ? '100%' : frameW, padding: spec.bezel, transform: k < 1 ? `scale(${k})` : undefined }}>
          {bar ? <div className="device-bar" aria-hidden="true"><i /><i /><i /><span>{title}</span></div> : null}
          {device === 'iphone' ? <span className="device-island" aria-hidden="true" /> : null}
          <div className="device-screen" style={natural ? undefined : { width: spec.w, maxHeight: spec.h }}>{children}</div>
        </div>
      </div>
    </figure>
  );
}

export interface ThumbStageProps {
  /** The width the piece lays out at (default 1000); it is scaled down to the box. */
  width?: number;
  /** Width over height of the box (default 16 / 10). */
  aspect?: number;
  children: ReactNode;
  className?: string;
}
/** A live piece shown small: it lays out at its real `width`, is scaled to the box, clipped, and takes no clicks (wrap it in a button). */
export function ThumbStage({ width = 1000, aspect = 1.6, children, className }: ThumbStageProps) {
  const box = useRef<HTMLDivElement>(null);
  const [k, setK] = useState(0.3);
  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const fit = () => setK(frameScale(el.clientWidth, width));
    fit();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(fit);
    ro.observe(el);
    return () => ro.disconnect();
  }, [width]);
  return (
    <div className={`thumb-stage${className ? ` ${className}` : ''}`} ref={box} style={{ aspectRatio: String(aspect) }} aria-hidden="true">
      <div className="thumb-stage-inner" style={{ width, transform: `scale(${k})` }}>{children}</div>
    </div>
  );
}
