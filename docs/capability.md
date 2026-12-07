# Capability tiers: full, lite, basic

New in maia-ui, 7 Dec 2026. Older phones and browsers should get a page that works, never a blank one. maia-ui
detects what the browser can do once, sorts it into a tier, and writes it on `<html>` so stylesheets and code can drop
what the device can't carry. Brand-neutral: each app decides what its tiers keep.

| Tier | Picked when | What it means |
| --- | --- | --- |
| full | everything below is fine | everything the app offers |
| lite | no WebGL2; an older engine (no CSS `:has()` or `color-mix()`: Safari before 15.4 / 16.2, Chrome before 105 / 111); fewer than 4 cores; 2 GB of memory or less; Data Saver | the app works; heavy visuals become still ones (shaders, scroll effects, glass blur, idle motion) |
| basic | no CSS custom properties or IntersectionObserver; 1 GB of memory or less; the app's own script could not start | the plain page: words and links, no visuals, no motion |

Reduced motion never changes the tier: lite drops features, reduced motion only stills them. `still` folds both.

Detected (all in `pick.features`): CSS custom properties, IntersectionObserver, ResizeObserver, Web Audio,
AudioWorklet, WebGL, WebGL2, OffscreenCanvas, MediaSource (or ManagedMediaSource), WebAssembly, `:has()`, container
queries, `color-mix()`, `backdrop-filter`, `dvh`, scroll-driven animation, cores, memory, Data Saver, reduced motion.

## On `<html>`

    data-tier="full" | "lite" | "basic"      class tier-full | tier-lite | tier-basic
    data-tier-source="auto" | "chosen"
    data-still="on" | "off"
    class no-<feature> for each missing one: no-webgl2, no-webgl, no-audio-worklet, no-css-has, no-color-mix,
          no-container-queries, no-backdrop-filter, no-dvh, no-scroll-timeline, no-offscreen-canvas, no-mse, ...

`styles.css` (capability.css) already does the brand-neutral part: in lite and basic, `[data-decor]` pauses,
`[data-idle]` stops, glass loses its blur (solid panels); basic also stops all motion and hides `[data-glow]`.
`[data-tier-min="full"]` shows only on full; `[data-tier-min="lite"]` hides on basic. Under `no-color-mix` the page
keeps a dark field under everything, so a background that used `color-mix()` never leaves white.

## Manual override

Saved per machine in `localStorage` under `maia:capability`: `auto` (default), `full`, `lite` or `basic`.

- A link: `?lite=1` saves lite, `?lite=0` saves auto, `?tier=full|lite|basic|auto` saves that. Send a friend
  `https://site/?lite=1` and the site stays lite for them until they open `?lite=0` or change the setting.
- The setting: `<CapabilityControl />` (a "Page weight" row: Auto, Full, Lite, Basic, and why auto picked what it did).
  It fits inside `<ComfortPanel>` as a child, or on a settings page.

## Wiring a site

1. **The boot script.** `src/capability-boot.js` is plain ES5, so a browser too old for the site's module still runs
   it. Copy it into the site's public folder at build (same origin, so a strict CSP allows it) and load it first in
   `<head>`:

       <script src="/maia-boot.js" data-title="Site name" data-root="root"></script>

   It fills a few library calls older browsers lack (`replaceAll`, `at()`, `Object.hasOwn`, `structuredClone` for
   plain data, canvas `roundRect`), writes the tier before the first paint, and watches the start. Options:
   `data-root` (the app's root id, default `root`), `data-title`, `data-timeout` (ms, default 12000), `data-fallback`
   (the id of the page's own fallback element). If the module never calls `markBooted()` in time, or a SyntaxError is
   reported first, or the root is still empty after it started, the page drops to basic: a prerendered root keeps its
   words with a short dark note on top; an empty root gets a dark "needs a newer browser" page. Call
   `window.__maiaBootFail(why)` yourself for a feature the app cannot do without.

2. **The module.** First thing in the entry:

       import { markBooted, installCapability, capability } from 'maia-ui';
       markBooted();          // the watchdog stands down
       installCapability();   // reads the boot script's result (or detects), applies the link and the setting
       if (capability().tier === 'basic') { /* skip the heavy parts, or leave a prerendered page unhydrated */ }

3. **Components.** `const { pick, override, set } = useCapability();` then `pick.tier`, `pick.still`,
   `pick.features.webgl2`. The server snapshot is full (so a prerendered page hydrates cleanly); the real tier follows
   right after hydration. Plain DOM code: `capability()`, `capabilityStill()`, `subscribeCapability(f)`.

4. **Syntax.** The boot script can't fix syntax. Build with a target old browsers parse, for example
   `build.target: ['es2020', 'chrome80', 'safari14', 'firefox78', 'edge88']` in Vite (esbuild lowers class fields,
   static blocks, `??=` and the like for a few kB).

## Tests

`tests/capability.test.tsx`: the pure pick for each kind of device, links and saved values, the attributes and classes,
the boot script against the module (every device, every choice), the boot script's own detection in a faked old Safari,
its watchdog on a prerendered page and an empty one, and that the boot script stays ES5.
