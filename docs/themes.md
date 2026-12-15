# Themes and colour schemes

maia-ui themes every control through CSS variables. A theme is a small JSON file modelled on VS Code colour themes;
maia-ui turns it into every token, including the music ones. Code: `src/theme/` and `src/components/Theme.tsx`.
Contrast results: [themes-contrast.md](themes-contrast.md).

maia-ui holds no brand colours. Its own theme, **maia dark**, is the neutral tokens in `tokens.css`. Each app adds its
brand default (ozo adds viviv dark) with `registry.add(spec)`.

## The format

```json
{
  "$schema": "maia-theme/1",
  "id": "nord",
  "name": "Nord",
  "type": "dark",
  "family": "nord",
  "credit": "nord",
  "palette": {
    "bg": "#2e3440", "fg": "#eceff4", "accent": "#88c0d0",
    "red": "#bf616a", "orange": "#d08770", "yellow": "#ebcb8b", "green": "#a3be8c",
    "cyan": "#8fbcbb", "blue": "#81a1c1", "purple": "#b48ead", "pink": "#c895bf",
    "bgAlt": "#3b4252", "overlay": "#434c5e", "fgDim": "#d8dee9", "fgFaint": "#7b88a1"
  },
  "colors": { "track.0": "#bf616a", "cable.audio": "#88c0d0" }
}
```

