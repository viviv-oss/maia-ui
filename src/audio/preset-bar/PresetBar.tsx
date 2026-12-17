// New in maia-ui (not in merope @ snapshot/flow-engine), 16 Dec 2026.
// PresetBar: the one preset strip for a plugin's header. ◀ the preset's name ▶, a favourite star, Save, a menu of the
// other actions, and room after it for A/B slots. The name opens the PresetBrowser under it. A dot after the name says
// the sound changed since the preset loaded. The bar draws and reports; the app owns the presets and the files.
import { useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { IconButton, PillButton } from '../../components/Buttons';
import { ChevronDownIcon, ChevronLeftIcon, ChevronRightIcon, MenuIcon, StarIcon } from '../../components/Icons';
import { LineGlyph } from '../../components/LineGlyph';
import { Menu, type MenuEntry } from '../../components/Overlays';
import { presetLabel, type PresetEntry } from '../preset-browser/PresetBrowser';

export interface PresetBarProps {
  /** The loaded preset; none shows "None". */
  current?: PresetEntry;
  /** The sound differs from the loaded preset. */
  edited: boolean;
  /** The browser is open (the name button shows it). */
  open: boolean;
  /** The name was pressed: open the browser, or keep the choice and close it. */
  onOpenChange: (open: boolean) => void;
  /** Previous (-1) or next (+1) preset. */
  onStep: (delta: -1 | 1) => void;
  favourite?: boolean;
  /** Toggle the loaded preset's favourite. No star without it. */
  onFavourite?: () => void;
  /** Save over the loaded preset (an app sends a read-only one to Save As). No Save button without it. */
  onSave?: () => void;
  /** The ⋯ menu: Save As, Rename, Duplicate, Delete, Import, Export, and so on. No menu when empty. */
  actions?: readonly MenuEntry[];
  /** Shortcut hints for the tooltips; the app binds the keys. */
  keys?: { previous?: string; next?: string; save?: string };
  /** Narrow window: hide the star and Save (they stay in the menu if the app adds them there). */
  compact?: boolean;
  /** Width of the name button, px. Default 184 (168 compact). */
  nameWidth?: number;
  /** After the bar: A/B slots. */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
}

export function PresetBar({ current, edited, open, onOpenChange, onStep, favourite = false, onFavourite, onSave, actions = [], keys = {}, compact = false, nameWidth, children, className, style }: PresetBarProps) {
  const [menu, setMenu] = useState(false);
  const more = useRef<HTMLSpanElement>(null);
  const k = (hint?: string) => (hint ? ` (${hint})` : '');
  return (
    <span className={`preset-bar${className ? ` ${className}` : ''}`} role="group" aria-label="Presets" style={style}>
      <IconButton size="sm" aria-label={`Previous preset${k(keys.previous)}`} title={`Previous preset${k(keys.previous)}`} onClick={() => onStep(-1)}><ChevronLeftIcon /></IconButton>
      <button type="button" className="preset-bar-name" aria-label={presetLabel(current?.name, edited)} aria-expanded={open} aria-haspopup="dialog"
        title={current?.notes || undefined} onClick={() => onOpenChange(!open)} style={{ width: nameWidth ?? (compact ? 168 : 184) }}>
        <LineGlyph name={current?.glyph ?? 'dot'} size={12} />
        <span className="preset-bar-text">{current?.name ?? 'None'}</span>
        {edited ? <span className="preset-bar-dot" aria-hidden="true" title="Edited since it loaded" /> : null}
        <span className="preset-bar-chev" aria-hidden="true"><ChevronDownIcon size={14} /></span>
      </button>
      <IconButton size="sm" aria-label={`Next preset${k(keys.next)}`} title={`Next preset${k(keys.next)}`} onClick={() => onStep(1)}><ChevronRightIcon /></IconButton>
      {onFavourite && !compact ? (
        <IconButton size="sm" aria-label={favourite ? 'Remove from favourites' : 'Add to favourites'} pressed={favourite} onClick={onFavourite}><StarIcon filled={favourite} /></IconButton>
      ) : null}
      {onSave && !compact ? <PillButton size="sm" onClick={onSave} title={`Save${k(keys.save)}`}>Save</PillButton> : null}
      {actions.length ? (
        <span className="preset-bar-more" ref={more}>
          <IconButton size="sm" aria-label="Preset actions" aria-haspopup="menu" pressed={menu} onClick={() => setMenu(!menu)}><MenuIcon /></IconButton>
          {menu ? <Menu label="Preset actions" items={actions} onClose={() => setMenu(false)} align="end" anchor={more} /> : null}
        </span>
      ) : null}
      {children}
    </span>
  );
}
