// TileLayout is new in maia-ui (not in merope), on SplitPane and the glass, hairline and accent tokens of merope
// src/styles/base.css @ snapshot/flow-engine (df1621e).
// TileLayout (built for starfield's mixer console, 8 Dec 2026: "I want to be able to split and move the eq around in the
// mixer pane ... split left or split vertically for effect panes ... let me control sizes of panes and make dockable
// containers and controls responsive"): panes tiled in a tree of splits, like an editor's or a DAW's. Each pane has a
// slim header: a picker for what it shows, split right, split down, expand (fill the whole layout; again to restore)
// and close (its space goes to its neighbour). Drag a pane's header onto another pane: near an edge docks it on that
// side, the middle swaps the two. Dividers drag (SplitPane: keys too). The tree is saved per storage key. Narrower
// than `stackBelow` px, the panes stack in a column (their order kept). The tree maths is pure and tested.
import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Combobox, Tooltip } from './Overlays';
import { SplitPane } from './SplitPane';

export type Tile = { kind: 'pane'; id: string } | { kind: 'split'; dir: 'row' | 'column'; ratio: number; a: Tile; b: Tile };
export type TileEdge = 'left' | 'right' | 'top' | 'bottom' | 'center';
export type TilePath = ('a' | 'b')[];

const ID = /^[A-Za-z0-9_-]{1,64}$/;

