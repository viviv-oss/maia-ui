// LinkTile is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// LinkTile (new in maia-ui, 15 Dec 2026, for a link-in-bio page of sites): one whole-card link with a picture on top
// (a still, a glyph, or a short silent loop over its still), a name, one line and the address in text. Loops load only
// when wanted, play on hover or focus (or in view on touch screens, stopping after five seconds), and stay a still under
// reduced motion, Calmer or Save data. The loop is decorative: the tile's words name the link.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { useReducedMotion } from './Effects';

const cx = (...c: (string | false | null | undefined)[]) => c.filter(Boolean).join(' ');

export interface LinkTileProps {
  href: string;
  /** The site or thing's name. */
  title: string;
  /** One plain line on what it is. */
  line?: ReactNode;
  /** The address shown in text (defaults to href without https:// and a trailing slash). */
  shown?: string;
  /** A small note under the line ("PIN while in preview"). */
  note?: ReactNode;
  /** A still for the picture area (also the loop's first frame and its stand-in when it holds still). */
  poster?: string;
  /** A short muted loop (WebM or MP4). Needs a poster. */
  clip?: string;
  /** Drawn in the picture area when there is no poster: a glyph or a mark. */
  glyph?: ReactNode;
  /** Opens in a new tab (adds rel="noopener"). Default true. */
  external?: boolean;
  /** Overrides reduced motion, Calmer and Save data: true holds every loop still. */
  still?: boolean;
  className?: string;
}

/** Whether a tile's loop may play at all: never under reduced motion, a still page or Save data. */
export function linkTileMayPlay({ reduceMotion, still, saveData }: { reduceMotion: boolean; still?: boolean; saveData?: boolean }): boolean {
  return !reduceMotion && !still && !saveData;
}

/** The address as text: no scheme, no trailing slash. */
export function shownAddress(href: string): string {
  return href.replace(/^https?:\/\//, '').replace(/\/$/, '');
}

const saveData = () => typeof navigator !== 'undefined' && Boolean((navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData);
const touch = () => typeof matchMedia === 'function' && matchMedia('(hover: none)').matches;

export function LinkTile({ href, title, line, shown, note, poster, clip, glyph, external = true, still, className }: LinkTileProps) {
  const osStill = useReducedMotion();
  const may = Boolean(clip && poster) && linkTileMayPlay({ reduceMotion: osStill, still, saveData: saveData() });
  const video = useRef<HTMLVideoElement>(null), tile = useRef<HTMLAnchorElement>(null);
  const [wanted, setWanted] = useState(false), [playing, setPlaying] = useState(false);
  const stop = useRef<ReturnType<typeof setTimeout> | null>(null);

  const play = (cap: boolean) => {
    if (!may) return;
    setWanted(true);
    const v = video.current; if (!v) return;
    void v.play().catch(() => {});
    if (stop.current) clearTimeout(stop.current);
    if (cap) stop.current = setTimeout(() => v.pause(), 5000);
  };
  const pause = () => { if (stop.current) clearTimeout(stop.current); video.current?.pause(); };

  // On touch screens a tile plays once it's mostly on screen, for five seconds at most (WCAG 2.2.2).
  useEffect(() => {
    if (!may || !touch() || typeof IntersectionObserver !== 'function' || !tile.current) return;
    const io = new IntersectionObserver(([e]) => { if (e?.isIntersecting) play(true); else pause(); }, { threshold: 0.6 });
    io.observe(tile.current);
    return () => { io.disconnect(); pause(); };
  }, [may]);
  // The loop's source is set once it's wanted, so the first load carries only stills.
  useEffect(() => { if (wanted) void video.current?.play().catch(() => {}); }, [wanted]);

  return (
    <a ref={tile} href={href} className={cx('link-tile', className)} data-playing={playing || undefined}
      {...(external ? { target: '_blank', rel: 'noopener' } : {})}
      onPointerEnter={() => play(false)} onPointerLeave={pause} onFocus={() => play(true)} onBlur={pause}>
      <span className="link-tile-media" aria-hidden="true">
        {poster ? <img src={poster} alt="" loading="lazy" decoding="async" /> : <span className="link-tile-glyph">{glyph}</span>}
        {may ? <video ref={video} src={wanted ? clip : undefined} muted loop playsInline preload="none" tabIndex={-1}
          onPlaying={() => setPlaying(true)} onPause={() => setPlaying(false)} /> : null}
      </span>
      <span className="link-tile-text">
        <span className="link-tile-title">{title}</span>
        {line ? <span className="link-tile-line">{line}</span> : null}
        {note ? <span className="link-tile-note">{note}</span> : null}
        <span className="link-tile-url">{shown ?? shownAddress(href)}</span>
      </span>
    </a>
  );
}
