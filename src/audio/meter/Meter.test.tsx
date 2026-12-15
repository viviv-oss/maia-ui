// Meter: the meter role and range, clamping, the fill, the length, and the peak line in both orientations.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);

describe('Meter', () => {
  test('a named meter from 0 to 1', () => {
    const out = html(<ui.Meter value={0.3} label="Output" />);
    expect(out).toContain('role="meter"');
    expect(out).toContain('aria-label="Output"');
    expect(out).toContain('aria-valuemin="0"');
    expect(out).toContain('aria-valuemax="1"');
    expect(out).toContain('aria-valuenow="0.3"');
  });

  test('horizontal by default: no orientation attribute, a scaleX fill, no peak line unless asked', () => {
    const out = html(<ui.Meter value={0.3} label="Output" />);
    expect(out).not.toContain('data-orientation');
    expect(out).toContain('transform:scaleX(0.3)');
    expect(out).not.toContain('meter-peak');
  });

  test('values below 0 read and draw as 0', () => {
    const out = html(<ui.Meter value={-2} label="Output" />);
    expect(out).toContain('aria-valuenow="0"');
    expect(out).toContain('scaleX(0)');
  });

  test('horizontal: length is a width and the peak sits from the left, held inside the bar', () => {
    const out = html(<ui.Meter value={0.5} label="L" length={120} peak={3} />);
    expect(out).toContain('width:120px');
    expect(out).toContain('class="meter-peak" style="left:100%"');
  });

  test('vertical: length is a height and the peak sits from the bottom', () => {
    const out = html(<ui.Meter value={0.2} label="R" orientation="vertical" length={80} peak={0.5} />);
    expect(out).toContain('height:80px');
    expect(out).toContain('scaleY(0.2)');
    expect(out).toContain('class="meter-peak" style="bottom:50%"');
  });
});
