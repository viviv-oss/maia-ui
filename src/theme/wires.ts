// maia-ui themes: patch-cable (wire) preferences and wire packs. New in maia-ui, drawn from the theme's --cable-* tokens
// over merope's palette @ snapshot/flow-engine (df1621e). A wire pack is data: a name and a set of tunables, plus a free
// `look` an app's renderer may read (dash, cap, shading). Picking a pack copies its tunables into the user's prefs; the
// sliders then tune them (down, usually). Apps register their own packs with registerWirePack.

import { alpha, mix } from './colour';
import type { Theme } from './tokens';

export type SignalKind = 'audio' | 'note' | 'mod' | 'gate';
export const SIGNALS: readonly SignalKind[] = ['audio', 'note', 'mod', 'gate'];

export interface WireTunables {
  /** Stroke width in CSS px, 0.5 to 8. */
  thickness: number;
  /** How far a cable droops, 0 (straight) to 1 (heavy). */
  sag: number;
  /** Glow around the cable, 0 to 1. */
  glow: number;
  /** How strongly a cable pulses with its signal, 0 to 1. */
  pulse: number;
  /** 0.1 to 1. */
  opacity: number;
  /** Animate at all (sway, pulse, flow). Reduce Motion turns it off whatever this says. */
  motion: boolean;
  /** signal: each signal kind its own --cable-* colour; theme: everything in the accent; mono: the ink. */
  colorBy: 'signal' | 'theme' | 'mono';
}

export interface WirePrefs extends WireTunables { pack: string }

export interface WireLook {
  dash?: string;
  cap?: 'round' | 'butt';
  /** A darker outline under the stroke, in px. */
  outline?: number;
  shade?: 'flat' | 'tube';
  /** Room for the renderer's own fields (the Playground's design pass). */
  [extra: string]: unknown;
}

export interface WirePack { id: string; name: string; note: string; tunables: WireTunables; look: WireLook }

const packs = new Map<string, WirePack>();
export function registerWirePack(pack: WirePack) { packs.set(pack.id, { ...pack, tunables: clampTunables(pack.tunables) }); }
export const wirePacks = (): WirePack[] => [...packs.values()];
export const wirePack = (id: string) => packs.get(id);

export const DEFAULT_WIRE_PACK = 'classic';

/** The starter packs. The look of each is a sketch; the Playground's design pass owns the final drawing. */
export const WIRE_PACKS: readonly WirePack[] = [
  { id: 'classic', name: 'Classic', note: 'Soft droop, a little glow, coloured by signal.',
    tunables: { thickness: 2.5, sag: 0.35, glow: 0.3, pulse: 0.4, opacity: 0.9, motion: true, colorBy: 'signal' }, look: { cap: 'round', shade: 'flat' } },
  { id: 'quiet', name: 'Quiet', note: 'Thin, still and dim, for when the wires should step back.',
    tunables: { thickness: 1.25, sag: 0.2, glow: 0, pulse: 0, opacity: 0.5, motion: false, colorBy: 'signal' }, look: { cap: 'round', shade: 'flat' } },
  { id: 'patchbay', name: 'Patch bay', note: 'Thick tubes that hang like real patch cables.',
    tunables: { thickness: 5, sag: 0.7, glow: 0.1, pulse: 0.2, opacity: 1, motion: true, colorBy: 'signal' }, look: { cap: 'round', shade: 'tube', outline: 1.5 } },
  { id: 'neon', name: 'Neon', note: 'Bright, glowing and pulsing with the signal.',
    tunables: { thickness: 2, sag: 0.3, glow: 0.9, pulse: 0.8, opacity: 1, motion: true, colorBy: 'signal' }, look: { cap: 'round', shade: 'flat' } },
  { id: 'schematic', name: 'Schematic', note: 'Straight, thin and dashed for control, like a diagram.',
    tunables: { thickness: 1.5, sag: 0, glow: 0, pulse: 0.2, opacity: 0.85, motion: false, colorBy: 'theme' }, look: { cap: 'butt', shade: 'flat' } },
  { id: 'ink', name: 'Ink', note: 'One colour, the text ink; signal shown by dash only.',
    tunables: { thickness: 1.75, sag: 0.3, glow: 0, pulse: 0, opacity: 0.7, motion: false, colorBy: 'mono' }, look: { cap: 'round', shade: 'flat' } },
];

