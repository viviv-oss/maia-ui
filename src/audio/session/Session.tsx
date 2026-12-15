// Clip launching (new in maia-ui, not in merope; in the style of merope's tracker and scope @ snapshot/flow-engine):
// ClipSlot (one launchable cell), SessionGrid (tracks across, scenes down: launch a clip, a scene, stop a track or
// everything) and TrackHeader (a track's name, colour, mute, solo, arm and level). Brand-neutral: colours come from
// --track-N or the app; state comes in as props, the grid never keeps time itself.
import { useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { useReducedMotion } from '../../components/Effects';

/** What a slot is doing. `stopping` = playing until the next launch boundary, then silent. */
export type SlotState = 'empty' | 'stopped' | 'queued' | 'playing' | 'stopping' | 'recording';

export interface SessionTrack {
  id: string;
  label: string;
  /** Any CSS colour; default var(--track-N). */
  color?: string;
  /** Something is playing on this track (the empty slots offer Stop). */
  playing?: boolean;
  muted?: boolean;
}
export interface SessionScene { id: string; label: string; color?: string; state?: 'playing' | 'queued' | null }
export interface SessionCell {
  label: string;
  color?: string;
  state: SlotState;
  /** 0..1 through the clip while it plays (a thin bar, still under Reduce Motion: it only moves when you re-render). */
  progress?: number;
  /** Bars or beats, shown small, e.g. "4 bars". */
  detail?: string;
}

const WORDS: Record<SlotState, string> = {
  empty: 'empty', stopped: 'stopped', queued: 'starts on the next launch', playing: 'playing',
  stopping: 'stops on the next launch', recording: 'recording',
};
/** The words a screen reader hears for a slot's state. Exported for tests. */
export const slotWords = (s: SlotState): string => WORDS[s];

export interface ClipSlotProps {
  /** Null = an empty slot. */
  cell: SessionCell | null;
  /** The track's name, for the accessible name of an empty slot. */
  track: string;
  /** The scene's name. */
  scene: string;
  /** The track has something playing: an empty slot's press stops it. */
  trackPlaying?: boolean;
  selected?: boolean;
  tabIndex?: number;
  onLaunch?: () => void;
  onStop?: () => void;
  onSelect?: () => void;
  onKeyDown?: (e: KeyboardEvent<HTMLButtonElement>) => void;
  onFocus?: () => void;
  dataPos?: string;
}

/** The accessible name of a slot. Exported for tests. */
export function slotName(cell: SessionCell | null, track: string, scene: string, trackPlaying = false): string {
  if (!cell) return trackPlaying ? `${track}, ${scene}: empty, press to stop ${track}` : `${track}, ${scene}: empty`;
  return `${cell.label} on ${track}, ${scene}: ${slotWords(cell.state)}${cell.detail ? `, ${cell.detail}` : ''}`;
}

/** One launchable cell: a clip's name and colour, a play or stop glyph, a progress bar while it plays, a slow
 *  breathing ring while it waits for the launch boundary (a still dashed ring under Reduce Motion). A real button. */
export function ClipSlot({ cell, track, scene, trackPlaying = false, selected, tabIndex = 0, onLaunch, onStop, onSelect, onKeyDown, onFocus, dataPos }: ClipSlotProps) {
  const reduce = useReducedMotion();
  const state: SlotState = cell?.state ?? 'empty';
  const press = () => { onSelect?.(); if (cell) onLaunch?.(); else if (trackPlaying) onStop?.(); };
  return (
    <button type="button" className="clip-slot" data-state={state} data-selected={selected || undefined} data-still={reduce || undefined}
      data-pos={dataPos} tabIndex={tabIndex} aria-label={slotName(cell, track, scene, trackPlaying)}
      aria-pressed={cell ? state === 'playing' || state === 'recording' || state === 'stopping' : undefined}
      style={cell?.color ? ({ '--slot': cell.color } as CSSProperties) : undefined}
      onClick={press} onKeyDown={onKeyDown} onFocus={onFocus}>
      <span className="cs-glyph" aria-hidden="true">{cell ? (state === 'recording' ? '●' : '▶') : trackPlaying ? '■' : ''}</span>
      {cell ? <span className="cs-name">{cell.label}</span> : null}
      {cell?.detail ? <span className="cs-detail">{cell.detail}</span> : null}
      {cell && (state === 'playing' || state === 'stopping' || state === 'recording') ? (
        <span className="cs-progress" aria-hidden="true" style={{ transform: `scaleX(${Math.max(0, Math.min(1, cell.progress ?? 0))})` }} />
      ) : null}
    </button>
  );
}

export interface SessionGridProps {
  label: string;
  tracks: readonly SessionTrack[];
  scenes: readonly SessionScene[];
  /** The cell at track t, scene s; null for an empty slot. */
  cell: (t: number, s: number) => SessionCell | null;
  onLaunch?: (t: number, s: number) => void;
  onStop?: (t: number) => void;
  onLaunchScene?: (s: number) => void;
  onStopAll?: () => void;
  selected?: { t: number; s: number } | null;
  onSelect?: (t: number, s: number) => void;
  /** A header per track (a TrackHeader); default: the track's name. */
  head?: (track: SessionTrack, t: number) => ReactNode;
  /** Column width in px. Default 132. */
  colWidth?: number;
  /** Row height in px. Default 44 (never under 44: every slot is a touch target). */
  rowHeight?: number;
}

/** Tracks across, scenes down. Scene buttons sit on the left edge, one Stop per track along the foot, Stop all in the
 *  corner. One tab stop for the slots: arrows walk the grid, Enter or Space launches, Backspace or Delete stops the
 *  track, Shift+Enter launches the whole scene, Home/End jump along a row. */
export function SessionGrid({
  label, tracks, scenes, cell, onLaunch, onStop, onLaunchScene, onStopAll, selected = null, onSelect, head,
  colWidth = 132, rowHeight = 44,
}: SessionGridProps) {
  const root = useRef<HTMLDivElement>(null);
  const [focus, setFocus] = useState<{ t: number; s: number }>(() => selected ?? { t: 0, s: 0 });
  const at = { t: Math.min(focus.t, Math.max(0, tracks.length - 1)), s: Math.min(focus.s, Math.max(0, scenes.length - 1)) };
  const move = (t: number, s: number) => {
    const nt = Math.max(0, Math.min(tracks.length - 1, t)), ns = Math.max(0, Math.min(scenes.length - 1, s));
    setFocus({ t: nt, s: ns });
    root.current?.querySelector<HTMLElement>(`[data-pos="${nt}:${ns}"]`)?.focus();
  };
  const key = (e: KeyboardEvent<HTMLButtonElement>, t: number, s: number) => {
    const k = e.key;
    if (k === 'ArrowRight') { e.preventDefault(); move(t + 1, s); }
    else if (k === 'ArrowLeft') { e.preventDefault(); move(t - 1, s); }
    else if (k === 'ArrowDown') { e.preventDefault(); move(t, s + 1); }
    else if (k === 'ArrowUp') { e.preventDefault(); move(t, s - 1); }
    else if (k === 'Home') { e.preventDefault(); move(0, s); }
    else if (k === 'End') { e.preventDefault(); move(tracks.length - 1, s); }
    else if (k === 'Backspace' || k === 'Delete') { e.preventDefault(); onStop?.(t); }
    else if (k === 'Enter' && e.shiftKey) { e.preventDefault(); onLaunchScene?.(s); }
  };
  const style = { '--sg-col': `${colWidth}px`, '--sg-row': `${Math.max(44, rowHeight)}px`, '--sg-cols': tracks.length } as CSSProperties;
  return (
    <div ref={root} className="session-grid" role="grid" aria-label={label} aria-rowcount={scenes.length + 2} aria-colcount={tracks.length + 1} style={style}>
      <div className="sg-row sg-head" role="row">
        <span className="sg-corner" role="columnheader">Scenes</span>
        {tracks.map((tr, t) => (
          <div key={tr.id} className="sg-trackhead" role="columnheader" data-muted={tr.muted || undefined}
            style={{ '--slot': tr.color ?? `var(--track-${t % 12})` } as CSSProperties}>
            {head ? head(tr, t) : <span className="sg-trackname">{tr.label}</span>}
          </div>
        ))}
      </div>
      {scenes.map((sc, s) => (
        <div key={sc.id} className="sg-row" role="row" data-scene={sc.state ?? undefined}>
          <div role="rowheader" className="sg-scenecell">
            <button type="button" className="sg-scene" data-state={sc.state ?? undefined}
              style={sc.color ? ({ '--slot': sc.color } as CSSProperties) : undefined}
              aria-label={`Launch scene ${sc.label}${sc.state === 'playing' ? ', playing' : sc.state === 'queued' ? ', starts on the next launch' : ''}`}
              onClick={() => onLaunchScene?.(s)}>
              <span className="cs-glyph" aria-hidden="true">▶</span><span className="cs-name">{sc.label}</span>
            </button>
          </div>
          {tracks.map((tr, t) => (
            <div key={tr.id} role="gridcell" className="sg-cell" data-muted={tr.muted || undefined}
              style={{ '--slot': tr.color ?? `var(--track-${t % 12})` } as CSSProperties}>
              <ClipSlot cell={cell(t, s)} track={tr.label} scene={sc.label} trackPlaying={!!tr.playing}
                selected={!!selected && selected.t === t && selected.s === s} tabIndex={at.t === t && at.s === s ? 0 : -1}
                dataPos={`${t}:${s}`} onLaunch={() => onLaunch?.(t, s)} onStop={() => onStop?.(t)} onSelect={() => onSelect?.(t, s)}
                onKeyDown={(e) => key(e, t, s)} onFocus={() => setFocus({ t, s })} />
            </div>
          ))}
        </div>
      ))}
      <div className="sg-row sg-foot" role="row">
        <div role="rowheader" className="sg-scenecell">
          <button type="button" className="sg-stopall" onClick={() => onStopAll?.()} aria-label="Stop every track">■ Stop all</button>
        </div>
        {tracks.map((tr, t) => (
          <div key={tr.id} role="gridcell" className="sg-cell">
            <button type="button" className="sg-stop" data-on={tr.playing || undefined} onClick={() => onStop?.(t)} aria-label={`Stop ${tr.label}`}>■</button>
          </div>
        ))}
      </div>
    </div>
  );
}

export interface TrackHeaderProps {
  label: string;
  /** A second line: the instrument, the input. */
  detail?: string;
  /** A small glyph before the name (the track's instrument), e.g. a GlyphMark. Decorative: the name says it. */
  icon?: ReactNode;
  color?: string;
  muted?: boolean;
  soloed?: boolean;
  armed?: boolean;
  /** 0..1, drawn as a thin bar. */
  level?: number;
  onMute?: (on: boolean) => void;
  onSolo?: (on: boolean) => void;
  onArm?: (on: boolean) => void;
  /** Click on the name (open the track's instrument, select it). */
  onOpen?: () => void;
  /** Lay the buttons out beside the name (a lane header) instead of under it. */
  inline?: boolean;
}

/** A track's header: a colour edge, its name (a button when onOpen), mute, solo and record-arm as toggle buttons
 *  (only the ones with a handler), and a level bar. */
export function TrackHeader({ label, detail, icon, color, muted, soloed, armed, level, onMute, onSolo, onArm, onOpen, inline }: TrackHeaderProps) {
  const lv = level === undefined ? null : Math.max(0, Math.min(1, level));
  return (
    <div className="track-header" data-inline={inline || undefined} data-muted={muted || undefined}
      style={color ? ({ '--slot': color } as CSSProperties) : undefined}>
      <div className="th-name" data-icon={icon ? '' : undefined}>
        {icon ? <span className="th-icon" aria-hidden="true">{icon}</span> : null}
        {onOpen ? <button type="button" className="th-open" onClick={onOpen}>{label}</button> : <span className="th-label">{label}</span>}
        {detail ? <small className="th-detail">{detail}</small> : null}
      </div>
      <div className="th-buttons">
        {onMute ? <button type="button" className="th-btn" data-kind="mute" aria-pressed={!!muted} aria-label={`Mute ${label}`} title="Mute" onClick={() => onMute(!muted)}>M</button> : null}
        {onSolo ? <button type="button" className="th-btn" data-kind="solo" aria-pressed={!!soloed} aria-label={`Solo ${label}`} title="Solo" onClick={() => onSolo(!soloed)}>S</button> : null}
        {onArm ? <button type="button" className="th-btn" data-kind="arm" aria-pressed={!!armed} aria-label={`Arm ${label} to record`} title="Arm" onClick={() => onArm(!armed)}>●</button> : null}
      </div>
      {lv !== null ? <span className="th-level" aria-hidden="true"><span style={{ transform: `scaleX(${lv})` }} /></span> : null}
    </div>
  );
}

/** Ruler marks for ClipLanes in beats: one per bar, thinned out as you zoom out so labels never crowd. Pure. */
export function rulerMarks(length: number, unitWidth: number, perBar = 4): { at: number; label: string }[] {
  const barPx = unitWidth * perBar;
  const every = barPx >= 48 ? 1 : barPx >= 24 ? 2 : barPx >= 12 ? 4 : barPx >= 6 ? 8 : 16;
  const out: { at: number; label: string }[] = [];
  for (let b = 0; b * perBar < length; b += every) out.push({ at: b * perBar, label: String(b + 1) });
  return out;
}
