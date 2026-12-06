// ClipSlot, SessionGrid, TrackHeader and ClipLanes' lane heads (new in maia-ui): names a screen reader hears, states,
// the one tab stop, and the ruler thinning.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ClipSlot, SessionGrid, TrackHeader, rulerMarks, slotName, slotWords } from '../src/components/Session';
import { ClipLanes } from '../src/components/Tracker';

describe('ClipSlot', () => {
  test('names: clip, track, scene and state; empty slots offer stop while the track plays', () => {
    expect(slotName({ label: 'Low', state: 'playing', detail: '4 bars' }, 'Bass', 'Drop')).toBe('Low on Bass, Drop: playing, 4 bars');
    expect(slotName(null, 'Bass', 'Intro')).toBe('Bass, Intro: empty');
    expect(slotName(null, 'Bass', 'Intro', true)).toBe('Bass, Intro: empty, press to stop Bass');
    expect(slotWords('queued')).toBe('starts on the next launch');
    expect(slotWords('stopping')).toBe('stops on the next launch');
  });
  test('a real button with its state, colour and progress', () => {
    const h = renderToStaticMarkup(<ClipSlot cell={{ label: 'Low', state: 'playing', progress: 0.5, color: 'var(--track-3)' }} track="Bass" scene="Drop" />);
    expect(h).toContain('<button');
    expect(h).toContain('data-state="playing"');
    expect(h).toContain('aria-pressed="true"');
    expect(h).toContain('--slot:var(--track-3)');
    expect(h).toContain('scaleX(0.5)');
    const e = renderToStaticMarkup(<ClipSlot cell={null} track="Bass" scene="Drop" trackPlaying />);
    expect(e).toContain('data-state="empty"');
    expect(e).not.toContain('aria-pressed');
    expect(e).toContain('■');
  });
});

describe('SessionGrid', () => {
  const tracks = [{ id: 'a', label: 'Drums', playing: true }, { id: 'b', label: 'Bass' }];
  const scenes = [{ id: '1', label: 'Intro', state: 'playing' as const }, { id: '2', label: 'Drop' }];
  const html = renderToStaticMarkup(
    <SessionGrid label="Session" tracks={tracks} scenes={scenes}
      cell={(t, s) => (t === 0 && s === 0 ? { label: 'Beat', state: 'playing' } : t === 1 && s === 1 ? { label: 'Low', state: 'queued' } : null)} />,
  );
  test('a grid: a header row, a row per scene, a foot row with stops', () => {
    expect(html).toContain('role="grid"');
    expect(html).toContain('aria-rowcount="4"');
    expect(html.match(/role="gridcell"/g)?.length).toBe(6);
    expect(html).toContain('aria-label="Launch scene Intro, playing"');
    expect(html).toContain('aria-label="Stop Drums"');
    expect(html).toContain('aria-label="Stop every track"');
  });
  test('one tab stop among the slots', () => {
    const tabbable = html.match(/class="clip-slot"[^>]*tabindex="0"/g) ?? [];
    expect(tabbable.length).toBe(1);
    expect(html).toContain('data-pos="1:1"');
  });
  test('custom heads replace the plain name', () => {
    const h = renderToStaticMarkup(<SessionGrid label="S" tracks={tracks} scenes={scenes} cell={() => null} head={(tr) => <TrackHeader label={tr.label} onMute={() => {}} />} />);
    expect(h).toContain('aria-label="Mute Drums"');
    expect(h).not.toContain('sg-trackname');
  });
});

describe('TrackHeader', () => {
  test('only the buttons with handlers, pressed by state', () => {
    const h = renderToStaticMarkup(<TrackHeader label="Bass" detail="wubuw" muted soloed={false} onMute={() => {}} onSolo={() => {}} level={0.25} />);
    expect(h).toContain('aria-label="Mute Bass"');
    expect(h).toContain('aria-pressed="true"');
    expect(h).toContain('aria-label="Solo Bass"');
    expect(h).not.toContain('Arm Bass');
    expect(h).toContain('scaleX(0.25)');
    expect(h).toContain('wubuw');
  });
});

describe('rulerMarks', () => {
  test('a mark a bar when there is room, thinned when zoomed out', () => {
    expect(rulerMarks(16, 16).map((m) => m.label)).toEqual(['1', '2', '3', '4']);
    expect(rulerMarks(64, 2).map((m) => m.at)).toEqual([0, 32]);
    expect(rulerMarks(32, 8).map((m) => m.at)).toEqual([0, 8, 16, 24]);
  });
});

describe('ClipLanes laneHead', () => {
  test('lane heads render in place of the hidden labels', () => {
    const h = renderToStaticMarkup(<ClipLanes label="Arr" lanes={[{ id: 'a', label: 'Bass' }]} length={16} unitWidth={8} clips={[]}
      laneHead={(l) => <TrackHeader label={l.label} inline onSolo={() => {}} />} />);
    expect(h).toContain('cl-heads');
    expect(h).toContain('aria-label="Solo Bass"');
    const plain = renderToStaticMarkup(<ClipLanes label="Arr" lanes={[{ id: 'a', label: 'Bass' }]} length={16} unitWidth={8} clips={[]} />);
    expect(plain).toContain('class="cl-labels" aria-hidden="true"');
  });
});
