// maia-ui glass surfaces. Source: merope src/styles/prefs.css (.prefs-panel -> .glass-sheet) and player.css
// (.player-card -> .glass-card, .section-heading), markup from src/prefs/PrefsPanel.tsx @ snapshot/flow-engine (df1621e).

import type { CSSProperties, ReactNode } from 'react';
import { CloseIcon } from './Icons';
import { IconButton } from './Buttons';

/** Merope's glass card. `bar` (default) is the player's compact row; `panel` is a padded block for a section of
 *  controls (padding --card-pad, rows spaced by the form tokens). */
export function GlassCard({ children, style, variant = 'bar', className }: { children: ReactNode; style?: CSSProperties; variant?: 'bar' | 'panel'; className?: string }) {
  return (
    <div className={[variant === 'panel' ? 'glass-card panel' : 'glass-card', className].filter(Boolean).join(' ')} style={style}>
      {children}
    </div>
  );
}

export interface SheetProps {
  title: string;
  eyebrow?: string;
  /** Hidden sheets fade and lift away and become inert. Defaults to open. */
  open?: boolean;
  /** Pin top-right over the field, like Merope's preferences. */
  float?: boolean;
  onClose?: () => void;
  label?: string;
  className?: string;
  style?: CSSProperties;
  children: ReactNode;
}

export function Sheet({
  title,
  eyebrow,
  open = true,
  float = false,
  onClose,
  label,
  className,
  style,
  children,
}: SheetProps) {
  const cls = ['glass-sheet', float && 'glass-sheet--float', className].filter(Boolean).join(' ');
  return (
    <aside className={cls} style={style} data-open={open} aria-hidden={!open} aria-label={label ?? title} inert={!open}>
      <header className="sheet-head">
        <div>
          {eyebrow ? <p className="eyebrow">{eyebrow}</p> : null}
          <h2>{title}</h2>
        </div>
        {onClose ? (
          <IconButton onClick={onClose} aria-label={`Close ${title.toLowerCase()}`}>
            <CloseIcon size={15} />
          </IconButton>
        ) : null}
      </header>
      <div className="sheet-body">{children}</div>
    </aside>
  );
}

export interface SheetSectionProps {
  title?: string;
  /** Small mono note on the right of the header, or any node such as a StatusPill. */
  meta?: ReactNode;
  children: ReactNode;
}

export function SheetSection({ title, meta, children }: SheetSectionProps) {
  return (
    <section className="sheet-section" aria-label={title}>
      {title ? <SectionHead title={title} meta={meta} /> : null}
      {children}
    </section>
  );
}

export function SectionHead({ title, meta }: { title: string; meta?: ReactNode }) {
  return (
    <div className="section-head">
      <h3>{title}</h3>
      {typeof meta === 'string' ? <span>{meta}</span> : meta}
    </div>
  );
}

/** The library's heading: same small caps, baseline-aligned, more space below. */
export function SectionHeading({ title, meta }: { title: string; meta?: string }) {
  return (
    <div className="section-heading">
      <h3>{title}</h3>
      {meta ? <span>{meta}</span> : null}
    </div>
  );
}

export function Note({ children }: { children: ReactNode }) {
  return <p className="note">{children}</p>;
}

export function Help({ children }: { children: ReactNode }) {
  return <p className="help">{children}</p>;
}

export function CodeBlock({ label, children }: { label?: string; children: ReactNode }) {
  return (
    <div className="code-block">
      {label ? <span>{label}</span> : null}
      <code>{children}</code>
    </div>
  );
}
