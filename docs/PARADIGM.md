# How maia-ui is laid out

maia-ui is moving, one group at a time, from a flat `src/components/` to **one folder per control**, grouped by what the
control does. This page holds the rules. `bun run check:shape` checks them.

## One folder per control

```
src/audio/response-graph/
  ResponseGraph.tsx             the control
  response-graph.css            its styles
  ResponseGraph.test.tsx        its tests
  README.md                     its brief
  response-graph.stories.tsx    its gallery demo
```

- **Folder name:** kebab-case (`response-graph`). Component files are PascalCase (`ResponseGraph.tsx`); CSS and stories files
  are kebab-case.
- **README.md:** what the control is, why it feels the way it does, usage, props, and the tokens it reads.
- **Stories:** the gallery demo, exported as the `…Section` the gallery shows (`gallery/main.tsx` imports it).
- **CSS:** a control doesn't import its own CSS. `src/styles/index.css` gathers every stylesheet, and apps import
  `maia-ui/styles.css` once, as before.

## Groups

| Group | What goes there |
| --- | --- |
| `audio/` | anything that shows or controls sound: frequency response, level, scope, steps, notes, clips, transport, MIDI |
| `inputs/` | values a person sets: toggle, slider, dial, select, segmented, number, text, date, time, colour |
| `buttons/` | buttons and links |
| `icons/` | icons and glyphs |
| `layout/` | panels, sheets, docks, rails, grids, tabs, dividers |
| `overlays/` | popover, dialog, menu, tooltip, toasts, command palette, tour |
| `display/` | charts, badges, progress, status, logs, tables, captions |
| `prefs/` | theme, comfort, effects, experimental, offline, error boundary |
| `looks/` | foil, tilt, backdrops |
| `lib/` | shared code with no UI (maths, timing, audio analysis). A plain module, no folder needed |

A control goes where **what it controls** says, not where an app uses it. The Dial is in `inputs/`: it's a general knob
(opacity, speed). The Knob and Fader are in `audio/`: they're built around a parameter's range and units.

## The rules

1. **Self-contained.**
   - A control imports React, its own files and `src/lib/`.
   - When it builds on another control (a transport using the play icon), it imports that control's main file
     (`../../icons/…` or, until that control moves, `../../components/X`). It never imports another folder's internals.
2. **Theme only.**
   - Colours are tokens. A global one from `src/styles/tokens.css` is used as it is, `var(--ink)`, with no fallback (it is
     always set). Mix them with `color-mix()`.
   - A control's own colour is its own token, named for what it is (`--fader-cap`, `--meter-groove`), used with its
     default as the fallback: `background: var(--fader-cap, linear-gradient(…))`. The control keeps its look, and a brand
     restyles it by setting the token on any ancestor. Name its tokens in its README.
   - So a hex, `rgb()` or `rgba()` literal stands only as a token's default: a var() fallback, or a token declared at the
     control's root (`.scale-keys { --sk-white: #2a2d36 }`). `check:shape` flags any other.
   - A mask's colour only counts for its alpha: write `black`.
3. **Agnostic.** No app or product names in code, comments or docs. A control says what it controls (a frequency response, a
   level, a step pattern), never which app uses it.
4. **Accessible and calm.**
   - Real roles and labels, and full keyboard use.
   - `prefers-reduced-motion` respected.
   - Hover changes colour, never size or position.

## Nothing that imports maia-ui breaks

- `src/index.ts` keeps exporting every name it ever exported, now from the new paths.
- A moved `src/components/X.tsx` stays as a one-line re-export of its new home.
- A moved `src/styles/x.css` stays as an `@import` of its new file, because other repos import `maia-ui/styles/<x>.css`
  directly.
- These forwarding files go only when nothing imports them any more.
