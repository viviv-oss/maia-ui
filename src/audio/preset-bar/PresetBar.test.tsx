// PresetBar: names, the edited dot, what compact hides, and the slots it carries.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const noop = () => {};
const CUR: ui.PresetEntry = { id: 'a', name: 'Pick Grit', source: 'factory', glyph: 'shard', notes: 'Hard diode on top.' };
const bar = (extra: Partial<ui.PresetBarProps> = {}) => renderToStaticMarkup(
  <ui.PresetBar current={CUR} edited={false} open={false} onOpenChange={noop} onStep={noop} onFavourite={noop} onSave={noop}
    actions={[{ id: 'saveas', label: 'Save As…', onSelect: noop }]} keys={{ previous: '⌥←', next: '⌥→', save: '⌘S' }} {...extra} />);

describe('PresetBar', () => {
  test('a named group: previous, the name button, next, the star, Save and the actions', () => {
    const out = bar();
    expect(out).toContain('role="group" aria-label="Presets"');
    expect(out).toContain('aria-label="Previous preset (⌥←)"');
    expect(out).toContain('aria-label="Preset: Pick Grit"');
    expect(out).toContain('aria-expanded="false"');
    expect(out).toContain('aria-label="Next preset (⌥→)"');
    expect(out).toContain('aria-label="Add to favourites"');
    expect(out).toContain('>Save</button>');
    expect(out).toContain('aria-label="Preset actions"');
    expect(out).toContain('title="Hard diode on top."');
  });
  test('edited shows the dot and says so', () => {
    const out = bar({ edited: true, open: true });
    expect(out).toContain('aria-label="Preset: Pick Grit, edited"');
    expect(out).toContain('class="preset-bar-dot"');
    expect(out).toContain('aria-expanded="true"');
    expect(bar()).not.toContain('class="preset-bar-dot"');
  });
  test('compact hides the star and Save; no actions means no menu; no preset reads None', () => {
    const out = bar({ compact: true, actions: [] });
    expect(out).not.toContain('favourites');
    expect(out).not.toContain('>Save</button>');
    expect(out).not.toContain('Preset actions');
    expect(bar({ current: undefined })).toContain('aria-label="Preset: None"');
  });
  test('a favourite is a pressed, filled star', () => {
    expect(bar({ favourite: true })).toMatch(/aria-label="Remove from favourites"[^>]*aria-pressed="true"|aria-pressed="true"[^>]*aria-label="Remove from favourites"/);
  });
  test('children (the slots) come after the bar', () => {
    expect(bar({ children: <ui.AbSlots count={2} active={0} onSwitch={noop} /> })).toMatch(/Preset actions[\s\S]*role="radiogroup"/);
  });
});
