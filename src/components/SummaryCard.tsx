// New in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// New in maia-ui, 8 Dec 2026, from the six copies in Starfield's Command center cards (Promo, Records, Scripts, Sites,
// Timeline, Voice Queue), shared by ozo and Starfield.
// - SummaryCard: one place in a dashboard, summed up. A bold title, one dim line (the words while loading, the error
//   with a hint, or the summary), anything extra under it (dots, a strip), then on the right the badges, an Open link
//   and any actions. The line is a polite live region, so "Reading…" turning into the summary is heard once.
// - StatusDot: a Badge with its dot, toned by toneFor from the status word ("present", "missing", "not checked").
import type { ReactNode } from 'react';
import { GlassCard } from './Glass';
import { LinkButton } from './Buttons';
import { Badge, type Tone } from './Forms';
import { toneFor } from '../tone';

export type SummaryStatus = 'loading' | 'error' | 'ready';

export interface SummaryCardProps {
  title: ReactNode;
  status: SummaryStatus;
  /** The summary, shown when ready. */
  line?: ReactNode;
  /** Shown while loading. Default "Loading…". */
  loadingText?: ReactNode;
  /** Shown on an error. Default "Could not load". */
  errorText?: ReactNode;
  /** Added after the error in brackets: what to check ("is the dev server running with --dev?"). */
  errorHint?: string;
  /** Badges on the right (each shown only when it has something to say). */
  badges?: ReactNode;
  /** Where Open goes; no link without it. */
  href?: string;
  /** The Open link's words. Default "Open". */
  openLabel?: string;
  /** The link opens another site (a new tab). */
  external?: boolean;
  /** Buttons after the link. */
  actions?: ReactNode;
  className?: string;
  /** Extra content under the line (dots, a strip, a result line). */
  children?: ReactNode;
}

/** The card's line for a status. Pure. */
export function summaryLine({ status, line, loadingText = 'Loading…', errorText = 'Could not load', errorHint }: Pick<SummaryCardProps, 'status' | 'line' | 'loadingText' | 'errorText' | 'errorHint'>): ReactNode {
  if (status === 'loading') return loadingText;
  if (status === 'error') return errorHint ? <>{errorText} ({errorHint}).</> : errorText;
  return line ?? null;
}

export function SummaryCard({ title, status, line, loadingText, errorText, errorHint, badges, href, openLabel = 'Open', external, actions, className, children }: SummaryCardProps) {
  const text = summaryLine({ status, line, loadingText, errorText, errorHint });
  return (
    <GlassCard variant="panel" className={['summary-card', className].filter(Boolean).join(' ')}>
      <div className="summary-card-row" data-status={status}>
        <div className="summary-card-text">
          <b className="summary-card-title">{title}</b>
          {text ? <p className="summary-card-line" role="status">{text}</p> : null}
          {children}
        </div>
        {badges || href || actions ? (
          <div className="summary-card-side">
            {badges}
            {href ? <LinkButton href={href} variant="pill" size="sm" external={external}>{openLabel}</LinkButton> : null}
            {actions}
          </div>
        ) : null}
      </div>
    </GlassCard>
  );
}

export interface StatusDotProps {
  /** The status word; also the text unless children are given. */
  state: string;
  /** In place of toneFor(state). */
  tone?: Tone;
  title?: string;
  children?: ReactNode;
}

export function StatusDot({ state, tone, title, children }: StatusDotProps) {
  return <Badge tone={tone ?? toneFor(state)} dot title={title}>{children ?? state}</Badge>;
}