- `palette` is the scheme's core: ground, ink, accent and eight hues. Optional: `bgAlt`, `overlay`, `fgDim`, `fgFaint`,
  `accent2`, `selection`, and `track` (the scheme's own clip colours).
- `colors` sets any token directly, VS Code style, and wins over the derived value.
- `resolveTheme(spec)` derives the rest. Derived text is nudged until it reads (4.5:1 for dim text, 3:1 for faint).
  Colours the scheme chose are kept as written; the contrast check flags them if they fail.

## Tokens

| Group | Tokens | CSS variables |
|---|---|---|
| Surfaces | `surface.field`, `.raised`, `.overlay`, `.glass`, `.glassStrong` | `--field`, `--surface-raised`, `--surface-overlay`, `--glass`, `--glass-strong` |
| Text | `text.primary`, `.dim`, `.faint`, `.solid`, `.onSolid`, `.onAccent` | `--ink`, `--ink-dim`, `--ink-faint`, `--ink-solid`, `--ink-on-solid`, `--on-accent` |
| Borders | `border.hairline`, `.soft`, `.strong`, `.hover` | `--hairline`, `--hairline-soft`, `--hairline-strong`, `--hairline-hover` |
| Accent | `accent.primary`, `.secondary`, `.selection`, `.focus` | `--accent`, `--accent-2`, `--selection`, `--focus` |
| Signals | `signal.live`, `.info`, `.warn`, `.error` | `--live`, `--info`, `--warn`, `--error` |
| Track / clip palette | `track.0` … `track.11` | `--track-0` … `--track-11` |
| Notes | `note.low`, `.mid`, `.high`; `velocity.0` … `velocity.4` | `--note-*`, `--vel-0` … `--vel-4` |
| Meter | `meter.low`, `.mid`, `.high`, `.clip`, `.track` | `--meter-*` |
| Scope | `scope.trace`, `.glow`, `.grid` | `--scope-*` |
| Cables | `cable.audio`, `.note`, `.mod`, `.gate` | `--cable-*` |

The first blocks keep merope's names, so every existing maia-ui component follows the theme without changes.
`ClipLanes` lanes without their own colour now take `--track-N`. For canvas drawing, read a token with
`themeColor(el, 'track.3')`; for CSS, `trackVar(i)` gives `var(--track-i)`.

Derived defaults: the 12 clip colours are the eight hues plus four in-betweens, warm to cool. Velocity runs from 30%
accent over the ground up to the full accent. Meters go green, yellow, orange, red. The scope is the accent.
Cables: audio cyan, note green, mod purple, gate yellow.

## Importers

| Function | Reads | Maps |
|---|---|---|
| `fromVSCode(jsonOrText)` | A VS Code colour theme (JSONC: comments and trailing commas are fine) | `editor.background` / `foreground`, `sideBar.background`, `descriptionForeground`, `editorLineNumber.foreground`, `focusBorder` (accent), `editor.selectionBackground`; hues from `terminal.ansi*`, then from `tokenColors` scopes (string → green, keyword → purple …), then stock hues (listed in `notes`). Any of our dotted keys in `colors` are kept. |
| `fromBase16(yamlOrObject)` | base16 / base24 schemes, old layout or tinted-theming's `palette:` block | base00 ground, 01 raised, 02 overlay and selection, 03 faint, 04 dim, 05 ink, 08–0E hues; pink derived. |
| `fromTerminal(jsonOrObject)` | Windows Terminal / iTerm-style schemes | background, foreground, the eight ANSI names (`purple` or `magenta`). |
| `importTheme(text)` | Any of the above, or our own format | Guesses the format. |

## Bundled schemes

All are MIT-licensed. Licence files read on GitHub on 6 Dec 2026. Credits (project, author, licence, links) are in
`src/theme/schemes.ts` (`CREDITS`) and show in every `ThemePicker`.

| Scheme | Type | Project | Author | Licence |
|---|---|---|---|---|
| Catppuccin Mocha | dark | Catppuccin | Catppuccin | MIT |
| Catppuccin Macchiato | dark | Catppuccin | Catppuccin | MIT |
| Catppuccin Frappé | dark | Catppuccin | Catppuccin | MIT |
| Dracula | dark | Dracula | Dracula Theme | MIT |
| Nord | dark | Nord | Sven Greb | MIT |
| Gruvbox Dark | dark | Gruvbox | Pavel Pertsev | MIT/X11 (README; no LICENSE file) |
| Gruvbox Dark Hard | dark | Gruvbox | Pavel Pertsev | MIT/X11 (README; no LICENSE file) |
| Tokyo Night | dark | Tokyo Night | Enkia | MIT |
| Tokyo Night Storm | dark | Tokyo Night | Enkia | MIT |
| Rosé Pine | dark | Rosé Pine | Rosé Pine | MIT |
| Rosé Pine Moon | dark | Rosé Pine | Rosé Pine | MIT |
| Solarized Dark | dark | Solarized | Ethan Schoonover | MIT |
| One Dark | dark | Atom | GitHub Inc. | MIT |
| Ayu Dark | dark | Ayu | Konstantin Pschera | MIT |
| Ayu Mirage | dark | Ayu | Konstantin Pschera | MIT |
| Everforest Dark | dark | Everforest | sainnhe | MIT |
| Kanagawa Wave | dark | Kanagawa | Tommaso Laurenzi | MIT |
| Ocean | dark | base16 (Tinted Theming) | Chris Kempson | MIT |
| Eighties | dark | base16 (Tinted Theming) | Chris Kempson | MIT |
| Tomorrow Night | dark | base16 (Tinted Theming) | Chris Kempson | MIT |
| Catppuccin Latte | **light** | Catppuccin | Catppuccin | MIT |
| Rosé Pine Dawn | **light** | Rosé Pine | Rosé Pine | MIT |
| Solarized Light | **light** | Solarized | Ethan Schoonover | MIT |
| Gruvbox Light | **light** | Gruvbox | Pavel Pertsev | MIT/X11 |

Dark schemes come first. Light schemes are for other people. They are never a default, and the picker keeps them in a
closed group marked "Light".

Left out: the original Monokai (no open licence; Monokai Pro is commercial). VS Code's Monokai is marked MIT, but its
upstream (Colorsublime) is unchecked. base16 Default Dark's author line couldn't be confirmed.

**Logos:** none are bundled. No project publishes logo terms beyond its code licence. One Dark defers to GitHub's logo
guidelines. The credits show a monogram in place of a logo, and `Credit.logo` is ready for a local file once a
project's terms allow it.

## Per-app and per-engine themes

`ThemePrefs` (`src/theme/prefs.ts`) holds a global theme, `apps` and `engines` overrides, imported `custom` specs and
the wire prefs, as versioned JSON. `resolveThemeId(prefs, { app, engine }, has, fallback)` picks, most specific first:
**engine → app → global → the app's default**. An override naming a theme that is gone is skipped.
`createThemeStore(localStorage)` saves per machine and tells subscribers, so a picker re-themes open engine pages live.

```tsx
const store = createThemeStore(localStorage, 'ozo:theme');
const [prefs, setPrefs] = useThemePrefs(store);
const { id } = resolveThemeId(prefs, { engine: 'sub37' }, (i) => registry.has(i), 'viviv-dark');
<ThemeScope theme={registry.get(id)}>…engine page…</ThemeScope>
<ThemePicker label="Sub 37 theme" themes={registry.list()} value={prefs.engines.sub37 ?? ''}
  inherit={{ label: 'Use global', theme: registry.get(globalId) }}
  onChange={(v) => setPrefs(setThemeChoice(prefs, { engine: 'sub37' }, v || null))} onPreview={setPreview} />
```

`applyTheme(document.documentElement, theme)` themes the whole page and returns an undo. `themeCss(theme)` writes a
stylesheet.

## ThemePicker

A listbox: arrows, Home and End move, and each row previews live through `onPreview`. Enter or a click picks the row,
and Escape ends the preview. Each row shows a swatch (ground, "Aa" in the ink, the accent, the first clip colours),
the name and its credit. `inherit` adds a first row ("Use global (Nord)") for engine pickers. Use `compact` in an
engine header. Credits sit in a collapsible under the list.

## Wires (patch cables)

`WirePrefs` holds the user's cable settings, edited in `WirePrefsPanel`:
- **pack:** the starting look;
- **thickness:** 0.5–8 px;
- **sag, glow, pulse:** 0–1 each;
- **opacity:** 0.1–1;
- **motion:** on or off;
- **colour:** by signal, theme accent, or one colour.

Reduce Motion always stops the motion. `wireStyle(prefs, signal, theme)` returns everything a renderer needs: stroke,
width, glow, dash, cap, outline and shade. When one colour covers every signal, dashes tell them apart (mod dashed,
gate dotted). `wirePath(x1, y1, x2, y2, sag)` returns a hanging cubic for SVG.

Packs are data: `classic`, `quiet` (the tuned-down one), `patchbay`, `neon`, `schematic` and `ink`. Apps add their own
with `registerWirePack({ id, name, note, tunables, look })`. `look` is open for a renderer's own fields, which are the
hooks for the Playground's design pass.

## Brands (token sets)

New 15 Dec 2026. maia-ui's components are opinionated by default; a brand restyles them only through tokens, never a
fork. `BRANDS` holds four: `generic` (sets nothing), `holo`, `ozo` and `viviv`, with colours from each brand's own files.

```ts
const tokens = brandTokens('ozo', { '--accent': '#ff8fd6' }); // the brand, with your changes ('' drops one)
brandCss(tokens, ':root');   // paste into the brand's stylesheet
<div style={brandStyle(tokens)}>…</div>  // or brand one panel
```

Every token a brand sets is one maia-ui reads (a test checks it). Try them in the gallery's Playground.
