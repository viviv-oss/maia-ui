# Comfort and Performance mode

New in maia-ui, 6 Dec 2026. One per-machine store (`localStorage` key `maia:comfort`) for settings that make motion
and visuals easier to live with, plus Performance mode for power users. Brand-neutral; apps mount the controls.

## Settings

| Setting | Values | Attribute on `<html>` |
| --- | --- | --- |
| Reduce motion | System / On / Off | `data-motion="reduce" \| "full"` |
| No flashing | System (follows motion) / On / Off | `data-flashing="off" \| "on"` |
| Calm visuals | on / off | `data-calm="on" \| "off"` |
| Reduce transparency | System / On / Off | `data-transparency="reduce" \| "full"` |
| Higher contrast | System / On / Off | `data-contrast="more" \| "normal"` |
| Quiet UI sounds | on / off | `data-ui-sounds="off" \| "on"` |
| Performance mode | on / off | `data-performance="on" \| "off"` |

"System" folds the OS setting in (`prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast`), so
`data-motion="reduce"` is already true when the OS asks for less motion. On and Off override the OS.

**Performance mode** is not an accessibility setting: it turns off decorative motion, shaders, halos, swarms, glows
and idle animation, and drops meters and analysers to 8 fps (`PERFORMANCE_FPS`). Contrast and colour stay as they
are. It does not light the comfort dot; its own bolt and "Perf" tag show while it is on.

## Using it

React:

    import { ComfortControls, ComfortMenu, PerformanceToggle, ComfortPanel, useComfort } from 'maia-ui';
    <ComfortControls />                        // bolt + comfort button, for a header or rail
    <ComfortPanel sounds />                    // every setting, for Setup or a settings page
    const { state, prefs, set } = useComfort(); // state.reduceMotion, state.calm, state.performance, ...

`useReducedMotion()` (Effects) now reads the comfort setting, so every maia-ui component that already respected
Reduce Motion follows the menu too. `useEffectsLevel()` is also off in Calm visuals and Performance mode.

Plain DOM or canvas code:

    import { comfortMotionReduced, comfortCalm, comfortNoFlashing, comfortPerformance, comfortDecor,
             comfortFrameInterval, subscribeComfort, installComfort } from 'maia-ui';
    installComfort();                          // once at startup: writes the attributes, follows the OS and other tabs
    if (!comfortDecor()) drawOneStillFrame();  // decor off when motion is reduced, visuals calm, or Performance mode
    subscribeComfort((s) => restartOrPause(s));
    // meters: skip frames closer than comfortFrameInterval() ms

Old code that holds a `matchMedia('(prefers-reduced-motion: reduce)')` can swap in `comfortMotionQuery()`: same
`matches` and `change` listener shape, following the comfort setting.

Without importing maia-ui, watch `<html>` with a MutationObserver on `data-motion`, `data-calm`, `data-flashing` and
`data-performance`.

Commands for a palette: `toggleReduceMotion()`, `toggleCalmVisuals()`, `togglePerformanceMode()`.

Shortcuts: ComfortMenu opens with `Mod+Alt+M`, PerformanceToggle flips with `Mod+Alt+P` (pass `shortcut={null}` to
turn one off, or another chord).

## CSS (comfort.css, global)

- `data-motion="reduce"`: animations and transitions run instantly, no smooth scrolling.
- `data-calm="on"` or `data-performance="on"`: anything marked `[data-decor]` pauses; `[data-decor="hide"]` hides.
- `data-performance="on"`: `[data-idle]` loops stop, `[data-glow]` layers hide.
- `data-flashing="off"`: `[data-flash]` holds still at a mid level.
- `data-transparency="reduce"`: solid glass tokens, no backdrop blur.
- `data-contrast="more"`: brighter secondary ink and hairlines.

Mark an app's decoration with these attributes instead of writing its own media queries.

## Page weight

`<ComfortPanel weight />`, `<ComfortMenu weight />` and `<ComfortControls weight />` add the Page weight row (the
capability tier: Auto, Full, Lite, Basic). See docs/capability.md.
