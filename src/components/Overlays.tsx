// maia-ui overlays built here (not in Merope), in the style of merope src/styles/prefs.css (the glass sheet)
// @ snapshot/flow-engine (df1621e): Dialog, ConfirmDialog, Menu, Dropdown, Tooltip, ToastStack, Combobox.
// Each traps or returns focus as it should, closes on Escape, and keeps 44 px targets on touch screens (overlays.css).

import {
  cloneElement,
  isValidElement,
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type ReactElement,
  type ReactNode,
} from 'react';
import { createPortal } from 'react-dom';
import { CheckIcon, ChevronUpIcon, CloseIcon } from './Icons';
import type { Tone } from './Forms';
import { placePanel } from './PanelPortal';
import { inside } from '../inside';

const FOCUSABLE = 'a[href], button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/* Dialog, ConfirmDialog --------------------------------------------------- */

export interface DialogProps {
  open: boolean;
  title: string;
  onClose: () => void;
  children?: ReactNode;
  /** Buttons along the bottom, right-aligned. */
  actions?: ReactNode;
  /** alertdialog for a question that needs an answer (ConfirmDialog uses it). */
  role?: 'dialog' | 'alertdialog';
  /** Focus this element on open; otherwise the first field, then the last action. */
  initialFocus?: { current: HTMLElement | null };
  /** Close when the dimmed backdrop is pressed. Default true. */
  dismissable?: boolean;
  /** Show a close button in the corner. */
  closeButton?: boolean;
  width?: number;
}

/** A modal glass sheet over a dimmed backdrop. Focus moves in, Tab stays inside, Escape closes, and focus goes back to
 *  where it was. Portalled to <body>, so blurred or transformed parents can't trap it. */
export function Dialog({
  open,
  title,
  onClose,
  children,
  actions,
  role = 'dialog',
  initialFocus,
  dismissable = true,
  closeButton = false,
  width = 460,
}: DialogProps) {
  const box = useRef<HTMLDivElement>(null);
  const id = useId();
  const close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    if (!open) return;
    const before = document.activeElement as HTMLElement | null;
    const el = box.current!;
    const first =
      initialFocus?.current ??
      el.querySelector<HTMLElement>('.modal-body input, .modal-body textarea, .modal-body select') ??
      [...el.querySelectorAll<HTMLElement>('.modal-actions button:not([disabled])')].pop() ??
      el;
    first.focus();
    return () => {
      if (before && document.contains(before)) before.focus();
    };
  }, [open]);
  if (!open) return null;
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Escape') {
      e.stopPropagation();
      close.current();
      return;
    }
    if (e.key !== 'Tab') return;
    const items = [...box.current!.querySelectorAll<HTMLElement>(FOCUSABLE)].filter((x) => x.offsetParent !== null || x === document.activeElement);
    if (!items.length) return;
    const a = items[0];
    const z = items[items.length - 1];
    if (e.shiftKey && document.activeElement === a) {
      e.preventDefault();
      z.focus();
    } else if (!e.shiftKey && document.activeElement === z) {
      e.preventDefault();
      a.focus();
    }
  };
  return toBody(
    <div
      className="modal-scrim"
      onPointerDown={(e) => {
        if (dismissable && e.target === e.currentTarget) close.current();
      }}
    >
      <div
        ref={box}
        className="modal"
        role={role}
        aria-modal="true"
        aria-labelledby={`${id}-title`}
        aria-describedby={children ? `${id}-body` : undefined}
        tabIndex={-1}
        style={{ width: `min(${width}px, 92vw)` }}
        onKeyDown={onKey}
      >
        <header className="modal-head">
          <h2 id={`${id}-title`} className="modal-title">{title}</h2>
          {closeButton ? (
            <button type="button" className="icon-button" aria-label="Close" onClick={() => close.current()}>
              <CloseIcon size={14} />
            </button>
          ) : null}
        </header>
        {children ? <div id={`${id}-body`} className="modal-body">{children}</div> : null}
        {actions ? <div className="modal-actions">{actions}</div> : null}
      </div>
    </div>,
  );
}

