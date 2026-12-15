// Calendar is new in maia-ui (15 Dec 2026).
// Calendar, WeekStrip and DatePicker: the date maths (DST-safe, week starts, ISO weeks), the keyboard moves, range
// picks, marks and heat, the grid's markup and roles, the field and its popover, and the still path in the stylesheet.
import { afterEach, describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  Calendar, DatePicker, WeekStrip, calendarCanStep, calendarDates as D, calendarDayLabel, calendarHeat, calendarHeatShade,
  calendarMonthOff, calendarMove, calendarRangePick, datePickerKey, datePickerParse, weekStripLabel,
} from '../src/components/Calendar';

const css = readFileSync(`${import.meta.dir}/../src/styles/calendar.css`, 'utf8');
const TODAY = '2026-12-15';
/** The opening tag of a day cell in the markup. */
const cell = (h: string, k: string) => h.match(new RegExp(`<button[^>]*data-day="${k}"[^>]*>`))?.[0] ?? '';
const days = (h: string) => [...h.matchAll(/data-day="([\d-]+)"/g)].map((m) => m[1]);
const heads = (h: string) => [...h.matchAll(/role="columnheader"[^>]*aria-label="([^"]+)"/g)].map((m) => m[1]);
const cal = (p: Parameters<typeof Calendar>[0] = {}) => renderToStaticMarkup(<Calendar today={TODAY} locale="en-US" weekStart={1} {...p} />);

