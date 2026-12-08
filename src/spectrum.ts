// New in maia-ui, 8 Dec 2026: the viviv spectrum, the colours ozo and Starfield draw by value (stations, timeline
// areas, the Signal mark's sheen), from ozo src/brand/viviv.ts. The same colours are CSS tokens in tokens.css:
// --viviv-field, --viviv-ecto, --viviv-violet, --viviv-pink, --viviv-amber.

/** The near-black field the spectrum sits on. */
export const VIVIV_FIELD = '#05050a';
export const VIVIV_SPECTRUM = { ecto: '#7cf3ff', violet: '#a99bff', pink: '#ff8fd6', amber: '#ffd59a' } as const;
export type VivivHue = keyof typeof VIVIV_SPECTRUM;
/** The four in order, for picking one by index. */
export const VIVIV_HUES: readonly string[] = [VIVIV_SPECTRUM.ecto, VIVIV_SPECTRUM.violet, VIVIV_SPECTRUM.pink, VIVIV_SPECTRUM.amber];
/** The mirror sheen as [offset, colour] stops: ecto at both ends, pink at the centre. */
export const VIVIV_SHEEN: readonly (readonly [number, string])[] = [
  [0, VIVIV_SPECTRUM.ecto], [0.3, VIVIV_SPECTRUM.violet], [0.5, VIVIV_SPECTRUM.pink], [0.7, VIVIV_SPECTRUM.violet], [1, VIVIV_SPECTRUM.ecto],
];
/** The spectrum colour for index `i` (wraps). Pure. */
export const vivivHue = (i: number): string => VIVIV_HUES[((Math.floor(i) % 4) + 4) % 4]!;