/** Portal to <body> in a browser; in place when rendering on a server. */
const toBody = (node: ReactElement) => (typeof document === 'undefined' ? node : createPortal(node, document.body));

export interface ConfirmDialogProps {
  open: boolean;
  title: string;
  body?: ReactNode;
  confirmLabel?: string;
  cancelLabel?: string;
  /** Marks the confirm button as destructive. */
  danger?: boolean;
  onConfirm: () => void;
  onCancel: () => void;
  /** Extra content under the body, e.g. a field; Enter in a field confirms. */
  children?: ReactNode;
}

/** A yes-or-no question. The confirm button has focus, so Return answers yes and Escape answers no. */
export function ConfirmDialog({ open, title, body, confirmLabel = 'OK', cancelLabel = 'Cancel', danger = false, onConfirm, onCancel, children }: ConfirmDialogProps) {
  const ok = useRef<HTMLButtonElement>(null);
  return (
    <Dialog
      open={open}
      title={title}
      role="alertdialog"
      onClose={onCancel}
      initialFocus={children ? undefined : ok}
      actions={
        <>
          <button type="button" className="outline-pill" onClick={onCancel}>{cancelLabel}</button>
          <button ref={ok} type="button" className={danger ? 'solid-pill danger' : 'solid-pill'} onClick={onConfirm}>{confirmLabel}</button>
        </>
      }
    >
      {body || children ? (
        <div
          onKeyDown={(e) => {
            if (e.key === 'Enter' && (e.target as HTMLElement).matches('input') && !e.defaultPrevented) onConfirm();
          }}
        >
          {body ? <div className="modal-text">{body}</div> : null}
          {children}
        </div>
      ) : null}
    </Dialog>
  );
}

/* Menu, Dropdown ---------------------------------------------------------- */

export type MenuEntry =
  | {
      id: string;
      label: string;
      onSelect: () => void;
      icon?: ReactNode;
      /** Quiet text on the right, e.g. a shortcut. */
      hint?: ReactNode;
      danger?: boolean;
      disabled?: boolean;
      /** Shows a check: for "pick one" or "on/off" items. */
      checked?: boolean;
    }
  | { separator: true; id?: string }
  | { heading: string; id?: string };

type Action = Extract<MenuEntry, { onSelect: () => void }>;
const isAction = (e: MenuEntry): e is Action => 'onSelect' in e;

export interface MenuProps {
  label: string;
  items: readonly MenuEntry[];
  onClose: () => void;
  /** Fixed screen point (a right-click). Without it the menu sits under its positioned parent. */
  at?: { x: number; y: number };
  /** With no `at`: which edge of the parent to line up with. */
  align?: 'start' | 'end';
  style?: CSSProperties;
  /** Presses on this element don't count as outside (the Dropdown's own button). */
  anchor?: { current: HTMLElement | null };
}

/** A popover menu. Up/Down move, Home/End jump, Return or Space runs, Escape or Tab closes, typing jumps to the next
 *  item that starts with those letters. A press outside closes it. */