describe('calendar dates', () => {
  test('toKey pads, takes a 0-based month, and parseKey reverses it', () => {
    expect(D.toKey(2026, 0, 5)).toBe('2026-01-05');
    expect(D.toKey(987, 11, 31)).toBe('0987-12-31');
    expect(D.parseKey('2026-12-15')).toEqual({ y: 2026, m: 11, d: 15 });
  });
  test('isKey accepts only real days in YYYY-MM-DD form', () => {
    for (const k of ['2026-02-28', '2024-02-29']) expect(D.isKey(k)).toBe(true);
    for (const k of ['2026-02-29', '2026-02-30', '2026-13-01', '2026-00-10', '2026-1-5', '', undefined, 20260101]) expect(D.isKey(k)).toBe(false);
  });
  test('localKey reads the local day of a Date', () => {
    expect(D.localKey(new Date(2026, 6, 4, 23, 59))).toBe('2026-07-04');
    expect(D.localKey(new Date(2026, 6, 4, 0, 0))).toBe('2026-07-04');
  });
  test('monthOf, daysInMonth (leap years and centuries) and clampKey', () => {
    expect(D.monthOf('2026-12-15')).toBe('2026-12-01');
    expect(D.daysInMonth(2026, 1)).toBe(28); expect(D.daysInMonth(2024, 1)).toBe(29);
    expect(D.daysInMonth(1900, 1)).toBe(28); expect(D.daysInMonth(2000, 1)).toBe(29); expect(D.daysInMonth(2026, 11)).toBe(31);
    expect(D.clampKey('2026-01-01', '2026-02-01', '2026-03-01')).toBe('2026-02-01');
    expect(D.clampKey('2026-04-01', '2026-02-01', '2026-03-01')).toBe('2026-03-01');
    expect(D.clampKey('2026-02-15', '2026-02-01', '2026-03-01')).toBe('2026-02-15');
    expect(D.clampKey('2026-02-15')).toBe('2026-02-15');
  });
  test('addDays crosses month and year ends, both ways', () => {
    expect(D.addDays('2026-01-31', 1)).toBe('2026-02-01');
    expect(D.addDays('2026-12-31', 1)).toBe('2027-01-01');
    expect(D.addDays('2027-01-01', -1)).toBe('2026-12-31');
    expect(D.addDays('2024-02-28', 1)).toBe('2024-02-29');
    expect(D.addDays('2026-02-28', 1)).toBe('2026-03-01');
    expect(D.addDays('2026-06-15', 365)).toBe('2027-06-15');
  });
  test('every daylight saving switch is still exactly one day', () => {
    for (const k of ['2026-03-08', '2026-11-01', '2026-03-29', '2026-10-25', '2026-04-05', '2026-10-04']) {
      expect(D.addDays(D.addDays(k, -1), 1)).toBe(k);
      expect(D.addDays(D.addDays(k, 1), -1)).toBe(k);
      expect(D.parseKey(D.addDays(k, 1)).d - D.parseKey(k).d).toBe(1);
    }
    const tz = process.env.TZ;
    try {
      process.env.TZ = 'America/New_York';
      expect(D.localKey(new Date(2026, 2, 8, 0, 30))).toBe('2026-03-08');
      expect(D.addDays('2026-03-08', 1)).toBe('2026-03-09');
      process.env.TZ = 'Europe/Berlin';
      expect(D.addDays('2026-10-24', 2)).toBe('2026-10-26');
    } finally { process.env.TZ = tz; }
  });
  test('walking a year a day at a time never skips or repeats a day', () => {
    let k = '2025-12-31', dow = D.dayOfWeek(k);
    for (let i = 0; i < 366; i++) {
      const n = D.addDays(k, 1);
      expect(n > k).toBe(true); expect(D.isKey(n)).toBe(true); expect(D.dayOfWeek(n)).toBe((dow + 1) % 7);
      k = n; dow = D.dayOfWeek(n);
    }
    expect(k).toBe('2027-01-01');
  });
  test('addMonths keeps the day where it exists, clips it where not, and crosses years', () => {
    expect(D.addMonths('2026-01-31', 1)).toBe('2026-02-28');
    expect(D.addMonths('2024-01-31', 1)).toBe('2024-02-29');
    expect(D.addMonths('2026-03-31', -1)).toBe('2026-02-28');
    expect(D.addMonths('2026-12-15', 1)).toBe('2027-01-15');
    expect(D.addMonths('2026-01-15', -1)).toBe('2025-12-15');
    expect(D.addMonths('2026-06-10', -30)).toBe('2023-12-10');
    expect(D.addMonths('2024-02-29', 12)).toBe('2025-02-28');
  });
  test('startOfWeek honours Sunday, Monday and Saturday starts, across a year end', () => {
    expect(D.startOfWeek('2026-12-15', 0)).toBe('2026-12-13');
    expect(D.startOfWeek('2026-12-15', 1)).toBe('2026-12-14');
    expect(D.startOfWeek('2026-12-15', 6)).toBe('2026-12-12');
    expect(D.startOfWeek('2026-12-14', 1)).toBe('2026-12-14');
    expect(D.startOfWeek('2026-12-20', 1)).toBe('2026-12-14');
    expect(D.startOfWeek('2027-01-01', 1)).toBe('2026-12-28');
    expect(D.weekDays('2026-12-31', 0)).toEqual(['2026-12-27', '2026-12-28', '2026-12-29', '2026-12-30', '2026-12-31', '2027-01-01', '2027-01-02']);
  });
  test('ISO weeks: week 1 holds Jan 4th, and weeks run Monday to Sunday', () => {
    expect(D.isoWeek('2026-01-01')).toBe(1);
    expect(D.isoWeek('2026-12-31')).toBe(53);
    expect(D.isoWeek('2027-01-01')).toBe(53);
    expect(D.isoWeek('2027-01-04')).toBe(1);
    expect(D.isoWeek('2021-01-03')).toBe(53);
    expect(D.isoWeek('2024-12-30')).toBe(1);
    expect(D.isoWeek('2026-12-14')).toBe(D.isoWeek('2026-12-20'));
  });
  test('the month grid is always 42 days from the week start, whatever day of the month is asked for', () => {
    for (const ws of [0, 1, 6] as const) for (const m of ['2026-02-01', '2026-03-01', '2026-08-01', '2015-02-01']) {
      const g = D.monthGrid(m, ws);
      expect(g).toHaveLength(42); expect(D.dayOfWeek(g[0]!)).toBe(ws); expect(g).toContain(D.monthOf(m));
      for (let i = 1; i < 42; i++) expect(g[i]).toBe(D.addDays(g[i - 1]!, 1));
    }
    expect(D.monthGrid('2026-12-25', 1)).toEqual(D.monthGrid('2026-12-01', 1));
    expect(D.monthGrid('2026-06-01', 1)[0]).toBe('2026-06-01');
    expect(D.monthGrid('2026-12-01', 1)[41]).toBe('2027-01-10');
    expect(D.monthGrid('2024-02-01', 1)).toContain('2024-02-29');
  });
  test('names follow the locale and the week start; fmt never slips a day', () => {
    expect(D.fmt('2026-12-15', { year: 'numeric', month: 'long', day: 'numeric' }, 'en-US')).toBe('December 15, 2026');
    expect(D.weekdayNames(0, 'short', 'en-US')).toEqual(['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat']);
    expect(D.weekdayNames(1, 'narrow', 'en-US')).toEqual(['M', 'T', 'W', 'T', 'F', 'S', 'S']);
    expect(D.weekdayNames(6, 'long', 'en-US')[0]).toBe('Saturday');
    expect(D.monthNames('en-US')[11]).toBe('December');
    expect(D.monthNames('de-DE')[2]).toBe('März');
  });
});

