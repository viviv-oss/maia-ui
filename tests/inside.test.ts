// maia-ui tests for inside(): a press counts as inside a popover through shadow roots, where a window listener only
// sees the shadow host as the event's target (the station player's volume slider closed on its own press).
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { inside } from '../src/inside';

type FakeNode = { name: string; kids: FakeNode[]; contains(n: unknown): boolean };
const node = (name: string, ...kids: FakeNode[]) => ({ name, kids, contains(n: unknown): boolean { return n === this || this.kids.some((k) => k.contains(n)); } }) as FakeNode & Node;
const press = (target: FakeNode, path: FakeNode[] | null) => ({ target, composedPath: path ? () => path : undefined }) as unknown as Event;

describe('inside', () => {
  const slider = node('slider'), panel = node('panel', slider), button = node('button');
  const host = node('host'); // a shadow host: its shadow tree is not its children
  const other = node('other');
  test('a press in a shadow root counts as inside its popover, though e.target is the host', () => {
    expect(inside(press(host, [slider, panel, host]), panel)).toBe(true);
    expect(inside(press(host, [slider, panel, host]), button, panel)).toBe(true);
  });
  test('a press elsewhere is outside', () => {
    expect(inside(press(other, [other]), panel, button)).toBe(false);
    expect(inside(press(host, [host]), panel)).toBe(false);
  });
  test('without a composed path, contains() decides; nulls are skipped', () => {
    expect(inside(press(slider, null), null, panel)).toBe(true);
    expect(inside(press(other, null), undefined, panel)).toBe(false);
  });
  test("every popover's outside-press check goes through inside()", () => {
    for (const f of ['Comfort', 'Extras', 'IconSelect', 'MiniTransport', 'Overlays', 'PaneTools', 'SoundLocator']) {
      // A control that moved into its folder (docs/PARADIGM.md) leaves a forwarder: read the file it points at.
      let path = join(import.meta.dir, '../src/components', `${f}.tsx`);
      const fwd = /^\/\/ Moved to (\S+) /.exec(readFileSync(path, 'utf8'));
      if (fwd) path = join(import.meta.dir, '..', fwd[1]);
      expect(readFileSync(path, 'utf8')).toMatch(/import \{ inside \} from '(\.\.\/)+(lib\/)?inside';/);
    }
  });
});
