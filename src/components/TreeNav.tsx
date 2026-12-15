// TreeNav is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// TreeNav (15 Dec 2026): a sidebar tree of folders and items, like a component library's (Storybook's) left rail. It is
// an ARIA tree: one Tab stop (roving tabindex), Up and Down move, Right opens a folder (or steps into it), Left closes it
// (or steps out to its folder), Home and End jump, Enter or Space picks, and typing a few letters jumps to the next
// matching row. Which folders are open is the host's (controlled), so it can remember them. A press on a folder's row
// picks it and opens it; a second press on the picked folder closes it; the chevron alone only opens or closes.
import { useEffect, useRef, useState, type CSSProperties, type KeyboardEvent, type MouseEvent, type ReactNode } from 'react';
import { ChevronUpIcon } from './Icons';

export interface TreeNode {
  id: string;
  label: string;
  /** A folder when present (even empty). */
  children?: readonly TreeNode[];
  /** A short trailing note: a count, a badge. */
  meta?: ReactNode;
}

/** One visible row, in reading order. */
export interface TreeRow {
  node: TreeNode;
  /** 1 at the top. */
  level: number;
  parent: string | null;
  folder: boolean;
  open: boolean;
  /** Its place among its siblings (aria-setsize, aria-posinset). */
  size: number;
  pos: number;
}

/** The rows a person can see: every top-level node, and the children of open folders. */
export function treeRows(nodes: readonly TreeNode[], open: readonly string[], level = 1, parent: string | null = null): TreeRow[] {
  const out: TreeRow[] = [];
  nodes.forEach((node, i) => {
    const folder = node.children !== undefined;
    const isOpen = folder && open.includes(node.id);
    out.push({ node, level, parent, folder, open: isOpen, size: nodes.length, pos: i + 1 });
    if (isOpen) out.push(...treeRows(node.children!, open, level + 1, node.id));
  });
  return out;
}

/** What a key does on the focused row. */
export interface TreeMove { focus?: string; open?: string; close?: string; select?: string }

/** The tree's keys, pure: Up/Down, Home/End, Right (open, then into), Left (close, then out), Enter and Space (pick). */
export function treeKey(rows: readonly TreeRow[], current: string, key: string): TreeMove | null {
  const i = rows.findIndex((r) => r.node.id === current);
  if (i < 0) return rows.length ? { focus: rows[0]!.node.id } : null;
  const r = rows[i]!;
  const id = r.node.id;
  switch (key) {
    case 'ArrowDown': return i < rows.length - 1 ? { focus: rows[i + 1]!.node.id } : null;
    case 'ArrowUp': return i > 0 ? { focus: rows[i - 1]!.node.id } : null;
    case 'Home': return i > 0 ? { focus: rows[0]!.node.id } : null;
    case 'End': return i < rows.length - 1 ? { focus: rows[rows.length - 1]!.node.id } : null;
    case 'ArrowRight':
      if (r.folder && !r.open) return { open: id };
      if (r.folder && rows[i + 1]?.parent === id) return { focus: rows[i + 1]!.node.id };
      return null;
    case 'ArrowLeft':
      if (r.folder && r.open) return { close: id };
      return r.parent ? { focus: r.parent } : null;
    case 'Enter': case ' ': return { select: id };
    default: return null;
  }
}

/** Typeahead: the next visible row whose label starts with `text` (case-blind), searching after `from` and wrapping.
 *  With more than one letter typed the current row may match again, so typing on keeps you where you are. */
export function treeFind(rows: readonly TreeRow[], from: string | null, text: string): string | null {
  const t = text.toLowerCase();
  if (!t || !rows.length) return null;
  const i = rows.findIndex((r) => r.node.id === from);
  const start = i < 0 ? 0 : t.length > 1 ? i : i + 1;
  for (let k = 0; k < rows.length; k += 1) {
    const r = rows[(start + k) % rows.length]!;
    if (r.node.label.toLowerCase().startsWith(t)) return r.node.id;
  }
  return null;
}

const TYPE_GAP = 600;

export interface TreeNavProps {
  /** Names the tree for screen readers ("Components"). */
  label: string;
  nodes: readonly TreeNode[];
  /** The ids of the open folders. */
  open: readonly string[];
  onOpenChange: (open: string[]) => void;
  /** The picked row (aria-selected). */
  selected?: string | null;
  onSelect?: (id: string, node: TreeNode) => void;
  /** Shown in place of the tree when there are no nodes ("Nothing matches"). */
  empty?: ReactNode;
  className?: string;
}