describe('localeWeekStart', () => {
  const Real = Intl.Locale;
  afterEach(() => { (Intl as { Locale: typeof Intl.Locale }).Locale = Real; });
  const fake = (info: { firstDay?: number } | undefined, as: 'method' | 'getter' = 'method') => {
    (Intl as { Locale: unknown }).Locale = class {
      constructor(public tag: string) {}
      getWeekInfo = as === 'method' ? () => info : undefined;
      weekInfo = as === 'getter' ? info : undefined;
    };
  };
  test('maps the first day to Sunday, Monday or Saturday, from the method or the older getter', () => {
    fake({ firstDay: 7 }); expect(D.localeWeekStart('en-US')).toBe(0);
    fake({ firstDay: 1 }); expect(D.localeWeekStart('de-DE')).toBe(1);
    fake({ firstDay: 6 }); expect(D.localeWeekStart('ar-EG')).toBe(6);
    fake({ firstDay: 7 }, 'getter'); expect(D.localeWeekStart('en-US')).toBe(0);
  });
  test('falls back to Monday without week info, for other first days, and for a bad locale', () => {
    fake(undefined); expect(D.localeWeekStart('en-US')).toBe(1);
    fake({ firstDay: 5 }); expect(D.localeWeekStart('xx')).toBe(1);
    (Intl as { Locale: unknown }).Locale = class { constructor() { throw new RangeError('bad tag'); } };
    expect(D.localeWeekStart('not a locale')).toBe(1);
  });
  test('the real engine gives one of the three starts', () => {
    expect([0, 1, 6]).toContain(D.localeWeekStart('en-US'));
    expect([0, 1, 6]).toContain(D.localeWeekStart());
  });
});

