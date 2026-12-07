// New in maia-ui, 7 Dec 2026, in the style of merope's controls @ snapshot/flow-engine. BottomTabBar: a phone's glyph-first bar of two to five screens along the bottom, one thing
// per screen (starfield Cloudflare on iPhone, design pass starfield-cloudflare-phone, variant B). Each tab is a large glyph
// over a short label with an optional count; the current one is tinted and has aria-current. 44 pt targets, safe-area
// padding, arrows and Home/End move between tabs. The app owns the current screen and draws the glyphs. Tokens only.
import type { KeyboardEvent, ReactNode } from 'react';

export interface BottomTab { id: string; label: string; icon: ReactNode; badge?: number; disabled?: boolean }

/** The tab an arrow, Home or End key moves to (disabled skipped, no wrap), or null for any other key. Pure. */
export function tabBarKey(key: string, tabs: readonly BottomTab[], from: number): number | null {
  const ok = (i: number) => i >= 0 && i < tabs.length && !tabs[i].disabled;
  const scan = (start: number, step: number) => { for (let i = start; i >= 0 && i < tabs.length; i += step) if (ok(i)) return i; return null; };
  if (key === 'ArrowRight') return scan(from + 1, 1);
  if (key === 'ArrowLeft') return scan(from - 1, -1);
  if (key === 'Home') return scan(0, 1);
  if (key === 'End') return scan(tabs.length - 1, -1);
  return null;
}

export interface BottomTabBarProps { label: string; tabs: readonly BottomTab[]; value: string; onChange: (id: string) => void; className?: string }

export function BottomTabBar({ label, tabs, value, onChange, className }: BottomTabBarProps) {
  const onKey = (e: KeyboardEvent<HTMLElement>, i: number) => {
    const to = tabBarKey(e.key, tabs, i);
    if (to === null) return;
    e.preventDefault();
    onChange(tabs[to].id);
    (e.currentTarget.parentElement?.children[to] as HTMLElement | undefined)?.focus();
  };
  return (
    <nav className={className ? `bottom-tab-bar ${className}` : 'bottom-tab-bar'} aria-label={label}>
      {tabs.map((t, i) => (
        <button key={t.id} type="button" className="bottom-tab" aria-current={t.id === value ? 'page' : undefined} disabled={t.disabled} tabIndex={t.id === value ? 0 : -1}
          onClick={() => onChange(t.id)} onKeyDown={(e) => onKey(e, i)}>
          <span className="bottom-tab-icon" aria-hidden="true">{t.icon}</span>
          <span className="bottom-tab-label">{t.label}</span>
          {t.badge ? <span className="bottom-tab-badge" aria-label={`${t.badge} waiting`}>{t.badge}</span> : null}
        </button>
      ))}
    </nav>
  );
}
