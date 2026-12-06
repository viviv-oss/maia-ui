// maia-ui component built here (not in Merope), in Merope's style (the hairline, mono and --live tokens of merope
// src/styles/base.css @ snapshot/flow-engine (df1621e)). ShareLink: a link to open on another device (a phone on the
// same tailnet), with Copy and a QR code to scan; pairs with maia-ui/tailnet on the server, which gives the link.
import { useId, useState } from 'react';
import { qrSvg } from '../qr.js';
import { CopyButton } from './Extras';
import { QrIcon } from './Icons';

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
}

/** The link as text (selectable, opens in a new tab), a Copy button, and a QR toggle; the QR is dark on light so a
 *  phone camera reads it on a dark page. */
export function ShareLink({ url, label, defaultOpen = false, qrSize = 168, compact = false }: ShareLinkProps) {
  const [open, setOpen] = useState(defaultOpen);
  const id = useId();
  const name = label ? `${label} link` : 'link';
  let svg = '';
  try { svg = qrSvg(url, { size: qrSize, title: `QR code for the ${name}` }); } catch { svg = ''; }
  return (
    <div className={compact ? 'share-link compact' : 'share-link'}>
      <div className="share-link-row">
        <a className="share-link-url" href={url} target="_blank" rel="noreferrer">{url}</a>
        <CopyButton text={url} ariaLabel={`Copy the ${name}`} />
        {svg && (
          <button type="button" className="outline-pill share-link-qr-toggle" aria-expanded={open} aria-controls={id}
            aria-label={open ? `Hide the QR code for the ${name}` : `Show a QR code for the ${name}`} onClick={() => setOpen(!open)}>
            <QrIcon size={13} />QR
          </button>
        )}
      </div>
      {svg && open && <div id={id} className="share-link-qr" dangerouslySetInnerHTML={{ __html: svg }} />}
    </div>
  );
}
