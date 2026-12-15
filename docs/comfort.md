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
| Panel opacity | 40 to 100 % (step 5), or Follow system | `--panel-opacity`, `--panel-opacity-strong` (inline style) |
| Higher contrast | System / On / Off | `data-contrast="more" \| "normal"` |
| Quiet UI sounds | on / off | `data-ui-sounds="off" \| "on"` |
| Performance mode | on / off | `data-performance="on" \| "off"` |

"System" folds the OS setting in (`prefers-reduced-motion`, `prefers-reduced-transparency`, `prefers-contrast`), so
`data-motion="reduce"` is already true when the OS asks for less motion. On and Off override the OS.

**Performance mode** is not an accessibility setting: it turns off decorative motion, shaders, halos, swarms, glows
and idle animation, and drops meters and analysers to 8 fps (`PERFORMANCE_FPS`). Contrast and colour stay as they
are. It does not light the comfort dot; its own bolt and "Perf" tag show while it is on.

## Panel opacity

New 7 Dec 2026 (store v2). How solid glass is: cards, rails, docks, menus, dialogs, sheets. A graded setting, so it is
written as two CSS variables on `<html>` rather than an attribute:

- `--panel-opacity`: the alpha of `--glass`, 0.4 to 1. Default **0.8** (it was 0.55 before this setting; text over busy
  backgrounds such as shaders and video read poorly at that).
- `--panel-opacity-strong`: the alpha of `--glass-strong`, halfway from the panel alpha to solid (`1 - (1 - p) / 2`),
  so the strong surfaces stay the firmer ones: 0.9 at the default, 0.7 at 40 %, 1 at 100 %.

`tokens.css` draws `--glass: rgba(12, 12, 15, var(--panel-opacity, 0.8))`, and `themeVars()` / `applyTheme()` /
`ThemeScope` draw every theme's glass the same way in the theme's own colour, so one setting governs every theme.
`rgba()` with `var()` needs nothing newer than custom properties, so there is no separate fallback.

**Follow system** (the default, `panelOpacity: 'system'`) is 80 %, or fully solid when the OS asks for reduced
transparency. **Reduce transparency** on (or following an OS that asks for it) forces both to 1 from `comfort.css`
(`!important`, so it wins over the inline value), and the slider locks at 100 %. The lite and basic capability tiers
force 0.94 / 0.98 (capability.css); Reduce transparency still wins over them.

    <PanelOpacityControl />                    // the slider, Follow system and a live preview (inside ComfortPanel already)
    setPanelOpacity(70); setPanelOpacity('system');
    useComfort().state.panelOpacity            // the percent in force
    comfortVars(state)                         // { '--panel-opacity': '0.8', '--panel-opacity-strong': '0.9' }

An app that hard-codes its own translucent panel colour does not follow: draw panels with `var(--glass)` or
`var(--glass-strong)`, or with `rgba(r, g, b, var(--panel-opacity))` when a panel needs its own colour.

Saved v1 state migrates field by field: every choice is kept, and `panelOpacity` starts at `'system'`.

## Corner roundness

New 7 Dec 2026, same store (`corners`, percent, 0 to 150, step 10, default 100). A look setting rather than a comfort
one, so `ComfortPanel` shows it only with `corners` (`<ComfortPanel corners />`, an app's Look and feel page);
`<CornerRoundnessControl />` on its own too; `setCorners(80)`.

Written as `--radius-scale` (0 to 1.5) on `<html>`. Every radius token is `calc(Npx * var(--radius-scale, 1))`, and
the defaults were lowered the same day (panels, dialogs, menus and rows read "a little too rounded"):

| Token | Was | Now (at 100 %) | Used by |
| --- | --- | --- | --- |
| `--radius-card` | 22 | 14 | cards, GlassCard, station tiles, pane groups |
| `--radius-panel` | 28 | 16 | docks |
| `--radius-sheet` | 24 | 16 | sheets, dialogs, the command palette, the comfort popover |
| `--radius-field` | 12 | 8 | fields, selects, small buttons |
| `--radius-menu` | (14 inline) | 12 | popover menus, combobox lists, toasts (new) |
| `--radius-row` | (8 to 10 inline) | 6 | list and menu rows: PickList, popover and combobox items, command rows (new) |
| `--radius-pill` | 999 | 999 | never scales: chips, tags, pill buttons, the collapsed pop bubble |

List rows are gently rounded rectangles, never capsules: a list of things to pick is a `PickList` (it takes
`onItemContextMenu` for a right-click menu), not a column of pill buttons.

## Using it

React:

    import { ComfortControls, ComfortMenu, PerformanceToggle, ComfortPanel, useComfort } from 'maia-ui';
    <ComfortControls />                        // bolt + comfort button, for a header or rail
    <ComfortPanel sounds />                    // every setting, for Setup or a settings page
    const { state, prefs, set } = useComfort(); // state.reduceMotion, state.calm, state.performance, ...

### Captions: say what the buttons are for

A bolt and a half-moon don't explain themselves. `<ComfortControls captions />` puts one word under each button:
**Lighter** (Performance mode: easier on the device) and **Calmer** (less motion, no flashing). The words are
`COMFORT_CAPTIONS`, are decoration (`aria-hidden`), and the buttons keep their names and tooltips. `glyph={20}` sets the
icons' size so the pair matches other icon buttons in the same row; with a caption the "Perf" tag is left off (the lit
button and its word say it). `PerformanceToggle` and `ComfortMenu` take `caption` and `glyph` on their own too.

For the other buttons in the same row, wrap each in `Captioned` (Buttons):

    <ComfortControls captions glyph={20} size="lg" />
    <Captioned word="Lock"><IconButton size="lg" aria-label="Lock the colours or the look"><LockIcon size={20} /></IconButton></Captioned>

First used by ozo fm's top buttons (Lighter, Calmer, Holiday, Lock, New), 15 Dec 2026.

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
- `data-transparency="reduce"`: fully solid glass (`--panel-opacity: 1`), no backdrop blur.
- `data-contrast="more"`: brighter secondary ink and hairlines.

Mark an app's decoration with these attributes instead of writing its own media queries.

## Page weight

`<ComfortPanel weight />`, `<ComfortMenu weight />` and `<ComfortControls weight />` add the Page weight row (the
capability tier: Auto, Full, Lite, Basic). See docs/capability.md.

## Motion icons

`MotionFullIcon`, `MotionGentleIcon` and `MotionStillIcon` draw the three amounts of motion a page can offer
(everything moves, slow and gentle, one still picture). Use them beside the words, never instead of them.

`MusicIcon` draws two beamed notes, for a Sound or music control (ozo fm's Sound sheet button).
