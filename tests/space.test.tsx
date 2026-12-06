// MapSpacePad, SpacePad and spaceMath: projection, drag on a plane, semantic zoom in pixels, visits and Explore.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  DEFAULT_CAMERA, MapSpacePad, XYPad, exploreTarget, heardCount, labelLeft, paletteAt, spaceDrag, spaceProject, spaceWords, spaceZoom,
  visitAdd, visitHeat, zoomMarks, type SpacePoint,
} from '../src/index';
import { SpacePad } from '../src/components/SpacePad';

const PTS: SpacePoint[] = [
  { id: 'house', label: 'House', x: 0.3, y: 0.5, z: 0.6, w: 0.2 },
  { id: 'deep', label: 'Deep house', x: 0.27, y: 0.45, z: 0.6, w: 0.4, parent: 'house', heat: 0.8, loved: true },
  { id: 'tech', label: 'Tech house', x: 0.32, y: 0.47, z: 0.7, w: 0.3, parent: 'house' },
  { id: 'dnb', label: 'Drum and bass', x: 0.9, y: 0.5, z: 0.85, w: 0.6 },
  { id: 'liquid', label: 'Liquid', x: 0.95, y: 0.62, z: 0.6, w: 0.9, parent: 'dnb' },
];

describe('spaceProject', () => {
  test('flat is exactly the XYPad field: x across, y up, z ignored', () => {
    const cam = { ...DEFAULT_CAMERA, flat: 1 };
    const p = spaceProject({ x: 0.25, y: 0.75, z: 0.9 }, cam, 400, 300);
    expect(p.sx).toBeCloseTo(100);
    expect(p.sy).toBeCloseTo(75);
    expect(p.scale).toBeCloseTo(1);
    expect(spaceProject({ x: 0.25, y: 0.75, z: 0.1 }, cam, 400, 300).sx).toBeCloseTo(100);
  });

  test('in Space, z changes where a point lands and its depth', () => {
    const a = spaceProject({ x: 0.5, y: 0.5, z: 0 }, DEFAULT_CAMERA, 400, 300);
    const b = spaceProject({ x: 0.5, y: 0.5, z: 1 }, DEFAULT_CAMERA, 400, 300);
    expect(Math.abs(a.sx - b.sx) + Math.abs(a.sy - b.sy)).toBeGreaterThan(20);
    expect(b.depth).toBeGreaterThan(a.depth);
    expect(b.scale).toBeLessThan(a.scale);
  });

  test('every corner of the box stays inside the view', () => {
    for (const x of [0, 1]) for (const y of [0, 1]) for (const z of [0, 1]) {
      const p = spaceProject({ x, y, z }, DEFAULT_CAMERA, 400, 300);
      expect(p.sx).toBeGreaterThan(0); expect(p.sx).toBeLessThan(400);
      expect(p.sy).toBeGreaterThan(0); expect(p.sy).toBeLessThan(300);
    }
  });
});

describe('spaceDrag', () => {
  test('a drag moves the point under the finger on its own z plane', () => {
    const from = { x: 0.4, y: 0.5, z: 0.3 };
    const o = spaceProject(from, DEFAULT_CAMERA, 400, 300);
    const to = spaceDrag(from, 30, -20, DEFAULT_CAMERA, 400, 300);
    const q = spaceProject(to, DEFAULT_CAMERA, 400, 300);
    expect(to.z).toBe(0.3);
    expect(q.sx - o.sx).toBeCloseTo(30, -0.5);
    expect(q.sy - o.sy).toBeCloseTo(-20, -0.5);
  });
  test('flat: a drag is the plain field move', () => {
    const to = spaceDrag({ x: 0.5, y: 0.5, z: 0.5 }, 40, 30, { ...DEFAULT_CAMERA, flat: 1 }, 400, 300);
    expect(to.x).toBeCloseTo(0.6);
    expect(to.y).toBeCloseTo(0.4);
  });
});

describe('spaceZoom', () => {
  test('families always show and keep their label; far children fade out', () => {
    const ms = spaceZoom(PTS, { x: 0.28, y: 0.46, z: 0.6 }, DEFAULT_CAMERA, 320, 240);
    const by = (id: string) => ms.find((m) => m.id === id)!;
    expect(by('house').presence).toBe(1);
    expect(by('deep').presence).toBe(1);
    expect(by('liquid').presence).toBe(0);
  });
  test('shown labels never overlap and never run past the field', () => {
    const many: SpacePoint[] = Array.from({ length: 40 }, (_, i) => ({ id: `g${i}`, label: `Genre number ${i}`, x: (i % 8) / 8 + 0.05, y: Math.floor(i / 8) / 5 + 0.1, z: 0.5, parent: i % 5 ? `g${i - (i % 5)}` : undefined }));
    const w = 300, h = 225;
    const ms = spaceZoom(many, { x: 0.5, y: 0.5, z: 0.5 }, { ...DEFAULT_CAMERA, flat: 1 }, w, h, { labels: 6 });
    const boxes = ms.filter((m) => m.showLabel).map((m) => { const lw = m.label.length * 6; const x0 = labelLeft(m.p.sx, lw, w); return { x0, x1: x0 + lw, y0: m.p.sy - 18, y1: m.p.sy - 6 }; });
    expect(boxes.length).toBeGreaterThan(2);
    for (const b of boxes) { expect(b.x0).toBeGreaterThanOrEqual(2); expect(b.x1).toBeLessThanOrEqual(w - 2 + 1e-6); }
    for (let i = 0; i < boxes.length; i++) for (let j = i + 1; j < boxes.length; j++) {
      const a = boxes[i]!, b = boxes[j]!;
      expect(a.x0 < b.x1 && a.x1 > b.x0 && a.y0 < b.y1 && a.y1 > b.y0).toBe(false);
    }
  });
});

