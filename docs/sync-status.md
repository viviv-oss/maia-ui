# SyncStatus

SyncStatus is new in maia-ui (15 Dec 2026).

**SyncStatus** says how fresh a page's data is: a small glowing dot in a pill, in the holo dock look. Hover it, focus it
with the keyboard, or set `expanded`, and the words ease open beside the dot: "Synced 3m ago · auto every 30s · **Refresh**".

```tsx
<SyncStatus at={lastSync} auto="every 30s" action="Refresh" onSync={refetch} loading={busy} error={failed} />
<SyncStatus at={null} />            // a status only: "Not synced yet"
<SyncStatus at={lastSync} expanded /> // always open
```

**Props**
- `at`: when it last synced, in ms, or `null` for never.
- `loading`: syncing now. `error`: the last sync failed.
- `staleMs`: older than this reads as stale. Default `300000` (5 minutes).
- `auto`: how it syncs on its own; `"every 30s"` adds " · auto every 30s" (not while syncing).
- `action` + `onSync`: with an action it is a `<button>` that calls `onSync`; without one it is a status only.
- `expanded`: always open, not only on hover or focus.
- `className`, `style`.

**Tone** (`syncTone`): syncing -> busy (the holo spectrum, pulsing); failed or never synced -> bad; older than `staleMs`
-> warn; otherwise good. The dot glows with a 3px ring at 18% of the tone and a 12px glow at 55%.

**Words** (`syncWhat`, `syncWords`): "Syncing…", "Sync failed · last 2h ago" (or "Sync failed"), "Synced 3m ago",
"Not synced yet", then " · auto every 30s", then the bold action.

**Ago** (`syncAgo(t, now)`): under 5 s "just now", then `12s ago`, `3m ago`, `7h ago`, `2d ago`.

**Tick** (`syncTickMs(age)`): it re-renders every 1 s for the first minute, every 15 s up to an hour, then every 60 s.
With `at` null it does not tick.

**Opening:** on hover, `:focus-visible` or `expanded`, the words ease to full width (0.3 s) and fade in, and the pill
gets a faint `--ink` 6% fill and a `--hairline` edge.

**Accessibility**
- **Button:** named "Refresh: Synced 3m ago"; disabled and `aria-busy="true"` while syncing. The words stay in the page
  when closed (squeezed to zero width, not hidden), so a status without an action still reads.
- **Not a live region:** no `role="status"` or `aria-live`, so a screen reader never hears "13s ago, 14s ago…".
- **Focus:** a ring in the holo spectrum just outside the pill; forced colours give a plain system outline.
- **Calm:** under reduced motion (OS or comfort), Calm and Performance mode, no pulse and no transitions.
- **Never colour alone:** the words say the state; the dot only repeats it.
- Touch: a 44 px target when it is a button.

**Tokens:** `--sync-good` (default `--live`), `--sync-warn` (`--warn`), `--sync-bad` (`--error`), `--sync-busy`
(`--viviv-violet`, else `--accent`), `--sync-holo` (the spectrum stops for the syncing dot and the focus ring; default
`--viviv-ecto`, `--viviv-violet`, `--viviv-pink`, `--viviv-amber`). Text is `--ink-dim` at rest and `--ink` open. Dark only.

Styles: `src/styles/sync-status.css`.
