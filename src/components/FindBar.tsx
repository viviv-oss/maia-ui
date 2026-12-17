// FindBar is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// New in maia-ui (7 Dec 2026): FindBar, the small find-in-page bar, and the page engine behind it.
// FindBar draws only: a field, "3 of 12", previous and next, close, and (when nothing matches) an offer to search
// somewhere wider. Keys, in the field: Enter next, Shift+Enter previous, Escape close. The app owns the query, the
// count and the index; `createFindInPage` (below) finds and highlights text in a page and can drive them.
import { useEffect, useRef, useSyncExternalStore, type ReactNode, type RefObject } from 'react';
import { CloseIcon, ChevronUpIcon, SearchIcon } from './Icons';
import { IconButton } from './Buttons';

export interface FindBarProps {
  open: boolean;
  query: string;
  onQuery: (q: string) => void;
  /** Matches found. */
  total: number;
  /** The current match, 0-based (ignored when there is none). */
  index: number;
  onNext: () => void;
  onPrev: () => void;
  onClose: () => void;
  /** Shown when the query is not empty and nothing matches: a button that searches somewhere wider. */
  emptyAction?: ReactNode;
  label?: string;
  inputRef?: RefObject<HTMLInputElement | null>;
}

/** "3 of 12", "No matches", or "" for an empty query. */
export const findLabel = (query: string, total: number, index: number): string =>
  !query ? '' : total === 0 ? 'No matches' : `${Math.min(Math.max(index, 0), total - 1) + 1} of ${total}`;

/** The next index, wrapping: dir 1 forward, -1 back. 0 when there is nothing to step through. */
export const stepIndex = (index: number, total: number, dir: 1 | -1): number => (total <= 0 ? 0 : (index + dir + total) % total);

export function FindBar({ open, query, onQuery, total, index, onNext, onPrev, onClose, emptyAction, label = 'Find in page', inputRef }: FindBarProps) {
  const own = useRef<HTMLInputElement>(null);
  const field = inputRef ?? own;
  useEffect(() => { if (open) { field.current?.focus(); field.current?.select(); } }, [open, field]);
  if (!open) return null;
  const none = !!query && total === 0;
  return (
    <div className="find-bar" role="search" aria-label={label} data-find-skip>
      <div className="find-bar-row">
        <SearchIcon size={14} />
        <span className="focus-ring-box find-bar-box"><input ref={field} className="find-bar-field" type="search" value={query} aria-label={label} placeholder="Find on this page" autoComplete="off" spellCheck={false}
          onChange={(e) => onQuery(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') { e.preventDefault(); (e.shiftKey ? onPrev : onNext)(); }
            else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onClose(); }
          }} /></span>
        <span className={`find-bar-count${none ? ' none' : ''}`} aria-live="polite">{findLabel(query, total, index)}</span>
        <IconButton size="sm" aria-label="Previous match" onClick={onPrev} disabled={total === 0}><ChevronUpIcon size={12} /></IconButton>
        <IconButton size="sm" aria-label="Next match" onClick={onNext} disabled={total === 0}><span className="find-bar-down"><ChevronUpIcon size={12} /></span></IconButton>
        <IconButton size="sm" aria-label="Close find" onClick={onClose}><CloseIcon size={12} /></IconButton>
      </div>
      {none && emptyAction ? <div className="find-bar-empty">{emptyAction}</div> : null}
    </div>
  );
}

/* ---- The page engine ---- */

export interface FindInPage {
  /** Finds every match of `q` (case-insensitive, plain text) under the root and highlights them. Returns the count. */
  search(q: string, keep?: number): number;
  /** Makes match `i` the current one: expands collapsed cards around it, scrolls it into view, lights it. */
  go(i: number): void;
  count(): number;
  clear(): void;
}

const HIDDEN_TAGS = new Set(['SCRIPT', 'STYLE', 'NOSCRIPT', 'TEXTAREA', 'SELECT', 'OPTION', 'TEMPLATE']);

/** Text that is on the page for a reader: not in a script, a field or a display:none branch. A collapsed card counts
 *  (its text is there; going to a match expands it). `skip` leaves out the bars and overlays the page draws itself. */