export function Menu({ label, items, onClose, at, align = 'start', style, anchor }: MenuProps) {
  const box = useRef<HTMLDivElement>(null);
  const uid = useId();
  const close = useRef(onClose);
  close.current = onClose;
  const typed = useRef({ text: '', at: 0 });
  const [pos, setPos] = useState<{ x: number; y: number } | undefined>(at);
  const actions = items.filter(isAction);
  const [active, setActive] = useState(() => actions.findIndex((a) => !a.disabled));

  useLayoutEffect(() => {
    const el = box.current;
    if (!el) return;
    const r = el.getBoundingClientRect();
    if (at) {
      setPos({
        x: Math.max(6, Math.min(at.x, innerWidth - r.width - 6)),
        y: Math.max(6, at.y + r.height > innerHeight - 6 ? at.y - r.height : at.y),
      });
    } else if (anchor?.current) {
      const a = anchor.current.getBoundingClientRect();
      const preferLeft = align === 'end' ? a.right - r.width : a.left;
      const p = placePanel(a, r.width, r.height, innerWidth, innerHeight);
      setPos({ x: Math.max(6, Math.min(preferLeft, innerWidth - r.width - 6)), y: p.top });
    }
    el.focus();
  }, [at?.x, at?.y, align, anchor]);
  useEffect(() => {
    // Outside press / resize closes. Skip window `blur` — stream iframe focus was dismissing before apply.
    const down = (e: Event) => {
      if (!inside(e, box.current, anchor?.current)) close.current();
    };
    const onResize = () => close.current();
    addEventListener('pointerdown', down, true);
    addEventListener('resize', onResize);
    return () => {
      removeEventListener('pointerdown', down, true);
      removeEventListener('resize', onResize);
    };
  }, []);
  useEffect(() => {
    box.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active]);

  const enabled = actions.map((a, i) => (a.disabled ? -1 : i)).filter((i) => i >= 0);
  const run = (a: Action) => {
    a.onSelect();
    close.current();
  };
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    const i = enabled.indexOf(active);
    const go = (n: number) => {
      e.preventDefault();
      if (enabled.length) setActive(enabled[(n + enabled.length) % enabled.length]);
    };
    if (e.key === 'ArrowDown') go(i + 1);
    else if (e.key === 'ArrowUp') go(i < 0 ? -1 : i - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(-1);
    else if ((e.key === 'Enter' || e.key === ' ') && actions[active] && !actions[active].disabled) {
      e.preventDefault();
      run(actions[active]);
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      if (e.key === 'Escape') e.preventDefault();
      e.stopPropagation();
      close.current();
    } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const now = Date.now();
      const t = typed.current;
      t.text = now - t.at > 600 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
      t.at = now;
      const order = [...enabled.slice(i + (t.text.length > 1 ? 0 : 1)), ...enabled];
      const hit = order.find((n) => actions[n].label.toLowerCase().startsWith(t.text));
      if (hit !== undefined) setActive(hit);
    }
  };

  let n = -1;
  const placed: CSSProperties = pos
    ? { position: 'fixed', left: pos.x, top: pos.y }
    : at
      ? { position: 'fixed', left: at.x, top: at.y }
      : align === 'end'
        ? { right: 0 }
        : { left: 0 };
  return (
    <div
      ref={box}
      className={at || pos ? 'popover-menu at-point' : 'popover-menu'}
      role="menu"
      aria-label={label}
      aria-activedescendant={active >= 0 ? `${uid}-item-${active}` : undefined}
      tabIndex={-1}
      style={{ ...placed, ...style }}
      onKeyDown={onKey}
    >
      {items.map((item, k) => {
        if ('separator' in item) return <hr key={item.id ?? `sep-${k}`} className="popover-separator" />;
        if ('heading' in item) return <div key={item.id ?? `head-${k}`} className="popover-heading" role="presentation">{item.heading}</div>;
        n += 1;
        const index = n;
        const checkable = item.checked !== undefined;
        return (
          <div
            key={item.id}
            id={`${uid}-item-${index}`}
            data-index={index}
            role={checkable ? 'menuitemcheckbox' : 'menuitem'}
            aria-checked={checkable ? item.checked : undefined}
            aria-disabled={item.disabled || undefined}
            className="popover-item"
            data-active={index === active || undefined}
            data-danger={item.danger || undefined}
            onPointerMove={() => !item.disabled && setActive(index)}
            onClick={() => !item.disabled && run(item)}
          >
            <span className="popover-icon" aria-hidden="true">{item.icon ?? (item.checked ? <CheckIcon size={14} /> : null)}</span>
            <span className="popover-label">{item.label}</span>
            {item.hint ? <span className="popover-hint">{item.hint}</span> : null}
          </div>
        );
      })}
    </div>
  );
}

