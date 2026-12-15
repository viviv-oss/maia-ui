// The folder page's balanced grid (15 Dec 2026): cards drop, in order, into the column that is shortest right now, and
// a wide card takes the two neighbouring columns whose taller one is shortest. So a folder of mixed-height cards ends
// with its columns about the same height, never one long stack beside empty space. Pure: playground.tsx measures the
// cards and places them on a CSS grid of thin rows (ROW px each) from what this returns.

/** The grid's row unit (px): a card spans ceil((its height + the gap) / ROW) rows. */
export const ROW = 4;

/** How many columns of at least `min` px fit in `width` px with `gap` between them (one at the least). */
export function columnCount(width: number, min: number, gap: number): number {
  if (!Number.isFinite(width) || width <= 0) return 1;
  return Math.max(1, Math.floor((width + gap) / (min + gap)));
}

/** How many grid rows a card of `height` px takes, with the gap under it. */
export const rowSpan = (height: number, gap: number, row = ROW) => Math.max(1, Math.ceil((Math.max(0, height) + gap) / row));

/** `full` takes every column (a card rich enough to lay its own demos out in a grid of their own). */
export interface MasonryCard { rows: number; wide: boolean; full?: boolean }
/** Where a card goes: its first column and how many it spans (1-based, as grid-column takes them), and its first row. */
export interface MasonrySpot { col: number; span: number; row: number }

/** Place the cards in order: each into the shortest column (the leftmost on a tie); a wide card spans two columns (all
 *  of them when there is only one) at the pair whose taller column is shortest, and a full one spans them all. Returns the spots and each column's
 *  height in rows. */
export function placeCards(cards: readonly MasonryCard[], cols: number): { spots: MasonrySpot[]; heights: number[] } {
  const n = Math.max(1, Math.floor(cols));
  const heights = Array.from({ length: n }, () => 0);
  const spots = cards.map((c) => {
    const span = c.full ? n : c.wide ? Math.min(2, n) : 1;
    let best = 0, bestTop = Infinity;
    for (let i = 0; i + span <= n; i++) {
      const top = Math.max(...heights.slice(i, i + span));
      if (top < bestTop) { best = i; bestTop = top; }
    }
    for (let i = best; i < best + span; i++) heights[i] = bestTop + c.rows;
    return { col: best + 1, span, row: bestTop + 1 };
  });
  return { spots, heights };
}

/** A folder's whole layout. When most of its cards are wide (Panels, Data, the Brand kit), wide cards stack two
 *  columns deep and the third stays nearly empty, so such a folder gets columns twice the minimum instead, one card to
 *  each. Only the cards' own wide flags decide it, never their measured heights, so the choice cannot flip-flop. */
export function folderLayout(cards: readonly MasonryCard[], width: number, min: number, gap: number): { cols: number; allWide: boolean; spots: MasonrySpot[]; heights: number[] } {
  const allWide = cards.length > 0 && cards.filter((c) => c.wide || c.full).length * 2 > cards.length;
  const cols = columnCount(width, allWide ? min * 2 + gap : min, gap);
  return { cols, allWide, ...placeCards(allWide ? cards.map((c) => ({ rows: c.rows, wide: false })) : cards, cols) };
}
