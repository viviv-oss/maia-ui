// TileLayout is new in maia-ui (not in merope), on SplitPane and the glass, hairline and accent tokens of merope
// src/styles/base.css @ snapshot/flow-engine (df1621e).
// TileLayout (built for starfield's mixer console, 8 Dec 2026: "I want to be able to split and move the eq around in the
// mixer pane ... split left or split vertically for effect panes ... let me control sizes of panes and make dockable
// containers and controls responsive"): panes tiled in a tree of splits, like an editor's or a DAW's. Each pane has a
// slim header: a picker for what it shows, split right, split down, expand (fill the whole layout; again to restore)
// and close (its space goes to its neighbour). Drag a pane's header onto another pane: near an edge docks it on that
// side, the middle swaps the two. Dividers drag (SplitPane: keys too). The tree is saved per storage key. Narrower
// than `stackBelow` px, the panes stack in a column (their order kept). The tree maths is pure and tested.
// Pane tabs (9 Dec 2026): a leaf can hold several pane ids as Tabs — switch views in one tile without stealing another
// tile's pane (pickMode free + Combobox add). `id` is the front tab; optional `tabs` lists every id in that leaf.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Tabs } from './Forms';
import { Combobox, Tooltip } from './Overlays';
import { SplitPane } from './SplitPane';
import { captureDrag } from '../lib/dragLock';

/** A leaf: `id` is the front view; optional `tabs` lists every view in this tile (must include `id`). */
export type TilePaneNode = { kind: 'pane'; id: string; tabs?: string[] };
export type Tile = TilePaneNode | { kind: 'split'; dir: 'row' | 'column'; ratio: number; a: Tile; b: Tile };
export type TileEdge = 'left' | 'right' | 'top' | 'bottom' | 'center';
export type TilePath = ('a' | 'b')[];

const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** Ordered unique tab ids for a leaf (`id` is always included; omitted `tabs` → just `[id]`). */
export function leafTabs(p: TilePaneNode): string[] {
  if (!p.tabs?.length) return [p.id];
  const out: string[] = [];
  for (const x of p.tabs) {
    if (typeof x !== 'string' || !ID.test(x) || out.includes(x)) continue;
    out.push(x);
  }
  if (!out.includes(p.id)) out.unshift(p.id);
  return out.length ? out : [p.id];
}

const leaf = (id: string, tabs?: string[]): TilePaneNode => {
  const list = tabs?.length ? leafTabs({ kind: 'pane', id, tabs }) : [id];
  return list.length > 1 ? { kind: 'pane', id, tabs: list } : { kind: 'pane', id };
};

/** A saved tree read defensively: only known pane ids, each once; junk falls back to `fallback`. */
export function readTiles(raw: unknown, known: readonly string[], fallback: Tile): Tile {
  const seen = new Set<string>();
  const walk = (x: unknown, depth: number): Tile | null => {
    if (!x || typeof x !== 'object' || depth > 12) return null;
    const o = x as Record<string, unknown>;
    if (o.kind === 'pane') {
      const id = o.id;
      if (typeof id !== 'string' || !ID.test(id) || !known.includes(id) || seen.has(id)) return null;
      const rawTabs = Array.isArray(o.tabs) ? o.tabs.filter((t): t is string => typeof t === 'string' && ID.test(t) && known.includes(t)) : [];
      const tabs: string[] = [];
      for (const t of (rawTabs.length ? rawTabs : [id])) {
        if (seen.has(t) || tabs.includes(t)) continue;
        seen.add(t);
        tabs.push(t);
      }
      if (!tabs.includes(id)) {
        // front id was skipped (duplicate elsewhere) — nothing usable
        if (!tabs.length) return null;
        return leaf(tabs[0]!, tabs);
      }
      return leaf(id, tabs);
    }
    if (o.kind === 'split') {
      const a = walk(o.a, depth + 1), b = walk(o.b, depth + 1);
      if (!a || !b) return a ?? b;
      const ratio = typeof o.ratio === 'number' && Number.isFinite(o.ratio) ? Math.min(0.9, Math.max(0.1, o.ratio)) : 0.5;
      return { kind: 'split', dir: o.dir === 'column' ? 'column' : 'row', ratio, a, b };
    }
    return null;
  };
  return walk(raw, 0) ?? fallback;
}

/** The pane ids in the tree, in reading order (every tab counts as shown). */
export function tileIds(t: Tile): string[] {
  return t.kind === 'pane' ? leafTabs(t) : [...tileIds(t.a), ...tileIds(t.b)];
}

