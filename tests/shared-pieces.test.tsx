// maia-ui tests for the pieces ozo and Starfield share (8 Dec 2026): PageFrame, useLoad's error text, confirm and
// toast without a host, JobLog's statuses, LineGlyph, station glyphs, SummaryCard and StatusDot, toneFor,
// formatters, matchesAllWords, the viviv spectrum and tailnet links.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const html = (n: React.ReactElement) => renderToStaticMarkup(n);

describe('PageFrame', () => {
  test('one h1, the line and the actions; wide only when asked', () => {
    const h = html(<ui.PageFrame title="Records" line="Domains and services" actions={<button>Add</button>}><p>body</p></ui.PageFrame>);
    expect(h.match(/<h1>/g)?.length).toBe(1);
    expect(h).toContain('page-frame-line');
    expect(h).toContain('page-frame-actions');
    expect(h).toContain('<p>body</p>');
    expect(h).not.toContain('data-wide');
    expect(html(<ui.PageFrame title="Streams" wide />)).toContain('data-wide');
  });
  test('no line or actions: no empty boxes', () => {
    const h = html(<ui.PageFrame title="x" />);
    expect(h).not.toContain('page-frame-line');
    expect(h).not.toContain('page-frame-actions');
  });
});

describe('useLoad', () => {
  test('error text is the message, or the thing thrown', () => {
    expect(ui.errorText(new Error('404'))).toBe('404');
    expect(ui.errorText('down')).toBe('down');
  });
  test('first render is loading with no data', () => {
    let seen: ui.Loaded<number> | null = null;
    function Probe() { seen = ui.useLoad(() => Promise.resolve(1)); return null; }
    html(<Probe />);
    expect(seen!.loading).toBe(true);
    expect(seen!.data).toBeNull();
    expect(seen!.error).toBe('');
  });
});

describe('confirm, promptText and toast', () => {
  test('with no host and no browser, confirm says no and promptText null', async () => {
    expect(await ui.confirm({ title: 'Delete?' })).toBe(false);
    expect(await ui.promptText({ title: 'Name', input: {} })).toBeNull();
  });
  test('toast keeps the last four, tells listeners, and dismisses by id', () => {
    const heard: ui.ToastNote[] = [];
    const off = ui.onToast((t) => heard.push(t));
    const ids = [1, 2, 3, 4, 5].map((i) => ui.toast(`note ${i}`, i === 5 ? 'error' : 'ok'));
    expect(ui.toastsNow().map((t) => t.text)).toEqual(['note 2', 'note 3', 'note 4', 'note 5']);
    expect(heard.length).toBe(5);
    expect(heard[4]!.tone).toBe('error');
    ui.dismissToast(ids[4]!);
    expect(ui.toastsNow().length).toBe(3);
    off();
    ui.toast('after');
    expect(heard.length).toBe(5);
    expect(ui.toastTone('ok')).toBe('neutral');
    expect(ui.toastTone('warn')).toBe('warn');
  });
});

describe('JobLog', () => {
  test('job statuses map onto OutputLog statuses', () => {
    expect(ui.jobLogStatus('running')).toBe('running');
    expect(ui.jobLogStatus('done')).toBe('done');
    expect(ui.jobLogStatus('stopped')).toBe('done');
    expect(ui.jobLogStatus('failed')).toBe('failed');
    expect(ui.jobLogStatus('closed')).toBe('failed');
  });
  test('no job draws nothing; a job draws a named log with Stop while it runs', () => {
    const follow: ui.FollowJob = () => () => {};
    expect(html(<ui.JobLog job={null} follow={follow} />)).toBe('');
    const h = html(<ui.JobLog job={{ id: 3, title: 'Scan the library' }} follow={follow} onStop={() => {}} />);
    expect(h).toContain('Scan the library');
    expect(h).toContain('role="log"');
    expect(h).toContain('Stop');
    expect(html(<ui.JobLog job={{ id: 3, title: 'x' }} follow={follow} />)).not.toContain('Stop');
  });
});

describe('LineGlyph', () => {
  test('every name has parts; unknown names draw the dot', () => {
    expect(ui.LINE_GLYPH_NAMES.length).toBeGreaterThan(55);
    for (const n of ui.LINE_GLYPH_NAMES) expect(ui.lineGlyph(n).parts.length).toBeGreaterThan(0);
    expect(ui.lineGlyph('nope')).toBe(ui.LINE_GLYPHS.dot!);
    for (const n of ['eye', 'play', 'cloud', 'gate', 'clock', 'star', 'grid', 'bolt', 'shard', 'ring', 'wave']) expect(ui.LINE_GLYPHS[n]).toBeDefined();
  });
  test('decorative without a label, an image with one; grid from the set', () => {
    const plain = html(<ui.LineGlyph name="play" size={12} />);
    expect(plain).toContain('aria-hidden="true"');
    expect(plain).toContain('viewBox="0 0 16 16"');
    const named = html(<ui.LineGlyph name="gate" label="Gate" />);
    expect(named).toContain('role="img"');
    expect(named).toContain('viewBox="0 0 48 48"');
  });
});