const cx = (...c: (string | false | undefined | null)[]) => c.filter(Boolean).join(' ');

export function TreeNav({ label, nodes, open, onOpenChange, selected = null, onSelect, empty, className }: TreeNavProps) {
  const rows = treeRows(nodes, open);
  const has = (id: string | null) => id !== null && rows.some((r) => r.node.id === id);
  const [focus, setFocus] = useState<string | null>(null);
  const root = useRef<HTMLUListElement>(null);
  const want = useRef<string | null>(null);
  const typed = useRef({ text: '', at: 0 });
  const current = has(focus) ? focus : has(selected) ? selected : rows[0]?.node.id ?? null;

  // Move DOM focus after the render that shows the row (a folder's first child appears only once it is open).
  useEffect(() => {
    const id = want.current;
    if (!id) return;
    want.current = null;
    const el = [...(root.current?.querySelectorAll<HTMLElement>('[data-tree-id]') ?? [])].find((x) => x.dataset.treeId === id);
    el?.focus();
  });

  const toggle = (id: string, on: boolean) => {
    if (open.includes(id) === on) return;
    onOpenChange(on ? [...open, id] : open.filter((x) => x !== id));
  };
  const moveTo = (id: string) => { want.current = id; setFocus(id); };
  const pick = (r: TreeRow) => {
    if (r.folder && !r.open) toggle(r.node.id, true);
    onSelect?.(r.node.id, r.node);
  };
  const press = (r: TreeRow) => {
    moveTo(r.node.id);
    if (r.folder && r.open && (selected === r.node.id || !onSelect)) { toggle(r.node.id, false); return; }
    pick(r);
  };

  const onKey = (e: KeyboardEvent<HTMLUListElement>) => {
    if (!current || e.altKey || e.ctrlKey || e.metaKey) return;
    const now = performance.now();
    if (e.key.length === 1 && (e.key !== ' ' || (typed.current.text && now - typed.current.at < TYPE_GAP))) {
      const text = (now - typed.current.at < TYPE_GAP ? typed.current.text : '') + e.key;
      typed.current = { text, at: now };
      const hit = treeFind(rows, current, text);
      if (hit) moveTo(hit);
      e.preventDefault();
      return;
    }
    const m = treeKey(rows, current, e.key);
    if (!m) return;
    e.preventDefault();
    if (m.open) toggle(m.open, true);
    if (m.close) toggle(m.close, false);
    if (m.focus) moveTo(m.focus);
    if (m.select) { const r = rows.find((x) => x.node.id === m.select); if (r) pick(r); }
  };

  if (!nodes.length) return <p className={cx('tree-nav-empty', className)}>{empty ?? 'Nothing here.'}</p>;

  const item = (node: TreeNode, level: number, size: number, pos: number): ReactNode => {
    const r = rows.find((x) => x.node.id === node.id)!;
    const name = typeof node.meta === 'string' || typeof node.meta === 'number' ? `${node.label}, ${node.meta}` : node.label;
    const chevron = (e: MouseEvent) => { e.stopPropagation(); moveTo(node.id); toggle(node.id, !r.open); };
    return (
      <li key={node.id} role="treeitem" className="tree-nav-item" data-tree-id={node.id} aria-label={name} aria-level={level}
        aria-setsize={size} aria-posinset={pos} aria-expanded={r.folder ? r.open : undefined} aria-selected={selected === node.id}
        tabIndex={current === node.id ? 0 : -1} onFocus={(e) => { if (e.target === e.currentTarget) setFocus(node.id); }}>
        <div className="tree-nav-row" style={{ '--tree-level': level - 1 } as CSSProperties} onClick={() => press(r)}>
          <span className="tree-nav-chevron" data-folder={r.folder || undefined} aria-hidden="true" onClick={r.folder ? chevron : undefined}>
            {r.folder ? <ChevronUpIcon size={10} /> : null}
          </span>
          <span className="tree-nav-label">{node.label}</span>
          {node.meta != null ? <span className="tree-nav-meta" aria-hidden="true">{node.meta}</span> : null}
        </div>
        {r.open && node.children!.length ? (
          <ul role="group" className="tree-nav-group">
            {node.children!.map((c, i, all) => item(c, level + 1, all.length, i + 1))}
          </ul>
        ) : null}
      </li>
    );
  };

  return (
    <ul ref={root} role="tree" aria-label={label} className={cx('tree-nav', className)} onKeyDown={onKey}>
      {nodes.map((n, i) => item(n, 1, nodes.length, i + 1))}
    </ul>
  );
}
