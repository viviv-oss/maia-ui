import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

describe('LinkTile', () => {
  test('the whole tile is one link, named by its words, with the address in text', () => {
    const h = renderToStaticMarkup(<ui.LinkTile href="https://example.org/" title="Example" line="A thing." poster="/p.jpg" />);
    expect(h.match(/<a /g)?.length).toBe(1);
    expect(h).toContain('href="https://example.org/"'); expect(h).toContain('rel="noopener"');
    expect(h).toContain('>example.org<'); expect(h).toContain('aria-hidden="true"');
  });
  test('a clip never loads its source up front, and nothing plays when held still', () => {
    const h = renderToStaticMarkup(<ui.LinkTile href="/x" title="X" poster="/p.jpg" clip="/c.webm" />);
    expect(h).toContain('<video'); expect(h).not.toContain('/c.webm'); expect(h).toContain('preload="none"'); expect(h).toContain('muted');
    expect(renderToStaticMarkup(<ui.LinkTile href="/x" title="X" poster="/p.jpg" clip="/c.webm" still />)).not.toContain('<video');
  });
  test('play rules and the shown address', () => {
    expect(ui.linkTileMayPlay({ reduceMotion: false })).toBe(true);
    expect(ui.linkTileMayPlay({ reduceMotion: true })).toBe(false);
    expect(ui.linkTileMayPlay({ reduceMotion: false, saveData: true })).toBe(false);
    expect(ui.linkTileMayPlay({ reduceMotion: false, still: true })).toBe(false);
    expect(ui.shownAddress('https://fm.ozo.viviv.io/')).toBe('fm.ozo.viviv.io');
  });
  test('a glyph stands in when there is no still', () => {
    expect(renderToStaticMarkup(<ui.LinkTile href="/x" title="X" glyph={<b>G</b>} external={false} />)).toContain('<b>G</b>');
  });
});
