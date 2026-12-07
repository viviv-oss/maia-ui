// New in maia-ui (not in merope @ snapshot/flow-engine), 7 Dec 2026. ContextRail: a floating rail of tabs at the top of a
// page that grows downwards as the reader dives. Each level is one row: level 1 the places, level 2 the current place's
// tabs, level 3 the tab's own views, like Miller columns turned on their side. Rows above the last two fold to the one
// item on the path (hover or focus a folded row to open it). Glyph tabs: an icon, the label, an optional count, and an
// underglow under the current one. The app owns the path and navigates itself; this draws the rows and runs the keys:
// arrows, Home and End inside a row, Escape up one level, and a pure `railDigit` for Cmd+1..9 on the first row.
// Brand-neutral: colours, radii and motion come from the tokens. Still under Reduce Motion or Performance mode.
import { useRef, type KeyboardEvent, type ReactNode } from 'react';

export interface ContextRailItem {
  id: string;
  label: string;
  /** A glyph drawn by the app (decorative: the label names the tab). */
  icon?: ReactNode;
  /** A count beside the label; 0 or undefined shows nothing. */
  badge?: number;
  /** Where it goes: drawn as a link, so it works with the app's own router and opens in a new tab as usual. */
  href?: string;
  /** Not built yet: shown dimmed, skipped by the arrows, never activated. */
  disabled?: boolean;
  /** A line for the tooltip (why it is disabled, what it holds). */
  hint?: string;
}

export interface ContextRailLevel {
  /** Names the row for a screen reader, e.g. "Places" or "Sites". */
  label: string;
  items: readonly ContextRailItem[];
  /** The item on the path at this level. */
  activeId?: string;
}

/** The index the arrow keys move to inside a row (disabled items skipped, no wrap), or null for any other key. Pure. */
export function railKey(key: string, items: readonly ContextRailItem[], from: number): number | null {
  const ok = (i: number) => i >= 0 && i < items.length && !items[i].disabled;
  const scan = (start: number, step: number) => { for (let i = start; i >= 0 && i < items.length; i += step) if (ok(i)) return i; return null; };
  if (key === 'ArrowRight') return scan(from + 1, 1);
  if (key === 'ArrowLeft') return scan(from - 1, -1);
  if (key === 'Home') return scan(0, 1);
  if (key === 'End') return scan(items.length - 1, -1);
  return null;
}

/** The first-row item a Cmd+1..9 press picks (1 is the first item that is on, 9 the ninth), or null. Pure. */
export function railDigit(key: string, items: readonly ContextRailItem[]): ContextRailItem | null {
  if (!/^[1-9]$/.test(key)) return null;
  const it = items[Number(key) - 1];
  return it && !it.disabled ? it : null;
}

/** Which levels fold to their path item: every row above the last `keep` rows. Pure. */
export function railFolded(levelCount: number, index: number, keep = 2): boolean {
  return index < levelCount - keep;
}

export interface ContextRailProps {
  /** Names the whole rail, e.g. "Places and views". */
  label: string;
  levels: readonly ContextRailLevel[];
  onSelect: (level: number, id: string) => void;
  /** Escape inside the rail: go up one level. */
  onUp?: () => void;
  /** Rows kept open at the bottom of the stack. Default 2. */
  keep?: number;
  className?: string;
}

export function ContextRail({ label, levels, onSelect, onUp, keep = 2, className }: ContextRailProps) {
  const root = useRef<HTMLElement>(null);
  const onKey = (e: KeyboardEvent<HTMLElement>, li: number) => {
    if (e.key === 'Escape' && onUp) { e.preventDefault(); onUp(); return; }
    const items = levels[li].items;
    const cur = items.findIndex((it) => it.id === (e.target as HTMLElement).closest<HTMLElement>('[data-rail-id]')?.dataset.railId);
    const next = railKey(e.key, items, cur < 0 ? 0 : cur);
    if (next == null) return;
    e.preventDefault();
    root.current?.querySelector<HTMLElement>(`[data-rail-level="${li}"] [data-rail-id="${CSS.escape(items[next].id)}"]`)?.focus();
  };
  return (
    <nav ref={root} className={`context-rail${className ? ` ${className}` : ''}`} aria-label={label}>
      {levels.map((lv, li) => {
        const folded = railFolded(levels.length, li, keep);
        const tab = lv.items.find((i) => i.id === lv.activeId) ?? lv.items.find((i) => !i.disabled);
        return (
          <ul key={li} className="context-rail-level" data-rail-level={li} data-folded={folded ? '' : undefined} aria-label={lv.label} onKeyDown={(e) => onKey(e, li)}>
            {lv.items.map((it) => {
              const on = it.id === lv.activeId;
              const tabbable = it.id === tab?.id; // one tab stop per row: the path item (or the first one on)
              const Tag = it.href && !it.disabled ? 'a' : 'button';
              const common = {
                className: 'context-rail-item', 'data-rail-id': it.id, 'data-on': on ? '' : undefined, title: it.hint ?? it.label,
                'aria-current': on ? ('page' as const) : undefined, 'aria-disabled': it.disabled ? true : undefined,
                tabIndex: tabbable ? 0 : -1,
                onClick: (e: { preventDefault: () => void }) => { if (it.disabled) { e.preventDefault(); return; } onSelect(li, it.id); },
              };
              return (
                <li key={it.id} data-folded-hide={folded && !on ? '' : undefined}>
                  {Tag === 'a'
                    ? <a {...common} href={it.href} onClick={(e) => { if (e.metaKey || e.ctrlKey || e.shiftKey || e.button !== 0) return; e.preventDefault(); onSelect(li, it.id); }}>{inner(it)}</a>
                    : <button type="button" {...common}>{inner(it)}</button>}
                </li>
              );
            })}
          </ul>
        );
      })}
    </nav>
  );
}

function inner(it: ContextRailItem) {
  return (
    <>
      {it.icon ? <span className="context-rail-icon" aria-hidden="true">{it.icon}</span> : null}
      <span className="context-rail-label">{it.label}</span>
      {it.badge ? <span className="context-rail-badge" aria-label={`${it.badge} waiting`}>{it.badge}</span> : null}
    </>
  );
}
