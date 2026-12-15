// PlayOrb: a large round play/pause button with a level ring, a status line and an idle hint. New in maia-ui, in the
// style of merope's PlayButton @ snapshot/flow-engine (df1621e). Brand-neutral: colours come from --orb-* custom
// properties (defaults are the theme accent); an app draws its own look into the skin slot (children), behind the icon.
//
// Audio only ever starts from the press: the orb calls onToggle and nothing else. While `playing`, it reads
// `getLevel()` about 20 times a second (only while on screen and the tab is visible) and writes it as --orb-level on
// the root and as the ring's arc, without re-rendering React. The hint shows after `hintDelay` ms with no press and is
// gone for good once pressed. The slow pulse (`pulse`) stops under Reduce Motion, Calm visuals and Performance mode
// (play-orb.css), leaving a still glow; it never flashes (one soft swell every few seconds, well under 3 per second).
import { useEffect, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { PauseIcon, PlayIcon } from '../../components/Icons';

export interface PlayOrbProps {
  playing: boolean;
  /** Starting: shows a quiet spinner arc and keeps the button pressable (a second press cancels). */
  busy?: boolean;
  onToggle: () => void;
  /** The accessible names while stopped and while playing. */
  label?: { play: string; pause: string };
  /** Diameter in px (never under 44). */
  size?: number;
  /** 0..1, read while playing; drives the level ring and --orb-level. */
  getLevel?: () => number;
  /** A line under the orb (what is playing), announced politely. */
  status?: ReactNode;
  /** Shown after `hintDelay` ms without a press; gone once pressed. */
  hint?: ReactNode;
  hintDelay?: number;
  /** A slow swell every few seconds while stopped (off under the comfort settings). */
  pulse?: boolean;
  /** The app's own look, drawn behind the icon (aria-hidden). */
  children?: ReactNode;
  className?: string;
  style?: CSSProperties;
  id?: string;
}

const RING_R = 47;
const RING_LEN = 2 * Math.PI * RING_R;

/** The ring's dash offset for a level (0 is empty, 1 is a full circle). */
export const orbRingOffset = (level: number) => RING_LEN * (1 - Math.max(0, Math.min(1, Number.isFinite(level) ? level : 0)));

export function PlayOrb({
  playing, busy = false, onToggle, label = { play: 'Play', pause: 'Pause' }, size = 120, getLevel, status, hint,
  hintDelay = 4000, pulse = true, children, className, style, id,
}: PlayOrbProps) {
  const root = useRef<HTMLDivElement>(null);
  const arc = useRef<SVGCircleElement>(null);
  const [pressed, setPressed] = useState(false);
  const [hintOn, setHintOn] = useState(false);
  const getter = useRef(getLevel);
  getter.current = getLevel;

  // The idle hint: after a few seconds with no press, once.
  useEffect(() => {
    if (!hint || pressed || playing) { setHintOn(false); return; }
    const t = setTimeout(() => setHintOn(true), hintDelay);
    return () => clearTimeout(t);
  }, [hint, pressed, playing, hintDelay]);

  // The level, ~20 fps, only while playing, on screen and the tab visible. Written straight to the DOM.
  useEffect(() => {
    const el = root.current, ring = arc.current;
    if (!el || !ring) return;
    const write = (v: number) => {
      el.style.setProperty('--orb-level', v.toFixed(3));
      ring.style.strokeDashoffset = String(orbRingOffset(v));
    };
    if (!playing || !getter.current) { write(0); return; }
    let visible = true, id = 0;
    const io = typeof IntersectionObserver === 'function' ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }) : null;
    io?.observe(el);
    const tick = () => {
      if (visible && !document.hidden) { try { write(getter.current?.() ?? 0); } catch { write(0); } }
      id = window.setTimeout(tick, 50);
    };
    tick();
    return () => { clearTimeout(id); io?.disconnect(); write(0); };
  }, [playing]);

  const px = Math.max(44, size);
  const cls = ['play-orb', playing && 'is-playing', busy && 'is-busy', pulse && !playing && !busy && 'is-pulsing', !pressed && !playing && 'is-idle', className].filter(Boolean).join(' ');
  return (
    <div ref={root} id={id} className={cls} style={{ ...style, ['--orb-size' as string]: `${px}px` }}>
      <button type="button" className="play-orb-button" aria-label={playing ? label.pause : label.play}
        onClick={() => { setPressed(true); setHintOn(false); onToggle(); }}>
        <span className="play-orb-skin" aria-hidden="true">{children}</span>
        <svg className="play-orb-ring" viewBox="0 0 100 100" aria-hidden="true" focusable="false">
          <circle className="play-orb-track" cx="50" cy="50" r={RING_R} />
          <circle ref={arc} className="play-orb-level" cx="50" cy="50" r={RING_R} strokeDasharray={RING_LEN} strokeDashoffset={RING_LEN} />
        </svg>
        <span className="play-orb-icon" aria-hidden="true">
          {playing ? <PauseIcon size={Math.round(px * 0.26)} /> : <PlayIcon size={Math.round(px * 0.26)} />}
        </span>
      </button>
      <p className="play-orb-status" aria-live="polite">{status}</p>
      {hint ? <p className={hintOn ? 'play-orb-hint is-shown' : 'play-orb-hint'} aria-hidden={!hintOn}>{hint}</p> : null}
    </div>
  );
}