describe('Calendar behaviour', () => {
  test('arrows move a day and a week, across months and years', () => {
    expect(calendarMove('2026-12-31', 'ArrowRight', false, 1)).toBe('2027-01-01');
    expect(calendarMove('2027-01-01', 'ArrowLeft', false, 1)).toBe('2026-12-31');
    expect(calendarMove('2026-12-31', 'ArrowUp', false, 1)).toBe('2026-12-24');
    expect(calendarMove('2026-12-31', 'ArrowDown', false, 1)).toBe('2027-01-07');
  });
  test('Home and End go to the ends of the week, by the week start', () => {
    expect(calendarMove('2026-12-16', 'Home', false, 1)).toBe('2026-12-14');
    expect(calendarMove('2026-12-16', 'End', false, 1)).toBe('2026-12-20');
    expect(calendarMove('2026-12-16', 'Home', false, 0)).toBe('2026-12-13');
  });
  test('Page Up and Down move a month, with Shift a year, clipping the day', () => {
    expect(calendarMove('2026-01-31', 'PageDown', false, 1)).toBe('2026-02-28');
    expect(calendarMove('2026-02-28', 'PageUp', false, 1)).toBe('2026-01-28');
    expect(calendarMove('2026-01-28', 'PageDown', true, 1)).toBe('2027-01-28');
    expect(calendarMove('2027-01-28', 'PageUp', true, 1)).toBe('2026-01-28');
  });
  test('the cursor stops at min and max; other keys do nothing', () => {
    expect(calendarMove('2026-12-07', 'ArrowUp', false, 1, '2026-12-05', '2026-12-20')).toBe('2026-12-05');
    expect(calendarMove('2026-12-10', 'PageDown', false, 1, '2026-12-05', '2026-12-20')).toBe('2026-12-20');
    expect(calendarMove('2026-12-10', 'a', false, 1)).toBeNull();
    expect(calendarMove('2026-12-10', 'Enter', false, 1)).toBeNull();
  });
  test('a range: the first pick starts it, the second ends it, a reversed pick swaps, a third starts again', () => {
    let r = calendarRangePick({}, '2026-12-10');
    expect(r).toEqual({ from: '2026-12-10' });
    r = calendarRangePick(r, '2026-12-04');
    expect(r).toEqual({ from: '2026-12-04', to: '2026-12-10' });
    expect(calendarRangePick(r, '2026-12-20')).toEqual({ from: '2026-12-20' });
    expect(calendarRangePick({ from: '2026-12-01' }, '2026-12-03')).toEqual({ from: '2026-12-01', to: '2026-12-03' });
    expect(calendarRangePick(undefined, '2026-12-01')).toEqual({ from: '2026-12-01' });
  });
  test('heat is each day’s share of the busiest count', () => {
    const h = calendarHeat({ '2026-12-02': { count: 10 }, '2026-12-03': { count: 5 } }, true);
    expect(calendarHeatShade(h('2026-12-02'))).toBe('50%');
    expect(calendarHeatShade(h('2026-12-03'))).toBe('30%');
    expect(h('2026-12-04')).toBe(0);
    expect(calendarHeat({ '2026-12-02': { count: 10 } }, false)('2026-12-02')).toBe(0);
  });
  test('a day is named in full, with its mark', () => {
    expect(calendarDayLabel('2026-12-15', undefined, 'en-US')).toBe('Tuesday, December 15, 2026');
    expect(calendarDayLabel('2026-12-02', { label: 'Review due' }, 'en-US')).toBe('Wednesday, December 2, 2026, Review due');
    expect(calendarDayLabel('2026-12-03', { count: 4 }, 'en-US')).toBe('Thursday, December 3, 2026, 4');
  });
  test('month steps and the jump’s months respect min and max', () => {
    expect(calendarCanStep('2026-12-10', -1, '2026-12-05')).toBe(false);
    expect(calendarCanStep('2026-12-10', 1, undefined, '2026-12-20')).toBe(false);
    expect(calendarCanStep('2026-12-10', 1, undefined, '2027-01-01')).toBe(true);
    expect(calendarCanStep('2026-12-10', -1)).toBe(true);
    expect(calendarMonthOff(2026, 1, '2026-03-10', '2026-09-01')).toBe(true);
    expect(calendarMonthOff(2026, 2, '2026-03-10', '2026-09-01')).toBe(false);
    expect(calendarMonthOff(2026, 8, '2026-03-10', '2026-09-01')).toBe(false);
    expect(calendarMonthOff(2026, 9, '2026-03-10', '2026-09-01')).toBe(true);
  });
});