export interface DropdownProps {
  /** The trigger's text (or a node); also names the menu. */
  label: string;
  items: readonly MenuEntry[];
  /** Trigger content; defaults to the label and a chevron. With a custom trigger the label still names the button. */
  trigger?: ReactNode;
  align?: 'start' | 'end';
  /** Class for the trigger button (defaults to the outline pill). */
  className?: string;
}

/** A button that opens a Menu. Down or Up on the button opens it too; closing puts focus back on the button. */
export function Dropdown({ label, items, trigger, align = 'start', className = 'outline-pill' }: DropdownProps) {
  const [open, setOpen] = useState(false);
  const button = useRef<HTMLButtonElement>(null);
  const id = useId();
  const close = useCallback(() => {
    setOpen(false);
    button.current?.focus();
  }, []);
  return (
    <span className="dropdown">
      <button
        ref={button}
        type="button"
        className={className}
        aria-haspopup="menu"
        aria-expanded={open}
        aria-controls={open ? id : undefined}
        aria-label={trigger ? label : undefined}
        onClick={() => setOpen((o) => !o)}
        onKeyDown={(e) => {
          if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
            e.preventDefault();
            setOpen(true);
          }
        }}
      >
        {trigger ?? (
          <>
            {label}
            <span className="dropdown-chevron" aria-hidden="true"><ChevronUpIcon size={11} /></span>
          </>
        )}
      </button>
      {open ? (
        <span id={id}>
          <Menu label={label} items={items} onClose={close} align={align} anchor={button} />
        </span>
      ) : null}
    </span>
  );
}

/* Tooltip ----------------------------------------------------------------- */

export type TipSide = 'top' | 'bottom' | 'left' | 'right';

/** Where a tooltip of `w`×`h` goes beside an anchor: prefer `side`, flip if it does not fit, then shift to stay in the viewport. Pure (tested). */
export function placeTooltip(
  a: { left: number; right: number; top: number; bottom: number; width: number; height: number },
  w: number, h: number, prefer: TipSide, vw: number, vh: number, gap = 8, margin = 8,
): { left: number; top: number; side: TipSide } {
  const fits = (side: TipSide) => {
    if (side === 'top') return a.top - gap - h >= margin;
    if (side === 'bottom') return a.bottom + gap + h <= vh - margin;
    if (side === 'left') return a.left - gap - w >= margin;
    return a.right + gap + w <= vw - margin;
  };
  const flip: Record<TipSide, TipSide> = { top: 'bottom', bottom: 'top', left: 'right', right: 'left' };
  let side = prefer;
  if (!fits(side) && fits(flip[side])) side = flip[side];
  let left: number, top: number;
  if (side === 'top' || side === 'bottom') {
    left = a.left + a.width / 2 - w / 2;
    top = side === 'top' ? a.top - gap - h : a.bottom + gap;
  } else {
    left = side === 'left' ? a.left - gap - w : a.right + gap;
    top = a.top + a.height / 2 - h / 2;
  }
  left = Math.max(margin, Math.min(left, vw - margin - w));
  top = Math.max(margin, Math.min(top, vh - margin - h));
  return { left, top, side };
}

export interface TooltipProps {
  content: ReactNode;
  /** One focusable element (a button, a link). It gets aria-describedby. */
  children: ReactElement<{ 'aria-describedby'?: string }>;
  /** Preferred side; flips and shifts to stay on screen. */
  side?: TipSide;
  /** Hover delay in ms. Focus shows it at once. */
  delay?: number;
}

