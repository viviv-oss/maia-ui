// WavetableView: the crossfaded frame at a position, the caption a person reads, and the markup around the canvas.
// It imports from './WavetableView' directly, so it runs before src/index.ts exports it.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { WavetableView, frameAtPosition, frameNumber, wavetableCaption } from './WavetableView';

const flat = (v: number, n = 4) => new Float32Array(n).fill(v);

describe('frameAtPosition', () => {
  test('the ends are the first and last frames', () => {
    const frames = [flat(0), flat(0.5), flat(1)];
    expect([...frameAtPosition(frames, 0)]).toEqual([0, 0, 0, 0]);
    expect([...frameAtPosition(frames, 1)]).toEqual([1, 1, 1, 1]);
  });
  test('between two frames it crossfades them, and a position out of range is held at the ends', () => {
    const frames = [flat(0), flat(1)];
    expect(frameAtPosition(frames, 0.25)[0]).toBeCloseTo(0.25);
    expect(frameAtPosition(frames, -2)[0]).toBe(0);
    expect(frameAtPosition(frames, 9)[0]).toBe(1);
  });
  test('no frames give an empty frame, and plain arrays work too', () => {
    expect(frameAtPosition([], 0.5).length).toBe(0);
    expect([...frameAtPosition([[0, 1], [1, 0]], 0.5)]).toEqual([0.5, 0.5]);
  });
});

describe('the caption', () => {
  test('frames count from 1, as ozo reads them (64 frames: position 0 is 1, position 1 is 64)', () => {
    expect(frameNumber(0, 64)).toBe(1);
    expect(frameNumber(1, 64)).toBe(64);
    expect(frameNumber(0.5, 64)).toBe(33);
  });
  test('the table name, then the frame', () => {
    expect(wavetableCaption('Basic morph', 0, 64)).toBe('Basic morph · frame 1 of 64');
    expect(wavetableCaption(undefined, 1, 8)).toBe('Frame 8 of 8');
  });
});

describe('WavetableView', () => {
  test('a ScopeFrame 130 px high with the caption in the corner, named as a picture for a screen reader', () => {
    const html = renderToStaticMarkup(<WavetableView frames={[flat(0), flat(1)]} position={1} name="Digital PWM" />);
    expect(html).toContain('class="wavetable-view" role="img" aria-label="Wavetable, Digital PWM · frame 2 of 2"');
    expect(html).toContain('class="scope-frame" style="height:130px"');
    expect(html).toContain('<canvas></canvas>');
    expect(html).toContain('<span class="scope-label">Digital PWM · frame 2 of 2</span>');
  });
  test('the height given', () => {
    expect(renderToStaticMarkup(<WavetableView frames={[flat(0)]} position={0} height={90} />)).toContain('height:90px');
  });
});