/** True when this leaf owns `id` as front or as a background tab. */
export function leafHas(p: TilePaneNode, id: string): boolean {
  return leafTabs(p).includes(id);
}

/** Map the leaf that contains `id` (front or tab). */
const mapLeaf = (t: Tile, id: string, f: (p: TilePaneNode) => Tile): Tile => (
  t.kind === 'pane' ? (leafHas(t, id) ? f(t) : t) : { ...t, a: mapLeaf(t.a, id, f), b: mapLeaf(t.b, id, f) }
);

/** Splits the leaf containing `id` in two: `add` goes on `edge` of it (right or bottom by default), half each. */
export function splitTile(t: Tile, id: string, add: string, edge: Exclude<TileEdge, 'center'> = 'right'): Tile {
  if (tileIds(t).includes(add) || !tileIds(t).includes(id)) return t;
  const next: Tile = leaf(add);
  const dir = edge === 'left' || edge === 'right' ? 'row' : 'column';
  const first = edge === 'left' || edge === 'top';
  return mapLeaf(t, id, (p) => ({ kind: 'split', dir, ratio: 0.5, a: first ? next : p, b: first ? p : next }));
}

/** Takes the whole leaf that owns `id` out; its space goes to its neighbour. The last leaf stays.
 *  Prefer `closeTileTab` to remove one tab without closing the leaf. */
export function closeTile(t: Tile, id: string): Tile {
  if (t.kind === 'pane') return t;
  const walk = (x: Tile): Tile | null => {
    if (x.kind === 'pane') return leafHas(x, id) ? null : x;
    const a = walk(x.a), b = walk(x.b);
    if (!a) return b; if (!b) return a;
    return { ...x, a, b };
  };
  return walk(t) ?? t;
}

/** Bring tab `id` to the front of its leaf (no-op if missing). */
export function focusTileTab(t: Tile, id: string): Tile {
  return mapLeaf(t, id, (p) => (p.id === id ? p : leaf(id, leafTabs(p))));
}

/** Add unused pane `add` as a tab on the leaf that owns `host`, and bring it to the front.
 *  Refuses if `add` is already shown anywhere (no steal). */
export function addTileTab(t: Tile, host: string, add: string): Tile {
  if (!tileIds(t).includes(host) || tileIds(t).includes(add)) return t;
  return mapLeaf(t, host, (p) => leaf(add, [...leafTabs(p), add]));
}

/** Remove tab `id` from its leaf. If it was the last tab, close the leaf (space to neighbour). */
export function closeTileTab(t: Tile, id: string): Tile {
  if (!tileIds(t).includes(id)) return t;
  const tabsOf = (x: Tile): string[] | null => {
    if (x.kind === 'pane') return leafHas(x, id) ? leafTabs(x) : null;
    return tabsOf(x.a) ?? tabsOf(x.b);
  };
  const tabs = tabsOf(t);
  if (!tabs) return t;
  if (tabs.length <= 1) return closeTile(t, id);
  const next = tabs.filter((x) => x !== id);
  const front = next[0]!;
  return mapLeaf(t, id, () => leaf(front, next));
}

/** Swaps two leaves' places (matched by any tab id on each leaf). */
export function swapTiles(t: Tile, x: string, y: string): Tile {
  if (x === y) return t;
  let left: TilePaneNode | null = null;
  let right: TilePaneNode | null = null;
  const find = (n: Tile) => {
    if (n.kind === 'pane') {
      if (leafHas(n, x)) left = n;
      if (leafHas(n, y)) right = n;
      return;
    }
    find(n.a); find(n.b);
  };
  find(t);
  if (!left || !right || left === right) return t;
  const A = left, B = right;
  const walk = (n: Tile): Tile => {
    if (n.kind === 'pane') {
      if (n === A) return B;
      if (n === B) return A;
      return n;
    }
    return { ...n, a: walk(n.a), b: walk(n.b) };
  };
  return walk(t);
}

/** Shows pane `to` where `from` is.
 *  - `swap` (default): if `to` is already shown elsewhere, the two leaves swap.
 *  - `free`: never steal — if `to` is already shown, leave the tree alone (Mixer: picking Strips in another
 *    tile must not orphan EQ into the Strips slot). Use `addTileTab` to open `to` beside `from` instead. */
export function replaceTile(t: Tile, from: string, to: string, mode: 'swap' | 'free' = 'swap'): Tile {
  if (from === to) return t;
  if (tileIds(t).includes(to)) return mode === 'swap' ? swapTiles(t, from, to) : t;
  return mapLeaf(t, from, (p) => {
    // Keep sibling tabs; swap only the front slot's id out of the tab list.
    const tabs = leafTabs(p).map((x) => (x === from ? to : x));
    return leaf(to, tabs);
  });
}

