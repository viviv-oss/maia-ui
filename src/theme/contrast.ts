// maia-ui themes: WCAG contrast checks for every theme. New in maia-ui, over merope's tokens @ snapshot/flow-engine
// (df1621e). Text must reach AA (4.5:1) on the field and on raised panels; faint text, accents, signals and clip
// colours are non-text UI and must reach 3:1 (WCAG 1.4.11). Failures are flagged, never hidden; derived tokens are
// already nudged to pass in resolveTheme, so what is left is the scheme's own choice.

import { contrast } from './colour';
import type { Theme, TokenKey } from './tokens';

export interface ContrastRule { fg: TokenKey; bg: TokenKey; min: number; kind: 'text' | 'ui' }
export interface ContrastIssue extends ContrastRule { ratio: number; authored: boolean }

const ui = (fg: TokenKey, bg: TokenKey = 'surface.field'): ContrastRule => ({ fg, bg, min: 3, kind: 'ui' });

export const CONTRAST_RULES: readonly ContrastRule[] = [
  { fg: 'text.primary', bg: 'surface.field', min: 4.5, kind: 'text' },
  { fg: 'text.primary', bg: 'surface.raised', min: 4.5, kind: 'text' },
  { fg: 'text.primary', bg: 'surface.overlay', min: 4.5, kind: 'text' },
  { fg: 'text.dim', bg: 'surface.field', min: 4.5, kind: 'text' },
  { fg: 'text.dim', bg: 'surface.raised', min: 4.5, kind: 'text' },
  { fg: 'text.onAccent', bg: 'accent.primary', min: 4.5, kind: 'text' },
  { fg: 'text.onSolid', bg: 'text.solid', min: 4.5, kind: 'text' },
  ui('text.faint'),
  ui('accent.primary'),
  ui('signal.live'), ui('signal.info'), ui('signal.warn'), ui('signal.error'),
  ...Array.from({ length: 12 }, (_, i) => ui(`track.${i}` as TokenKey)),
  ui('cable.audio'), ui('cable.note'), ui('cable.mod'), ui('cable.gate'),
];

/** Every rule the theme misses, with its ratio rounded to two places. */
export function checkContrast(theme: Theme, rules: readonly ContrastRule[] = CONTRAST_RULES): ContrastIssue[] {
  const out: ContrastIssue[] = [];
  for (const r of rules) {
    const ratio = Math.round(contrast(theme.colors[r.fg], theme.colors[r.bg]) * 100) / 100;
    if (ratio < r.min) out.push({ ...r, ratio, authored: theme.authored.includes(r.fg) });
  }
  return out;
}

/** A Markdown table of every theme's failures (written to docs/themes-contrast.md by tools/contrast-report.ts). */
export function contrastReport(themes: readonly Theme[]): string {
  const lines = ['| Theme | Type | Token | On | Ratio | Needs | Kind | Scheme\'s own colour |', '|---|---|---|---|---|---|---|---|'];
  let n = 0;
  for (const t of themes) for (const i of checkContrast(t)) {
    n++;
    lines.push(`| ${t.name} | ${t.type} | ${i.fg} | ${i.bg} | ${i.ratio.toFixed(2)} | ${i.min} | ${i.kind} | ${i.authored ? 'yes' : 'no'} |`);
  }
  return n ? lines.join('\n') : 'Every theme passes.';
}
