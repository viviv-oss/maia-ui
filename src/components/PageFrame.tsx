// New in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// New in maia-ui, 8 Dec 2026, from ozo's `Page` (src/ui/bits.tsx), shared by ozo and Starfield.
// PageFrame: a page's frame. A title (the page's one h1), an optional line under it, actions on the right (they drop
// under the title on a narrow window), then the page. 1180 px wide at most, or 2280 px with `wide` (a page built
// around one big thing, like a wall of previews).
import type { ReactNode } from 'react';

export interface PageFrameProps {
  title: string;
  /** One line under the title: what the page is for. */
  line?: ReactNode;
  /** Buttons and links on the right of the title. */
  actions?: ReactNode;
  /** Let the page grow past 1180 px. */
  wide?: boolean;
  className?: string;
  children?: ReactNode;
}

export function PageFrame({ title, line, actions, wide = false, className, children }: PageFrameProps) {
  return (
    <section className={['page-frame', className].filter(Boolean).join(' ')} data-wide={wide || undefined}>
      <header className="page-frame-head">
        <div className="page-frame-title">
          <h1>{title}</h1>
          {line ? <p className="page-frame-line">{line}</p> : null}
        </div>
        {actions ? <div className="page-frame-actions">{actions}</div> : null}
      </header>
      {children}
    </section>
  );
}
