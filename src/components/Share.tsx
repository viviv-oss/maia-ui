// maia-ui component built here (not in Merope), in Merope's style (the hairline, mono and --live tokens of merope
// src/styles/base.css @ snapshot/flow-engine (df1621e)). ShareLink: a link to open on another device (a phone on the
// same tailnet), with Copy and a QR code to scan; pairs with maia-ui/tailnet on the server, which gives the link.
// HoloQr (6 Dec 2026): the holographic code (src/qr.js mountHoloQr) as a React component; docs/qr.md.
import { useEffect, useId, useRef, useState, type CSSProperties, type ReactNode } from 'react';
import { mountHoloQr, qrMatrix } from '../qr.js';
import { CopyButton } from './Extras';
import { QrIcon } from './Icons';

export interface HoloQrProps {
  /** The text or link to encode. */
  value: string;
  /** CSS px (default 168). */
  size?: number;
  /** Accessible name for the code. */
  label?: string;
  /** A centre mark: an image URL (drawn into the code) or a node laid over the cleared centre. The code switches to
   *  error correction H to make room. */
  mark?: ReactNode;
  /** The cleared centre's width as a share of the code (0.12 to 0.3, default 0.22). */
  markSize?: number;
  /** Sheen colours; default: the CSS variables --qr-sheen-1 to --qr-sheen-4, else a neutral pearl. */
  colors?: string[];
  /** The ground; default: --qr-ground, else near black. */
  ground?: string;
  /** One still frame, whatever the motion settings (it is still anyway under Reduce Motion, Calm visuals and Performance mode). */
  still?: boolean;
  className?: string;
  style?: CSSProperties;
}

/** A QR code drawn as a hologram: liquid modules, ringed finder eyes with a lit core, a slow iridescent sheen that
 *  drifts with time and leans with the pointer or the phone's tilt, on a dark ground. Brand-neutral; still under
 *  Reduce Motion. Renders nothing when the text is too long for a code. */
export function HoloQr({ value, size = 168, label = 'QR code', mark, markSize, colors, ground, still, className, style }: HoloQrProps) {
  const ref = useRef<HTMLSpanElement>(null);
  const markSrc = typeof mark === 'string' ? mark : undefined;
  const markNode = mark != null && typeof mark !== 'string' ? mark : null;
  const colorKey = colors?.join(',');
  let fits = true;
  try { qrMatrix(value, { ecl: mark != null ? 'H' : 'M' }); } catch { try { qrMatrix(value); } catch { fits = false; } }
  useEffect(() => {
    const host = ref.current;
    if (!host || !fits) return;
    let h: ReturnType<typeof mountHoloQr> | null = null;
    try { h = mountHoloQr(host, value, { size, label: null, mark: markSrc ?? (markNode ? true : undefined), markSize, colors, ground, still }); } catch { h = null; }
    return () => h?.destroy();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value, size, markSrc, !!markNode, markSize, colorKey, ground, still, fits]);
  if (!fits) return null;
  return (
    <span ref={ref} role="img" aria-label={label} className={className ? `holo-qr ${className}` : 'holo-qr'} style={{ width: size, height: size, ...style }}>
      {markNode ? <span className="holo-qr-mark" aria-hidden="true">{markNode}</span> : null}
    </span>
  );
}

export interface ShareLinkProps {
  /** The link to share, e.g. https://box.tailXXXX.ts.net:5847/. */
  url: string;
  /** What it opens ("ozo dev"); names the copy button and the QR code for screen readers. */
  label?: string;
  /** Show the QR code from the start (a page made for scanning). */
  defaultOpen?: boolean;
  /** QR size in CSS px. */
  qrSize?: number;
  /** A smaller row (cards in a list). */
  compact?: boolean;
  /** A centre mark for the code (the app's logo): an image URL or a node. */
  qrMark?: ReactNode;
}

/** The link as text (selectable, opens in a new tab), a Copy button, and a QR toggle; the code is a HoloQr (lit
 *  modules on a dark ground, which phone cameras read). */
export function ShareLink({ url, label, defaultOpen = false, qrSize = 168, compact = false, qrMark }: ShareLinkProps) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const name = label ? `${label} link` : 'link';
  let fits = true;
  try { qrMatrix(url); } catch { fits = false; }
  return (
    <div className={compact ? 'share-link compact' : 'share-link'}>
      <div className="share-link-row">
        <a className="share-link-url" href={url} target="_blank" rel="noreferrer">{url}</a>
        <CopyButton text={url} ariaLabel={`Copy the ${name}`} />
        {fits && (
          <button type="button" className="outline-pill share-link-qr-toggle" aria-expanded={open} aria-controls={id}
            aria-label={open ? `Hide the QR code for the ${name}` : `Show a QR code for the ${name}`} onClick={() => setOpen(!open)}>
            <QrIcon size={13} />QR
          </button>
        )}
      </div>
      {fits && open && <div id={id} className="share-link-qr"><HoloQr value={url} size={qrSize} label={`QR code for the ${name}`} mark={qrMark} /></div>}
    </div>
  );
}
