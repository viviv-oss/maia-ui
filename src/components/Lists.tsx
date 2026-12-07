// maia-ui scrolling and lists, new in maia-ui, in the style of merope src/styles/prefs.css (quiet hairlines, the
// choice row) @ snapshot/flow-engine (df1621e): ScrollArea (native scrolling under a drawn overlay scrollbar, edge fades)
// and PickList (a selectable list with arrows, Home/End and typeahead).

import {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type KeyboardEvent,
  type MouseEvent as ReactMouseEvent,
  type PointerEvent,
  type ReactNode,
} from 'react';

/* ScrollArea -------------------------------------------------------------- */

export interface ScrollAreaProps {
  /** Names the region for screen readers; it is focusable so keys scroll it. */
  label: string;
  children: ReactNode;
  /** vertical (default), horizontal or both. */
  direction?: 'vertical' | 'horizontal' | 'both';
  /** Cap on the scrolling size, e.g. 320 or '50vh'. */
  maxHeight?: number | string;
  maxWidth?: number | string;
  /** Fade the edges where there is more to see. Default true. */
  fade?: boolean;
  className?: string;
  style?: CSSProperties;
  /** Make the region a Tab stop (default true; turn off when its content already has focusable items). */
  focusable?: boolean;
}

interface Bar { size: number; pos: number; show: boolean }

/** Native scrolling (wheel, trackpad momentum, touch, keys) with the native bar hidden and a thin drawn one over it: it
 *  fades in while scrolling or hovered, the thumb drags, and a press on the rail pages. ResizeObserver keeps it sized. */
export function ScrollArea({
  label,
  children,
  direction = 'vertical',
  maxHeight,
  maxWidth,
  fade = true,
  className,
  style,
  focusable = true,
}: ScrollAreaProps) {
  const view = useRef<HTMLDivElement>(null);
  const content = useRef<HTMLDivElement>(null);
  const [y, setY] = useState<Bar>({ size: 0, pos: 0, show: false });
  const [x, setX] = useState<Bar>({ size: 0, pos: 0, show: false });
  const [edges, setEdges] = useState({ top: false, bottom: false, left: false, right: false });
  const [awake, setAwake] = useState(false);
  const sleep = useRef<number | undefined>(undefined);
  const drag = useRef<{ axis: 'x' | 'y'; start: number; scroll: number } | null>(null);
  const vert = direction !== 'horizontal';
  const hori = direction !== 'vertical';

  const measure = useCallback(() => {
    const el = view.current;
    if (!el) return;
    const { scrollTop, scrollLeft, scrollHeight, scrollWidth, clientHeight, clientWidth } = el;
    const bar = (scroll: number, total: number, seen: number): Bar => {
      if (total <= seen + 1) return { size: 0, pos: 0, show: false };
      const size = Math.max(24, (seen / total) * seen);
      return { size, pos: (scroll / (total - seen)) * (seen - size), show: true };
    };
    setY(vert ? bar(scrollTop, scrollHeight, clientHeight) : { size: 0, pos: 0, show: false });
    setX(hori ? bar(scrollLeft, scrollWidth, clientWidth) : { size: 0, pos: 0, show: false });
    setEdges({
      top: vert && scrollTop > 1,
      bottom: vert && scrollTop + clientHeight < scrollHeight - 1,
      left: hori && scrollLeft > 1,
      right: hori && scrollLeft + clientWidth < scrollWidth - 1,
    });
  }, [vert, hori]);

  const poke = useCallback(() => {
    setAwake(true);
    window.clearTimeout(sleep.current);
    sleep.current = window.setTimeout(() => {
      if (!drag.current) setAwake(false);
    }, 1000);
  }, []);

  useLayoutEffect(measure, [measure]);
  useEffect(() => {
    const el = view.current;
    if (!el) return;
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(measure);
    ro.observe(el);
    if (content.current) ro.observe(content.current);
    return () => ro.disconnect();
  }, [measure]);
  useEffect(() => () => window.clearTimeout(sleep.current), []);

  const onThumbDown = (axis: 'x' | 'y') => (e: PointerEvent<HTMLSpanElement>) => {
    e.preventDefault();
    e.stopPropagation();
    const el = view.current!;
    try {
      e.currentTarget.setPointerCapture(e.pointerId);
    } catch {
      /* not an active pointer */
    }
    drag.current = { axis, start: axis === 'y' ? e.clientY : e.clientX, scroll: axis === 'y' ? el.scrollTop : el.scrollLeft };
    setAwake(true);
  };
  const onThumbMove = (e: PointerEvent<HTMLSpanElement>) => {
    const d = drag.current;
    const el = view.current;
    if (!d || !el) return;
    if (d.axis === 'y') {
      const ratio = (el.scrollHeight - el.clientHeight) / Math.max(1, el.clientHeight - y.size);
      el.scrollTop = d.scroll + (e.clientY - d.start) * ratio;
    } else {
      const ratio = (el.scrollWidth - el.clientWidth) / Math.max(1, el.clientWidth - x.size);
      el.scrollLeft = d.scroll + (e.clientX - d.start) * ratio;
    }
  };
  const onThumbUp = () => {
    drag.current = null;
    poke();
  };
  const onRail = (axis: 'x' | 'y') => (e: PointerEvent<HTMLDivElement>) => {
    if (e.target !== e.currentTarget) return;
    const el = view.current!;
    const box = e.currentTarget.getBoundingClientRect();
    if (axis === 'y') {
      const before = e.clientY - box.top < y.pos;
      el.scrollBy({ top: (before ? -1 : 1) * el.clientHeight * 0.9 });
    } else {
      const before = e.clientX - box.left < x.pos;
      el.scrollBy({ left: (before ? -1 : 1) * el.clientWidth * 0.9 });
    }
    poke();
  };

  const cls = ['scroll-area', className].filter(Boolean).join(' ');
  return (
    <div
      className={cls}
      data-awake={awake || undefined}
      data-fade={fade || undefined}
      data-edge-top={edges.top || undefined}
      data-edge-bottom={edges.bottom || undefined}
      data-edge-left={edges.left || undefined}
      data-edge-right={edges.right || undefined}
      style={style}
      onPointerEnter={poke}
      onPointerMove={() => awake || poke()}
    >
      <div
        ref={view}
        className="scroll-view"
        data-direction={direction}
        role="region"
        aria-label={label}
        tabIndex={focusable ? 0 : undefined}
        style={{ maxHeight, maxWidth }}
        onScroll={() => {
          measure();
          poke();
        }}
      >
        <div ref={content} className="scroll-content">{children}</div>
      </div>
      {y.show ? (
        <div className="scroll-rail" data-axis="y" aria-hidden="true" onPointerDown={onRail('y')}>
          <span className="scroll-thumb" style={{ height: y.size, transform: `translateY(${y.pos}px)` }}
            onPointerDown={onThumbDown('y')} onPointerMove={onThumbMove} onPointerUp={onThumbUp} onPointerCancel={onThumbUp} />
        </div>
      ) : null}
      {x.show ? (
        <div className="scroll-rail" data-axis="x" aria-hidden="true" onPointerDown={onRail('x')}>
          <span className="scroll-thumb" style={{ width: x.size, transform: `translateX(${x.pos}px)` }}
            onPointerDown={onThumbDown('x')} onPointerMove={onThumbMove} onPointerUp={onThumbUp} onPointerCancel={onThumbUp} />
        </div>
      ) : null}
    </div>
  );
}

