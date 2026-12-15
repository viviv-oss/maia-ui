// Brand token sets (new in maia-ui, 15 Dec 2026). maia-ui's components are opinionated by default ("generic"); a brand
// restyles them only through tokens, never a fork. Each set below is the CSS custom properties that brand overrides on
// top of tokens.css: colours, the Dial and Slider's fill and tip, the Divider's light, corners, control size and motion.
// Colours come from each brand's own files: viviv from brand/TASTE.md (field, ink, sheen and notes), ozo from
// ozo-site/brand.json (its accent, the rounded display face) and ozo's src/app.css (its divider edge), holo from holo-arsenal's gallery (its glass,
// ink and divider lights). Apply one with brandCss() on :root or brandStyle() on a panel.
import type { CSSProperties } from 'react';

export type BrandId = 'generic' | 'holo' | 'ozo' | 'viviv';

export interface BrandTokens {
  id: BrandId;
  name: string;
  /** One line on what makes it this brand. */
  note: string;
  /** The custom properties it sets, names with their leading dashes. Empty for generic. */
  tokens: Readonly<Record<string, string>>;
}

const SHEEN = { cyan: '#7cf3ff', violet: '#a99bff', pink: '#ff8fd6', amber: '#ffd59a' } as const;

export const BRANDS: readonly BrandTokens[] = [
  { id: 'generic', name: 'Generic', note: 'maia-ui as it ships: quiet glass, one accent, no brand colour.', tokens: {} },
  {
    id: 'holo', name: 'Holo', note: 'holo arsenal: a cool glass, the sheen along every arc and line, a lit tip and a ring on hover.',
    tokens: {
      '--field': '#06070c', '--ink': '#d7dbe4', '--ink-dim': 'rgba(215, 219, 228, 0.62)', '--ink-faint': 'rgba(215, 219, 228, 0.36)',
      '--accent': '#9ab8ff', '--focus': '#8fb3ff', '--hairline': 'rgba(190, 200, 230, 0.14)', '--hairline-soft': 'rgba(190, 200, 230, 0.08)',
      '--glass': 'rgba(14, 15, 22, 0.72)', '--glass-strong': 'rgba(10, 11, 17, 0.88)',
      '--divider-light': SHEEN.cyan, '--divider-light-2': SHEEN.violet, '--divider-light-3': SHEEN.pink,
      '--dial-arc-1': SHEEN.cyan, '--dial-arc-2': SHEEN.violet, '--dial-arc-3': SHEEN.pink, '--dial-accent': SHEEN.violet,
      '--dial-tip': '#ffffff', '--dial-tip-glow': `0 0 4px ${SHEEN.cyan}, 0 0 10px ${SHEEN.violet}, 0 0 16px ${SHEEN.pink}`,
      '--dial-ring': `conic-gradient(from 225deg, ${SHEEN.cyan}, ${SHEEN.violet}, ${SHEEN.pink}, ${SHEEN.cyan})`,
      '--radius-scale': '1',
    },
  },
  {
    id: 'ozo', name: 'ozo', note: 'ozo, the music studio: a violet accent, the holo edge (ecto, violet, pink) as its app has it, an amber tip, rounder and softer.',
    tokens: {
      '--field': '#05050a', '--ink': '#f6f6f3', '--ink-dim': 'rgba(246, 246, 243, 0.74)', '--ink-faint': 'rgba(246, 246, 243, 0.4)',
      '--accent': SHEEN.violet, '--focus': SHEEN.violet, '--live': SHEEN.cyan,
      // the edge as ozo's app sets it (ozo src/app.css: ecto, violet, pink); the amber note lights the tip
      '--dial-arc-1': SHEEN.cyan, '--dial-arc-2': SHEEN.violet, '--dial-arc-3': SHEEN.pink, '--dial-accent': SHEEN.violet,
      '--divider-light': SHEEN.cyan, '--divider-light-2': SHEEN.violet, '--divider-light-3': SHEEN.pink,
      '--dial-tip': SHEEN.amber,
      '--radius-scale': '1.35', '--control-height': '34px',
      '--font': 'ui-rounded, "SF Pro Rounded", -apple-system, BlinkMacSystemFont, "Helvetica Neue", sans-serif',
      '--ease': 'cubic-bezier(0.34, 1.4, 0.64, 1)',
    },
  },
  {
    id: 'viviv', name: 'viviv', note: 'viviv: the deep field, the sheen from cyan to pink and back, crisp corners, a single amber note.',
    tokens: {
      '--field': '#05050a', '--ink': '#f6f6f3', '--accent': SHEEN.cyan, '--focus': SHEEN.cyan, '--live': SHEEN.cyan,
      '--dial-arc-1': SHEEN.cyan, '--dial-arc-2': SHEEN.violet, '--dial-arc-3': SHEEN.pink, '--dial-accent': SHEEN.cyan,
      '--divider-light': SHEEN.cyan, '--divider-light-2': SHEEN.violet, '--divider-light-3': SHEEN.pink,
      '--dial-tip': SHEEN.amber, '--dial-tip-glow': `0 0 6px ${SHEEN.amber}`,
      '--radius-scale': '0.7',
    },
  },
];

export const brandById = (id: string): BrandTokens => BRANDS.find((b) => b.id === id) ?? BRANDS[0];

/** A brand's tokens with your own changes over them (an empty string drops one, back to tokens.css). */
export function brandTokens(id: string, overrides: Readonly<Record<string, string>> = {}): Record<string, string> {
  const out: Record<string, string> = { ...brandById(id).tokens };
  for (const [k, v] of Object.entries(overrides)) { if (v === '') delete out[k]; else out[k] = v; }
  return out;
}

/** The tokens as a CSS rule, ready to paste into a brand's stylesheet. */
export function brandCss(tokens: Readonly<Record<string, string>>, selector = ':root'): string {
  const lines = Object.entries(tokens).map(([k, v]) => `  ${k}: ${v};`);
  return lines.length ? `${selector} {\n${lines.join('\n')}\n}` : `${selector} {}`;
}

/** The tokens as inline style, for branding one panel (custom properties reach everything inside it). */
export const brandStyle = (tokens: Readonly<Record<string, string>>): CSSProperties => ({ ...tokens }) as CSSProperties;