/** Moves the leaf that owns `id` onto `edge` of the leaf that owns `target` (the middle swaps them). */
export function moveTile(t: Tile, id: string, target: string, edge: TileEdge): Tile {
  if (id === target || !tileIds(t).includes(id) || !tileIds(t).includes(target)) return t;
  // Same leaf (two tabs): no move.
  let same = false;
  const check = (n: Tile) => {
    if (n.kind === 'pane') { if (leafHas(n, id) && leafHas(n, target)) same = true; return; }
    check(n.a); check(n.b);
  };
  check(t);
  if (same) return edge === 'center' ? focusTileTab(t, target) : t;
  if (edge === 'center') return swapTiles(t, id, target);
  // Lift the whole source leaf (all its tabs), then dock it.
  let lifted: TilePaneNode | null = null;
  const take = (n: Tile): Tile | null => {
    if (n.kind === 'pane') {
      if (!leafHas(n, id)) return n;
      lifted = n;
      return null;
    }
    const a = take(n.a), b = take(n.b);
    if (!a) return b; if (!b) return a;
    return { ...n, a, b };
  };
  const without = take(t) ?? t;
  if (!lifted) return t;
  const src = lifted;
  const dir = edge === 'left' || edge === 'right' ? 'row' : 'column';
  const first = edge === 'left' || edge === 'top';
  return mapLeaf(without, target, (p) => ({ kind: 'split', dir, ratio: 0.5, a: first ? src : p, b: first ? p : src }));
}

/** Sets the ratio of the split at `path` (a, b steps from the root). */
export function setTileRatio(t: Tile, path: TilePath, ratio: number): Tile {
  if (!path.length) return t.kind === 'split' ? { ...t, ratio: Math.min(0.9, Math.max(0.1, ratio)) } : t;
  if (t.kind !== 'split') return t;
  const [h, ...rest] = path;
  return h === 'a' ? { ...t, a: setTileRatio(t.a, rest, ratio) } : { ...t, b: setTileRatio(t.b, rest, ratio) };
}

/** Which edge of a box a point falls on: the outer quarter on each side, else the middle. */
export function edgeAt(x: number, y: number, box: { left: number; top: number; width: number; height: number }): TileEdge {
  const fx = (x - box.left) / Math.max(1, box.width), fy = (y - box.top) / Math.max(1, box.height);
  const d = { left: fx, right: 1 - fx, top: fy, bottom: 1 - fy };
  const [edge, dist] = (Object.entries(d) as [Exclude<TileEdge, 'center'>, number][]).sort((p, q) => p[1] - q[1])[0]!;
  return dist < 0.25 ? edge : 'center';
}

export interface TilePane { title: string; render: () => ReactNode; /** Small controls in the pane's header. */ tools?: ReactNode }

export interface TileLayoutProps {
  label: string;
  panes: Record<string, TilePane>;
  /** The starting tree (and what Reset gives back). */
  initial: Tile;
  storageKey?: string;
  /** Below this width (px) the panes stack in a column. Default 640. */
  stackBelow?: number;
  /** Bring a pane into view: when `id` isn't shown it takes the place of the last pane (bump `n` to ask again).
   *  When it is already a background tab, it is brought to the front (no steal). */
  reveal?: { id: string; n: number } | null;
  /** Close the whole leaf that owns this id (every tab in that tile). Bump `n` to ask again — Fold Live.
   *  The tile-head close button still removes one tab via `closeTileTab`. */
  dismiss?: { id: string; n: number } | null;
  /** Show the pane Combobox in each tile head (default true). Hosts that pick panes in their own rail pass false. */
  showPick?: boolean;
  /** `swap` (default): picking a shown pane swaps. `free`: only current + unused panes (no steal / orphan).
   *  In `free`, picking an unused pane adds it as a tab on this leaf (keeps other tabs). */
  pickMode?: 'swap' | 'free';
  /** Hide the whole tile head (pick, tools, split/expand/close). Use when the host owns that chrome. */
  hideHead?: boolean;
  className?: string;
}

const ICON = { viewBox: '0 0 16 16', width: 14, height: 14, fill: 'none', stroke: 'currentColor', strokeWidth: 1.4, strokeLinecap: 'round' as const, strokeLinejoin: 'round' as const, 'aria-hidden': true };