/** A glass tip on hover/focus, portalled to body so clipped parents can't hide it. Flips and shifts at screen edges. */
export function Tooltip({ content, children, side = 'top', delay = 450 }: TooltipProps) {
  const id = useId();
  const anchor = useRef<HTMLSpanElement>(null);
  const bubble = useRef<HTMLSpanElement>(null);
  const [shown, setShown] = useState(false);
  const [place, setPlace] = useState<{ left: number; top: number; side: TipSide }>({ left: -9999, top: -9999, side });
  const timer = useRef<number | undefined>(undefined);
  useEffect(() => () => window.clearTimeout(timer.current), []);
  const show = (wait: number) => {
    window.clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setShown(true), wait);
  };
  const hide = () => {
    window.clearTimeout(timer.current);
    setShown(false);
  };
  useLayoutEffect(() => {
    if (!shown) return;
    const run = () => {
      const a = anchor.current?.getBoundingClientRect();
      const el = bubble.current;
      if (!a || !el) return;
      setPlace(placeTooltip(a, el.offsetWidth || 160, el.offsetHeight || 32, side, innerWidth, innerHeight));
    };
    run();
    const raf = requestAnimationFrame(run);
    addEventListener('resize', run);
    addEventListener('scroll', run, true);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', run); removeEventListener('scroll', run, true); };
  }, [shown, side, content]);
  const child = isValidElement(children) ? cloneElement(children, { 'aria-describedby': id }) : children;
  const tip = (
    <span
      id={id}
      ref={bubble}
      role="tooltip"
      className="tooltip-bubble"
      data-side={place.side}
      data-shown={shown || undefined}
      style={typeof document !== 'undefined' ? { position: 'fixed', left: place.left, top: place.top } : undefined}
    >
      {content}
    </span>
  );
  return (
    <span
      ref={anchor}
      className="tooltip-anchor"
      onPointerEnter={(e) => e.pointerType === 'mouse' && show(delay)}
      onPointerLeave={hide}
      onFocus={(e) => (e.target as HTMLElement).matches(':focus-visible') && show(0)}
      onBlur={hide}
      onKeyDown={(e) => e.key === 'Escape' && shown && (e.stopPropagation(), hide())}
    >
      {child}
      {typeof document !== 'undefined' ? createPortal(tip, document.body) : tip}
    </span>
  );
}

/* Toasts ------------------------------------------------------------------ */

export interface ToastItem {
  id: string | number;
  text: ReactNode;
  tone?: Tone;
  /** A button inside the toast, e.g. Undo. */
  action?: { label: string; onClick: () => void };
}

export interface ToastStackProps {
  toasts: readonly ToastItem[];
  onDismiss: (id: ToastItem['id']) => void;
  /** Auto-dismiss after this many ms; paused while hovered or focused. 0 keeps them. Errors stay twice as long. */
  duration?: number;
  placement?: 'top-right' | 'bottom-right' | 'bottom';
}

/** A stack of short notices in a polite live region (errors are announced assertively). */
export function ToastStack({ toasts, onDismiss, duration = 4200, placement = 'top-right' }: ToastStackProps) {
  return toBody(
    <div className="toast-stack" data-placement={placement} role="region" aria-label="Notifications">
      <div aria-live="polite" aria-relevant="additions">
        {toasts.filter((t) => t.tone !== 'error').map((t) => <Toast key={t.id} toast={t} onDismiss={onDismiss} duration={duration} />)}
      </div>
      <div aria-live="assertive" aria-relevant="additions">
        {toasts.filter((t) => t.tone === 'error').map((t) => <Toast key={t.id} toast={t} onDismiss={onDismiss} duration={duration * 2} />)}
      </div>
    </div>,
  );
}

function Toast({ toast, onDismiss, duration }: { toast: ToastItem; onDismiss: (id: ToastItem['id']) => void; duration: number }) {
  const [held, setHeld] = useState(false);
  useEffect(() => {
    if (!duration || held) return;
    const t = window.setTimeout(() => onDismiss(toast.id), duration);
    return () => window.clearTimeout(t);
  }, [duration, held, toast.id]);
  return (
    <div
      className="toast-card"
      data-tone={toast.tone ?? 'neutral'}
      onPointerEnter={() => setHeld(true)}
      onPointerLeave={() => setHeld(false)}
      onFocus={() => setHeld(true)}
      onBlur={() => setHeld(false)}
    >
      <span className="toast-text">{toast.text}</span>
      {toast.action ? (
        <button
          type="button"
          className="toast-action"
          onClick={() => {
            toast.action!.onClick();
            onDismiss(toast.id);
          }}
        >
          {toast.action.label}
        </button>
      ) : null}
      <button type="button" className="toast-close" aria-label="Dismiss" onClick={() => onDismiss(toast.id)}>
        <CloseIcon size={10} />
      </button>
    </div>
  );
}

