// FindBar (new in maia-ui): the count text, the wrap-around step, the bar's markup and its empty offer.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { FindBar, findLabel, stepIndex } from '../src/components/FindBar';

const noop = () => {};
const bar = (o: Partial<Parameters<typeof FindBar>[0]> = {}) => renderToStaticMarkup(<FindBar open query="sites" onQuery={noop} total={12} index={2} onNext={noop} onPrev={noop} onClose={noop} {...o} />);

describe('FindBar', () => {
  test('says "3 of 12" and nothing for an empty query', () => {
    expect(findLabel('a', 12, 2)).toBe('3 of 12');
    expect(findLabel('', 12, 2)).toBe('');
    expect(findLabel('zz', 0, 0)).toBe('No matches');
    expect(bar()).toContain('3 of 12');
  });
  test('steps wrap in both directions and survive no matches', () => {
    expect(stepIndex(11, 12, 1)).toBe(0);
    expect(stepIndex(0, 12, -1)).toBe(11);
    expect(stepIndex(3, 0, 1)).toBe(0);
  });
  test('closed renders nothing; open is a labelled search landmark the page search skips', () => {
    expect(bar({ open: false })).toBe('');
    const h = bar();
    expect(h).toContain('role="search"');
    expect(h).toContain('data-find-skip');
    expect(h).toContain('aria-label="Next match"');
    expect(h).toContain('aria-label="Previous match"');
    expect(h).toContain('aria-label="Close find"');
  });
  test('the empty offer shows only when a query matches nothing', () => {
    const offer = <button>Search everywhere</button>;
    expect(bar({ total: 0, emptyAction: offer })).toContain('Search everywhere');
    expect(bar({ total: 3, emptyAction: offer })).not.toContain('Search everywhere');
    expect(bar({ total: 0, query: '', emptyAction: offer })).not.toContain('Search everywhere');
  });
});
