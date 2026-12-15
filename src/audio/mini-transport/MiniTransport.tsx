// MiniTransport and VolumePopover are new in maia-ui (not in merope), on its PlayButton and Slider @ snapshot/flow-engine
// (df1621e), VolumeIcon and the --glass, --hairline and --focus tokens.
//
// VolumePopover (7 Dec 2026, made for pages that hide their controls): one round volume button that opens a small
// slider on hover (a mouse), on a tap or click (touch, keyboard), and closes on leaving, Escape or a press outside.
// The button itself takes the slider keys while focused (arrows step, Shift+arrows and PageUp/PageDown a tenth,
// Home mutes, End is full), so volume is one key away without opening anything. 44 px on touch.
//
// MiniTransport: a compact pill with play/pause and a VolumePopover, for when a page's own bar is hidden or folded,
// so pause and volume always stay reachable. volume="dial" puts the volume on the bar itself as the hardware Dial
// (Knob look="hardware"): no popover to open, drag, wheel or arrows turn it, double-click puts it back. Fixed in a corner (`corner`) or inline. Extra buttons (a "show the
// controls" button, say) go in as children. Brand-neutral: the app picks colours through the tokens.
import { useEffect, useId, useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { PlayButton } from '../../components/Chrome';
import { keyStep, Slider } from '../../components/Controls';
import { VolumeIcon } from '../../components/Icons';
import { PanelPortal } from '../../components/PanelPortal';
import { Knob } from '../../components/Studio';
import { inside } from '../../inside';

/** "Muted" at zero, else a whole percentage. */
export const volumeWords = (v: number): string => (v <= 0 ? 'Muted' : `${Math.round(Math.min(1, v) * 100)}%`);

/** The volume a key moves to from the volume button (0..1), or null when it isn't a volume key. */
export function volumeKey(key: string, shift: boolean, value: number, step = 0.05): number | null {
  const n = keyStep(key, shift, value, 0, 1, step);
  return n === null ? null : Math.round(n * 1000) / 1000;
}

export type MiniCorner = 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';

export interface VolumePopoverProps {
  /** 0..1. */
  value: number;
  onChange: (v: number) => void;
  /** Step for the arrows and the slider. Default 0.05. */
  step?: number;
  /** Double-click on the slider resets to this. */
  defaultValue?: number;
  /** Where the slider opens: above the button (a bar at the bottom) or below it. Default 'up'. */
  direction?: 'up' | 'down';
  /** Open on hover with a mouse. Default true. */
  hover?: boolean;
  label?: string;
  className?: string;
  /** A Mute switch under the slider (the button shows the slash while muted). Both or neither. */
  muted?: boolean;
  onMute?: (muted: boolean) => void;
  /** Draw the slider panel into document.body beside the button (for a container that clips, like a rail). Default false. */
  portal?: boolean;
}

export function VolumePopover({ value, onChange, step = 0.05, defaultValue = 0.8, direction = 'up', hover = true, label = 'Volume', className, muted = false, onMute, portal = false }: VolumePopoverProps) {
  const panelEl = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const host = useRef<HTMLSpanElement>(null);
  const btn = useRef<HTMLButtonElement>(null);
  const leave = useRef(0);
  const id = useId();
  const words = muted ? 'Muted' : volumeWords(value);
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => { if (host.current && !inside(e, host.current, panelEl.current)) setOpen(false); };
    addEventListener('pointerdown', down, true);
    return () => removeEventListener('pointerdown', down, true);
  }, [open]);
  useEffect(() => () => clearTimeout(leave.current), []);
  const onKey = (e: KeyboardEvent<HTMLButtonElement>) => {
    const n = volumeKey(e.key, e.shiftKey, value, step);
    if (n === null) return;
    e.preventDefault();
    if (n !== value) onChange(n);
  };
  return (
    <span ref={host} className={['volume-pop', `opens-${direction}`, open ? 'is-open' : '', className].filter(Boolean).join(' ')}
      onPointerEnter={hover ? (e) => { if (e.pointerType === 'mouse') { clearTimeout(leave.current); setOpen(true); } } : undefined}
      onPointerLeave={hover ? (e) => { if (e.pointerType === 'mouse') { clearTimeout(leave.current); leave.current = window.setTimeout(() => setOpen(false), 350); } } : undefined}
      onKeyDown={(e) => { if (e.key === 'Escape' && open) { e.stopPropagation(); setOpen(false); btn.current?.focus(); } }}>
      <button ref={btn} type="button" className="volume-pop-button" aria-label={`${label}: ${words}. Arrow keys change it.`} aria-expanded={open} aria-controls={id}
        title={`${label} ${words}`} onClick={() => setOpen(!open)} onKeyDown={onKey}>
        <VolumeIcon size={18} />
        <span className={value <= 0 || muted ? 'volume-pop-mute is-on' : 'volume-pop-mute'} aria-hidden="true" />
      </button>
      {portal
        ? <PanelPortal open={open} anchor={btn} panelRef={panelEl} id={id} label={label} className="volume-pop-panel is-portal" width={200} prefer={direction === 'up' ? 'above' : 'below'}>
        <Slider label={label} value={value} min={0} max={1} step={step} defaultValue={defaultValue} display={words} onChange={onChange} effects={false} />
        {onMute ? <button type="button" className="volume-pop-mute-switch" aria-pressed={muted} onClick={() => onMute(!muted)}>{muted ? 'Unmute' : 'Mute'}</button> : null}
        </PanelPortal>
        : <span id={id} className="volume-pop-panel" role="group" aria-label={label} hidden={!open}>
        <Slider label={label} value={value} min={0} max={1} step={step} defaultValue={defaultValue} display={words} onChange={onChange} effects={false} />
        {onMute ? <button type="button" className="volume-pop-mute-switch" aria-pressed={muted} onClick={() => onMute(!muted)}>{muted ? 'Unmute' : 'Mute'}</button> : null}
      </span>}
    </span>
  );
}

