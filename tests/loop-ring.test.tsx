// LoopRing (merope snapshot/flow-engine style, new in maia-ui): the segment folding, the angles, the frame rates under
// the calm settings, and the names a screen reader hears.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as r from '../src/components/LoopRing';

describe('LoopRing', () => {
  test('segments fold the loop: max of hi, min of lo; empty is flat', () => {
    const p = { lo: [-0.2, -0.9, -0.1, -0.4], hi: [0.3, 0.5, 0.8, 0.1], count: 4 };
    const s = r.ringSegments(p, 2);
    expect([...s.hi].map((x) => +x.toFixed(2))).toEqual([0.5, 0.8]);
    expect([...s.lo].map((x) => +x.toFixed(2))).toEqual([-0.9, -0.4]);
    expect([...r.ringSegments(null, 3).hi]).toEqual([0, 0, 0]);
    expect(r.ringSegments(p, 8).hi.length).toBe(8);
  });
  test('angles: the top is the start, clockwise; reverse runs the other way', () => {
    expect(r.ringAngle(0)).toBeCloseTo(-Math.PI / 2);
    expect(r.ringAngle(0.25)).toBeCloseTo(0);
    expect(r.ringAngle(0.25, true)).toBeCloseTo(Math.PI);
    expect(r.ringAngle(1.25)).toBeCloseTo(0);
  });
  test('frame rates: 30 moving, calm under Reduce Motion and Calm, 2 in Performance, none when still or hidden', () => {
    const e = { state: 'playing' as const, visible: true, hidden: false, reduceMotion: false, calm: false, performance: false };
    expect(r.ringFps(e)).toBe(30);
    expect(r.ringFps({ ...e, reduceMotion: true })).toBe(4);
    expect(r.ringFps({ ...e, calm: true })).toBe(4);
    expect(r.ringFps({ ...e, performance: true })).toBe(2);
    expect(r.ringFps({ ...e, state: 'stopped' })).toBe(0);
    expect(r.ringFps({ ...e, state: 'empty' })).toBe(0);
    expect(r.ringFps({ ...e, visible: false })).toBe(0);
  });
  test('names: the label, the state and the detail', () => {
    const h = renderToStaticMarkup(<r.LoopRing peaks={() => null} state="overdub" label="Track 2" detail="4 bars" />);
    expect(h).toContain('aria-label="Track 2: overdubbing, 4 bars"');
    expect(h).toContain('data-variant="ring"');
    const s = renderToStaticMarkup(<r.LoopRing peaks={() => null} state="empty" label="Track 3" variant="strip" colour="var(--track-4)" />);
    expect(s).toContain('data-variant="strip"');
    expect(s).toContain('--lr-wave:var(--track-4)');
    expect(r.ringWords('armed')).toBe('waiting to record');
  });
});

describe('LoopRing as a button', () => {
  test('onPress makes one toggle button named for the ring, with its caption', () => {
    const h = renderToStaticMarkup(<r.LoopRing peaks={() => null} state="playing" label="Track 1" detail="2 bars" onPress={() => {}} pressed caption="1 play" title="Select" />);
    expect(h).toContain('<button');
    expect(h).toContain('aria-pressed="true"');
    expect(h).toContain('aria-label="Track 1: playing, 2 bars"');
    expect(h).toContain('loop-ring-cap');
    expect(h).not.toContain('role="img"');
  });
});
