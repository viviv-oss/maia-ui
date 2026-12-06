// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// SearchDeck: a dense, keyboard-first search surface for power users. One field with scope chips (typed prefixes or
// Tab), results in sections, a preview pane beside them with the active result's actions and their chords, and a
// footer of hints. It runs as an overlay (a dialog over the page) or as a page (inline). Brand-neutral: the app finds,
// ranks, previews and runs; the deck only draws and handles the keys.
//
// Keys (focus stays in the field):
//   Up / Down, Ctrl+N / Ctrl+P   move              PageUp / PageDown   move five
//   Mod+Up / Mod+Down            first / last       Enter               the active result's first action
//   Mod+Enter                    its second action  Right (caret at end) or Mod+.  open its action list
//   Tab / Shift+Tab              next / previous scope
//   Escape                       one level at a time: action list, then the typed text, then the scope, then close
//   Backspace (empty field)      leave the scope (or onBack)
//   any action's own chord       runs that action on the active result
import { useEffect, useId, useMemo, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { chordFromEvent, isMacLike, normalizeChord } from '../keys';
import { Kbd } from './Command';

export interface DeckItem {
  id: string;
  label: string;
  /** A quiet second line. */
  sub?: string;
  /** The section it is listed under (sections keep the order they first appear in). */
  section?: string;
  /** A short right-hand tag: what kind of thing it is. */
  kind?: string;
  icon?: ReactNode;
  /** Extra nodes before the kind (a badge, a status dot). */
  meta?: ReactNode;
  /** Chord shown on the row (the app runs it). */
  chord?: string;
  pinned?: boolean;
  disabled?: boolean;
}
export interface DeckAction { id: string; label: string; chord?: string; icon?: ReactNode; danger?: boolean; disabled?: boolean }
export interface DeckScope { id: string; label: string; /** Typed at the start of the field, e.g. "@" or "/". Shown on the chip. */ prefix?: string; count?: number }

export interface SearchDeckProps {
  /** overlay: a dialog over the page (open, onClose). page: inline, always shown. */
  mode?: 'overlay' | 'page';
  open?: boolean;
  onClose?: () => void;
  label?: string;
  query: string;
  onQuery: (q: string) => void;
  /** Already found and ranked by the app. */
  items: readonly DeckItem[];
  /** What the active result can do; the first is Enter's, the second Mod+Enter's. */
  actions?: (item: DeckItem) => readonly DeckAction[];
  onRun: (item: DeckItem, actionId?: string) => void;
  /** The preview pane for the active result. Without it the list takes the full width. */
  preview?: (item: DeckItem) => ReactNode;
  scopes?: readonly DeckScope[];
  scope?: string | null;
  onScope?: (id: string | null) => void;
  /** Shown before the field (a breadcrumb while picking, a macro being built). */
  crumb?: ReactNode;
  onBack?: () => void;
  placeholder?: string;
  empty?: ReactNode;
  /** At the field's end (a count, a status, a filter). */
  tools?: ReactNode;
  /** Replaces the default key hints at the bottom. */
  footer?: ReactNode;
  /** Tells the app which result is active (to load a preview lazily). */
  onActive?: (item: DeckItem | null) => void;
  mac?: boolean;
}

/** Group ranked items into sections, keeping the order each section first appears in. Exported for tests and apps. */
export function deckSections(items: readonly DeckItem[]): { title: string; items: { item: DeckItem; index: number }[] }[] {
  const out: { title: string; items: { item: DeckItem; index: number }[] }[] = [];
  const at = new Map<string, number>();
  items.forEach((item, index) => {
    const t = item.section ?? '';
    if (!at.has(t)) { at.set(t, out.length); out.push({ title: t, items: [] }); }
    out[at.get(t)!].items.push({ item, index });
  });
  return out;
}

const norm = (c?: string) => { if (!c) return null; try { return normalizeChord(c); } catch { return null; } };

export function SearchDeck({
  mode = 'overlay', open = true, onClose, label = 'Search everything', query, onQuery, items, actions, onRun, preview,
  scopes, scope = null, onScope, crumb, onBack, placeholder = 'Search everything', empty = 'Nothing matches.', tools, footer, onActive, mac,
}: SearchDeckProps) {
  const m = mac ?? isMacLike();
  const [active, setActive] = useState(0);
  const [inActions, setInActions] = useState<number | null>(null);
  const input = useRef<HTMLInputElement>(null);
  const list = useRef<HTMLDivElement>(null);
  const uid = useId();
  const shown = open || mode === 'page';
  const cur = items[Math.min(active, items.length - 1)] ?? null;
  const acts = useMemo(() => (cur && actions ? actions(cur) : []), [cur, actions]);
  const sections = useMemo(() => deckSections(items), [items]);

  useEffect(() => { setActive(0); setInActions(null); }, [query, scope, items.length]);
  useEffect(() => { if (shown && mode === 'overlay') setTimeout(() => input.current?.focus(), 0); }, [shown, mode]);
  useEffect(() => { list.current?.querySelector<HTMLElement>(`[data-index="${active}"]`)?.scrollIntoView?.({ block: 'nearest' }); }, [active]);
  useEffect(() => { onActive?.(cur); }, [cur?.id]); // eslint-disable-line react-hooks/exhaustive-deps
  if (!shown) return null;

  const move = (to: number) => { setInActions(null); setActive(Math.max(0, Math.min(items.length - 1, to))); };
  const run = (actionId?: string) => { if (cur && !cur.disabled) onRun(cur, actionId); };
  const cycleScope = (dir: 1 | -1) => {
    if (!scopes?.length || !onScope) return;
    const ids: (string | null)[] = [null, ...scopes.map((s) => s.id)];
    const i = ids.indexOf(scope);
    onScope(ids[(i + dir + ids.length) % ids.length]);
  };

  const onKey = (e: KeyboardEvent<HTMLElement>) => {
    const plain = !e.metaKey && !e.ctrlKey && !e.altKey;
    const mod = m ? e.metaKey : e.ctrlKey;
    const stop = () => { e.preventDefault(); e.stopPropagation(); };
    // Inside the action list: Up/Down move, Enter runs, Left or Escape go back to the results.
    if (inActions !== null) {
      if (e.key === 'ArrowDown') { stop(); setInActions((a) => Math.min(acts.length - 1, (a ?? 0) + 1)); return; }
      if (e.key === 'ArrowUp') { stop(); setInActions((a) => Math.max(0, (a ?? 0) - 1)); return; }
      if (e.key === 'Enter') { stop(); const a = acts[inActions]; if (a && !a.disabled) run(a.id); return; }
      if (e.key === 'Escape' || e.key === 'ArrowLeft') { stop(); setInActions(null); return; }
    }
    // An action's own chord runs it on the active result.
    const chord = chordFromEvent(e, m);
    if (chord && cur && (e.metaKey || e.ctrlKey || e.altKey)) {
      const hit = acts.find((a) => !a.disabled && norm(a.chord) === chord);
      if (hit) { stop(); run(hit.id); return; }
    }
    switch (e.key) {
      case 'ArrowDown': if (mod) { stop(); move(items.length - 1); } else if (plain) { stop(); move(active + 1); } return;
      case 'ArrowUp': if (mod) { stop(); move(0); } else if (plain) { stop(); move(active - 1); } return;
      case 'PageDown': stop(); move(active + 5); return;
      case 'PageUp': stop(); move(active - 5); return;
      case 'Enter': stop(); if (mod) run(acts[1]?.id ?? acts[0]?.id); else run(acts[0]?.id); return;
      case 'Tab': if (scopes?.length && onScope && !e.metaKey && !e.ctrlKey && !e.altKey) { stop(); cycleScope(e.shiftKey ? -1 : 1); } return;
      case 'ArrowRight': {
        const el = input.current;
        if (plain && acts.length && el && el.selectionStart === el.value.length && el.selectionEnd === el.value.length) { stop(); setInActions(0); }
        return;
      }
      case '.': if (mod && acts.length) { stop(); setInActions(0); } return;
      case 'Escape':
        stop();
        if (query) onQuery('');
        else if (scope && onScope) onScope(null);
        else if (crumb && onBack) onBack();
        else onClose?.();
        return;
      case 'Backspace':
        if (!query && plain) { if (scope && onScope) { stop(); onScope(null); } else if (onBack) { stop(); onBack(); } }
        return;
    }
    if (e.ctrlKey && !e.metaKey && !e.altKey && !e.shiftKey) {
      if (e.key === 'n') { stop(); move(active + 1); } else if (e.key === 'p') { stop(); move(active - 1); }
    }
  };

  const scopeOn = scopes?.find((s) => s.id === scope);
  const body = (
    <div className="search-deck" data-mode={mode} data-preview={preview ? 'on' : undefined} role={mode === 'overlay' ? 'dialog' : 'region'}
      aria-label={label} aria-modal={mode === 'overlay' || undefined} onPointerDown={(e) => e.stopPropagation()} onKeyDown={onKey}>
      <div className="deck-field">
        {crumb && <span className="deck-crumb">{crumb}</span>}
        {scopeOn && <button type="button" className="deck-scope-on" onClick={() => onScope?.(null)} aria-label={`Scope ${scopeOn.label}; click to search everything`}>{scopeOn.label}</button>}
        <input ref={input} value={query} onChange={(e) => onQuery(e.target.value)} placeholder={placeholder} spellCheck={false} autoComplete="off"
          role="combobox" aria-expanded="true" aria-controls={`${uid}-list`} aria-activedescendant={cur ? `${uid}-${active}` : undefined} aria-label={placeholder} />
        {tools}
        {mode === 'overlay' && <Kbd chord="Escape" mac={m} />}
      </div>
      {scopes?.length ? (
        <div className="deck-scopes" role="toolbar" aria-label="Scopes">
          <button type="button" className="deck-chip" aria-pressed={!scope} onClick={() => onScope?.(null)} tabIndex={-1}>All</button>
          {scopes.map((s) => (
            <button key={s.id} type="button" className="deck-chip" aria-pressed={scope === s.id} onClick={() => onScope?.(scope === s.id ? null : s.id)} tabIndex={-1}>
              {s.prefix && <span className="deck-prefix">{s.prefix}</span>}{s.label}{s.count !== undefined && <span className="deck-count">{s.count}</span>}
            </button>
          ))}
        </div>
      ) : null}
      <div className="deck-body">
        <div ref={list} id={`${uid}-list`} className="deck-list" role="listbox" aria-label="Results">
          {sections.map((sec) => (
            <div key={sec.title || '_'} role="group" aria-label={sec.title || 'Results'} className="deck-section">
              {sec.title && <div className="deck-section-title" aria-hidden="true">{sec.title}</div>}
              {sec.items.map(({ item: it, index: i }) => (
                <div key={it.id} id={`${uid}-${i}`} data-index={i} role="option" aria-selected={i === active} aria-disabled={it.disabled || undefined}
                  className="deck-row" data-active={i === active || undefined} data-pinned={it.pinned || undefined}
                  onPointerMove={() => i !== active && move(i)} onClick={() => { setActive(i); if (!it.disabled) onRun(it, actions?.(it)[0]?.id); }}>
                  <span className="deck-icon" aria-hidden="true">{it.icon}</span>
                  <span className="deck-label">{it.label}{it.sub && <small>{it.sub}</small>}</span>
                  {it.pinned && <span className="deck-pin" aria-label="Pinned" title="Pinned">●</span>}
                  {it.meta}
                  {it.chord && <Kbd chord={it.chord} mac={m} />}
                  {it.kind && <small className="deck-kind">{it.kind}</small>}
                </div>
              ))}
            </div>
          ))}
          {!items.length && <p className="deck-empty">{empty}</p>}
        </div>
        {preview && cur && (
          <aside className="deck-preview" aria-label={`Preview: ${cur.label}`}>
            <div className="deck-preview-body">{preview(cur)}</div>
            {acts.length > 0 && (
              <div className="deck-actions" role="menu" aria-label={`Actions for ${cur.label}`} data-open={inActions !== null || undefined}>
                {acts.map((a, i) => (
                  <button key={a.id} type="button" role="menuitem" className="deck-action" data-active={inActions === i || undefined} data-danger={a.danger || undefined}
                    disabled={a.disabled} tabIndex={-1} onClick={() => run(a.id)}>
                    <span className="deck-icon" aria-hidden="true">{a.icon}</span>
                    <span className="deck-action-label">{a.label}</span>
                    {i === 0 ? <Kbd chord="Enter" mac={m} /> : i === 1 && !a.chord ? <Kbd chord="Mod+Enter" mac={m} /> : a.chord ? <Kbd chord={a.chord} mac={m} /> : null}
                  </button>
                ))}
              </div>
            )}
          </aside>
        )}
      </div>
      <div className="deck-foot">
        {footer ?? <>
          <span><Kbd chord="ArrowUp" mac={m} /><Kbd chord="ArrowDown" mac={m} /> move</span>
          <span><Kbd chord="Enter" mac={m} /> run</span>
          {preview && <span><Kbd chord="ArrowRight" mac={m} /> actions</span>}
          {scopes?.length ? <span><Kbd chord="Tab" mac={m} /> scope</span> : null}
          <span><Kbd chord="Escape" mac={m} /> back</span>
        </>}
      </div>
    </div>
  );
  if (mode === 'page') return body;
  return <div className="deck-scrim" onPointerDown={onClose}>{body}</div>;
}
