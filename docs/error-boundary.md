# ErrorBoundary

**ErrorBoundary is new in maia-ui (15 Dec 2026).** A crash card instead of a blank page. When a part of the page throws
while it renders, or a lazy chunk's file is gone (a tab left open across a deploy), it shows a maia glass card with
the message, **Reload page** and **Copy details**, and the rest of the app keeps working. A stale chunk reloads the
page by itself, at most once a minute, so a genuinely broken deploy cannot loop.

```tsx
<ErrorBoundary resetKey={route}>
  <Suspense fallback={<Spinner />}><Page /></Suspense>
</ErrorBoundary>

<ErrorBoundary onError={(error, info) => log(error, info.componentStack)} title="The mixer stopped">
  <Mixer />
</ErrorBoundary>
```

**Props**
- `resetKey`: when it changes the error is cleared, so navigating elsewhere recovers without a reload.
- `fallback(error, reset)`: replaces the default card; `reset` clears the error and renders the children again.
- `onError(error, info)`: report the crash to your logger. Without it the crash goes to `console.error`.
- `reloadOnStaleChunk`: reload by itself when a lazy chunk is gone (default `true`). The time of the last automatic
  reload is kept per tab in sessionStorage under `maia:crash-reload`; with no storage it never reloads by itself.
- `reload`: how to reload (default `location.reload()`).
- `title`: the card's heading (default "This page crashed"). `className`: on the outer element.

**The plain half** (no React, no DOM; tested on its own): `isStaleChunkError` (how Chrome, Safari, Firefox, webpack
and Vite word a missing chunk), `shouldCrashReload` and `crashReload` (once per `CRASH_RELOAD_WINDOW_MS`, and never if
the time cannot be remembered), `crashMessage`, `describeCrash` (message, stack, component stack, page and time for a
bug report) and `copyCrashText` (the clipboard, with the old textarea route as a fallback).

**Look:** a `GlassCard` panel with a hairline border and a thin spectrum edge on top, running from the error tone into
the accents. The message sits in mono inside a soft hairline box. Reload page is the one `PrimaryButton`; Copy details
is a `PillButton` that turns into Copied (with a tick) for a moment. While reloading, the card just says "Loading the
new version…", with an accent-only edge.

**Accessibility**
- The card is `role="alert"`, so a screen reader announces the crash at once; the reloading card is `role="status"`.
- Copy details turns into Copied, and a visually hidden `role="status"` says "Details copied", so it is heard. If the
  clipboard is refused the button stays as it was.
- Focus rings in the actions are a fine accent outline with a soft spectrum halo.
- **Motion:** the card rises in gently (about 320 ms). Reduced motion, Calm and Performance mode (and the OS setting)
  show it at once.
- Higher contrast gives a stronger border and full ink text; forced colours use the system ones.

**Tokens:** `--error-boundary-edge` (the top edge, a gradient), `--error-boundary-width` (default `40rem`). Everything
else comes from the maia tokens (`--ink*`, `--hairline*`, `--radius-*`, `--ease`, `--font`, `--mono`, `--error`,
`--accent`, `--accent-2`). Dark only.
