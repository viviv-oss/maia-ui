// PlayButton: a real button named for the action it will take, pressed while playing, with the right icon and size.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
const PLAY = 'M8 5.6v12.8';

describe('PlayButton', () => {
  test('stopped: a type="button" named Play, not pressed, showing the play icon', () => {
    const out = html(<ui.PlayButton playing={false} onClick={noop} />);
    expect(out).toContain('<button type="button" class="play-button"');
    expect(out).toContain('aria-pressed="false"');
    expect(out).toContain('aria-label="Play"');
    expect(out).toContain(PLAY);
    expect(out).toContain('aria-hidden="true"'); // the icon is decorative
  });

  test('playing: pressed and named Pause by default, with the pause bars', () => {
    const out = html(<ui.PlayButton playing onClick={noop} />);
    expect(out).toContain('aria-pressed="true"');
    expect(out).toContain('aria-label="Pause"');
    expect(out.match(/<rect /g)?.length).toBe(2);
    expect(out).not.toContain(PLAY);
  });

  test('stopKind="stop" shows a square; its play name is still Play', () => {
    const out = html(<ui.PlayButton playing onClick={noop} stopKind="stop" />);
    expect(out).toContain('x="6.5" y="6.5"');
    expect(out.match(/<rect /g)?.length).toBe(1);
    expect(html(<ui.PlayButton playing={false} onClick={noop} stopKind="stop" />)).toContain('aria-label="Play"');
  });

  test('label renames both states', () => {
    const label = { play: 'Start the radio', stop: 'Starting' };
    expect(html(<ui.PlayButton playing={false} onClick={noop} label={label} />)).toContain('aria-label="Start the radio"');
    expect(html(<ui.PlayButton playing onClick={noop} label={label} />)).toContain('aria-label="Starting"');
  });

  test('small: the compact class and a 14 px icon (16 px by default)', () => {
    const small = html(<ui.PlayButton playing={false} onClick={noop} small />);
    expect(small).toContain('class="play-button small"');
    expect(small).toContain('width="14"');
    expect(html(<ui.PlayButton playing={false} onClick={noop} />)).toContain('width="16"');
  });
});
