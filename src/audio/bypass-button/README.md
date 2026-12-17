# BypassButton

New in maia-ui, 16 Dec 2026. A plugin's bypass as a pill with a power glyph and a word. Off it is quiet ("Bypass");
on it lights amber and says "Bypassed", so nobody misses that they hear the dry signal. In a plugin family it is the
rightmost item of every header; the app ties it to the host's bypass parameter.

```tsx
<BypassButton on={bypassed} onChange={setBypass} />
```

- **Props:** `on`, `onChange`, `shortcut` (default "B", for the name and tooltip; the app binds it), `compact` (glyph only).
- **Accessibility:** a toggle button (`aria-pressed`) named "Bypass (B), on: you hear the dry signal".
- **Tokens:** `--bypass-on` (default `--warn`), `--bypass-on-ink` (default `--ink-on-solid`).
- Uses `PowerIcon` (Icons).
