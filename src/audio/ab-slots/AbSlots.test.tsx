// AbSlots: a radiogroup of letters, edited dots, the + and the level-match readout.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../../index';

const noop = () => {};
const slots = (extra: Partial<ui.AbSlotsProps> = {}) => renderToStaticMarkup(<ui.AbSlots count={2} active={0} onSwitch={noop} onCopy={noop} onAdd={noop} {...extra} />);

describe('AbSlots', () => {
  test('a radiogroup, one radio per slot, the active one checked', () => {
    const out = slots({ count: 3, active: 1 });
    expect(out).toContain('role="radiogroup" aria-label="A/B slots"');
    expect((out.match(/role="radio"/g) ?? []).length).toBe(3);
    expect(out).toMatch(/aria-checked="true"[^>]*aria-label="Slot B"/);
  });
  test('an edited slot has a dot and says so', () => {
    const out = slots({ edited: [false, true] });
    expect(out).toContain('aria-label="Slot B, edited"');
    expect((out.match(/ab-slot-dot/g) ?? []).length).toBe(1);
  });
  test('+ until eight, never in compact; at most eight slots', () => {
    expect(slots()).toContain('Add a slot');
    expect(slots({ count: 8 })).not.toContain('Add a slot');
    expect(slots({ compact: true })).not.toContain('Add a slot');
    expect((slots({ count: 12 }).match(/role="radio"/g) ?? []).length).toBe(8);
  });
  test('the match readout', () => {
    expect(ui.abMatchText(-0.43)).toBe('≈ -0.4 dB');
    expect(ui.abMatchText(1.2)).toBe('≈ +1.2 dB');
    expect(ui.abMatchText(0)).toBe('≈ 0.0 dB');
    expect(slots({ matchDb: -0.4 })).toContain('≈ -0.4 dB');
    expect(slots({ matchDb: -0.4, compact: true })).not.toContain('dB');
  });
});
