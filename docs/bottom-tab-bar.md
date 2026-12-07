# BottomTabBar

New in maia-ui, 7 Dec 2026 (`src/components/BottomTabBar.tsx`, `src/styles/bottom-tab-bar.css`). A phone's glyph-first bar of two to
five screens along the bottom: one thing per screen. Picked in design pass starfield-cloudflare-phone (variant B, Three Screens).

```tsx
<BottomTabBar label="Cloudflare screens" tabs={[{ id: 'needs', label: 'Needs', icon: <Glyph/>, badge: 5 }, …]} value={screen} onChange={setScreen} />
```

- A named `nav`; the current tab has `aria-current="page"`; one tab stop (the current), arrows, Home and End move between tabs
  (`tabBarKey`, pure; disabled tabs are skipped, no wrap).
- 44 pt targets; padding clears the home indicator (`env(safe-area-inset-bottom)`). The tint is `--bottom-tab-glow` (default `--info`).
- The app owns the screen and draws the glyphs (decorative; the label names the tab). Nothing moves.