describe('Calendar markup', () => {
  test('a labelled grid of 42 day cells, weekday headers in week-start order, and the month as title', () => {
    const h = cal({ value: '2026-12-15', weekStart: 0, 'aria-label': 'Due date' });
    expect(h).toContain('role="grid" aria-label="Due date"');
    expect((h.match(/role="gridcell"/g) ?? []).length).toBe(42);
    expect(heads(h)[0]).toBe('Sunday'); expect(heads(h)[6]).toBe('Saturday');
    expect(h).toContain('aria-label="December 2026, choose month and year"');
    expect(h).toContain('aria-expanded="false"');
  });
  test('the week start moves the first column; without one it follows the locale', () => {
    expect(days(cal({ value: TODAY, weekStart: 1 }))[0]).toBe('2026-11-30');
    expect(days(cal({ value: TODAY, weekStart: 6 }))[0]).toBe('2026-11-28');
    expect(heads(renderToStaticMarkup(<Calendar value={TODAY} today={TODAY} locale="de-DE" />))[0]).toBe('Montag');
    expect(['Sunday', 'Monday']).toContain(heads(renderToStaticMarkup(<Calendar value={TODAY} today={TODAY} locale="en-US" />))[0]!);
  });
  test('the chosen day is selected, named in full and the one tab stop; days of other months are dimmed', () => {
    const h = cal({ value: '2026-12-15' });
    const d = cell(h, '2026-12-15');
    expect(d).toContain('aria-selected="true"'); expect(d).toContain('tabindex="0"');
    expect(d).toContain('aria-label="Tuesday, December 15, 2026"');
    expect((h.match(/tabindex="0"/g) ?? []).length).toBe(1);
    expect(cell(h, '2026-12-16')).toContain('aria-selected="false"');
    expect(cell(h, '2026-11-30')).toContain('data-out="true"');
  });
  test('today carries aria-current="date"', () => {
    expect(cell(cal({ value: '2026-12-03' }), TODAY)).toContain('aria-current="date"');
    expect(cell(cal({ value: '2026-12-03' }), '2026-12-03')).not.toContain('aria-current');
  });
  test('min and max disable days and the month buttons', () => {
    const h = cal({ value: '2026-12-10', min: '2026-12-05', max: '2026-12-20' });
    expect(cell(h, '2026-12-04')).toContain('disabled=""');
    expect(cell(h, '2026-12-21')).toContain('disabled=""');
    expect(cell(h, '2026-12-05')).not.toContain('disabled');
    expect(h).toMatch(/aria-label="Previous month" disabled=""/);
    expect(h).toMatch(/aria-label="Next month" disabled=""/);
  });
  test('a given month shows that month', () => {
    expect(cal({ month: '2025-03-17' })).toContain('aria-label="March 2025, choose month and year"');
  });
  test('a range selects its days and marks its two ends', () => {
    const h = cal({ month: '2026-12-01', range: { from: '2026-12-04', to: '2026-12-10' }, onRangeChange: () => {} });
    for (const k of ['2026-12-04', '2026-12-07', '2026-12-10']) expect(cell(h, k)).toContain('aria-selected="true"');
    expect(cell(h, '2026-12-11')).toContain('aria-selected="false"');
    expect(cell(h, '2026-12-04')).toContain('data-edge="true"');
    expect(cell(h, '2026-12-10')).toContain('data-edge="true"');
    expect(cell(h, '2026-12-07')).not.toContain('data-edge');
  });
  test('marks draw dots and count badges with tones and join the day’s name', () => {
    const h = cal({ month: '2026-12-01', marks: { '2026-12-02': { tone: 'warn', label: 'Review due' }, '2026-12-03': { count: 4, tone: 'live' }, '2026-12-04': { count: 140 } } });
    expect(cell(h, '2026-12-02')).toContain('aria-label="Wednesday, December 2, 2026, Review due"');
    expect(cell(h, '2026-12-02')).toContain('title="Review due"');
    expect(h).toContain('<span class="calendar-dot" data-tone="warn">');
    expect(h).toContain('<span class="calendar-badge" data-tone="live">4</span>');
    expect(h).toContain('<span class="calendar-badge" data-tone="accent">99+</span>');
    expect(h.split('data-day="2026-12-05"')[1]!.split('</button>')[0]).not.toContain('calendar-body');
  });
  test('heat shades a day by its count', () => {
    const h = cal({ month: '2026-12-01', heat: true, marks: { '2026-12-02': { count: 10 }, '2026-12-03': { count: 5 } } });
    expect(cell(h, '2026-12-02')).toContain('--calendar-heat:50%');
    expect(cell(h, '2026-12-03')).toContain('--calendar-heat:30%');
    expect(cell(h, '2026-12-04')).not.toContain('data-heat');
  });
  test('renderDay replaces the mark', () => {
    const h = cal({ month: '2026-12-01', marks: { '2026-12-02': { count: 3 } }, renderDay: (k) => (k === '2026-12-02' ? <i>chip</i> : null) });
    expect(h).toContain('<i>chip</i>'); expect(h).not.toContain('calendar-badge');
  });
  test('week numbers add an ISO-numbered row header per week', () => {
    const h = cal({ month: '2026-12-01', showWeekNumbers: true });
    expect((h.match(/role="rowheader"/g) ?? []).length).toBe(6);
    expect(h).toContain('aria-label="Week 49"'); expect(h).toContain('aria-label="Week 53">53</span>');
  });
  test('size, fill and a class are on the root', () => {
    const h = cal({ month: '2026-12-01', fill: true, size: 'sm', className: 'mine' });
    expect(h).toMatch(/^<div class="calendar mine" data-size="sm" data-fill="true">/);
  });
  test('the bar reuses maia-ui buttons: round icon buttons and a pill for Today', () => {
    const h = cal({ value: TODAY });
    expect(h).toMatch(/class="icon-button btn-sm calendar-nav"[^>]*aria-label="Previous month"/);
    expect(h).toMatch(/class="outline-pill btn-sm calendar-today"[^>]*>Today<\/button>/);
  });
  test('Today is disabled when today is outside min and max', () => {
    expect(cal({ value: '2020-02-10', max: '2020-12-31' })).toMatch(/calendar-today"[^>]*disabled=""/);
  });
});

describe('WeekStrip', () => {
  test('seven days of the week holding the value, from the week start, with its dates as title', () => {
    const h = renderToStaticMarkup(<WeekStrip value="2026-12-16" weekStart={1} locale="en-US" today={TODAY} />);
    expect(days(h)).toEqual(['2026-12-14', '2026-12-15', '2026-12-16', '2026-12-17', '2026-12-18', '2026-12-19', '2026-12-20']);
    expect(h).toContain('role="grid" aria-label="Week"');
    expect(h).toContain('Dec 14 – Dec 20, 2026');
    expect(h).toContain('aria-label="Previous week"'); expect(h).toContain('aria-label="Next week"');
    expect(weekStripLabel(D.weekDays('2026-12-30', 1), 'en-US')).toBe('Dec 28 – Jan 3, 2027');
  });
  test('min and max disable the week buttons and Today, and the tab stop lands on a day that can be picked', () => {
    const h = renderToStaticMarkup(<WeekStrip value="2026-12-16" weekStart={1} locale="en-US" today="2026-12-01" min="2026-12-15" max="2026-12-19" />);
    expect(h).toMatch(/aria-label="Previous week"[^>]*disabled=""/);
    expect(h).toMatch(/aria-label="Next week"[^>]*disabled=""/);
    expect(h).toMatch(/<button[^>]*disabled=""[^>]*>Today<\/button>|<button[^>]*calendar-today[^>]*disabled=""/);
    const w = renderToStaticMarkup(<WeekStrip week="2026-12-30" value="2026-12-16" weekStart={1} today={TODAY} />);
    expect(w.match(/tabindex="0"/g)?.length).toBe(1);
    expect(cell(w, '2026-12-28')).toContain('tabindex="0"');
  });
  test('a given week shows that week', () => {
    expect(days(renderToStaticMarkup(<WeekStrip week="2027-01-01" weekStart={1} today={TODAY} />))[0]).toBe('2026-12-28');
    expect(days(renderToStaticMarkup(<WeekStrip value="2026-12-16" weekStart={0} today={TODAY} />))[0]).toBe('2026-12-13');
  });
});

describe('DatePicker', () => {
  const pick = (p: Partial<Parameters<typeof DatePicker>[0]> = {}) => renderToStaticMarkup(<DatePicker value="2026-12-15" onChange={() => {}} weekStart={1} locale="en-US" today={TODAY} aria-label="Due date" {...p} />);
  test('a labelled combobox showing the day in words, closed at first', () => {
    const h = pick();
    expect(h).toContain('role="combobox" aria-haspopup="dialog" aria-expanded="false"');
    expect(h).toContain('aria-label="Due date"');
    expect(h).toContain('value="Tue, Dec 15, 2026"');
    expect(h).not.toContain('role="dialog"');
  });
  test('the placeholder without a value', () => {
    expect(pick({ value: '', placeholder: 'No date' })).toContain('placeholder="No date"');
  });
  test('open, it controls a labelled dialog holding a small calendar on the chosen day', () => {
    const h = pick({ defaultOpen: true });
    const id = h.match(/aria-controls="([^"]+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(h).toContain(`id="${id}" role="dialog" aria-label="Choose a date"`);
    expect(h).toContain('aria-expanded="true"');
    expect(h).toContain('data-size="sm"');
    expect(cell(h, '2026-12-15')).toContain('tabindex="0"');
  });
  test('keys in the field: arrows and Return open, Return commits typed text, Escape and Tab close', () => {
    expect(datePickerKey('ArrowDown', false, false)).toBe('open');
    expect(datePickerKey('ArrowUp', true, false)).toBe('open');
    expect(datePickerKey('Enter', false, false)).toBe('open');
    expect(datePickerKey('Enter', true, true)).toBe('commit');
    expect(datePickerKey('Escape', true, false)).toBe('close');
    expect(datePickerKey('Escape', false, false)).toBeNull();
    expect(datePickerKey('Tab', true, false)).toBe('close');
    expect(datePickerKey('a', true, true)).toBeNull();
  });
  test('a typed YYYY-MM-DD day is kept inside min and max; anything else is not a day', () => {
    expect(datePickerParse('2027-03-04', undefined, '2027-06-30')).toBe('2027-03-04');
    expect(datePickerParse(' 2028-01-01 ', undefined, '2027-06-30')).toBe('2027-06-30');
    expect(datePickerParse('2026-02-30')).toBeNull();
    expect(datePickerParse('next tuesday')).toBeNull();
  });
  test('the clear button shows only with a day, closed and enabled', () => {
    expect(pick({ clearable: true })).toContain('aria-label="Clear date"');
    expect(pick({ clearable: true })).not.toContain('×'); // the maia close icon, not a typed glyph
    expect(pick({ clearable: true, value: '' })).not.toContain('Clear date');
    expect(pick({ clearable: true, defaultOpen: true })).not.toContain('Clear date');
  });
  test('disabled never opens and has no clear button', () => {
    const h = pick({ disabled: true, clearable: true, defaultOpen: true });
    expect(h).toContain('disabled=""'); expect(h).not.toContain('role="dialog"'); expect(h).not.toContain('Clear date');
  });
});

describe('calendar.css', () => {
  test('maia tokens only: no hard theme colours outside fallbacks', () => {
    expect(css).not.toMatch(/var\(--(fg|bg|bg-2|border|good|bad)\b/);
    // drop every var() fallback (innermost first), then no colour literal may be left outside a mask
    let bare = css.replace(/\/\*[\s\S]*?\*\//g, '');
    for (let i = 0; i < 6; i += 1) bare = bare.replace(/var\((--[\w-]+), (?:[^()]|\([^()]*\))*\)/g, 'var($1)');
    const left = bare.split('\n').filter((l) => !/mask/.test(l) && /#[0-9a-f]{3,8}\b|rgba?\(/i.test(l));
    expect(left).toEqual([]);
  });
  test('the spectrum edge marks the chosen day, a range’s ends and the focus ring; a brand can set it', () => {
    expect(css).toContain('--calendar-edge');
    expect(css).toMatch(/\.calendar-day\[aria-selected="true"\]::after,\s*\.calendar-day:focus-visible::after/);
  });
  test('a still path under reduced motion, Calm and Performance mode, and forced colours', () => {
    expect(css).toContain('@media (prefers-reduced-motion: reduce)');
    expect(css).toContain('html:is([data-motion="reduce"], [data-calm="on"], [data-performance="on"])');
    expect(css).toContain('.datepicker-pop { animation: none; }');
    expect(css).toContain('@media (forced-colors: active)');
  });
  test('44 px targets on touch', () => {
    expect(css).toMatch(/@media \(pointer: coarse\) \{\s*\.calendar \{ --calendar-cell: 44px; \}/);
  });
});
