// TileGrid is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// TileGrid (new in maia-ui, 6 Dec 2026, for ozo's plugin catalog): a grid of tiles to pick one from, such as a
// storefront of cards. The whole grid is one tab stop (a listbox of options); arrows move across and down the grid as
// it wraps, Home and End jump, Return or Space picks. Each tile's content comes from the app (render), so the app
// gives it its own look; the tile itself is the only control inside, so put no buttons in a tile.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';

export interface TileGridProps<T> {
  /** Names the grid for screen readers. */
  label: string;
  items: readonly T[];
  itemKey: (item: T) => string;
  /** The text a screen reader reads for a tile (its name and one line). */
  itemLabel: (item: T) => string;
  render: (item: T, selected: boolean) => ReactNode;
  /** The picked tile's key, or null. */
  value: string | null;
  onPick: (key: string) => void;
  /** Smallest tile width in px (the grid fits as many columns as it can). Default 220. */
  minWidth?: number;
  /** Shown instead of the grid when there are no items. */
  empty?: ReactNode;
  className?: string;
  /** One row of tiles, each `minWidth` wide, instead of wrapping: put it in an HScroll to swipe (16 Dec 2026, ozo fm's
   *  scene strip). The arrows still move along it. */
  row?: boolean;
}

/** The index a key moves to in a grid of `count` tiles with `cols` columns, or null for a key the grid ignores. */
export function tileKey(key: string, index: number, count: number, cols: number): number | null {
  if (count <= 0) return null;
  const c = Math.max(1, cols);
  const to = (i: number) => Math.max(0, Math.min(count - 1, i));
  switch (key) {
    case 'ArrowRight': return to(index + 1);
    case 'ArrowLeft': return to(index - 1);
    case 'ArrowDown': return index + c < count ? index + c : index;
    case 'ArrowUp': return index - c >= 0 ? index - c : index;
    case 'Home': return 0;
    case 'End': return count - 1;
    default: return null;
  }
}

/** Columns in a laid-out grid: how many tiles share the first tile's top edge. */
function columnsOf(el: HTMLElement | null): number {
  const tiles = el ? [...el.querySelectorAll<HTMLElement>('[role="option"]')] : [];
  if (!tiles.length) return 1;
  const top = tiles[0]!.offsetTop;
  return Math.max(1, tiles.filter((t) => t.offsetTop === top).length);
}

export function TileGrid<T>({ label, items, itemKey, itemLabel, render, value, onPick, minWidth = 220, empty, className, row }: TileGridProps<T>) {
  const ref = useRef<HTMLDivElement>(null);
  const picked = items.findIndex((it) => itemKey(it) === value);
  const [focus, setFocus] = useState(Math.max(0, picked));
  const [moved, setMoved] = useState(false);
  useEffect(() => { if (focus > items.length - 1) setFocus(Math.max(0, items.length - 1)); }, [items.length, focus]);
  useEffect(() => {
    if (!moved) return;
    ref.current?.querySelectorAll<HTMLElement>('[role="option"]')[focus]?.focus();
    setMoved(false);
  }, [moved, focus]);

  if (!items.length) return <div className="tile-grid-empty">{empty ?? 'Nothing here.'}</div>;
  const onKey = (e: KeyboardEvent<HTMLDivElement>) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); const it = items[focus]; if (it) onPick(itemKey(it)); return; }
    const next = tileKey(e.key, focus, items.length, columnsOf(ref.current));
    if (next === null) return;
    e.preventDefault();
    setFocus(next);
    setMoved(true);
  };
  const style = { '--tile-min': `${minWidth}px` } as CSSProperties;
  return (
    <div ref={ref} className={['tile-grid', row && 'tile-grid-row', className].filter(Boolean).join(' ')} role="listbox" aria-label={label} style={style} onKeyDown={onKey}>
      {items.map((it, i) => {
        const k = itemKey(it);
        const sel = k === value;
        return (
          <div key={k} role="option" aria-selected={sel} aria-label={itemLabel(it)} tabIndex={i === focus ? 0 : -1}
            className="tile-grid-item" data-selected={sel || undefined}
            onClick={() => { setFocus(i); onPick(k); }} onFocus={() => setFocus(i)}>
            {render(it, sel)}
          </div>
        );
      })}
    </div>
  );
}
