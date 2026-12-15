// TimeField is new in maia-ui (15 Dec 2026).
// TimeField: the pure helpers (parse, commit, wrap, typing, keys, steps, AM/PM), the markup on both faces, the empty
// state, disabled, and the stylesheet's tokens, focus edge and reduced-motion path.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  TimeField, commitTimePart, formatTime, from12Hour, parseTime, setTimeHour, setTimeMinute, shownHour, stepTimeHour, stepTimeMinute,
  timeFace, timeHourRange, timePartKey, to12Hour, toggleTimeHalf, typeTimePart, wrapTimePart, type TimeFieldProps,
} from '../src/components/TimeField';

const css = readFileSync(`${import.meta.dir}/../src/styles/time-field.css`, 'utf8');
const noop = () => {};
const field = (o: Partial<TimeFieldProps> = {}) => renderToStaticMarkup(<TimeField label="Starts" value="07:05" hours="24" onChange={noop} {...o} />);
/** The attributes of the input with this aria-label. */
const part = (h: string, name: 'Hour' | 'Minute') => {
  const m = new RegExp(`<input[^>]*aria-label="${name}"[^>]*>`).exec(h);
  if (!m) throw new Error(`no ${name} part`);
  const attr = (a: string) => new RegExp(` ${a}="([^"]*)"`).exec(m[0])?.[1] ?? null;
  return { attr, disabled: / disabled=""/.test(m[0]) };
};
const halfLabel = (h: string) => / class="time-field-half"[^>]*aria-label="([^"]*)"/.exec(h)?.[1] ?? null;
const halfText = (h: string) => /class="time-field-half"[^>]*>([^<]*)<\/button>/.exec(h)?.[1] ?? null;

