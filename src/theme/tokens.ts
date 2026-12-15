// maia-ui themes: the token map and how a scheme's palette becomes a full theme. New in maia-ui; the base tokens it
// writes are merope's (src/styles/base.css @ snapshot/flow-engine, df1621e) and keep their names (--field, --ink, ...).
//
// The format is modelled on VS Code colour themes: a JSON with `name`, `type` and `colors` keyed by dotted semantic
// tokens. Ours adds `palette` (a scheme's core colours, from which every other token is derived) and the music tokens.

import { alpha, contrast, ensureContrast, inkOn, isHex, mix, normHex, opaque, parseHex } from './colour';

export const TRACK_COUNT = 12;
export const VELOCITY_STEPS = 5;

const TRACKS = Array.from({ length: TRACK_COUNT }, (_, i) => `track.${i}` as const);
const VELS = Array.from({ length: VELOCITY_STEPS }, (_, i) => `velocity.${i}` as const);

/** Every themeable token, grouped. Order matters only for display. */
export const TOKEN_GROUPS = {
  surface: ['surface.field', 'surface.raised', 'surface.overlay', 'surface.glass', 'surface.glassStrong'],
  text: ['text.primary', 'text.dim', 'text.faint', 'text.solid', 'text.onSolid', 'text.onAccent'],
  border: ['border.hairline', 'border.soft', 'border.strong', 'border.hover'],
  accent: ['accent.primary', 'accent.secondary', 'accent.selection', 'accent.focus'],
  signal: ['signal.live', 'signal.info', 'signal.warn', 'signal.error'],
  track: TRACKS,
  note: ['note.low', 'note.mid', 'note.high', ...VELS],
  meter: ['meter.low', 'meter.mid', 'meter.high', 'meter.clip', 'meter.track'],
  scope: ['scope.trace', 'scope.glow', 'scope.grid'],
  cable: ['cable.audio', 'cable.note', 'cable.mod', 'cable.gate'],
} as const;

export type TokenKey = (typeof TOKEN_GROUPS)[keyof typeof TOKEN_GROUPS][number];
export const TOKENS: readonly TokenKey[] = Object.values(TOKEN_GROUPS).flat() as TokenKey[];
export const isTokenKey = (k: string): k is TokenKey => (TOKENS as readonly string[]).includes(k);

/** The CSS custom property each token writes. The first block keeps merope's names so every maia-ui component follows. */
export const CSS_VAR: Record<TokenKey, string> = {
  'surface.field': '--field', 'surface.raised': '--surface-raised', 'surface.overlay': '--surface-overlay',
  'surface.glass': '--glass', 'surface.glassStrong': '--glass-strong',
  'text.primary': '--ink', 'text.dim': '--ink-dim', 'text.faint': '--ink-faint', 'text.solid': '--ink-solid',
  'text.onSolid': '--ink-on-solid', 'text.onAccent': '--on-accent',
  'border.hairline': '--hairline', 'border.soft': '--hairline-soft', 'border.strong': '--hairline-strong',
  'border.hover': '--hairline-hover',
  'accent.primary': '--accent', 'accent.secondary': '--accent-2', 'accent.selection': '--selection', 'accent.focus': '--focus',
  'signal.live': '--live', 'signal.info': '--info', 'signal.warn': '--warn', 'signal.error': '--error',
  ...Object.fromEntries(TRACKS.map((k, i) => [k, `--track-${i}`])),
  'note.low': '--note-low', 'note.mid': '--note-mid', 'note.high': '--note-high',
  ...Object.fromEntries(VELS.map((k, i) => [k, `--vel-${i}`])),
  'meter.low': '--meter-low', 'meter.mid': '--meter-mid', 'meter.high': '--meter-high', 'meter.clip': '--meter-clip',
  'meter.track': '--meter-track',
  'scope.trace': '--scope-trace', 'scope.glow': '--scope-glow', 'scope.grid': '--scope-grid',
  'cable.audio': '--cable-audio', 'cable.note': '--cable-note', 'cable.mod': '--cable-mod', 'cable.gate': '--cable-gate',
} as Record<TokenKey, string>;

/** A scheme's core colours. Importers produce one; `resolveTheme` derives every token from it. */
export interface Palette {
  bg: string;
  fg: string;
  accent: string;
  red: string; orange: string; yellow: string; green: string; cyan: string; blue: string; purple: string; pink: string;
  /** Raised panels (sidebar, cards). */
  bgAlt?: string;
  /** Popovers, hovered rows. */
  overlay?: string;
  /** Secondary text (VS Code descriptionForeground, base16 base04, Catppuccin subtext). */
  fgDim?: string;
  /** Tertiary text (line numbers, comments). */
  fgFaint?: string;
  accent2?: string;
  selection?: string;
  /** A scheme's own clip colours; padded or trimmed to TRACK_COUNT. */
  track?: string[];
}