describe('station glyphs', () => {
  const line: ui.GlyphPart[] = [{ el: 'circle', a: { cx: 24, cy: 24, r: 10 } }];
  test('three styles, A the default; pixel rows become squares', () => {
    expect(ui.GLYPH_STYLES.map((s) => s.id)).toEqual(['A', 'B', 'C']);
    expect(ui.DEFAULT_GLYPH_STYLE).toBe('A');
    const p = ui.pixelParts(['#+', '..']);
    expect(p.length).toBe(2);
    expect(p[1]!.a.x).toBe(24);
    expect(p[1]!.dim).toBe(0.6);
  });
  test('the data picks parts and look by style', () => {
    const tones = { tint: '#fff', ink: '#000' };
    expect(ui.stationGlyphData(line, ['#'], 'A', tones).look).toBe('line');
    expect(ui.stationGlyphData(line, ['#'], 'B', tones).parts[0]!.el).toBe('rect');
    expect(ui.stationGlyphData(line, ['#'], 'C', tones).look).toBe('hub');
  });
  test('the saved style falls back to the default without storage', () => {
    expect(ui.savedGlyphStyle('test.glyphs')).toBe('A');
  });
  test('StationGlyph draws nothing for no glyph', () => {
    expect(html(<ui.StationGlyph glyph={null} />)).toBe('');
    expect(html(<ui.StationGlyph glyph={ui.stationGlyphData(line, [], 'C', { tint: 'red', ink: 'blue' })} />)).toContain('data-look="hub"');
  });
});

describe('SummaryCard and StatusDot', () => {
  test('the line follows the status', () => {
    const base = { title: 'Records', line: '3 records.', href: '#/r', openLabel: 'Open records', loadingText: 'Reading…', errorText: 'Could not read', errorHint: 'is the server running?' };
    expect(html(<ui.SummaryCard {...base} status="loading" />)).toContain('Reading…');
    expect(html(<ui.SummaryCard {...base} status="error" />)).toContain('Could not read (is the server running?).');
    const ready = html(<ui.SummaryCard {...base} status="ready" badges={<ui.Badge tone="warn">2 waiting</ui.Badge>} />);
    expect(ready).toContain('3 records.');
    expect(ready).toContain('role="status"');
    expect(ready).toContain('Open records');
    expect(ready).toContain('2 waiting');
  });
  test('no link, badges or actions: no right side', () => {
    expect(html(<ui.SummaryCard title="x" status="ready" line="y" />)).not.toContain('summary-card-side');
  });
  test('StatusDot tones by word', () => {
    expect(html(<ui.StatusDot state="present" />)).toContain('data-tone="live"');
    expect(html(<ui.StatusDot state="missing" />)).toContain('data-tone="warn"');
    expect(html(<ui.StatusDot state="not checked" />)).toContain('data-tone="neutral"');
    expect(html(<ui.StatusDot state="missing">2 missing</ui.StatusDot>)).toContain('2 missing');
  });
});

describe('toneFor', () => {
  test('status words get one tone everywhere', () => {
    const cases: [string, ui.Tone][] = [
      ['pass', 'live'], ['up', 'live'], ['gated', 'live'], ['landed', 'live'], ['Done', 'live'], ['verified', 'live'],
      ['fail', 'error'], ['down', 'error'], ['Blocked by DNS', 'error'],
      ['waiting', 'warn'], ['waiting on you', 'warn'], ['missing', 'warn'], ['not added yet', 'warn'],
      ['running', 'info'], ['in progress', 'info'],
      ['not checked in Live', 'neutral'], ['', 'neutral'], ['whatever', 'neutral'],
    ];
    for (const [s, t] of cases) expect([s, ui.toneFor(s)]).toEqual([s, t]);
    expect(ui.toneFor(null)).toBe('neutral');
  });
});