describe('TimeField helpers', () => {
  test('parseTime accepts HH:MM and rejects everything else', () => {
    expect(parseTime('07:05')).toEqual({ h: 7, m: 5 });
    expect(parseTime('7:05')).toEqual({ h: 7, m: 5 });
    expect(parseTime(' 23:59 ')).toEqual({ h: 23, m: 59 });
    for (const bad of ['', '24:00', '12:60', '12', 'ab:cd', '7:5', null, undefined, 5]) expect(parseTime(bad)).toBeNull();
  });

  test('formatTime pads and round-trips', () => {
    expect(formatTime({ h: 0, m: 5 })).toBe('00:05');
    expect(parseTime(formatTime({ h: 19, m: 30 }))).toEqual({ h: 19, m: 30 });
  });

  test('12-hour conversion: midnight is 12 AM, noon is 12 PM, and every hour round-trips', () => {
    expect(to12Hour(0)).toEqual({ h: 12, pm: false });
    expect(to12Hour(9)).toEqual({ h: 9, pm: false });
    expect(to12Hour(12)).toEqual({ h: 12, pm: true });
    expect(to12Hour(19)).toEqual({ h: 7, pm: true });
    for (let h = 0; h < 24; h++) { const t = to12Hour(h); expect(from12Hour(t.h, t.pm)).toBe(h); }
    expect(timeHourRange('12')).toEqual([1, 12]);
    expect(timeHourRange('24')).toEqual([0, 23]);
  });

  test('timeFace follows the prop and, for system, the locale', () => {
    expect(timeFace('12', 'de-DE')).toBe('12');
    expect(timeFace('24', 'en-US')).toBe('24');
    expect(timeFace('system', 'en-US')).toBe('12');
    expect(timeFace('system', 'de-DE')).toBe('24');
    expect(timeFace(undefined, 'de-DE')).toBe('24');
  });

  test('wrapTimePart wraps on both ends, any distance', () => {
    expect(wrapTimePart(24, 0, 23)).toBe(0);
    expect(wrapTimePart(-1, 0, 23)).toBe(23);
    expect(wrapTimePart(13, 1, 12)).toBe(1);
    expect(wrapTimePart(0, 1, 12)).toBe(12);
    expect(wrapTimePart(-25, 0, 23)).toBe(23);
  });

  test('commitTimePart clamps typed text and keeps the old value for junk', () => {
    expect(commitTimePart('75', 0, 59, 3)).toBe(59);
    expect(commitTimePart('-1', 0, 59, 3)).toBe(1);
    expect(commitTimePart('', 0, 59, 3)).toBe(3);
    expect(commitTimePart('x', 0, 59, 3)).toBe(3);
    expect(commitTimePart('0', 1, 12, 5)).toBe(1);
    expect(commitTimePart('0 7', 0, 23, 5)).toBe(7);
  });

  test('typing: two digits commit, one digit waits unless no second digit fits, non-digits are dropped', () => {
    expect(typeTimePart('1', 23)).toEqual({ draft: '1' });
    expect(typeTimePart('14', 23)).toEqual({ commit: '14' });
    expect(typeTimePart('7', 23)).toEqual({ commit: '7' }); // "7" can't start 70..79 hours
    expect(typeTimePart('2', 23)).toEqual({ draft: '2' });
    expect(typeTimePart('2', 12)).toEqual({ commit: '2' }); // on a 12 face, 20.. is out
    expect(typeTimePart('1', 12)).toEqual({ draft: '1' });
    expect(typeTimePart('5', 59)).toEqual({ draft: '5' });
    expect(typeTimePart('6', 59)).toEqual({ commit: '6' });
    expect(typeTimePart('75', 59)).toEqual({ commit: '75' }); // clamped when committed
    expect(typeTimePart('ab', 59)).toEqual({ draft: '' });
    expect(typeTimePart('1a2b3', 59)).toEqual({ commit: '12' });
  });

  test('keys: Up/Down step, Enter commits, ":" or Right at the end moves on, Backspace on empty or Left at the start goes back', () => {
    const k = (key: string, o: Partial<Parameters<typeof timePartKey>[1]> = {}) => timePartKey(key, { draft: null, atStart: false, atEnd: false, hasPrev: true, ...o });
    expect(k('ArrowUp')).toBe('up');
    expect(k('ArrowDown')).toBe('down');
    expect(k('Enter')).toBe('commit');
    expect(k(':')).toBe('next');
    expect(k('ArrowRight', { atEnd: true })).toBe('next');
    expect(k('ArrowRight')).toBeNull();
    expect(k('Backspace', { draft: '' })).toBe('prev');
    expect(k('Backspace', { draft: '1' })).toBeNull();
    expect(k('Backspace')).toBeNull(); // nothing typed yet: Backspace deletes as usual
    expect(k('ArrowLeft', { atStart: true })).toBe('prev');
    expect(k('ArrowLeft', { atStart: true, hasPrev: false })).toBeNull(); // the hour has nothing before it
    expect(k('5')).toBeNull();
  });

  test('setting a part keeps the other, and an hour typed on a 12 face keeps AM/PM', () => {
    expect(setTimeHour('08:00', 14, '24')).toBe('14:00');
    expect(setTimeMinute('14:00', 45)).toBe('14:45');
    expect(setTimeHour('10:20', 7, '24')).toBe('07:20');
    expect(setTimeHour('19:30', 9, '12')).toBe('21:30');
    expect(setTimeHour('07:30', 12, '12')).toBe('00:30'); // 12 AM
    expect(setTimeMinute('', 5)).toBe('00:05');
    expect(setTimeMinute('10:20', commitTimePart('75', 0, 59, 20))).toBe('10:59');
  });

  test('Up / Down step and wrap each part', () => {
    expect(stepTimeHour('23:59', 1, '24')).toBe('00:59');
    expect(stepTimeMinute('00:59', 1)).toBe('00:00');
    expect(stepTimeMinute('10:00', -1)).toBe('10:59');
  });

  test('stepping a 12-hour face wraps 1..12 and keeps AM/PM (12 PM up is 1 PM, down is 11 PM)', () => {
    expect(stepTimeHour('12:00', 1, '12')).toBe('13:00');
    expect(stepTimeHour('12:00', -1, '12')).toBe('23:00');
    expect(stepTimeHour('11:00', 1, '12')).toBe('00:00'); // 11 AM up is 12 AM on the face
  });

  test('stepping from empty starts at the low or high end', () => {
    expect(stepTimeHour('', -1, '24')).toBe('23:00');
    expect(stepTimeHour('', 1, '24')).toBe('00:00');
    expect(stepTimeMinute('23:00', 1)).toBe('23:01');
    expect(stepTimeMinute('', 1)).toBe('00:00');
    expect(stepTimeMinute('', -1)).toBe('00:59');
  });

  test('AM/PM switches 12 hours each way; the value stays 24-hour', () => {
    expect(toggleTimeHalf('19:30')).toBe('07:30');
    expect(toggleTimeHalf('07:30')).toBe('19:30');
    expect(toggleTimeHalf('00:15')).toBe('12:15');
    expect(shownHour('19:30', '12')).toBe(7);
    expect(shownHour('19:30', '24')).toBe(19);
    expect(shownHour('', '24')).toBeNull();
  });
});