function textNodes(root: Node, skip: string): Text[] {
  const seen = new Map<Element, boolean>();
  const shown = (el: Element | null): boolean => {
    if (!el) return true;
    const known = seen.get(el);
    if (known !== undefined) return known;
    const ok = !HIDDEN_TAGS.has(el.tagName) && !el.hasAttribute('hidden') && !el.matches(skip) && getComputedStyle(el).display !== 'none' && shown(el.parentElement);
    seen.set(el, ok);
    return ok;
  };
  const out: Text[] = [];
  const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
  for (let n = w.nextNode(); n; n = w.nextNode()) if ((n.nodeValue ?? '').trim() && shown(n.parentElement)) out.push(n as Text);
  return out;
}

/** Expands every collapsed Collapsible around `el` (the way a reader would: by its own heading button). */
export function expandAround(el: Element): boolean {
  let opened = false;
  for (let b = el.closest('.collapsible-body[data-open="false"]'); b; b = b.parentElement?.closest('.collapsible-body[data-open="false"]') ?? null) {
    const head = b.parentElement?.querySelector<HTMLElement>(`:scope > .collapsible-heading > button[aria-controls="${b.id}"]`);
    if (head) { head.click(); opened = true; }
  }
  return opened;
}

type HighlightApi = { set(name: string, h: unknown): void; delete(name: string): void };
const highlights = (): HighlightApi | null => (typeof CSS !== 'undefined' && (CSS as unknown as { highlights?: HighlightApi }).highlights) || null;
const Highlight = (): (new (...r: Range[]) => unknown) | null => (globalThis as unknown as { Highlight?: new (...r: Range[]) => unknown }).Highlight ?? null;

/** Highlights use the CSS Custom Highlight API (::highlight(find) and ::highlight(find-current)), so the page's own
 *  markup is never touched. */
export function createFindInPage(opts: { root?: () => Node; skip?: string } = {}): FindInPage {
  const skip = opts.skip ?? '[data-find-skip]';
  let ranges: Range[] = [];
  const paint = (cur: number) => {
    const h = highlights(), H = Highlight();
    if (!h || !H) return;
    if (!ranges.length) { h.delete('find'); h.delete('find-current'); return; }
    h.set('find', new H(...ranges.filter((_, i) => i !== cur)));
    h.set('find-current', new H(ranges[cur]!));
  };
  return {
    search(q, keep = 0) {
      ranges = [];
      const needle = q.toLowerCase();
      if (needle) {
        for (const n of textNodes(opts.root?.() ?? document.body, skip)) {
          const text = (n.nodeValue ?? '').toLowerCase();
          for (let at = text.indexOf(needle); at >= 0; at = text.indexOf(needle, at + needle.length)) {
            const r = document.createRange();
            r.setStart(n, at); r.setEnd(n, at + needle.length);
            ranges.push(r);
          }
        }
      }
      paint(Math.min(keep, Math.max(ranges.length - 1, 0)));
      return ranges.length;
    },
    go(i) {
      const r = ranges[i];
      if (!r) return;
      const el = r.startContainer.parentElement;
      if (el) { expandAround(el); }
      paint(i);
      (el ?? document.body).scrollIntoView({ block: 'center', behavior: matchMedia?.('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
    },
    count: () => ranges.length,
    clear() { ranges = []; paint(0); },
  };
}

/* ---- Find mode: collapsed cards keep their text in the page while a find is open ---- */

const G = globalThis as { __maiaFinding?: { on: boolean; subs: Set<() => void> } };
const finding = (G.__maiaFinding ??= { on: false, subs: new Set() });
/** While on, a Collapsible mounts its children even when closed (hidden, as before), so a find can see and open them. */
export function setFinding(on: boolean): void { if (finding.on !== on) { finding.on = on; finding.subs.forEach((f) => f()); } }
export function useFinding(): boolean {
  return useSyncExternalStore((f) => { finding.subs.add(f); return () => { finding.subs.delete(f); }; }, () => finding.on, () => false);
}
