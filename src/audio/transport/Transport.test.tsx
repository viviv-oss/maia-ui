// Transport: previous and next only when handled, named buttons around a PlayButton that takes the play props.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};

describe('Transport', () => {
  test('previous, play and next in that order, each a named button', () => {
    const out = html(<ui.Transport playing={false} onClick={noop} onPrevious={noop} onNext={noop} />);
    expect(out.startsWith('<div class="transport">')).toBe(true);
    expect(out.match(/<button type="button"/g)?.length).toBe(3);
    const prev = out.indexOf('aria-label="Previous"'), play = out.indexOf('aria-label="Play"'), next = out.indexOf('aria-label="Next"');
    expect(prev).toBeGreaterThan(-1);
    expect(prev).toBeLessThan(play);
    expect(play).toBeLessThan(next);
    expect(out.match(/class="transport-button"/g)?.length).toBe(2);
  });

  test('a side button is drawn only when its handler is given', () => {
    const only = html(<ui.Transport playing={false} onClick={noop} />);
    expect(only.match(/<button /g)?.length).toBe(1);
    expect(only).not.toContain('Previous');
    expect(only).not.toContain('Next');
    const next = html(<ui.Transport playing={false} onClick={noop} onNext={noop} />);
    expect(next).toContain('aria-label="Next"');
    expect(next).not.toContain('Previous');
  });

  test('the play props reach the PlayButton', () => {
    const out = html(<ui.Transport playing onClick={noop} stopKind="stop" small onPrevious={noop} />);
    expect(out).toContain('class="play-button small"');
    expect(out).toContain('aria-label="Stop"');
    expect(out).toContain('aria-pressed="true"');
    expect(html(<ui.Transport playing onClick={noop} label={{ play: 'Go', stop: 'Hold' }} />)).toContain('aria-label="Hold"');
  });
});