export function TileLayout({ label, panes, initial, storageKey, stackBelow = 640, reveal = null, dismiss = null, showPick = true, pickMode = 'swap', hideHead = false, className }: TileLayoutProps) {
  const known = Object.keys(panes);
  const [tree, setTree] = useState<Tile>(() => { if (!storageKey) return initial; try { return readTiles(JSON.parse(localStorage.getItem(storageKey) ?? 'null'), known, initial); } catch { return initial; } });
  const [max, setMax] = useState<string | null>(null);
  const [drop, setDrop] = useState<{ id: string; edge: TileEdge } | null>(null);
  const [narrow, setNarrow] = useState(false);
  const root = useRef<HTMLDivElement>(null);
  const update = useCallback((f: (t: Tile) => Tile) => setTree((t) => { const n = f(t); if (n !== t && storageKey) { try { localStorage.setItem(storageKey, JSON.stringify(n)); } catch { /* private mode */ } } return n; }), [storageKey]);
  useEffect(() => {
    const el = root.current; if (!el || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(() => setNarrow(el.clientWidth < stackBelow)); ro.observe(el); setNarrow(el.clientWidth < stackBelow);
    return () => ro.disconnect();
  }, [stackBelow]);
  useEffect(() => {
    if (!reveal || !(reveal.id in panes)) return;
    update((t) => {
      if (tileIds(t).includes(reveal.id)) return focusTileTab(t, reveal.id);
      const ids = tileIds(t);
      return replaceTile(t, ids[ids.length - 1]!, reveal.id, pickMode);
    });
  }, [reveal?.id, reveal?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!dismiss || !(dismiss.id in panes)) return;
    setMax((m) => (m === dismiss.id ? null : m));
    update((t) => closeTile(t, dismiss.id));
  }, [dismiss?.id, dismiss?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = tileIds(tree);
  const free = known.filter((id) => !shown.includes(id));
  // Front ids of each leaf (for maximize / narrow stack keys).
  const fronts = (() => {
    const out: string[] = [];
    const walk = (x: Tile) => { if (x.kind === 'pane') out.push(x.id); else { walk(x.a); walk(x.b); } };
    walk(tree);
    return out;
  })();

  const startMove = (id: string) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button, select, input, [role="tablist"]')) return;
    e.preventDefault();
    // the shared drag lock, without capture (the drop pane is hit-tested under the pointer)
    captureDrag(e, { capture: false });
    let cur: { id: string; edge: TileEdge } | null = null;
    const at = (ev: PointerEvent) => {
      const hit = document.elementFromPoint(ev.clientX, ev.clientY)?.closest<HTMLElement>('[data-tile-id]');
      const t = hit?.dataset.tileId;
      if (!hit || !t || t === id || !root.current?.contains(hit)) return null;
      return { id: t, edge: edgeAt(ev.clientX, ev.clientY, hit.getBoundingClientRect()) };
    };
    const mv = (ev: PointerEvent) => { cur = at(ev); setDrop(cur); };
    const up = () => {
      removeEventListener('pointermove', mv); removeEventListener('pointerup', up); removeEventListener('pointercancel', up); setDrop(null);
      if (!cur) return;
      const c = cur;
      // free pick mode: center drop would swap — refuse steal; edge dock still moves if the pane closes first.
      if (pickMode === 'free' && c.edge === 'center') return;
      update((t) => moveTile(t, id, c.id, c.edge));
    };
    addEventListener('pointermove', mv); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };

  const pane = (node: TilePaneNode) => {
    const id = node.id;
    const tabs = leafTabs(node);
    const p = panes[id]!;
    const d = drop?.id === id ? drop.edge : undefined;
    // free: only this leaf's tabs + unused ones — picking Strips while Strips is elsewhere cannot orphan EQ.
    // Unused → add as a tab (keeps siblings). Already-in-this-leaf → focus that tab.
    const pickIds = pickMode === 'free' ? [...tabs, ...free.filter((x) => !tabs.includes(x))] : known;
    const pickOptions = pickIds.map((k) => ({ value: k, label: panes[k]!.title }));
    const onPick = (next: string) => {
      if (!next || !(next in panes)) return;
      if (tabs.includes(next)) { update((t) => focusTileTab(t, next)); return; }
      if (pickMode === 'free') { update((t) => addTileTab(t, id, next)); return; }
      update((t) => replaceTile(t, id, next, pickMode));
    };
    return (
      <div className="tile" data-tile-id={id} data-drop={d} data-head={hideHead ? 'off' : undefined} data-tabs={tabs.length > 1 ? tabs.length : undefined}>
        {hideHead ? null : (
          <header className="tile-head" onPointerDown={startMove(id)} aria-label="Drag onto another pane: an edge docks it there, the middle swaps them">
            {tabs.length > 1 ? (
              <Tabs
                label={`${p.title} views`}
                id={`tile-tabs-${id}`}
                value={id}
                wide
                onChange={(next) => update((t) => focusTileTab(t, next))}
                tabs={tabs.map((k) => ({ value: k, label: panes[k]!.title }))}
              />
            ) : null}
            {showPick ? (
              <Combobox
                label={tabs.length > 1 ? 'Add or focus a view' : 'What this pane shows'}
                hideLabel
                value={id}
                options={pickOptions}
                onChange={onPick}
                placeholder={tabs.length > 1 ? 'Add view…' : p.title}
                emptyText="No pane matches"
                limit={40}
              />
            ) : tabs.length <= 1 ? (
              <span className="tile-pick-label">{p.title}</span>
            ) : null}
            <span className="tile-tools">{p.tools}</span>
            <span className="tile-btns">
              <Tooltip side="bottom" content={free.length ? 'Split vertical — add a pane to the right (side by side)' : 'Every pane is already shown'}>
                <button type="button" className="tile-btn" disabled={!free.length} aria-label={`Split ${p.title} side by side`} onClick={() => update((t) => splitTile(t, id, free[0]!, 'right'))}><svg {...ICON}><rect x="2" y="3" width="12" height="10" rx="1.5" /><path d="M8 3v10" /></svg></button>
              </Tooltip>
              <Tooltip side="bottom" content={free.length ? 'Split horizontal — add a pane below (stacked)' : 'Every pane is already shown'}>
                <button type="button" className="tile-btn" disabled={!free.length} aria-label={`Split ${p.title} stacked`} onClick={() => update((t) => splitTile(t, id, free[0]!, 'bottom'))}><svg {...ICON}><rect x="2" y="3" width="12" height="10" rx="1.5" /><path d="M2 8h12" /></svg></button>
              </Tooltip>
              <Tooltip side="bottom" content={max === id ? 'Restore this pane to the layout' : 'Expand this pane to fill the layout'}>
                <button type="button" className="tile-btn" aria-pressed={max === id} aria-label={max === id ? `Restore ${p.title}` : `Expand ${p.title}`} onClick={() => setMax(max === id ? null : id)}><svg {...ICON}>{max === id ? <path d="M6 2v4H2M10 14v-4h4M2 6l4-4M14 10l-4 4" /> : <path d="M10 2h4v4M6 14H2v-4M14 2l-4 4M2 14l4-4" />}</svg></button>
              </Tooltip>
              <Tooltip side="bottom" content={tabs.length > 1 ? 'Close this tab — other views in the tile stay' : 'Close this pane — its space goes to its neighbour'}>
                <button type="button" className="tile-btn" disabled={fronts.length < 2 && tabs.length <= 1} aria-label={tabs.length > 1 ? `Close ${p.title} tab` : `Close ${p.title}`} onClick={() => { if (max === id) setMax(null); update((t) => closeTileTab(t, id)); }}><svg {...ICON}><path d="M4 4l8 8M12 4l-8 8" /></svg></button>
              </Tooltip>
            </span>
          </header>
        )}
        <div className="tile-body">{p.render()}</div>
      </div>
    );
  };
  const findLeaf = (t: Tile, id: string): TilePaneNode | null => {
    if (t.kind === 'pane') return leafHas(t, id) || t.id === id ? t : null;
    return findLeaf(t.a, id) ?? findLeaf(t.b, id);
  };
  const paneByFront = (id: string) => {
    const n = findLeaf(tree, id) ?? leaf(id);
    // When maximizing, show that leaf (front may already be id via focus).
    return pane(n.id === id ? n : leaf(id, leafTabs(n)));
  };
  const render = (t: Tile, path: TilePath): ReactNode => {
    if (t.kind === 'pane') return pane(t);
    const names = (x: Tile) => tileIds(x).map((i) => panes[i]!.title).join(', ');
    return <SplitPane label={`${names(t.a)} | ${names(t.b)}`} orientation={t.dir} ratio={t.ratio} onRatio={(r) => update((x) => setTileRatio(x, path, r))} min={0.1}
      first={render(t.a, [...path, 'a'])} second={render(t.b, [...path, 'b'])} firstLabel={names(t.a)} secondLabel={names(t.b)} />;
  };
  return (
    <div ref={root} className={`tile-layout${className ? ` ${className}` : ''}`} role="region" aria-label={label} data-narrow={narrow || undefined}>
      {max && shown.includes(max) ? paneByFront(max) : narrow ? <div className="tile-stack">{fronts.map((id) => { const n = findLeaf(tree, id)!; return <div key={id}>{pane(n)}</div>; })}</div> : render(tree, [])}
    </div>
  );
}
