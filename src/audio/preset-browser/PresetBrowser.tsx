// New in maia-ui (not in merope @ snapshot/flow-engine), 16 Dec 2026.
// PresetBrowser: the panel that drops down under a PresetBar. Sources and categories on the left, search and the list on
// the right, the loaded preset's notes at the foot. Pressing a preset loads it at once; ↑ ↓ keep loading the next one;
// Return keeps it and closes; Escape goes back to the sound from before the browser opened. The app owns loading,
// keeping and going back; the browser only owns its search, filter and category.
import { useEffect, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent } from 'react';
import { IconButton } from '../../components/Buttons';
import { SearchField, Segmented } from '../../components/Controls';
import { StarIcon } from '../../components/Icons';
import { LineGlyph } from '../../components/LineGlyph';
import {
  filterPresets, presetCategories, stepPreset, PRESET_FILTERS, PRESET_SOURCE_GLYPHS, PRESET_SOURCE_NAMES,
  type PresetEntry, type PresetFilter,
} from './presetModel';

export * from './presetModel';

export interface PresetBrowserProps {
  presets: readonly PresetEntry[];
  currentId?: string;
  edited: boolean;
  favourites: ReadonlySet<string>;
  onFavourite: (id: string) => void;
  /** Load a preset now (a press, or ↑ ↓). */
  onLoad: (id: string) => void;
  /** Return: keep what is loaded and close. */
  onKeep: () => void;
  /** Escape: go back to the sound from before the browser opened, and close. */
  onRevert: () => void;
  /** The edits that a load replaced, offered at the top of the list. */
  lastEdit?: { from: string; onRestore: () => void };
  /** Narrow window: no side column (the source filter moves next to the search). */
  compact?: boolean;
  /** Shown in the foot, e.g. "↑↓ try · Return keep · Esc back". */
  hint?: string;
  className?: string;
  style?: CSSProperties;
}

const FILTER_GLYPH = (f: PresetFilter) => (f === 'all' ? 'grid' : f === 'fav' ? 'star' : PRESET_SOURCE_GLYPHS[f]);

export function PresetBrowser({ presets, currentId, edited, favourites, onFavourite, onLoad, onKeep, onRevert, lastEdit, compact = false, hint = '↑↓ try · Return keep · Esc back', className, style }: PresetBrowserProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<PresetFilter>('all');
  const [category, setCategory] = useState<string | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const list = useMemo(() => filterPresets(presets, { query, filter, category, favourites }), [presets, query, filter, category, favourites]);
  const categories = useMemo(() => presetCategories(presets), [presets]);
  const current = presets.find((x) => x.id === currentId);

  useEffect(() => { root.current?.querySelector<HTMLInputElement>('input')?.focus(); }, []);
  useEffect(() => { root.current?.querySelector('[aria-selected="true"]')?.scrollIntoView?.({ block: 'nearest' }); }, [currentId]);

  const keys = (e: KeyboardEvent) => {
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const next = stepPreset(list, currentId, e.key === 'ArrowDown' ? 1 : -1);
      if (next) onLoad(next.id);
    } else if (e.key === 'Enter' && (e.target as HTMLElement).tagName !== 'BUTTON') { e.preventDefault(); onKeep(); }
    else if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); onRevert(); }
  };

  return (
    <div ref={root} className={`preset-browser${compact ? ' preset-browser-compact' : ''}${className ? ` ${className}` : ''}`} style={style}
      role="dialog" aria-label="Preset browser" onKeyDown={keys}>
      {compact ? null : (
        <nav className="preset-browser-side" aria-label="Sources and categories">
          {PRESET_FILTERS.map((f) => (
            <button key={f.value} type="button" className="preset-browser-row" aria-pressed={filter === f.value} onClick={() => setFilter(f.value)}>
              <LineGlyph name={FILTER_GLYPH(f.value)} size={12} />{f.label}
            </button>
          ))}
          {categories.length ? <div className="preset-browser-rule" /> : null}
          {categories.map((c) => {
            const glyph = presets.find((x) => x.category === c)?.glyph ?? 'dot';
            return (
              <button key={c} type="button" className="preset-browser-row" aria-pressed={category === c} onClick={() => setCategory(category === c ? null : c)}>
                <LineGlyph name={glyph} size={12} />{c}
              </button>
            );
          })}
        </nav>
      )}
      <div className="preset-browser-main">
        <div className="preset-browser-search">
          <SearchField value={query} onChange={setQuery} placeholder={`Search ${presets.length} presets`} label="Search presets" />
          {compact ? <Segmented label="Source" value={filter} onChange={setFilter} options={PRESET_FILTERS.map((f) => (f.value === 'fav' ? { ...f, label: '★' } : f))} /> : null}
        </div>
        <ul className="preset-browser-list" role="listbox" aria-label="Presets">
          {lastEdit ? (
            <li role="option" aria-selected={false} tabIndex={-1} className="preset-browser-item preset-browser-last" onClick={lastEdit.onRestore}>
              <LineGlyph name="clock" size={12} /><span className="preset-browser-name">Your Last Edit</span><span className="preset-browser-cat">from {lastEdit.from}</span>
            </li>
          ) : null}
          {list.map((x) => {
            const on = x.id === currentId, fav = favourites.has(x.id);
            return (
              <li key={x.id} role="option" aria-selected={on} tabIndex={-1} className="preset-browser-item" data-away={x.away || undefined}
                aria-label={`${x.name}, ${x.category ? `${x.category}, ` : ''}${PRESET_SOURCE_NAMES[x.source]}${x.away ? ', not downloaded' : ''}${fav ? ', favourite' : ''}${on && edited ? ', edited' : ''}`}
                onClick={() => onLoad(x.id)}>
                <LineGlyph name={x.glyph ?? 'dot'} size={12} />
                <span className="preset-browser-name">{x.name}{on && edited ? <span className="preset-bar-dot" aria-hidden="true" /> : null}</span>
                <span className="preset-browser-cat">{x.category ?? ''}{x.tags?.length && !compact ? ` · ${x.tags.join(', ')}` : ''}</span>
                <span className={`preset-browser-src preset-browser-src-${x.source}`} title={x.away ? 'In the cloud: press to download' : PRESET_SOURCE_NAMES[x.source]}>
                  <LineGlyph name={PRESET_SOURCE_GLYPHS[x.source]} size={11} />
                </span>
                <IconButton size="sm" aria-label={fav ? `Remove ${x.name} from favourites` : `Add ${x.name} to favourites`} pressed={fav}
                  onClick={(e) => { e.stopPropagation(); onFavourite(x.id); }}><StarIcon filled={fav} /></IconButton>
              </li>
            );
          })}
          {list.length ? null : <li className="preset-browser-empty">No preset matches. Clear the search or the filter.</li>}
        </ul>
        <footer className="preset-browser-foot">
          <span className="preset-browser-notes">{current?.notes ?? ''}</span>
          {compact || !hint ? null : <span className="preset-browser-hint">{hint}</span>}
        </footer>
      </div>
    </div>
  );
}