/** A saved tree read defensively: only known pane ids, each once; junk falls back to `fallback`. */
export function readTiles(raw: unknown, known: readonly string[], fallback: Tile): Tile {
  const seen = new Set<string>();
  const walk = (x: unknown, depth: number): Tile | null => {
    if (!x || typeof x !== 'object' || depth > 12) return null;
    const o = x as Record<string, unknown>;
    if (o.kind === 'pane') { const id = o.id; if (typeof id !== 'string' || !ID.test(id) || !known.includes(id) || seen.has(id)) return null; seen.add(id); return { kind: 'pane', id }; }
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

/** The pane ids in the tree, in reading order. */
export function tileIds(t: Tile): string[] { return t.kind === 'pane' ? [t.id] : [...tileIds(t.a), ...tileIds(t.b)]; }

const mapPane = (t: Tile, id: string, f: (p: Tile) => Tile): Tile => (t.kind === 'pane' ? (t.id === id ? f(t) : t) : { ...t, a: mapPane(t.a, id, f), b: mapPane(t.b, id, f) });

/** Splits pane `id` in two: `add` goes on `edge` of it (right or bottom by default), half each. */
export function splitTile(t: Tile, id: string, add: string, edge: Exclude<TileEdge, 'center'> = 'right'): Tile {
  if (tileIds(t).includes(add) || !tileIds(t).includes(id)) return t;
  const leaf: Tile = { kind: 'pane', id: add };
  const dir = edge === 'left' || edge === 'right' ? 'row' : 'column';
  const first = edge === 'left' || edge === 'top';
  return mapPane(t, id, (p) => ({ kind: 'split', dir, ratio: 0.5, a: first ? leaf : p, b: first ? p : leaf }));
}

/** Takes pane `id` out; its space goes to its neighbour. The last pane stays. */
export function closeTile(t: Tile, id: string): Tile {
  if (t.kind === 'pane') return t;
  const walk = (x: Tile): Tile | null => {
    if (x.kind === 'pane') return x.id === id ? null : x;
    const a = walk(x.a), b = walk(x.b);
    if (!a) return b; if (!b) return a;
    return { ...x, a, b };
  };
  return walk(t) ?? t;
}

/** Swaps two panes' places. */
export function swapTiles(t: Tile, x: string, y: string): Tile {
  if (x === y) return t;
  const walk = (n: Tile): Tile => (n.kind === 'pane' ? (n.id === x ? { kind: 'pane', id: y } : n.id === y ? { kind: 'pane', id: x } : n) : { ...n, a: walk(n.a), b: walk(n.b) });
  return walk(t);
}

/** Shows pane `to` where `from` is.
 *  - `swap` (default): if `to` is already shown elsewhere, the two swap.
 *  - `free`: never steal — if `to` is already shown, leave the tree alone (Mixer: picking Strips in another
 *    tile must not orphan EQ into the Strips slot). */
export function replaceTile(t: Tile, from: string, to: string, mode: 'swap' | 'free' = 'swap'): Tile {
  if (from === to) return t;
  if (tileIds(t).includes(to)) return mode === 'swap' ? swapTiles(t, from, to) : t;
  return mapPane(t, from, () => ({ kind: 'pane', id: to }));
}

/** Moves pane `id` onto `edge` of pane `target` (the middle swaps them). */
export function moveTile(t: Tile, id: string, target: string, edge: TileEdge): Tile {
  if (id === target || !tileIds(t).includes(id) || !tileIds(t).includes(target)) return t;
  if (edge === 'center') return swapTiles(t, id, target);
  const without = closeTile(t, id);
  return splitTile(without, target, id, edge);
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
  /** Bring a pane into view: when `id` isn't shown it takes the place of the last pane (bump `n` to ask again). */
  reveal?: { id: string; n: number } | null;
  /** Close a pane (space to its neighbour). Bump `n` to ask again — Fold Live on the Streams cockpit. */
  dismiss?: { id: string; n: number } | null;
  /** Show the pane Combobox in each tile head (default true). Hosts that pick panes in their own rail pass false. */
  showPick?: boolean;
  /** `swap` (default): picking a shown pane swaps. `free`: only current + unused panes (no steal / orphan). */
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
    update((t) => { const ids = tileIds(t); return ids.includes(reveal.id) ? t : replaceTile(t, ids[ids.length - 1]!, reveal.id, pickMode); });
  }, [reveal?.id, reveal?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  useEffect(() => {
    if (!dismiss || !(dismiss.id in panes)) return;
    setMax((m) => (m === dismiss.id ? null : m));
    update((t) => closeTile(t, dismiss.id));
  }, [dismiss?.id, dismiss?.n]); // eslint-disable-line react-hooks/exhaustive-deps
  const shown = tileIds(tree);
  const free = known.filter((id) => !shown.includes(id));

  const startMove = (id: string) => (e: React.PointerEvent<HTMLElement>) => {
    if (e.button !== 0 || (e.target as HTMLElement).closest('button, select, input')) return;
    e.preventDefault();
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

  const pane = (id: string) => {
    const p = panes[id]!;
    const d = drop?.id === id ? drop.edge : undefined;
    // free: only this pane + unused ones — picking Strips while Strips is elsewhere cannot orphan EQ.
    const pickIds = pickMode === 'free' ? [id, ...free.filter((x) => x !== id)] : known;
    const pickOptions = pickIds.map((k) => ({ value: k, label: panes[k]!.title }));
    return (
      <div className="tile" data-tile-id={id} data-drop={d} data-head={hideHead ? 'off' : undefined}>
        {hideHead ? null : (
          <header className="tile-head" onPointerDown={startMove(id)} aria-label="Drag onto another pane: an edge docks it there, the middle swaps them">
            {showPick ? (
              <Combobox
                label="What this pane shows"
                hideLabel
                value={id}
                options={pickOptions}
                onChange={(next) => { if (next && next !== id && next in panes) update((t) => replaceTile(t, id, next, pickMode)); }}
                placeholder={p.title}
                emptyText="No pane matches"
                limit={40}
              />
            ) : (
              <span className="tile-pick-label">{p.title}</span>
            )}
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
              <Tooltip side="bottom" content="Close this pane — its space goes to its neighbour">
                <button type="button" className="tile-btn" disabled={shown.length < 2} aria-label={`Close ${p.title}`} onClick={() => { if (max === id) setMax(null); update((t) => closeTile(t, id)); }}><svg {...ICON}><path d="M4 4l8 8M12 4l-8 8" /></svg></button>
              </Tooltip>
            </span>
          </header>
        )}
        <div className="tile-body">{p.render()}</div>
      </div>
    );
  };
  const render = (t: Tile, path: TilePath): ReactNode => {
    if (t.kind === 'pane') return pane(t.id);
    const names = (x: Tile) => tileIds(x).map((i) => panes[i]!.title).join(', ');
    return <SplitPane label={`${names(t.a)} | ${names(t.b)}`} orientation={t.dir} ratio={t.ratio} onRatio={(r) => update((x) => setTileRatio(x, path, r))} min={0.1}
      first={render(t.a, [...path, 'a'])} second={render(t.b, [...path, 'b'])} firstLabel={names(t.a)} secondLabel={names(t.b)} />;
  };
  return (
    <div ref={root} className={`tile-layout${className ? ` ${className}` : ''}`} role="region" aria-label={label} data-narrow={narrow || undefined}>
      {max && shown.includes(max) ? pane(max) : narrow ? <div className="tile-stack">{shown.map((id) => <div key={id}>{pane(id)}</div>)}</div> : render(tree, [])}
    </div>
  );
}
