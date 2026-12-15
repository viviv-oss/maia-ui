// maia-ui tests for the folder page's balanced grid (gallery/masonry.ts): how many columns fit, how many rows a card
// takes, and that cards land in the shortest column so the columns end about level, wide ones across two.
import { describe, expect, test } from 'bun:test';
import { ROW, columnCount, folderLayout, placeCards, rowSpan } from '../gallery/masonry';

describe('columns and rows', () => {
  test('as many columns of the minimum as fit, one at the least', () => {
    expect(columnCount(1200, 360, 18)).toBe(3);
    expect(columnCount(737, 360, 18)).toBe(1);
    expect(columnCount(738, 360, 18)).toBe(2);
    expect(columnCount(200, 360, 18)).toBe(1);
    expect(columnCount(0, 360, 18)).toBe(1);
    expect(columnCount(Number.NaN, 360, 18)).toBe(1);
  });
  test('a card spans its height plus the gap, in whole rows', () => {
    expect(ROW).toBe(4);
    expect(rowSpan(100, 18)).toBe(30);
    expect(rowSpan(0, 0)).toBe(1);
    expect(rowSpan(-5, 18)).toBe(5);
  });
});

describe('placing', () => {
  test('one tall card and six short ones: the short ones fill the other columns instead of stacking', () => {
    const cards = [{ rows: 300, wide: false }, ...Array.from({ length: 6 }, () => ({ rows: 100, wide: false }))];
    const { spots, heights } = placeCards(cards, 3);
    expect(spots[0]).toEqual({ col: 1, span: 1, row: 1 });
    expect(spots.slice(1).map((s) => s.col)).toEqual([2, 3, 2, 3, 2, 3]);
    expect(heights).toEqual([300, 300, 300]);
  });
  test('each card goes to the shortest column, the leftmost on a tie', () => {
    const { spots } = placeCards([{ rows: 50, wide: false }, { rows: 10, wide: false }, { rows: 20, wide: false }, { rows: 5, wide: false }], 2);
    expect(spots.map((s) => [s.col, s.row])).toEqual([[1, 1], [2, 1], [2, 11], [2, 31]]);
  });
  test('a wide card spans the two neighbouring columns whose taller one is shortest', () => {
    const { spots, heights } = placeCards([{ rows: 40, wide: false }, { rows: 10, wide: false }, { rows: 10, wide: false }, { rows: 30, wide: true }], 3);
    expect(spots[3]).toEqual({ col: 2, span: 2, row: 11 });
    expect(heights).toEqual([40, 40, 40]);
  });
  test('a full card takes every column, under the tallest of them', () => {
    const { spots, heights } = placeCards([{ rows: 40, wide: false }, { rows: 10, wide: false }, { rows: 50, wide: true, full: true }, { rows: 5, wide: false }], 3);
    expect(spots[2]).toEqual({ col: 1, span: 3, row: 41 });
    expect(spots[3]).toEqual({ col: 1, span: 1, row: 91 });
    expect(heights).toEqual([95, 90, 90]);
  });
  test('with one column everything stacks, wide cards too', () => {
    const { spots } = placeCards([{ rows: 10, wide: true }, { rows: 10, wide: false }], 1);
    expect(spots).toEqual([{ col: 1, span: 1, row: 1 }, { col: 1, span: 1, row: 11 }]);
  });
  test('mixed cards end with columns about level', () => {
    const sizes = [120, 40, 60, 200, 80, 30, 90, 50, 70, 110, 45, 65];
    const { heights } = placeCards(sizes.map((rows, i) => ({ rows, wide: i % 5 === 0 })), 3);
    expect(Math.max(...heights) - Math.min(...heights)).toBeLessThanOrEqual(Math.max(...sizes));
  });
});

describe('a folder of mostly wide cards', () => {
  test('gets columns twice the minimum, one card to each, so no column stays empty', () => {
    const wide = [40, 30, 20, 10].map((rows) => ({ rows, wide: true }));
    const narrow = folderLayout(wide, 1283, 360, 18);
    expect(narrow.allWide).toBe(true);
    expect(narrow.cols).toBe(1);
    expect(narrow.spots.every((s) => s.col === 1 && s.span === 1)).toBe(true);
    const broad = folderLayout(wide, 1600, 360, 18);
    expect(broad.cols).toBe(2);
    expect(broad.heights).toEqual([50, 50]);
  });
  test('more than half wide counts; half or fewer keeps the usual columns and spans', () => {
    expect(folderLayout([{ rows: 30, wide: true }, { rows: 30, wide: true }, { rows: 10, wide: false }], 1283, 360, 18).allWide).toBe(true);
    const mixed = folderLayout([{ rows: 30, wide: true }, { rows: 10, wide: false }], 1283, 360, 18);
    expect(mixed.allWide).toBe(false);
    expect(mixed.cols).toBe(3);
    expect(mixed.spots[0]).toEqual({ col: 1, span: 2, row: 1 });
  });
});
