// BottomTabBar (new in maia-ui): the key maths and what a screen reader hears.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { BottomTabBar, tabBarKey, type BottomTab } from '../src/components/BottomTabBar';

const TABS: BottomTab[] = [{ id: 'a', label: 'Needs', icon: 'x', badge: 3 }, { id: 'b', label: 'Sites', icon: 'y', disabled: true }, { id: 'c', label: 'Traffic', icon: 'z' }];
describe('tabBarKey', () => {
  test('arrows skip disabled tabs and never wrap', () => {
    expect(tabBarKey('ArrowRight', TABS, 0)).toBe(2); expect(tabBarKey('ArrowRight', TABS, 2)).toBeNull();
    expect(tabBarKey('ArrowLeft', TABS, 2)).toBe(0); expect(tabBarKey('ArrowLeft', TABS, 0)).toBeNull();
  });
  test('Home and End land on the first and last tab that is on; other keys do nothing', () => {
    expect(tabBarKey('Home', TABS, 2)).toBe(0); expect(tabBarKey('End', TABS, 0)).toBe(2); expect(tabBarKey('x', TABS, 0)).toBeNull();
  });
});
describe('BottomTabBar', () => {
  const html = renderToStaticMarkup(<BottomTabBar label="Cloudflare screens" tabs={TABS} value="a" onChange={() => {}} />);
  test('is a named nav, the current tab is aria-current, one tab stop', () => {
    expect(html).toContain('aria-label="Cloudflare screens"');
    expect(html.match(/aria-current="page"/g)?.length).toBe(1);
    expect(html.match(/tabindex="0"/g)?.length).toBe(1);
  });
  test('a count is announced and a disabled tab is disabled', () => {
    expect(html).toContain('aria-label="3 waiting"'); expect(html).toContain('disabled');
  });
});
