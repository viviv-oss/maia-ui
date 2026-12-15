// Caption is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// Caption (new in maia-ui, 15 Dec 2026): a subtitle over a picture, the line a scene or a demo tells. Picked in a design
// pass of three looks ("Holo edge, word by word"): soft glass with a thin spectrum edge on top, numbers with units set in
// small mono chips, and the words drifting in one after another. The reveal is decoration only: the whole line is in the
// page from the start, a screen reader hears it once, and with reduced motion or Calm it appears whole at once.
// Two options people keep (CaptionOptions, saved per machine like the comfort settings): larger text and a solid backing.
import { useEffect, useState, useSyncExternalStore, type CSSProperties } from 'react';
import { comfortCalm, comfortMotionReduced, subscribeComfort } from '../theme/comfort';
import { Toggle } from './Controls';

/** Units a caption sets apart, and how a screen reader should say them. */
export const CAPTION_UNITS: Record<string, string> = {
  KB: 'kilobytes', MB: 'megabytes', ms: 'milliseconds', fps: 'frames a second', Hz: 'hertz', kHz: 'kilohertz', dB: 'decibels', dBFS: 'decibels full scale', '%': 'percent',
};
const NUM = /(\d+(?:[.,]\d+)?)\s?(dBFS|kHz|KB|MB|ms|fps|Hz|dB|%)/g;

export type CaptionPart = { kind: 'word' | 'space'; text: string } | { kind: 'num'; text: string; value: string; unit: string; spoken: string };

/** The line cut into words, spaces and numbers-with-units, in order; joining every part's text gives the line back. */
export function captionParts(text: string): CaptionPart[] {
  const out: CaptionPart[] = [];
  const plain = (s: string) => { for (const w of s.split(/(\s+)/)) if (w) out.push({ kind: /^\s+$/.test(w) ? 'space' : 'word', text: w }); };
  let at = 0;
  for (const m of text.matchAll(NUM)) {
    plain(text.slice(at, m.index));
    out.push({ kind: 'num', text: m[0], value: m[1]!, unit: m[2]!, spoken: `${m[1]} ${CAPTION_UNITS[m[2]!] ?? m[2]}` });
    at = m.index! + m[0].length;
  }
  plain(text.slice(at));
  return out;
}

/** The line as a screen reader should hear it: "21.2 KB" becomes "21.2 kilobytes". */
export const captionSpoken = (text: string) => captionParts(text).map((p) => (p.kind === 'num' ? p.spoken : p.text)).join('');

/** About how long the line needs on screen to be read (a slow reader, 3 words a second, and a second to notice it), in ms.
 *  A host should not move on before this; Pause should hold it. */
export const captionReadMs = (text: string) => 1000 + Math.ceil(text.trim().split(/\s+/).filter(Boolean).length / 3 * 1000);

/** The backings, as the stylesheet draws them (caption.css): the default glass and the solid option. Text stays readable
 *  over any picture because the backing, not the picture, is what it sits on (tests/caption.test.tsx checks the ratios). */
export const CAPTION_BACKING = { glass: 'rgba(9, 9, 11, 0.9)', solid: 'rgb(9, 9, 11)' } as const;

/* Options, kept per machine ------------------------------------------------ */

export interface CaptionPrefs { larger: boolean; solid: boolean }
export const CAPTION_KEY = 'maia:captions';
const parsePrefs = (raw: string | null): CaptionPrefs => {
  try { const p = JSON.parse(raw ?? '{}') as Partial<CaptionPrefs>; return { larger: p.larger === true, solid: p.solid === true }; } catch { return { larger: false, solid: false }; }
};
interface PrefStorage { getItem(k: string): string | null; setItem(k: string, v: string): void }
/** A store for the caption options: get, set, subscribe; saved to storage; other tabs follow. */
export function createCaptionStore(storage: PrefStorage | null, key = CAPTION_KEY) {
  let prefs = parsePrefs(storage?.getItem(key) ?? null);
  const subs = new Set<() => void>();
  return {
    get: () => prefs,
    set(next: Partial<CaptionPrefs>) {
      prefs = { ...prefs, ...next };
      try { storage?.setItem(key, JSON.stringify(prefs)); } catch { /* private mode: keep in memory */ }
      subs.forEach((f) => f());
    },
    reload() { prefs = parsePrefs(storage?.getItem(key) ?? null); subs.forEach((f) => f()); },
    subscribe(f: () => void) { subs.add(f); return () => { subs.delete(f); }; },
  };
}
const safeStorage = (): PrefStorage | null => { try { return typeof localStorage === 'undefined' ? null : localStorage; } catch { return null; } };
/** The page's caption options, saved under maia:captions. */
export const captionPrefs = createCaptionStore(safeStorage());
if (typeof window !== 'undefined') window.addEventListener('storage', (e) => { if (e.key === CAPTION_KEY) captionPrefs.reload(); });

export function useCaptionPrefs(): CaptionPrefs { return useSyncExternalStore(captionPrefs.subscribe, captionPrefs.get, captionPrefs.get); }

/** The two caption options, as maia-ui toggles: put them in a page's settings, next to the comfort settings. */
export function CaptionOptions() {
  const p = useCaptionPrefs();
  return (
    <div className="caption-options" role="group" aria-label="Captions">
      <Toggle label="Larger captions" description="Captions in bigger text." checked={p.larger} onChange={(larger) => captionPrefs.set({ larger })} />
      <Toggle label="Solid caption backing" description="An opaque panel behind captions instead of glass." checked={p.solid} onChange={(solid) => captionPrefs.set({ solid })} />
    </div>
  );
}

/* The caption ------------------------------------------------------------- */

export interface CaptionProps {
  /** The line. Numbers with a unit ("21.2 KB", "16 ms") are set apart and read out in words. */
  text: string;
  /** How far it is shown, 0..1 (a host fading it in and out). Default 1. */
  shown?: number;
  /** 'words' (default): the words drift in one after another. 'whole': it appears at once. Reduced motion and Calm
   *  always give 'whole'. */
  reveal?: 'words' | 'whole';
  /** Override the kept options (CaptionOptions) for this caption. */
  larger?: boolean;
  solid?: boolean;
  className?: string;
  style?: CSSProperties;
}

const quiet = () => { try { return comfortMotionReduced() || comfortCalm(); } catch { return false; } };

export function Caption({ text, shown = 1, reveal = 'words', larger, solid, className, style }: CaptionProps) {
  const prefs = useCaptionPrefs();
  const [still, setStill] = useState(false); // read after mount, so a server render and the first client render agree
  useEffect(() => { setStill(quiet()); return subscribeComfort(() => setStill(quiet())); }, []);
  const whole = reveal === 'whole' || still;
  const big = larger ?? prefs.larger, opaque = solid ?? prefs.solid;
  let i = 0;
  return (
    <p
      className={['caption', className].filter(Boolean).join(' ')}
      data-reveal={whole ? 'whole' : 'words'} data-size={big ? 'larger' : 'normal'} data-backing={opaque ? 'solid' : 'glass'}
      role="status" aria-live="polite" aria-atomic="true"
      style={{ ...style, opacity: shown < 1 ? Math.max(0, shown) : undefined }}
    >
      <span className="caption-sr">{captionSpoken(text)}</span>
      <span className="caption-line" key={text} aria-hidden="true">
        {captionParts(text).map((p, k) => p.kind === 'space' ? p.text
          : <span key={k} className={p.kind === 'num' ? 'caption-w caption-num' : 'caption-w'} style={whole ? undefined : ({ '--i': i++ } as CSSProperties)}>{p.text}</span>)}
      </span>
    </p>
  );
}
