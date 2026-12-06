# Theme contrast report

Written by `bun tools/contrast-report.ts`; a test fails if it is out of date. Text must reach WCAG AA (4.5:1) on the
field and raised panels; faint text, accents, signals, clip colours and cables are non-text UI and need 3:1.
"Scheme's own colour: yes" means the scheme wrote that value and maia-ui keeps it as written; derived colours are
nudged until they pass, so they never show here.

| Theme | Type | Token | On | Ratio | Needs | Kind | Scheme's own colour |
|---|---|---|---|---|---|---|---|
| Tokyo Night | dark | text.faint | surface.field | 2.76 | 3 | ui | yes |
| Tokyo Night Storm | dark | text.faint | surface.field | 2.35 | 3 | ui | yes |
| Rosé Pine Moon | dark | text.dim | surface.raised | 4.46 | 4.5 | text | yes |
| Solarized Dark | dark | text.dim | surface.raised | 4.11 | 4.5 | text | yes |
| Solarized Dark | dark | text.faint | surface.field | 2.79 | 3 | ui | yes |
| One Dark | dark | text.faint | surface.field | 2.32 | 3 | ui | yes |
| Ocean | dark | text.primary | surface.overlay | 4.01 | 4.5 | text | yes |
| Ocean | dark | text.faint | surface.field | 2.71 | 3 | ui | yes |
| Eighties | dark | text.dim | surface.raised | 4.33 | 4.5 | text | yes |
| Eighties | dark | text.faint | surface.field | 2.88 | 3 | ui | yes |
| Catppuccin Latte | light | text.faint | surface.field | 2.83 | 3 | ui | yes |
| Catppuccin Latte | light | signal.live | surface.field | 2.96 | 3 | ui | yes |
| Catppuccin Latte | light | signal.warn | surface.field | 2.31 | 3 | ui | yes |
| Catppuccin Latte | light | track.1 | surface.field | 2.64 | 3 | ui | yes |
| Catppuccin Latte | light | track.2 | surface.field | 2.31 | 3 | ui | yes |
| Catppuccin Latte | light | track.3 | surface.field | 2.96 | 3 | ui | yes |
| Catppuccin Latte | light | track.5 | surface.field | 2.47 | 3 | ui | yes |
| Catppuccin Latte | light | track.6 | surface.field | 2.78 | 3 | ui | yes |
| Catppuccin Latte | light | track.8 | surface.field | 2.81 | 3 | ui | yes |
| Catppuccin Latte | light | track.10 | surface.field | 2.34 | 3 | ui | yes |
| Catppuccin Latte | light | track.11 | surface.field | 2.64 | 3 | ui | yes |
| Catppuccin Latte | light | cable.audio | surface.field | 2.47 | 3 | ui | yes |
| Catppuccin Latte | light | cable.note | surface.field | 2.96 | 3 | ui | yes |
| Catppuccin Latte | light | cable.gate | surface.field | 2.31 | 3 | ui | yes |
| Rosé Pine Dawn | light | text.dim | surface.field | 4.02 | 4.5 | text | yes |
| Rosé Pine Dawn | light | text.dim | surface.raised | 4.23 | 4.5 | text | yes |
| Rosé Pine Dawn | light | text.faint | surface.field | 2.73 | 3 | ui | yes |
| Rosé Pine Dawn | light | signal.warn | surface.field | 2.05 | 3 | ui | yes |
| Rosé Pine Dawn | light | track.1 | surface.field | 2.60 | 3 | ui | yes |
| Rosé Pine Dawn | light | track.2 | surface.field | 2.05 | 3 | ui | yes |
| Rosé Pine Dawn | light | track.3 | surface.field | 2.65 | 3 | ui | no |
| Rosé Pine Dawn | light | cable.gate | surface.field | 2.05 | 3 | ui | yes |
| Solarized Light | light | text.primary | surface.raised | 4.39 | 4.5 | text | yes |
| Solarized Light | light | text.primary | surface.overlay | 4.39 | 4.5 | text | yes |
| Solarized Light | light | text.dim | surface.field | 4.13 | 4.5 | text | yes |
| Solarized Light | light | text.dim | surface.raised | 3.64 | 4.5 | text | yes |
| Solarized Light | light | text.faint | surface.field | 2.48 | 3 | ui | yes |
| Solarized Light | light | signal.live | surface.field | 2.97 | 3 | ui | yes |
| Solarized Light | light | signal.warn | surface.field | 2.98 | 3 | ui | yes |
| Solarized Light | light | track.2 | surface.field | 2.98 | 3 | ui | yes |
| Solarized Light | light | track.4 | surface.field | 2.97 | 3 | ui | yes |
| Solarized Light | light | track.6 | surface.field | 2.93 | 3 | ui | yes |
| Solarized Light | light | cable.audio | surface.field | 2.93 | 3 | ui | yes |
| Solarized Light | light | cable.note | surface.field | 2.97 | 3 | ui | yes |
| Solarized Light | light | cable.gate | surface.field | 2.98 | 3 | ui | yes |
