// maia-ui tests for the charts: the number helpers, the markup contract (names, table view, legend words) and that
// text never relies on colour alone.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('chart helpers', () => {
  test('compactNumber: full under 10,000, compact above', () => {
    expect(ui.compactNumber(0)).toBe('0');
    expect(ui.compactNumber(1284)).toBe('1,284');
    expect(ui.compactNumber(12_900)).toBe('12.9K');
    expect(ui.compactNumber(4_200_000)).toBe('4.2M');
    expect(ui.compactNumber(150_000)).toBe('150K');
    expect(ui.compactNumber(-12_000)).toBe('-12K');
    expect(ui.compactNumber(Number.NaN)).toBe('—');
  });
  test('formatBytes', () => {
    expect(ui.formatBytes(980)).toBe('980 B');
    expect(ui.formatBytes(12_400_000)).toBe('12.4 MB');
    expect(ui.formatBytes(3_100_000_000)).toBe('3.1 GB');
  });
  test('niceTicks: clean steps that reach the max', () => {
    expect(ui.niceTicks(95, 3)).toEqual([0, 50, 100]);
    expect(ui.niceTicks(1200, 3)).toEqual([0, 500, 1000, 1500]);
    expect(ui.niceTicks(0)).toEqual([0, 1]);
    const t = ui.niceTicks(7, 3);
    expect(t[t.length - 1]!).toBeGreaterThanOrEqual(7);
  });
  test('shares, nearestIndex, sparkPoints', () => {
    expect(ui.shares([1, 1, 2])).toEqual([0.25, 0.25, 0.5]);
    expect(ui.shares([0, 0])).toEqual([0, 0]);
    expect(ui.nearestIndex(0, 10)).toBe(0);
    expect(ui.nearestIndex(1, 10)).toBe(9);
    expect(ui.nearestIndex(0.52, 3)).toBe(1);
    expect(ui.nearestIndex(5, 3)).toBe(2);
    const p = ui.sparkPoints([0, 10], 100, 20);
    expect(p[0]).toEqual([0, 18]);
    expect(p[1]).toEqual([100, 2]);
  });
  test('rankRows: biggest first, zeros dropped, the rest folded into Other', () => {
    const items = [{ name: 'a', value: 1 }, { name: 'b', value: 5 }, { name: 'c', value: 3 }, { name: 'd', value: 2 }, { name: 'z', value: 0 }];
    expect(ui.rankRows(items, 8).map((r) => r.name)).toEqual(['b', 'c', 'd', 'a']);
    const folded = ui.rankRows(items, 3);
    expect(folded.map((r) => r.name)).toEqual(['b', 'c', 'Other']);
    expect(folded[2]).toMatchObject({ value: 3, note: '2 more' });
  });
});

describe('chart markup', () => {
  test('StatTile: label, compacted value, worded delta, status dot with a note', () => {
    const out = html(<ui.StatTile label="Visits" value={12900} delta="+12% vs last week" deltaGood trend={[1, 2, 3]} note="p75" status="good" />);
    expect(out).toContain('Visits');
    expect(out).toContain('12.9K');
    expect(out).toContain('data-good="true"');
    expect(out).toContain('+12% vs last week');
    expect(out).toContain('data-status="good"');
    expect(out).toContain('role="img"');
  });
  test('Sparkline is a named image with its range spoken', () => {
    const out = html(<ui.Sparkline label="Visits" values={[3, 9, 6]} />);
    expect(out).toContain('aria-label="Visits: from 3 to 6, highest 9"');
    expect(html(<ui.Sparkline label="x" values={[]} />)).toContain('—');
  });
  test('TimeSeries: a focusable named plot, clean axis ticks, x labels, a table toggle; empty says so', () => {
    const pts = [{ label: '1 Dec', value: 10 }, { label: '2 Dec', value: 40 }, { label: '3 Dec', value: 25 }];
    const out = html(<ui.TimeSeries label="Visits per day" points={pts} unit="visits" />);
    expect(out).toContain('tabindex="0"');
    expect(out).toContain('aria-label="Visits per day. 3 points, from 10 on 1 Dec to 25 on 3 Dec, highest 40. Arrow keys read each point."');
    expect(out).toContain('1 Dec');
    expect(out).toContain('3 Dec');
    expect(out).toContain('Show as a table');
    expect(out).toContain('vector-effect="non-scaling-stroke"');
    expect(html(<ui.TimeSeries label="x" points={[]} empty="Nothing here." />)).toContain('Nothing here.');
  });
  test('RankedBars: a titled ordered list, each row named with its value and share', () => {
    const out = html(<ui.RankedBars label="Top pages" items={[{ name: '/', value: 30 }, { name: '/fm', value: 10 }]} share mono />);
    expect(out).toContain('aria-label="Top pages"');
    expect(out).toContain('<ol');
    expect(out).toContain('aria-label="/: 30, 75%"');
    expect(out).toContain('chart-mono');
    expect(html(<ui.RankedBars label="Hosts" items={[{ name: 'a.io', value: 9, note: '2 visits' }]} />)).toContain('aria-label="a.io: 9 (2 visits)"');
    expect(html(<ui.RankedBars label="Empty" items={[]} empty="None." />)).toContain('None.');
  });
  test('ShareBar: the bar names every part; the legend carries names and shares, not colour alone', () => {
    const out = html(<ui.ShareBar label="Status codes" parts={[{ name: '2xx', value: 90, status: 'good' }, { name: '4xx', value: 9, status: 'warning' }, { name: '5xx', value: 1, status: 'critical' }]} />);
    expect(out).toContain('aria-label="Status codes: 2xx 90 (90%), 4xx 9 (9%), 5xx 1 (1%)"');
    expect(out.match(/class="share-bar-part"/g)?.length).toBe(3);
    expect(out).toContain('data-status="critical"');
    expect(out).toContain('<b>90</b>');
  });
});