export type ThemeType = 'dark' | 'light';

/** What a scheme file holds (and what users can write by hand). */
export interface ThemeSpec {
  $schema?: string;
  id: string;
  name: string;
  type: ThemeType;
  /** Groups variants in the picker (catppuccin, rose-pine). */
  family?: string;
  /** Credit id in CREDITS; omit for our own themes. */
  credit?: string;
  palette: Palette;
  /** Explicit token values; win over the derived ones. */
  colors?: Partial<Record<TokenKey, string>>;
}

export interface Theme {
  id: string;
  name: string;
  type: ThemeType;
  family?: string;
  credit?: string;
  colors: Record<TokenKey, string>;
  /** Tokens whose value the scheme wrote itself (kept as is; contrast failures on these are flagged, not fixed). */
  authored: TokenKey[];
}

const pad = (list: string[], n: number, fill: (i: number) => string) =>
  Array.from({ length: n }, (_, i) => list[i] ?? fill(i));

/** The default 12-colour clip palette from a scheme's hues: the eight hues plus four in-betweens, warm to cool. */
export function trackPalette(p: Palette): string[] {
  return [
    p.red, p.orange, p.yellow, mix(p.yellow, p.green, 0.5), p.green, mix(p.green, p.cyan, 0.5),
    p.cyan, p.blue, mix(p.blue, p.purple, 0.5), p.purple, p.pink, mix(p.pink, p.red, 0.5),
  ];
}

/** Derive a full theme from a spec. Authored values (palette fields that map 1:1, and `colors`) are kept as written;
 *  derived text tokens are nudged until they read (AA 4.5:1 for dim text, 3:1 for faint). */
export function resolveTheme(spec: ThemeSpec): Theme {
  const p = spec.palette;
  const dark = spec.type === 'dark';
  const authored = new Set<TokenKey>();
  const field = normHex(opaque(p.bg));
  const fg = normHex(opaque(p.fg, field));
  const own = (k: TokenKey, v: string | undefined, derived: () => string) => {
    if (v && isHex(v)) { authored.add(k); return normHex(v); }
    return derived();
  };
  const raised = own('surface.raised', p.bgAlt, () => mix(field, fg, dark ? 0.05 : 0.04));
  const overlay = own('surface.overlay', p.overlay, () => mix(field, fg, dark ? 0.1 : 0.08));
  const accent = normHex(p.accent); authored.add('accent.primary');
  const tracks = pad(p.track ?? [], TRACK_COUNT, (i) => trackPalette(p)[i]);
  const c: Record<string, string> = {
    'surface.field': field,
    'surface.raised': raised,
    'surface.overlay': overlay,
    // At the default Panel opacity (comfort, 80%); themeVars() writes them with var(--panel-opacity) so the setting holds.
    'surface.glass': alpha(raised, 0.8),
    'surface.glassStrong': alpha(raised, 0.9),
    'text.primary': fg,
    'text.dim': own('text.dim', p.fgDim, () => ensureContrast(mix(fg, field, 0.35), field, 4.5, fg)),
    'text.faint': own('text.faint', p.fgFaint, () => ensureContrast(mix(fg, field, 0.55), field, 3, fg)),
    'text.solid': fg,
    'text.onSolid': field,
    // the scheme's own ground or ink on the accent; pure black or white only when neither reaches AA
    'text.onAccent': [field, fg, '#000000', '#ffffff'].find((x) => contrast(x, accent) >= 4.5) ?? inkOn(accent, '#000000', '#ffffff'),
    'border.hairline': alpha(fg, 0.14),
    'border.soft': alpha(fg, 0.075),
    'border.strong': alpha(fg, 0.2),
    'border.hover': alpha(fg, 0.32),
    'accent.primary': accent,
    'accent.secondary': own('accent.secondary', p.accent2, () => normHex(p.purple)),
    'accent.selection': own('accent.selection', p.selection, () => alpha(accent, 0.22)),
    'accent.focus': accent,
    'signal.live': normHex(p.green),
    'signal.info': normHex(p.blue),
    'signal.warn': normHex(p.yellow),
    'signal.error': normHex(p.red),
    ...Object.fromEntries(tracks.map((t, i) => [`track.${i}`, normHex(t)])),
    'note.low': normHex(p.blue),
    'note.mid': normHex(p.green),
    'note.high': normHex(p.orange),
    ...Object.fromEntries(Array.from({ length: VELOCITY_STEPS }, (_, i) =>
      [`velocity.${i}`, mix(field, accent, 0.3 + (0.7 * i) / (VELOCITY_STEPS - 1))])),
    'meter.low': normHex(p.green),
    'meter.mid': normHex(p.yellow),
    'meter.high': normHex(p.orange),
    'meter.clip': normHex(p.red),
    'meter.track': alpha(fg, 0.08),
    'scope.trace': accent,
    'scope.glow': alpha(accent, 0.35),
    'scope.grid': alpha(fg, 0.08),
    'cable.audio': normHex(p.cyan),
    'cable.note': normHex(p.green),
    'cable.mod': normHex(p.purple),
    'cable.gate': normHex(p.yellow),
  };
  if (p.track) tracks.forEach((_, i) => i < p.track!.length && authored.add(`track.${i}` as TokenKey));
  // A token that is exactly one of the scheme's own colours counts as the scheme's choice (kept, flagged if it fails).
  const own_ = new Set(Object.values(p).flat().filter((v): v is string => typeof v === 'string' && isHex(v)).map(normHex));
  for (const k of TOKENS) if (k !== 'text.onAccent' && own_.has(c[k])) authored.add(k);
  for (const [k, v] of Object.entries(spec.colors ?? {})) {
    if (isTokenKey(k) && isHex(v)) { c[k] = normHex(v); authored.add(k); }
  }
  return {
    id: spec.id, name: spec.name, type: spec.type, family: spec.family, credit: spec.credit,
    colors: c as Record<TokenKey, string>, authored: [...authored],
  };
}

