// SearchDeck: sections, the roles and names a keyboard or a screen reader depends on, the preview and action list,
// scopes, and the overlay/page split. Imported from the file directly so the suite stands alone.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { SearchDeck, deckSections, type DeckItem } from '../src/components/SearchDeck';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
const ITEMS: DeckItem[] = [
  { id: 'a', label: 'Open Mixer', section: 'Pages', kind: 'page' },
  { id: 'b', label: 'Deep house loop', sub: '121 BPM', section: 'Sounds', kind: 'sound', pinned: true },
  { id: 'c', label: 'Library', section: 'Pages', kind: 'page' },
];

describe('deckSections', () => {
  test('groups by section in first-seen order and keeps each item its flat index', () => {
    const s = deckSections(ITEMS);
    expect(s.map((x) => x.title)).toEqual(['Pages', 'Sounds']);
    expect(s[0].items.map((x) => x.index)).toEqual([0, 2]);
    expect(s[1].items[0].index).toBe(1);
  });
  test('items without a section share one untitled group', () => {
    expect(deckSections([{ id: 'x', label: 'X' }, { id: 'y', label: 'Y' }])).toHaveLength(1);
  });
});

describe('SearchDeck', () => {
  test('overlay: a modal dialog with a combobox over a listbox; closed draws nothing', () => {
    const out = html(<SearchDeck open query="" onQuery={noop} items={ITEMS} onRun={noop} onClose={noop} />);
    expect(out).toContain('role="dialog"');
    expect(out).toContain('aria-modal="true"');
    expect(out).toContain('role="combobox"');
    expect(out).toContain('role="listbox"');
    expect(out).toContain('deck-scrim');
    expect(html(<SearchDeck open={false} query="" onQuery={noop} items={ITEMS} onRun={noop} />)).toBe('');
  });
  test('page: an inline region, no scrim, shown even without open', () => {
    const out = html(<SearchDeck mode="page" open={false} query="" onQuery={noop} items={ITEMS} onRun={noop} />);
    expect(out).toContain('role="region"');
    expect(out).not.toContain('deck-scrim');
  });
  test('rows: options in labelled groups, the first active, pins marked', () => {
    const out = html(<SearchDeck open query="" onQuery={noop} items={ITEMS} onRun={noop} />);
    expect(out.match(/role="option"/g)).toHaveLength(3);
    expect(out).toContain('aria-label="Sounds"');
    expect(out).toContain('aria-selected="true"');
    expect(out).toContain('aria-label="Pinned"');
  });
  test('preview and actions: the active result previewed, its actions as a menu with Enter on the first', () => {
    const out = html(<SearchDeck open query="" onQuery={noop} items={ITEMS} onRun={noop} preview={(i) => <p>About {i.label}</p>}
      actions={() => [{ id: 'open', label: 'Open' }, { id: 'copy', label: 'Copy link', chord: 'Mod+Shift+c' }, { id: 'pin', label: 'Pin', chord: 'Alt+p' }]} />);
    expect(out).toContain('About Open Mixer');
    expect(out).toContain('role="menu"');
    expect(out.match(/role="menuitem"/g)).toHaveLength(3);
    expect(out).toContain('data-chord="Enter"');
    expect(out).toContain('data-chord="Alt+p"');
  });
  test('scopes: chips with prefixes and counts; the active scope shows in the field', () => {
    const out = html(<SearchDeck open query="" onQuery={noop} items={ITEMS} onRun={noop} scope="sounds" onScope={noop}
      scopes={[{ id: 'pages', label: 'Pages', prefix: '/' }, { id: 'sounds', label: 'Sounds', prefix: '~', count: 12 }]} />);
    expect(out).toContain('role="toolbar"');
    expect(out).toContain('aria-pressed="true"');
    expect(out).toContain('deck-scope-on');
    expect(out).toContain('>12<');
  });
  test('empty: says so', () => {
    expect(html(<SearchDeck open query="zz" onQuery={noop} items={[]} onRun={noop} empty="Nothing for zz." />)).toContain('Nothing for zz.');
  });
});
