// Dial and DialField: the slider contract (defaults, clamping, value text, hint), size, the face, disabled, and DialField's words.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};

describe('Dial', () => {
  test('a focusable slider from 0 to 100 by default, named by its label', () => {
    const out = html(<ui.Dial label="Drive" value={40} onChange={noop} />);
    expect(out).toContain('role="slider"');
    expect(out).toContain('tabindex="0"');
    expect(out).toContain('aria-label="Drive"');
    expect(out).toContain('aria-valuemin="0"');
    expect(out).toContain('aria-valuemax="100"');
    expect(out).toContain('aria-valuenow="40"');
    expect(out).toContain('data-axis="vertical"');
    expect(out).not.toContain('aria-valuetext');
    expect(out).not.toContain('aria-description');
  });

  test('a value outside the range is held at the ends, for the reader and the drawing', () => {
    const out = html(<ui.Dial label="Drive" value={150} onChange={noop} />);
    expect(out).toContain('aria-valuenow="100"');
    expect(out).toContain('--dial-t:1');
    expect(html(<ui.Dial label="Drive" value={-5} min={0} max={10} onChange={noop} />)).toContain('aria-valuenow="0"');
  });

  test('the value in words, and the press and reset hint', () => {
    const out = html(<ui.Dial label="Wave" value={2} min={0} max={3} display="Saw" onClick={noop} defaultValue={0} onChange={noop} />);
    expect(out).toContain('aria-valuetext="Saw"');
    expect(out).toContain('aria-description="Press Return for the next option. Delete resets it."');
  });

  test('64 px across by default, or the size given; the face holds its children', () => {
    expect(html(<ui.Dial label="D" value={0} onChange={noop} />)).toContain('width:64px;height:64px');
    const out = html(<ui.Dial label="D" value={0} size={76} onChange={noop}>saw</ui.Dial>);
    expect(out).toContain('width:76px;height:76px');
    expect(out).toContain('<span class="dial-face">saw</span>');
  });

  test('disabled leaves the tab order and says so', () => {
    const out = html(<ui.Dial label="D" value={0} disabled onChange={noop} />);
    expect(out).toContain('tabindex="-1"');
    expect(out).toContain('aria-disabled="true"');
    expect(out).toContain('data-disabled="true"');
  });
});

describe('DialField', () => {
  test('a 52 px dial with its name and shown value beside it, hidden from screen readers', () => {
    const out = html(<ui.DialField label="Contrast" value={90} show="90%" onChange={noop} />);
    expect(out).toContain('class="dial-field"');
    expect(out).toContain('width:52px');
    expect(out).toContain('<span class="dial-field-text" aria-hidden="true"><b>Contrast</b><small>90%</small></span>');
  });

  test('screen readers hear show unless display says otherwise; hint is a tooltip', () => {
    expect(html(<ui.DialField label="C" value={90} show="90%" onChange={noop} />)).toContain('aria-valuetext="90%"');
    const out = html(<ui.DialField label="C" value={0} show="Off" display="Contrast off" hint="How strong the edges are" onChange={noop} />);
    expect(out).toContain('aria-valuetext="Contrast off"');
    expect(out).toContain('title="How strong the edges are"');
  });
});
