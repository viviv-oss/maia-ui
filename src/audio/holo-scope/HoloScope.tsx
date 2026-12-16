// maia-ui HoloScope and HoloClip: ozo's Holo dress for OutputScope and ClipView, not in merope (style of merope @
// snapshot/flow-engine (df1621e)); ported 15 Dec 2026 from ozo modules/instruments/Scope.tsx and holo-scope.css @ ozo
// 02061b9, where every instrument's output card and the break builder wear it. The viviv spectrum (cyan, violet, pink,
// gold) sweeps the trace as a thin-film sheen over a near-black ground with a soft glow, a faint perspective floor and
// scanlines; the caption is the same spectrum in small capitals. OutputScope and ClipView do the drawing (30 fps at
// most, only while live and on screen, Reduce Motion, Calm and Performance mode); these only dress them.
import type { ComponentProps } from 'react';
import { type ClipPalette, ClipView } from '../clip-view/ClipView';
import { OutputScope, type ScopePalette } from '../output-scope/OutputScope';
import { VIVIV_HUES } from '../../spectrum';

/** The viviv spectrum with a pale cyan core, as Holo's engine icons draw it. */
export const HOLO_SCOPE: ScopePalette = { stops: VIVIV_HUES, core: '#d8fbff', dim: 'rgba(169, 155, 255, 0.55)' };

/** The same spectrum for clip views: a sampled break, a loop, a capture. */
export const HOLO_CLIP: ClipPalette = { stops: VIVIV_HUES, core: '#d8fbff', dim: 'rgba(169, 155, 255, 0.5)' };

export type HoloScopeProps = Omit<ComponentProps<typeof OutputScope>, 'palette'>;

/** OutputScope in the Holo look. A short one (under 80 px, an instrument card's preview) offers wave and spectrum and
 *  no caption; a tall one offers every view and shows its label in the corner, as ozo's do. */
export function HoloScope({ className, height = 180, views, caption, label, ...rest }: HoloScopeProps) {
  const short = height < 80;
  return (
    <OutputScope {...rest} label={label} height={height} palette={HOLO_SCOPE}
      views={views ?? (short ? (['wave', 'spectrum'] as const) : undefined)}
      caption={caption ?? (short ? undefined : label)}
      className={`holo-scope${className ? ` ${className}` : ''}`} />
  );
}

export type HoloClipProps = Omit<ComponentProps<typeof ClipView>, 'palette'>;

/** ClipView in the Holo look. */
export function HoloClip({ className, ...rest }: HoloClipProps) {
  return <ClipView {...rest} palette={HOLO_CLIP} className={`holo-clip${className ? ` ${className}` : ''}`} />;
}