const clamp = (n: unknown, lo: number, hi: number, d: number) => (typeof n === 'number' && Number.isFinite(n) ? Math.min(hi, Math.max(lo, n)) : d);

export function clampTunables(t: Partial<WireTunables>, base: WireTunables = WIRE_PACKS[0].tunables): WireTunables {
  return {
    thickness: clamp(t.thickness, 0.5, 8, base.thickness),
    sag: clamp(t.sag, 0, 1, base.sag),
    glow: clamp(t.glow, 0, 1, base.glow),
    pulse: clamp(t.pulse, 0, 1, base.pulse),
    opacity: clamp(t.opacity, 0.1, 1, base.opacity),
    motion: typeof t.motion === 'boolean' ? t.motion : base.motion,
    colorBy: t.colorBy === 'theme' || t.colorBy === 'mono' || t.colorBy === 'signal' ? t.colorBy : base.colorBy,
  };
}

WIRE_PACKS.forEach(registerWirePack);

export const defaultWirePrefs = (): WirePrefs => ({ pack: DEFAULT_WIRE_PACK, ...WIRE_PACKS[0].tunables });

/** Choose a pack: its tunables replace the current ones. */
export function applyWirePack(id: string): WirePrefs {
  const p = wirePack(id) ?? wirePack(DEFAULT_WIRE_PACK)!;
  return { pack: p.id, ...p.tunables };
}

/** Clean prefs read from storage (unknown pack falls back to classic; numbers clamped). */
export function normaliseWirePrefs(raw: unknown): WirePrefs {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<WirePrefs>;
  const pack = typeof r.pack === 'string' && packs.has(r.pack) ? r.pack : DEFAULT_WIRE_PACK;
  return { pack, ...clampTunables(r, wirePack(pack)!.tunables) };
}

/** What a renderer needs to draw one cable. */
export interface WireStyle {
  stroke: string;
  width: number;
  opacity: number;
  /** Blur radius of the glow in px (0: none) and its colour. */
  glow: number;
  glowColor: string;
  sag: number;
  /** Pulse depth after motion settings; 0 when nothing should move. */
  pulse: number;
  animate: boolean;
  dash: string;
  cap: 'round' | 'butt';
  outline: number;
  outlineColor: string;
  shade: 'flat' | 'tube';
  look: WireLook;
}

const SIGNAL_DASH: Record<SignalKind, string> = { audio: '', note: '', mod: '6 4', gate: '2 4' };

export function wireStyle(prefs: WirePrefs, signal: SignalKind, theme: Theme, opts: { reducedMotion?: boolean } = {}): WireStyle {
  const look = wirePack(prefs.pack)?.look ?? {};
  const c = theme.colors;
  const stroke = prefs.colorBy === 'mono' ? c['text.primary'] : prefs.colorBy === 'theme' ? c['accent.primary'] : c[`cable.${signal}`];
  const animate = prefs.motion && !opts.reducedMotion;
  return {
    stroke,
    width: prefs.thickness,
    opacity: prefs.opacity,
    glow: Math.round(prefs.glow * 10 * 10) / 10,
    glowColor: alpha(stroke, 0.55),
    sag: prefs.sag,
    pulse: animate ? prefs.pulse : 0,
    animate,
    // one colour for every signal: dashes keep the kinds apart (mod dashed, gate dotted)
    dash: typeof look.dash === 'string' && look.dash ? look.dash : prefs.colorBy !== 'signal' ? SIGNAL_DASH[signal] : '',
    cap: look.cap ?? 'round',
    outline: typeof look.outline === 'number' ? look.outline : 0,
    outlineColor: mix(stroke, c['surface.field'], 0.7),
    shade: look.shade ?? 'flat',
    look,
  };
}

/** An SVG path for a cable from (x1,y1) to (x2,y2) hanging by `sag` (a cubic whose controls drop with distance). */
export function wirePath(x1: number, y1: number, x2: number, y2: number, sag: number): string {
  const dist = Math.hypot(x2 - x1, y2 - y1);
  const drop = sag * Math.min(160, dist * 0.45);
  const dx = (x2 - x1) / 3;
  const f = (n: number) => Math.round(n * 10) / 10;
  return `M ${f(x1)} ${f(y1)} C ${f(x1 + dx)} ${f(y1 + drop)}, ${f(x2 - dx)} ${f(y2 + drop)}, ${f(x2)} ${f(y2)}`;
}
