// The Dial's arcs and the one value they draw from, shared by the Dial and the hardware Knob. Split out of maia-ui's
// Studio.tsx (15 Dec 2026, docs/PARADIGM.md); built here, not in Merope. Not exported from the package.
import type { CSSProperties } from 'react';

/** The Dial's arcs. The value arc is painted with a gradient whose stops are --dial-arc-1..3 (each falling back to the
 *  one before, then the accent), so a plain theme sees one colour and a brand can run its colours along the arc.
 *  How far it reaches is not drawn here: the fill's dash and the tick's turn both read --dial-t (0 to 1) from the dial
 *  (dialVars), so they always land in the same frame (studio.css). */
export function DialArcs({ size, id }: { size: number; id: string }) {
  const g = `dial-arc-${id.replace(/[^a-zA-Z0-9_-]/g, '')}`;
  const r = size / 2 - 5, round = 2 * Math.PI * r, sweep = 0.75 * round, mid = size / 2;
  const ring = (cls: string, paint?: string, dash?: string) => <circle className={cls} cx={mid} cy={mid} r={r} strokeDasharray={dash} transform={`rotate(135 ${mid} ${mid})`} style={paint ? { stroke: paint } : undefined} />;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} aria-hidden="true" style={{ '--dial-sweep': `${sweep}px`, '--dial-round': `${round}px` } as CSSProperties}>
      <defs>
        <linearGradient id={g} gradientUnits="userSpaceOnUse" x1="0" y1="0" x2={size} y2="0">
          <stop offset="0" style={{ stopColor: 'var(--dial-arc-1, var(--dial-accent, var(--accent)))' }} />
          <stop offset="0.5" style={{ stopColor: 'var(--dial-arc-2, var(--dial-arc-1, var(--dial-accent, var(--accent))))' }} />
          <stop offset="1" style={{ stopColor: 'var(--dial-arc-3, var(--dial-arc-2, var(--dial-arc-1, var(--dial-accent, var(--accent)))))' }} />
        </linearGradient>
      </defs>
      {ring('dial-track', undefined, `${sweep} ${round}`)}{ring('dial-glow', `url(#${g})`)}{ring('dial-fill', `url(#${g})`)}
    </svg>
  );
}

/** The one value a Dial (or a hardware Knob) draws from: its fill and tick both read --dial-t. */
export const dialVars = (t: number, size: number) => ({ width: size, height: size, '--dial-t': t }) as CSSProperties;
