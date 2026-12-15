# Scrollbars

New in maia-ui, 15 Dec 2026. Native scrollbars look out of place on maia-ui's dark glass, so every scroll area gets one
themed bar: thin, on a clear track, with a rounded thumb that is faint until you point at the area and brighter on the
thumb itself.

- It's in the bundle (`styles/index.css`). A page that takes only some of maia-ui's styles imports it on its own:
  `@import 'maia-ui/styles/scrollbar.css';`.
- The rules sit at zero specificity (`:where`), so a strip that hides its bar (`scrollbar-width: none`, as tab strips
  do) or a part with its own colours still wins.
- Standard `scrollbar-width` and `scrollbar-color` for Firefox and Chrome 121+, and `::-webkit-scrollbar` for Safari
  and older Chrome. Forced colours (Windows high contrast) keep the system's bars.
- Tune it with the `--scroll-thumb`, `--scroll-thumb-hover` and `--scroll-thumb-active` tokens (tokens.css). It replaces
  the global bars lists.css used to set; ScrollArea keeps its own drawn bar.
- Scrolling itself is the browser's: wheel, keys (arrows, Page Up and Down, Space) and touch all work as before, and
  focus rings are untouched.
