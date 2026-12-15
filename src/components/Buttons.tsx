// maia-ui buttons. Source: merope src/styles/base.css (.icon-button, .outline-pill, .hero-cta, .preset-pill) and
// prefs.css (.text-button, .text-link), markup from src/prefs/PrefsPanel.tsx @ snapshot/flow-engine (df1621e).

import { useId, type ComponentPropsWithRef, type ReactNode } from 'react';
import { ArrowUpRightIcon } from './Icons';

/** One height, padding and type scale for every button (scale.css): sm 26 px, md the control height, lg 40 px. */
export type ButtonSize = 'sm' | 'md' | 'lg';
/** Native button props (ref included: React 19 passes it through) plus the scale. */
type ButtonProps = Omit<ComponentPropsWithRef<'button'>, 'className'> & { className?: string; size?: ButtonSize };
const sized = (size: ButtonSize = 'md') => `btn-${size}`;

function cx(...parts: (string | false | undefined)[]): string {
  return parts.filter(Boolean).join(' ');
}

/** Round glass button for a single icon, square to the button scale. Always give it an aria-label. `pressed` makes it
 *  a toggle (a favourite star, say). */
export function IconButton({ className, size, pressed, children, ...rest }: ButtonProps & { 'aria-label': string; pressed?: boolean }) {
  return (
    <button type="button" className={cx('icon-button', sized(size), className)} aria-pressed={pressed} {...rest}>
      {children}
    </button>
  );
}

/** A button with a one-word caption under it, so an icon's job is plain without a tooltip ("Lighter", "Calmer",
 *  "Lock"). The word is decoration (aria-hidden): the button keeps its own aria-label, which should say the same and
 *  more. Put several side by side in a row and give them one size, and they line up as one set. */
export function Captioned({ word, className, children }: { word: string; className?: string; children: ReactNode }) {
  return (
    <span className={cx('captioned', className)}>
      {children}
      <small className="captioned-word" aria-hidden="true">{word}</small>
    </span>
  );
}

/** The quiet hairline pill: Merope's default secondary action. `pressed` makes it a toggle (aria-pressed, lit edge);
 *  `danger` tints it for a destructive action. */
export function PillButton({ className, wide = false, size, pressed, danger = false, children, ...rest }: ButtonProps & { wide?: boolean; pressed?: boolean; danger?: boolean }) {
  return (
    <button type="button" className={cx('outline-pill', sized(size), wide && 'wide', danger && 'danger', className)} aria-pressed={pressed} {...rest}>
      {children}
    </button>
  );
}

/** The one solid, light call to action on a screen. */
export function PrimaryButton({ className, size, danger = false, children, ...rest }: ButtonProps & { danger?: boolean }) {
  return (
    <button type="button" className={cx('hero-cta', sized(size), danger && 'danger', className)} {...rest}>
      {children}
    </button>
  );
}

/** Underlined text action, for low-stakes things like "Reset preferences". */
export function TextButton({ className, size, children, ...rest }: ButtonProps) {
  return (
    <button type="button" className={cx('text-button', sized(size), className)} {...rest}>
      {children}
    </button>
  );
}

export function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <a className="text-link" href={href} target="_blank" rel="noreferrer">
      {children}
      <ArrowUpRightIcon size={12} />
    </a>
  );
}

export interface PresetPillProps {
  index: number;
  name: string;
  color: string;
  onClick?: () => void;
}

/** Topbar pill naming the current preset or mode, with its colour as a glowing dot. */
export function PresetPill({ index, name, color, onClick }: PresetPillProps) {
  return (
    <button type="button" className="preset-pill" onClick={onClick}>
      <span className="preset-dot" style={{ background: color, color }} aria-hidden="true" />
      <span className="preset-index">{String(index).padStart(2, '0')}</span>
      <span className="preset-name">{name}</span>
    </button>
  );
}

export interface LinkButtonProps {
  /** Where it goes. Empty or missing renders the button disabled (never a broken link). */
  href?: string;
  /** primary: the solid call to action; pill: the hairline pill; plain: no chrome (wraps an image, say). */
  variant?: 'primary' | 'pill' | 'plain';
  /** Opens in a new tab, with no opener and no referrer. */
  external?: boolean;
  /** Shown as a tooltip (and read to screen readers) while the button is disabled. */
  disabledReason?: string;
  /** Same scale as the other buttons (not used by plain). */
  size?: ButtonSize;
  className?: string;
  'aria-label'?: string;
  /** A tooltip for the link (an icon-only link keeps its aria-label too). */
  title?: string;
  children: ReactNode;
}

const LINK_LOOK = { primary: 'hero-cta', pill: 'outline-pill', plain: 'link-plain' } as const;

/** A link that looks like a button. Without an href it stays in place, disabled, focusable, with a tooltip saying why.
 *  New in maia-ui; reuses merope's .hero-cta and .outline-pill. */
export function LinkButton({ href, variant = 'primary', external = false, disabledReason, size, className, children, ...rest }: LinkButtonProps) {
  const tipId = useId();
  const scale = variant === 'plain' ? undefined : sized(size);
  const look = cx('link-button', LINK_LOOK[variant], scale, className);
  if (!href) {
    return (
      <span className={cx(look, 'is-disabled')} role="link" aria-disabled="true" tabIndex={0}
        aria-label={rest['aria-label']} aria-describedby={disabledReason ? tipId : undefined}>
        {children}
        {disabledReason && <span role="tooltip" id={tipId} className="link-tip">{disabledReason}</span>}
      </span>
    );
  }
  return (
    <a className={look} href={href} aria-label={rest['aria-label']} title={rest.title} {...(external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>
      {children}
    </a>
  );
}