/* PickList ---------------------------------------------------------------- */

export interface PickItem {
  id: string;
  label: ReactNode;
  /** Plain text for typeahead when the label isn't a string. */
  text?: string;
  /** Quiet text or a control on the right. */
  meta?: ReactNode;
  /** A small mark before the label (a star, a dot). */
  icon?: ReactNode;
  disabled?: boolean;
}

export interface PickListProps {
  label: string;
  items: readonly PickItem[];
  /** The current item (highlighted, aria-selected). */
  value?: string;
  onPick: (id: string) => void;
  /** Text when there are no items. */
  empty?: ReactNode;
  /** Right-click (or Ctrl-click) on a row: a context menu for that item. The row is picked first. */
  onItemContextMenu?: (id: string, e: ReactMouseEvent<HTMLLIElement>) => void;
}

/** A list of rows to pick from: no underlines, a highlighted current row, a hover state. Up/Down move, Home/End jump,
 *  typing jumps by name, Return or Space picks. Put it in a ScrollArea for long lists. */
export function PickList({ label, items, value, onPick, empty, onItemContextMenu }: PickListProps) {
  const id = useId();
  const box = useRef<HTMLUListElement>(null);
  const typed = useRef({ text: '', at: 0 });
  const [focus, setFocus] = useState(() => Math.max(0, items.findIndex((i) => i.id === value)));
  const live = items.map((it, i) => (it.disabled ? -1 : i)).filter((i) => i >= 0);
  const at = Math.min(focus, items.length - 1);
  const move = (i: number) => {
    setFocus(i);
    box.current?.querySelector<HTMLElement>(`[data-index="${i}"]`)?.scrollIntoView?.({ block: 'nearest' });
  };
  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    const k = live.indexOf(at);
    const go = (n: number) => {
      e.preventDefault();
      if (live.length) move(live[(n + live.length) % live.length]);
    };
    if (e.key === 'ArrowDown') go(k + 1);
    else if (e.key === 'ArrowUp') go(k < 0 ? -1 : k - 1);
    else if (e.key === 'Home') go(0);
    else if (e.key === 'End') go(-1);
    else if ((e.key === 'Enter' || e.key === ' ') && items[at] && !items[at].disabled) {
      e.preventDefault();
      onPick(items[at].id);
    } else if (e.key.length === 1 && !e.metaKey && !e.ctrlKey && !e.altKey) {
      const now = Date.now();
      const t = typed.current;
      t.text = now - t.at > 600 ? e.key.toLowerCase() : t.text + e.key.toLowerCase();
      t.at = now;
      const name = (it: PickItem) => (it.text ?? (typeof it.label === 'string' ? it.label : '')).toLowerCase();
      const order = [...live.slice(k + (t.text.length > 1 ? 0 : 1)), ...live];
      const hit = order.find((n) => name(items[n]).startsWith(t.text));
      if (hit !== undefined) move(hit);
    }
  };
  if (!items.length && empty) return <p className="empty-state compact">{empty}</p>;
  return (
    <ul
      ref={box}
      className="pick-list"
      role="listbox"
      aria-label={label}
      tabIndex={0}
      aria-activedescendant={items[at] ? `${id}-${at}` : undefined}
      onKeyDown={onKey}
    >
      {items.map((it, i) => (
        <li
          key={it.id}
          id={`${id}-${i}`}
          data-index={i}
          role="option"
          className="pick-item"
          aria-selected={it.id === value}
          aria-disabled={it.disabled || undefined}
          data-focus={i === at || undefined}
          onPointerDown={() => setFocus(i)}
          onClick={() => !it.disabled && onPick(it.id)}
          onContextMenu={onItemContextMenu ? (e) => { if (it.disabled) return; onPick(it.id); onItemContextMenu(it.id, e); } : undefined}
        >
          {it.icon ? <span className="pick-icon" aria-hidden="true">{it.icon}</span> : null}
          <span className="pick-label">{it.label}</span>
          {it.meta ? <span className="pick-meta">{it.meta}</span> : null}
        </li>
      ))}
    </ul>
  );
}