describe('TimeField', () => {
  test('is a named group of hour and minute spinbuttons', () => {
    const h = field();
    expect(h).toContain('role="group"');
    expect(h).toContain('aria-label="Starts"');
    const hr = part(h, 'Hour'), mn = part(h, 'Minute');
    expect(hr.attr('role')).toBe('spinbutton');
    expect(hr.attr('value')).toBe('07');
    expect(hr.attr('aria-valuemin')).toBe('0');
    expect(hr.attr('aria-valuemax')).toBe('23');
    expect(hr.attr('inputMode')).toBe('numeric');
    expect(mn.attr('value')).toBe('05');
    expect(mn.attr('aria-valuenow')).toBe('5');
    expect(h).not.toContain('<button'); // no AM/PM on a 24-hour face
    expect(h).toContain('class="time-field-sep" aria-hidden="true"');
  });

  test('an empty value shows blanks with no valuenow', () => {
    const h = field({ value: '' });
    expect(part(h, 'Hour').attr('value')).toBe('');
    expect(part(h, 'Hour').attr('placeholder')).toBe('--');
    expect(part(h, 'Hour').attr('aria-valuenow')).toBeNull();
    expect(h).toContain('data-empty=""');
  });

  test('12-hour face: 1..12 plus an AM/PM switch', () => {
    const h = field({ value: '19:30', hours: '12' });
    expect(part(h, 'Hour').attr('value')).toBe('07');
    expect(part(h, 'Hour').attr('aria-valuemin')).toBe('1');
    expect(part(h, 'Hour').attr('aria-valuemax')).toBe('12');
    expect(halfLabel(h)).toBe('PM, press to switch');
    expect(part(h, 'Hour').attr('aria-valuetext')).toBe('7 PM');
    expect(part(field({ value: '07:30' }), 'Hour').attr('aria-valuetext')).toBeNull(); // a 24 face needs no text
    expect(part(field({ value: '', hours: '12' }), 'Hour').attr('aria-valuetext')).toBeNull();
    expect(halfLabel(field({ value: '07:30', hours: '12' }))).toBe('AM, press to switch');
  });

  test('midnight and noon on a 12-hour face read 12 AM and 12 PM', () => {
    const a = field({ value: '00:15', hours: '12' }), b = field({ value: '12:15', hours: '12' });
    expect(part(a, 'Hour').attr('value')).toBe('12');
    expect(halfText(a)).toBe('AM');
    expect(part(b, 'Hour').attr('value')).toBe('12');
    expect(halfText(b)).toBe('PM');
  });

  test("hours='system' follows the locale", () => {
    const us = field({ value: '19:30', hours: 'system', locale: 'en-US' });
    expect(part(us, 'Hour').attr('value')).toBe('07');
    expect(halfText(us)).toBe('PM');
    const de = renderToStaticMarkup(<TimeField label="Starts" value="19:30" onChange={noop} locale="de-DE" />);
    expect(part(de, 'Hour').attr('value')).toBe('19');
    expect(de).not.toContain('<button');
  });

  test('disabled disables every part', () => {
    const h = field({ value: '07:30', hours: '12', disabled: true });
    expect(part(h, 'Hour').disabled).toBe(true);
    expect(part(h, 'Minute').disabled).toBe(true);
    expect(h).toMatch(/<button[^>]*disabled=""[^>]*class="time-field-half"|<button[^>]*class="time-field-half"[^>]*disabled=""/);
    expect(h).toContain('data-disabled="true"');
  });

  test('id goes on the hour; showLabel draws the label above, once for the eye', () => {
    expect(part(field({ id: 'start' }), 'Hour').attr('id')).toBe('start');
    expect(field()).not.toContain('time-field-label');
    const h = field({ showLabel: true });
    expect(h).toContain('class="time-field-row"');
    expect(h).toContain('<span class="time-field-label" aria-hidden="true">Starts</span>');
  });
});

describe('TimeField styles', () => {
  test('maia tokens only: no raw colours', () => {
    expect(css).not.toMatch(/#[0-9a-fA-F]{3,8}\b/);
    expect(css).not.toMatch(/rgba?\(/);
    for (const t of ['--control-height', '--hairline-soft', '--radius-pill', '--ease', '--mono', '--control-text']) expect(css).toContain(`var(${t})`);
  });
  test('a holo spectrum edge shows while it has focus; a visible focus ring on AM/PM', () => {
    expect(css).toMatch(/--_tf-edge: var\(--time-field-edge, linear-gradient\(90deg, transparent, var\(--accent\)[^;]*var\(--accent-2\)/);
    expect(css).toMatch(/\.time-field:focus-within::after \{ opacity: 1; \}/);
    expect(css).toMatch(/\.time-field-half:focus-visible \{[^}]*box-shadow: var\(--focus-ring\)/);
  });
  test('reduced motion and Calm turn transitions off; touch targets reach 44 px', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .time-field, .time-field::after, .time-field-part, .time-field-half { transition: none; } }');
    expect(css).toContain('html:is([data-motion="reduce"], [data-calm="on"])');
    expect(css).toMatch(/@media \(pointer: coarse\) \{\s*\.time-field \{ height: 44px; \}/);
    expect(css).toContain('@media (forced-colors: active)');
    expect(css).toMatch(/@media \(forced-colors: active\) \{[^}]*\}[^@]*\.time-field-part \{ border-color: Canvas; \}/);
  });
});