export interface MiniTransportProps {
  playing: boolean;
  onPlay: () => void;
  /** 0..1. */
  volume: number;
  onVolume: (v: number) => void;
  /** Names for the play button while starting (or any custom words). */
  playLabels?: { play: string; stop: string };
  /** Pins the pill in a corner (safe areas kept); omit to place it yourself. */
  corner?: MiniCorner;
  /** Name of the group for screen readers. Default 'Playback'. */
  label?: string;
  step?: number;
  defaultVolume?: number;
  /** The volume as a round button that opens a slider ('popover', default) or as a Dial on the bar ('dial'). */
  volumeControl?: 'popover' | 'dial';
  /** Extra buttons after the volume (keep them small: IconButton). */
  children?: ReactNode;
  className?: string;
}

export function MiniTransport({ playing, onPlay, volume, onVolume, playLabels, corner, label = 'Playback', step, defaultVolume, volumeControl = 'popover', children, className }: MiniTransportProps) {
  const up = !corner || corner.startsWith('bottom');
  return (
    <div role="group" aria-label={label} className={['mini-transport', corner ? `is-fixed at-${corner}` : '', className].filter(Boolean).join(' ')}>
      <PlayButton playing={playing} onClick={onPlay} label={playLabels} />
      {volumeControl === 'dial'
        ? <span className="mini-transport-dial"><Knob look="hardware" layout="beside" size={34} label="Volume" value={volume} min={0} max={1} step={step ?? 0.05} defaultValue={defaultVolume ?? 0.8} display={volumeWords(volume)} onChange={onVolume} effects={false} /></span>
        : <VolumePopover value={volume} onChange={onVolume} step={step} defaultValue={defaultVolume} direction={up ? 'up' : 'down'} portal={!!corner} />}
      {children}
    </div>
  );
}
