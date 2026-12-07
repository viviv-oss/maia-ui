// MediaFrame and MonthCalendar.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';
import { monthDays, shiftMonth } from '../src/components/Media';

describe('MediaFrame', () => {
  test('a still keeps its ratio and alt, captioned with its size', () => {
    const out = renderToStaticMarkup(<ui.MediaFrame src="/f/square-1080x1080.png" alt="The ozo mark on black" width={1080} height={1080} />);
    expect(out).toContain('<img');
    expect(out).toContain('alt="The ozo mark on black"');
    expect(out).toContain('aspect-ratio:1080 / 1080');
    expect(out).toContain('1080×1080');
  });
  test('a loop is a muted, inline, looping video named for screen readers', () => {
    const out = renderToStaticMarkup(<ui.MediaFrame src="/f/story-1080x1920.mp4" alt="Holo swirl loop" width={1080} height={1920} label="story" />);
    expect(out).toContain('<video');
    expect(out).toContain('aria-label="Holo swirl loop"');
    expect(out).toMatch(/muted=""/);
    expect(out).toMatch(/loop=""/);
    expect(out.toLowerCase()).toContain('playsinline');
    expect(out).toContain('>story<');
    // A looping, moving video must be pausable (WCAG 2.2.2).
    expect(out).toContain('aria-label="Pause Holo swirl loop"');
  });
  test('a still has no pause button, and with onOpen the pause button sits beside the open button, not inside it', () => {
    expect(renderToStaticMarkup(<ui.MediaFrame src="/a.png" alt="A" />)).not.toContain('media-frame-pause');
    const out = renderToStaticMarkup(<ui.MediaFrame src="/a.mp4" alt="Loop" onOpen={() => {}} />);
    expect(out).toMatch(/<\/button><button[^>]*class="[^"]*media-frame-pause/);
  });
  test('a loop with a poster: the poster while it loads, and under reduced motion only the still (no video, no pause)', () => {
    const moving = renderToStaticMarkup(<ui.MediaFrame src="/a.mp4" alt="ziriz playing" poster="/a.jpg" reducedMotion={false} />);
    expect(moving).toContain('<video');
    expect(moving).toContain('poster="/a.jpg"');
    const still = renderToStaticMarkup(<ui.MediaFrame src="/a.mp4" alt="ziriz playing" poster="/a.jpg" reducedMotion />);
    expect(still).not.toContain('<video');
    expect(still).toContain('<img');
    expect(still).toContain('src="/a.jpg"');
    expect(still).toContain('alt="ziriz playing"');
    expect(still).not.toContain('media-frame-pause');
  });
  test('reduced motion without a poster keeps the video, still, with controls', () => {
    const out = renderToStaticMarkup(<ui.MediaFrame src="/a.mp4" alt="Loop" reducedMotion />);
    expect(out).toContain('<video');
    expect(out).toContain('controls=""');
    expect(out).not.toContain('autoPlay');
  });
  test('fill: full width, cropped, no maxHeight cap', () => {
    const out = renderToStaticMarkup(<ui.MediaFrame src="/a.png" alt="A" width={16} height={9} fill />);
    expect(out).toContain('media-frame is-fill');
    expect(out).toContain('aspect-ratio:16 / 9');
    expect(out).not.toContain('max-height');
  });
  test('with onOpen it is a pressed-state button', () => {
    const out = renderToStaticMarkup(<ui.MediaFrame src="/a.png" alt="A" onOpen={() => {}} selected />);
    expect(out).toContain('<button type="button" class="media-frame-open" aria-pressed="true" aria-label="Open A"');
    expect(out).toContain('media-frame selected');
  });
});

describe('MonthCalendar', () => {
  test('monthDays: whole weeks, Monday first by default', () => {
    const dec = monthDays('2026-12');            // 1 Dec 2026 is a Tuesday
    expect(dec[0]).toEqual([null, '2026-12-01', '2026-12-02', '2026-12-03', '2026-12-04', '2026-12-05', '2026-12-06']);
    expect(dec.every((w) => w.length === 7)).toBe(true);
    expect(dec.flat().filter(Boolean).length).toBe(31);
    expect(monthDays('2026-12', 0)[0]![2]).toBe('2026-12-01');
    expect(monthDays('2027-02').flat().filter(Boolean).length).toBe(28);
  });
  test('shiftMonth crosses years', () => {
    expect(shiftMonth('2026-12', 1)).toBe('2027-01');
    expect(shiftMonth('2027-01', -1)).toBe('2026-12');
  });
  test('days are named buttons with today, marks and the pick', () => {
    const out = renderToStaticMarkup(<ui.MonthCalendar label="Post calendar" month="2026-12" onMonthChange={() => {}} today="2026-12-06" selected="2026-12-08" marks={{ '2026-12-08': { count: 2, title: 'Bluesky, X' }, '2026-12-03': { done: true } }} />);
    expect(out).toContain('aria-label="6 December 2026, today"');
    expect(out).toContain('aria-label="8 December 2026, 2 planned, Bluesky, X"');
    expect(out).toContain('aria-label="3 December 2026, 1 planned, done"');
    expect(out).toContain('aria-label="Previous month"');
    expect(out).toContain('Post calendar: </span>December 2026');
    expect((out.match(/aria-pressed="true"/g) ?? []).length).toBe(1);
  });
});