/** rgba(r, g, b, var(--name, fallback)) from a hex colour: its colour at the alpha a CSS variable gives. */
function glassVar(hex: string, name: string, fallback: number, scale = 1): string {
  const { r, g, b } = parseHex(hex);
  const c = (n: number) => Math.round(n * 255);
  const a = scale === 1 ? `var(${name}, ${fallback})` : `calc(var(${name}, ${fallback}) * ${scale})`;
  return `rgba(${c(r)}, ${c(g)}, ${c(b)}, ${a})`;
}

/** The CSS custom properties for a theme (including `color-scheme`). Spread into a style or write to :root. */
export function themeVars(theme: Theme): Record<string, string> {
  const out: Record<string, string> = { 'color-scheme': theme.type };
  for (const k of TOKENS) out[CSS_VAR[k]] = theme.colors[k];
  // Glass follows the comfort Panel opacity (and Reduce transparency): the theme's colour, the setting's alpha.
  out['--glass'] = glassVar(theme.colors['surface.glass'], '--panel-opacity', 0.8);
  out['--glass-strong'] = glassVar(theme.colors['surface.glassStrong'], '--panel-opacity-strong', 0.9);
  // The surface scale's glass levels (tokens.css) follow the theme too, at the dock's alphas: the dock glass and the
  // raised level take the theme's raised colour, so a theme (a light one too) never leaves dark dock glass under its ink,
  // and popovers stay glass instead of the solid surface.raised. Reduce transparency still makes both solid.
  out['--panel-surface'] = glassVar(theme.colors['surface.raised'], '--panel-opacity', 0.8, 0.9);
  out['--surface-raised'] = glassVar(theme.colors['surface.raised'], '--panel-opacity-strong', 0.9, 0.92);
  out['--scroll-thumb'] = alpha(theme.colors['text.primary'], 0.22);
  out['--scroll-thumb-hover'] = alpha(theme.colors['text.primary'], 0.42);
  return out;
}

/** The same as a CSS block, e.g. for a <style> tag or an exported stylesheet. */
export function themeCss(theme: Theme, selector = ':root'): string {
  const body = Object.entries(themeVars(theme)).map(([k, v]) => `  ${k}: ${v};`).join('\n');
  return `${selector} {\n${body}\n}\n`;
}

/** Write a theme onto an element (document.documentElement for the whole app). Returns an undo. */
export function applyTheme(el: HTMLElement, theme: Theme): () => void {
  const vars = themeVars(theme);
  const before = Object.fromEntries(Object.keys(vars).map((k) => [k, el.style.getPropertyValue(k)]));
  for (const [k, v] of Object.entries(vars)) el.style.setProperty(k, v);
  el.dataset.theme = theme.id;
  return () => {
    for (const [k, v] of Object.entries(before)) v ? el.style.setProperty(k, v) : el.style.removeProperty(k);
    delete el.dataset.theme;
  };
}

/** Read a token's live value from the page (for canvas drawing): `themeColor(el, 'track.3')`. */
export function themeColor(el: Element, key: TokenKey, fallback = '#888888'): string {
  const v = getComputedStyle(el).getPropertyValue(CSS_VAR[key]).trim();
  return v || fallback;
}

/** The clip colour for a lane or track index, as a CSS value that follows the active theme. */
export const trackVar = (i: number) => `var(--track-${((i % TRACK_COUNT) + TRACK_COUNT) % TRACK_COUNT})`;