/** A tiny toast store for one ToastStack: `push` adds one and returns its id. */
export function useToasts() {
  const [toasts, setToasts] = useState<ToastItem[]>([]);
  const next = useRef(0);
  const push = useCallback((t: Omit<ToastItem, 'id'> & { id?: ToastItem['id'] }) => {
    const id = t.id ?? ++next.current;
    setToasts((list) => [...list.filter((x) => x.id !== id), { ...t, id }]);
    return id;
  }, []);
  const dismiss = useCallback((id: ToastItem['id']) => setToasts((list) => list.filter((x) => x.id !== id)), []);
  return { toasts, push, dismiss };
}

/* Combobox ---------------------------------------------------------------- */

export interface ComboOption {
  value: string;
  label: string;
  /** Quiet text on the right of the option. */
  hint?: string;
}

export interface ComboboxProps {
  label: string;
  options: readonly ComboOption[];
  /** The chosen value ('' for none). With `freeText`, whatever was typed. */
  value: string;
  onChange: (value: string) => void;
  placeholder?: string;
  /** Hide the label (still read by screen readers). */
  hideLabel?: boolean;
  /** Accept typed text that matches no option (a new tag, a name). */
  freeText?: boolean;
  /** Clear the field after a pick (for "add one more" lists). */
  clearOnPick?: boolean;
  /** Most options shown at once. */
  limit?: number;
  /** Text when nothing matches. */
  emptyText?: string;
  autoFocus?: boolean;
}

