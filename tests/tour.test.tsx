// Tour (new in maia-ui): the card stays in the window and off its control, and a waiting step has no Next.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { Tour, placeTourCard } from '../src/components/Tour';

const card = { width: 320, height: 160 };
describe('placeTourCard', () => {
  test('never leaves the window, and never covers the control when there is room', () => {
    for (const view of [{ width: 1440, height: 810 }, { width: 390, height: 844 }]) for (let x = 0; x < view.width; x += 37) for (let y = 0; y < view.height - 44; y += 37) {
      const t = { left: x, top: y, width: 44, height: 44 }, p = placeTourCard(t, card, view);
      expect(p.left).toBeGreaterThanOrEqual(0); expect(p.left + card.width).toBeLessThanOrEqual(view.width);
      expect(p.top).toBeGreaterThanOrEqual(0); expect(p.top + card.height).toBeLessThanOrEqual(view.height);
      expect(p.left < x + 44 && p.left + card.width > x && p.top < y + 44 && p.top + card.height > y).toBe(false);
    }
  });
  test('no control: the middle', () => expect(placeTourCard(null, card, { width: 1000, height: 600 })).toEqual({ left: 340, top: 220 }));
});
describe('Tour', () => {
  const noop = () => {};
  test('closed renders nothing', () => expect(renderToStaticMarkup(<Tour open={false} steps={[{ title: 'a', body: 'b' }]} onClose={noop} />)).toBe(''));
  test('a step counts, names itself and can be skipped; the last one finishes', () => {
    const h = renderToStaticMarkup(<Tour open steps={[{ title: 'Play', body: 'Press it' }, { title: 'x', body: 'y' }]} onClose={noop} label="Page tour" />);
    expect(h).toContain('1 of 2'); expect(h).toContain('aria-label="Page tour"'); expect(h).toContain('Skip the tour'); expect(h).toContain('>Next<');
    expect(renderToStaticMarkup(<Tour open steps={[{ title: 'Play', body: 'b' }]} onClose={noop} finishLabel="Enjoy" />)).toContain('>Enjoy<');
  });
  test('a step waiting to be done has no Next, but can still be skipped', () => {
    const h = renderToStaticMarkup(<Tour open steps={[{ title: 'Play', body: 'b', done: false }, { title: 'x', body: 'y' }]} onClose={noop} />);
    expect(h).not.toContain('>Next<'); expect(h).toContain('Skip the tour');
  });
});
