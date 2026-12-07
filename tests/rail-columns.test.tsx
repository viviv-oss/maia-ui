import { describe, expect, test } from 'bun:test';
import { foldCount, RAIL_COLUMN_FOLDED } from '../src/components/RailColumns';

describe('foldCount', () => {
  test('nothing folds when the columns fit', () => expect(foldCount([168, 220, 260], 700)).toBe(0));
  test('earliest columns fold first', () => expect(foldCount([168, 220, 260], 560)).toBe(1));
  test('the last column never folds', () => expect(foldCount([168, 220, 260], 10)).toBe(2));
  test('folded width is the glyph header', () => expect(foldCount([200, 200], 200 + RAIL_COLUMN_FOLDED)).toBe(1));
});