describe('visits and Explore', () => {
  test('time is shared by blend weight; heat is soft and capped', () => {
    const log = visitAdd({}, [{ id: 'a', w: 0.75 }, { id: 'b', w: 0.25 }], 40);
    expect(log).toEqual({ a: 30, b: 10 });
    expect(visitHeat(0)).toBe(0);
    expect(visitHeat(60)).toBeGreaterThan(0);
    expect(visitHeat(600)).toBe(1);
    expect(visitHeat(36000)).toBe(1);
    expect(heardCount(log, ['a', 'b', 'c'])).toBe(1);
  });
  test('Explore heads for the nearest unheard point, not a heard one or the far corner', () => {
    const pts = [{ id: 'here', x: 0.5, y: 0.5 }, { id: 'heard', x: 0.55, y: 0.5 }, { id: 'new-near', x: 0.6, y: 0.55 }, { id: 'new-far', x: 0.05, y: 0.05 }];
    expect(exploreTarget(pts, { heard: 900 }, { x: 0.5, y: 0.5 })!.id).toBe('new-near');
    expect(exploreTarget(pts, { heard: 900 }, { x: 0.5, y: 0.5 }, ['new-near'])!.id).toBe('new-far');
  });
});

test('paletteAt blends the stops', () => {
  expect(paletteAt(['#000000', '#ffffff'], 0)).toBe('rgb(0, 0, 0)');
  expect(paletteAt(['#000000', '#ffffff'], 0.5)).toBe('rgb(128, 128, 128)');
  expect(paletteAt(['#7cf3ff', '#a99bff', '#ff8fd6', '#ffd59a'], 1)).toBe('rgb(255, 213, 154)');
});

test('spaceWords names all three axes', () => {
  expect(spaceWords('UK drill', { x: 0.62, y: 0.4, z: 0.7 }, { x: ['slow', 'fast'], y: ['dark', 'bright'], z: ['sparse', 'dense'] }))
    .toBe('UK drill. slow to fast 62%, dark to bright 40%, sparse to dense 70%');
});

describe('markup', () => {
  test('MapSpacePad: Map by default, a Map / Space toggle, the readout, heat and loved marks', () => {
    const html = renderToStaticMarkup(<MapSpacePad label="Genre matrix" x={0.28} y={0.46} z={0.6} display="Deep house" onChange={() => {}} points={PTS} xAxis={['slow', 'fast']} yAxis={['dark', 'bright']} footer={<span>3 of 5 heard</span>} />);
    expect(html).toContain('data-mode="map"');
    expect(html).toContain('role="radiogroup" aria-label="Genre matrix view"');
    expect(html).toContain('>Space<');
    expect(html).toContain('class="map-space-readout"');
    expect(html).toContain('--heat:0.800');
    expect(html).toContain('data-loved=""');
    expect(html).toContain('3 of 5 heard');
    // bare: no second label row inside the pad
    expect(html.match(/slider-label/g)!.length).toBe(1);
  });
  test('XYPad is unchanged by default; edge marks anchor inward', () => {
    const html = renderToStaticMarkup(<XYPad label="Pad" x={0.5} y={0.5} display="mid" onChange={() => {}} marks={[{ id: 'a', label: 'Edge', x: 0.95, y: 0.5 }]} />);
    expect(html).toContain('class="xy-row"');
    expect(html).toContain('class="slider-label">Pad<');
    expect(html).toContain('data-edge="end"');
  });
  test('zoomMarks with the field size hides more labels on a narrow field', () => {
    const pts = PTS.map(({ id, label, x, y, parent }) => ({ id, label, x, y, parent }));
    const wide = zoomMarks(pts, { x: 0.3, y: 0.47 }, { fieldPx: { width: 800, height: 600 } }).filter((m) => m.showLabel).length;
    const narrow = zoomMarks(pts, { x: 0.3, y: 0.47 }, { fieldPx: { width: 160, height: 120 } }).filter((m) => m.showLabel).length;
    expect(narrow).toBeLessThan(wide);
  });
  test('SpacePad: a named slider whose valuetext includes z, and a depth slider', () => {
    const html = renderToStaticMarkup(<SpacePad label="Genre matrix" x={0.5} y={0.5} z={0.7} display="Techno" onChange={() => {}} points={PTS} xAxis={['slow', 'fast']} yAxis={['dark', 'bright']} zAxis={['sparse', 'dense']} wAxis={['dry', 'airy']} />);
    expect(html).toContain('aria-label="Genre matrix (space)"');
    expect(html).toContain('aria-valuemin="0" aria-valuemax="100" aria-valuenow="50"');
    expect(html).toContain('aria-valuetext="Techno. slow to fast 50%, dark to bright 50%, sparse to dense 70%"');
    expect(html).toContain('sparse → dense');
    expect(html).toContain('dry <i');
  });
});