/** A searchable select: type to filter, Up/Down to move, Return to pick, Escape to close (then to clear). */
export function Combobox({
  label,
  options,
  value,
  onChange,
  placeholder,
  hideLabel = false,
  freeText = false,
  clearOnPick = false,
  limit = 60,
  emptyText = 'Nothing matches',
  autoFocus,
}: ComboboxProps) {
  const id = useId();
  const chosen = options.find((o) => o.value === value);
  const shownText = chosen?.label ?? (freeText ? value : '');
  const [text, setText] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const navigated = useRef(false);
  const list = useRef<HTMLUListElement>(null);
  const field = useRef<HTMLSpanElement>(null);
  const [place, setPlace] = useState<{ left: number; top: number; width: number; maxHeight: number } | null>(null);
  const q = (text ?? '').trim().toLowerCase();
  const hits = useMemo(() => {
    if (!q) return options.slice(0, limit);
    const starts: ComboOption[] = [];
    const has: ComboOption[] = [];
    for (const o of options) {
      const l = o.label.toLowerCase();
      if (l.startsWith(q)) starts.push(o);
      else if (l.includes(q) || o.value.toLowerCase().includes(q)) has.push(o);
      if (starts.length >= limit) break;
    }
    return [...starts, ...has].slice(0, limit);
  }, [options, q, limit]);
  useEffect(() => {
    list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' });
  }, [active, open]);
  // Portalled list: flip above the field when the bottom dock / viewport would clip it (Lead voice in Mixer).
  useLayoutEffect(() => {
    if (!open) { setPlace(null); return; }
    const run = () => {
      const a = field.current?.getBoundingClientRect();
      if (!a || typeof innerWidth !== 'number') return;
      const guessH = Math.min(260, Math.max(120, (hits.length || 1) * 30 + 16));
      const p = placePanel(a, a.width, guessH, innerWidth, innerHeight, 6, 8);
      const above = p.top + guessH / 2 < a.top;
      const maxHeight = Math.min(260, above ? Math.max(80, a.top - 16) : Math.max(80, innerHeight - p.top - 16));
      setPlace({ left: p.left, top: p.top, width: Math.max(a.width, 160), maxHeight });
    };
    run();
    const raf = requestAnimationFrame(run);
    addEventListener('resize', run);
    addEventListener('scroll', run, true);
    return () => { cancelAnimationFrame(raf); removeEventListener('resize', run); removeEventListener('scroll', run, true); };
  }, [open, hits.length]);

  const pick = (o: ComboOption | null) => {
    const v = o ? o.value : (text ?? '').trim();
    setOpen(false);
    setText(clearOnPick ? '' : null);
    if (o || freeText) onChange(v);
  };
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      if (!open) {
        setOpen(true);
        return;
      }
      const d = e.key === 'ArrowDown' ? 1 : -1;
      navigated.current = true;
      if (hits.length) setActive((a) => (a + d + hits.length) % hits.length);
    } else if (e.key === 'Enter') {
      // With free text, Return takes what was typed unless an option was chosen with the arrows; it is left to bubble
      // so a surrounding form or dialog can submit.
      if (open && hits[active] && (!freeText || navigated.current)) {
        e.preventDefault();
        pick(hits[active]);
      } else if (freeText && text !== null) {
        pick(null);
      }
    } else if (e.key === 'Escape') {
      if (open) {
        e.preventDefault();
        e.stopPropagation();
        setOpen(false);
      } else if (text) {
        e.preventDefault();
        e.stopPropagation();
        setText(null);
      }
    } else if (e.key === 'Tab' && open) {
      setOpen(false);
    }
  };
  const optionId = (i: number) => `${id}-opt-${i}`;
  const listNode = open && place ? (
    <ul
      ref={list}
      id={`${id}-list`}
      role="listbox"
      aria-label={label}
      className="combobox-list combobox-list-portal"
      style={{ position: 'fixed', left: place.left, top: place.top, width: place.width, maxHeight: place.maxHeight, zIndex: 80 }}
    >
      {hits.length === 0 ? <li className="combobox-empty" role="presentation">{freeText && q ? `Return to use “${text?.trim()}”` : emptyText}</li> : null}
      {hits.map((o, i) => (
        <li
          key={o.value}
          id={optionId(i)}
          data-index={i}
          role="option"
          aria-selected={i === active}
          data-chosen={o.value === value || undefined}
          className="combobox-option"
          onPointerDown={(e) => e.preventDefault()}
          onPointerMove={() => setActive(i)}
          onClick={() => pick(o)}
        >
          <span className="combobox-option-label">{o.label}</span>
          {o.hint ? <span className="combobox-option-hint">{o.hint}</span> : null}
        </li>
      ))}
    </ul>
  ) : null;
  return (
    <div className="combobox">
      <label htmlFor={id} className={hideLabel ? 'visually-hidden' : 'combobox-label'}>{label}</label>
      <span ref={field} className="combobox-field focus-ring-box">
        <input
          id={id}
          type="text"
          role="combobox"
          autoComplete="off"
          spellCheck={false}
          autoFocus={autoFocus}
          aria-expanded={open}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={open && hits[active] ? optionId(active) : undefined}
          placeholder={placeholder}
          value={text ?? shownText}
          onChange={(e) => {
            setText(e.target.value);
            setActive(0);
            setOpen(true);
            navigated.current = false;
          }}
          onFocus={(e) => e.target.select()}
          onClick={() => setOpen(true)}
          onBlur={() => {
            setOpen(false);
            if (freeText && text !== null && text.trim() !== value) onChange(text.trim());
            if (!freeText || clearOnPick) setText(clearOnPick ? '' : null);
          }}
          onKeyDown={onKey}
        />
        <span className="combobox-chevron" aria-hidden="true"><ChevronUpIcon size={11} /></span>
      </span>
      {typeof document !== 'undefined' && listNode ? createPortal(listNode, document.body) : listNode}
    </div>
  );
}
