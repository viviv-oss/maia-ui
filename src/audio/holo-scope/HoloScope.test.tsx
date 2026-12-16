// HoloScope and HoloClip: the Holo palette and the markup each dress adds.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

describe('the Holo dress', () => {
  test('the palettes are the viviv spectrum with a pale cyan core', () => {
    expect(ui.HOLO_SCOPE.stops).toEqual(ui.VIVIV_HUES);
    expect(ui.HOLO_CLIP.core).toBe('#d8fbff');
  });
  test('a tall scope wears holo-scope and shows its caption', () => {
    const html = renderToStaticMarkup(<ui.HoloScope label="Output" live={false} sources={() => []} height={180} />);
    expect(html).toContain('holo-scope');
    expect(html).toContain('Output');
  });
  test('a card preview offers only wave and spectrum', () => {
    const html = renderToStaticMarkup(<ui.HoloScope label="robor output" live={false} sources={() => []} height={56} />);
    expect(html).not.toContain('Waterfall');
  });
  test('a clip wears holo-clip', () => {
    const html = renderToStaticMarkup(<ui.HoloClip label="The break" channels={[new Float32Array(64)]} />);
    expect(html).toContain('clip-view holo-clip');
  });
});
