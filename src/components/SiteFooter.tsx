// SiteFooter is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// SiteFooter (new in maia-ui): the small line at the very bottom of every page. The site's small mark, a © line, a few
// quiet text links (credits, source) and at most one support link, all in the page's own font at the same small size.
// One shape for every viviv site, so each one doesn't invent its own. Quiet on purpose, the way open-source projects do
// it: a plain "Sponsor" or "Support" text link, never a button, badge or popup. The site passes its own mark, links and
// support address; this never makes one up.
import type { ComponentType, ReactNode } from 'react';

export interface SiteFooterLink { href: string; label: string }
export interface SiteFooterProps {
  /** The site's small mark (logo), about 20–30 px tall. Decorative here; the © line names the maker. */
  mark?: ReactNode;
  /** Who the © line names, e.g. "viviv". */
  owner: string;
  /** The © year, or a range like "2025–2026". */
  year: string | number;
  /** A short line after the ©, e.g. "In development". Optional. */
  note?: ReactNode;
  /** Quiet text links: credits, source, licence. In order. */
  links?: SiteFooterLink[];
  /** The one support link: a real page the site owns (Buy Me a Coffee, GitHub Sponsors, Ko-fi). Leave it out when
   *  there is none; never point it at a page that doesn't exist yet. Opens in a new tab. */
  support?: SiteFooterLink;
  /** The site's own link component (client-side routing). Used for the plain links; the support link is a plain <a>. */
  linkAs?: ComponentType<{ href: string; children: ReactNode; className?: string }>;
  /** More, after the links: a site's own extras (a direction switcher in a preview). */
  children?: ReactNode;
}

/** Does a link leave the site? (Absolute http(s) addresses do; paths don't.) */
export const isExternal = (href: string) => /^https?:\/\//i.test(href);

export function SiteFooter({ mark, owner, year, note, links = [], support, linkAs: L, children }: SiteFooterProps) {
  const link = (l: SiteFooterLink) => (isExternal(l.href) || !L
    ? <a className="site-footer-link" href={l.href} {...(isExternal(l.href) ? { rel: 'noopener' } : {})}>{l.label}</a>
    : <L className="site-footer-link" href={l.href}>{l.label}</L>);
  return (
    <footer className="site-footer">
      <p className="site-footer-line">
        {mark ? <span className="site-footer-mark" aria-hidden="true">{mark}</span> : null}
        <span>© {year} {owner}</span>
        {note ? <><span className="site-footer-dot" aria-hidden="true">·</span><span>{note}</span></> : null}
      </p>
      {links.length || support ? (
        <nav className="site-footer-links" aria-label="Footer">
          <ul>
            {links.map((l) => <li key={l.href}>{link(l)}</li>)}
            {support ? <li><a className="site-footer-link site-footer-support" href={support.href} target="_blank" rel="noopener">{support.label}</a></li> : null}
          </ul>
        </nav>
      ) : null}
      {children}
    </footer>
  );
}
