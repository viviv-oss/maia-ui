// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// MediaFrame and MonthCalendar. New in maia-ui (6 Dec 2026), built for ozo's command center marketing section:
// MediaFrame previews one still or loop at its own aspect ratio with its size under it; MonthCalendar is a month of
// days with marks (planned posts, say) that you pick a day from. Both sit on the hairline and ink tokens.
import { useId, useRef, useState, type ReactNode } from 'react';
import { IconButton } from '../../components/Buttons';
import { useReducedMotion } from '../../components/Effects';
import { PauseIcon, PlayIcon } from '../../components/Icons';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');
const VIDEO = /\.(mp4|webm|mov|m4v)(\?|#|$)/i;

export interface MediaFrameProps {
  src: string;
  /** What it shows, for screen readers. Required: a still or a loop with no words is not described. */
  alt: string;
  /** image or video; worked out from the address when left out. */
  kind?: 'image' | 'video';
  /** Natural size, for the aspect ratio before it loads (and the caption when there is no label). */
  width?: number | null;
  height?: number | null;
  /** The line under it ("square 1080×1080"). Defaults to the size. */
  label?: ReactNode;
  /** The tallest it may draw, in px (the box keeps its ratio inside). */
  maxHeight?: number;
  /** Makes the frame a button (open it larger, select it). */
  onOpen?: () => void;
  selected?: boolean;
  className?: string;
  /** A still frame of the loop: shown while it loads, and instead of the loop under reduced motion (an image with the
   *  same alt, no video and no controls), so a page full of loops holds still as one picture each. */
  poster?: string;
  /** Overrides the OS and comfort Reduce Motion setting (previews, tests, a page's own still mode). */
  reducedMotion?: boolean;
  /** Fill the parent's width and crop to it (object-fit: cover) instead of fitting inside maxHeight: for a preview that
   *  sits in a card or a banner. Keeps the ratio from width and height when given. */
  fill?: boolean;
}

/** One still or loop at its own ratio. Loops play muted and inline with a Pause button over them (WCAG 2.2.2); with
 *  reduced motion they hold still with controls. */
export function MediaFrame({ src, alt, kind, width, height, label, maxHeight = 260, onOpen, selected = false, className, poster, reducedMotion, fill = false }: MediaFrameProps) {
  const osStill = useReducedMotion();
  const still = reducedMotion ?? osStill;
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  const isVideo = (kind ?? (VIDEO.test(src) ? 'video' : 'image')) === 'video';
  const ratio = width && height ? `${width} / ${height}` : undefined;
  const caption = label ?? (width && height ? `${width}×${height}` : null);
  // Under reduced motion a loop with a poster is just its still: no video, so nothing moves and nothing loads.
  const asStill = isVideo && still && !!poster;
  const media = asStill
    ? <img className="media-frame-media" src={poster} alt={alt} loading="lazy" decoding="async" />
    : isVideo
    ? <video ref={video} className="media-frame-media" src={src} aria-label={alt} muted loop playsInline autoPlay={!still} controls={still} preload="metadata" poster={poster}
        onPlay={() => setPaused(false)} onPause={() => setPaused(true)} />
    : <img className="media-frame-media" src={src} alt={alt} loading="lazy" decoding="async" />;
  const box = <span className="media-frame-box" style={fill ? { aspectRatio: ratio } : { aspectRatio: ratio, maxHeight, maxWidth: ratio ? `calc(${maxHeight}px * ${width} / ${height})` : undefined }}>{media}</span>;
  return (
    <figure className={cx('media-frame', fill && 'is-fill', selected && 'selected', className)}>
      <span className="media-frame-stage">
        {onOpen ? <button type="button" className="media-frame-open" onClick={onOpen} aria-pressed={selected} aria-label={`Open ${alt}`}>{box}</button> : box}
        {isVideo && !still && !asStill ? (
          <IconButton size="sm" className="media-frame-pause" aria-label={paused ? `Play ${alt}` : `Pause ${alt}`}
            onClick={() => { const v = video.current; if (!v) return; if (v.paused) void v.play().catch(() => {}); else v.pause(); }}>
            {paused ? <PlayIcon size={12} /> : <PauseIcon size={12} />}
          </IconButton>
        ) : null}
      </span>
      {caption ? <figcaption className="media-frame-caption">{caption}</figcaption> : null}
    </figure>
  );
}

export interface CalendarMark { count?: number; done?: boolean; tone?: 'neutral' | 'live' | 'warn' | 'good'; title?: string }
export interface MonthCalendarProps {
  /** Names the calendar for screen readers. */
  label: string;
  /** The month shown, YYYY-MM. */
  month: string;
  onMonthChange: (month: string) => void;
  /** Marks by day, YYYY-MM-DD. */
  marks?: Record<string, CalendarMark>;
  selected?: string | null;
  onSelect?: (day: string) => void;
  /** Today, YYYY-MM-DD (passed in so tests and other time zones agree). */
  today?: string;
  /** 1: weeks start on Monday (default); 0: Sunday. */
  weekStart?: 0 | 1;
}

const pad = (n: number) => String(n).padStart(2, '0');
/** The month's grid: whole weeks, null for days outside the month. */
export function monthDays(month: string, weekStart: 0 | 1 = 1): (string | null)[][] {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const first = new Date(Date.UTC(y, m - 1, 1)).getUTCDay();
  const days = new Date(Date.UTC(y, m, 0)).getUTCDate();
  const lead = (first - weekStart + 7) % 7;
  const cells: (string | null)[] = [...Array(lead).fill(null), ...Array.from({ length: days }, (_, i) => `${y}-${pad(m)}-${pad(i + 1)}`)];
  while (cells.length % 7) cells.push(null);
  return Array.from({ length: cells.length / 7 }, (_, i) => cells.slice(i * 7, i * 7 + 7));
}
export function shiftMonth(month: string, by: number): string {
  const [y, m] = month.split('-').map(Number) as [number, number];
  const d = new Date(Date.UTC(y, m - 1 + by, 1));
  return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}`;
}
const MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
const WEEK = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const say = (day: string) => { const [y, m, d] = day.split('-').map(Number) as [number, number, number]; return `${d} ${MONTHS[m - 1]} ${y}`; };

/** A month of days to pick from, each with its marks. Arrow keys are the browser's own (every day is a button). */
export function MonthCalendar({ label, month, onMonthChange, marks = {}, selected = null, onSelect, today, weekStart = 1 }: MonthCalendarProps) {
  const id = useId();
  const [y, m] = month.split('-').map(Number) as [number, number];
  const heads = Array.from({ length: 7 }, (_, i) => WEEK[(i + weekStart) % 7]!);
  return (
    <div className="month-cal" role="group" aria-labelledby={`${id}-t`}>
      <div className="month-cal-head">
        <IconButton size="sm" aria-label="Previous month" onClick={() => onMonthChange(shiftMonth(month, -1))}><span aria-hidden="true">‹</span></IconButton>
        <b id={`${id}-t`} className="month-cal-title" aria-live="polite"><span className="visually-hidden">{label}: </span>{MONTHS[m - 1]} {y}</b>
        <IconButton size="sm" aria-label="Next month" onClick={() => onMonthChange(shiftMonth(month, 1))}><span aria-hidden="true">›</span></IconButton>
      </div>
      <table className="month-cal-grid">
        <thead><tr>{heads.map((h) => <th key={h} scope="col" abbr={h}>{h.slice(0, 2)}</th>)}</tr></thead>
        <tbody>{monthDays(month, weekStart).map((week, wi) => (
          <tr key={wi}>{week.map((day, di) => {
            if (!day) return <td key={di} />;
            const mk = marks[day]; const n = mk?.count ?? (mk ? 1 : 0);
            const words = [say(day), day === today ? 'today' : '', n ? `${n} planned${mk?.done ? ', done' : ''}` : '', mk?.title ?? ''].filter(Boolean).join(', ');
            return (
              <td key={di}>
                <button type="button" className={cx('month-cal-day', day === today && 'today', day === selected && 'on', n > 0 && 'marked', mk?.done && 'done', mk?.tone && `tone-${mk.tone}`)} aria-pressed={day === selected} aria-label={words} title={mk?.title} onClick={() => onSelect?.(day)}>
                  <span className="month-cal-num">{Number(day.slice(8))}</span>
                  {n > 0 ? <span className="month-cal-dots" aria-hidden="true">{Array.from({ length: Math.min(n, 3) }, (_, i) => <i key={i} />)}</span> : null}
                </button>
              </td>
            );
          })}</tr>
        ))}</tbody>
      </table>
    </div>
  );
}