describe('formatters', () => {
  const now = Date.UTC(2026, 11, 8, 12, 0, 0);
  test('timeAgo', () => {
    expect(ui.timeAgo(now - 30_000, now)).toBe('just now');
    expect(ui.timeAgo(now - 30_000, now, { seconds: true })).toBe('30 s ago');
    expect(ui.timeAgo(now - 12 * 60_000, now)).toBe('12 min ago');
    expect(ui.timeAgo(new Date(now - 3 * 3600_000).toISOString(), now)).toBe('3 h ago');
    expect(ui.timeAgo(now - 4 * 864e5, now)).toBe('4 d ago');
    expect(ui.timeAgo(null, now)).toBe('—');
    expect(ui.timeAgo('nonsense', now)).toBe('—');
  });
  test('shortAge and duration', () => {
    expect(ui.shortAge(20_000)).toBe('now');
    expect(ui.shortAge(12 * 60_000)).toBe('12 min');
    expect(ui.shortAge(5 * 864e5)).toBe('5 d');
    expect(ui.duration(42)).toBe('42 s');
    expect(ui.duration(185)).toBe('3 min 5 s');
    expect(ui.duration(180)).toBe('3 min');
    expect(ui.duration(185, { coarse: true })).toBe('3 min');
    expect(ui.duration(7800)).toBe('2 h 10 min');
    expect(ui.duration(undefined)).toBe('—');
  });
  test('days and dates', () => {
    const t = new Date(2026, 11, 8, 18, 1).getTime();
    expect(ui.dayKey(t)).toBe('2026-12-08');
    expect(ui.dayLabel('2026-12-08', t)).toBe('Today');
    expect(ui.dayLabel('2026-12-07', t)).toBe('Yesterday');
    expect(ui.shortDateTime(t)).toBe('8 Dec 18:01');
    expect(ui.shortDateTime(t, true)).toBe('≈ 8 Dec 18:01');
    expect(ui.shortDateTime(null)).toBe('');
    expect(ui.dateTime(null)).toBe('');
    expect(ui.clockTime(null)).toBe('—');
    expect(ui.recentTime(t, t + 3600_000)).toBe(ui.clockTime(t));
    expect(ui.recentTime(t, t + 30 * 3600_000)).toContain(ui.clockTime(t));
  });
  test('percent and plural', () => {
    expect(ui.percent(0.423)).toBe('42%');
    expect(ui.percent(0.4234, 1)).toBe('42.3%');
    expect(ui.percent(null)).toBe('—');
    expect(ui.plural(1, 'record')).toBe('1 record');
    expect(ui.plural(3, 'record')).toBe('3 records');
    expect(ui.plural(2, 'box', 'boxes')).toBe('2 boxes');
  });
});

describe('matchesAllWords', () => {
  test('every word, any order, any field, case ignored', () => {
    expect(ui.matchesAllWords(['Cloudflare DNS', 'viviv.io', null], 'dns VIVIV')).toBe(true);
    expect(ui.matchesAllWords(['Cloudflare DNS'], 'dns fm')).toBe(false);
    expect(ui.matchesAllWords('anything', '   ')).toBe(true);
    expect(ui.queryWords(' a  B ')).toEqual(['a', 'b']);
  });
});

describe('viviv spectrum', () => {
  test('four hues, wrapping by index, and the same CSS tokens', () => {
    expect(ui.VIVIV_HUES).toEqual(['#7cf3ff', '#a99bff', '#ff8fd6', '#ffd59a']);
    expect(ui.vivivHue(5)).toBe('#a99bff');
    expect(ui.vivivHue(-1)).toBe('#ffd59a');
    const css = readFileSync(join(import.meta.dir, '../src/styles/tokens.css'), 'utf8');
    for (const [k, v] of Object.entries(ui.VIVIV_SPECTRUM)) expect(css).toContain(`--viviv-${k}: ${v};`);
    expect(css).toContain(`--viviv-field: ${ui.VIVIV_FIELD};`);
  });
});

describe('tailnet links', () => {
  test('a loopback link becomes the tailnet https link', () => {
    expect(ui.phoneUrl('http://127.0.0.1:5847/#/review', 'mac.tail0.ts.net')).toBe('https://mac.tail0.ts.net:5847/#/review');
    expect(ui.phoneUrl('http://localhost:1112/docs?x=1', 'mac.tail0.ts.net')).toBe('https://mac.tail0.ts.net:1112/docs?x=1');
  });
  test('not loopback, no port, or no name: null', () => {
    expect(ui.phoneUrl('https://ozo.viviv.io/', 'mac.tail0.ts.net')).toBeNull();
    expect(ui.phoneUrl('http://127.0.0.1/', 'mac.tail0.ts.net')).toBeNull();
    expect(ui.phoneUrl('http://127.0.0.1:5847/', null)).toBeNull();
    expect(ui.phoneUrl(undefined, 'h')).toBeNull();
  });
  test('off the tailnet, Open keeps the link; a build with no server asks nobody', async () => {
    expect(ui.onTailnet()).toBe(false);
    expect(ui.openHref('http://127.0.0.1:5847/', 'h')).toBe('http://127.0.0.1:5847/');
    expect(await ui.tailnetHost({ enabled: false })).toBeNull();
  });
});
