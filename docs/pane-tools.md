# PaneTools

New in maia-ui, 7 Dec 2026. Controls for a page that fills one pane (an iframe, a review pane) where the pane, not the window, is what zooms, folds and pops up.

- `usePinchZoom(zoom, onZoom)`: a trackpad pinch (ctrl+wheel, Safari gesture events) and ⌘/Ctrl + − 0 zoom the document it runs in and stop the browser zooming the whole window. Run it inside the pane's own document. Apply the level with CSS `zoom` on the content (not on fixed bars).
- `ZoomControl`: − 100 % + Fit, and Fit Width / Fit Height when the page passes `onFitWidth` / `onFitHeight` (it measures its own content; `fitZoom(natural, avail)` is the maths). Presets `ZOOM_STEPS`, range 50–300 %. `defaultZoom(paneWidth)` gives a first zoom for a big pane (1.25 from 1500 px, 1.5 from 2000 px). `clampZoom`, `stepZoom`, `wheelZoom` are the pure maths.
- `CollapseCard`: a card with a header that folds it (`aria-expanded`). Controlled (`open`, `onOpen`), so a page can collapse or expand all. `actions` sit in the header; `marks` become `data-*` for styling (picked, default).
- `FloatingBar`: a sticky glass toolbar (`edge` top or bottom) that stays in view while the pane scrolls.
- `PaneOverlay`: a focus pop-up centred in the pane (it is `position: fixed`, so in a frame's page that is the pane). Escape or the backdrop closes, ← → step (`onPrev`, `onNext`), `zoom` scales its content. Focus returns to what opened it.

Dark only. Fades and the chevron turn are off under Reduce Motion and Performance mode.

## Control size

`--pane-control-scale` (default `1.3`, set on `:root` or on the pane; `1` is the library's normal size) and `--pane-tap` (36 px, the least height or width of a tap target) scale the pane's own controls: the zoom control, card headers, floating bars, the pop-up header, and anything with the class `pane-scaled`. It sets the library's `--control-*` tokens inside those scopes, so buttons, Segmented and Select follow. The sidebar of an app is untouched unless it adds `pane-scaled`.

## SlideDeck

`<SlideDeck label slides index onIndex onExit actions />`: one slide at a time in the pane, in the look of viviv-docs' deck (the deep ground, a gradient progress meter, keycaps). `slides` is `{ id, kicker?, title, content, notes? }[]`; the content is laid out at the stage's width and scaled down (`fitScale`, never up, never below 0.3) so it needs no scrolling; `notes` sits under the stage, outside the fit. ← → ↑ ↓ PageUp PageDown Space Enter Backspace Home End step (`deckKey`), Escape exits (it first leaves a field you are typing in). Fades are off under Reduce Motion.

## NoteField

`<NoteField label value onChange rows={4} tags={NOTE_TAGS} expandOnFocus />`: a wide textarea several lines tall that grows as you type, resizes by its corner, and sets its type from `--control-text` (so it follows `--pane-control-scale`). `tags` shows quick-tag buttons (`NOTE_TAGS`: bigger, smaller, calmer, more colour, keep, drop) that add their words to the note itself with `addPhrase` (once, after a comma); nothing else is stored. `expandOnFocus` keeps it one line until it has focus, for a bar.

## PickBar

`<PickBar label variants chosen def onToggle onDefault onSend note onNote showNote current overflow noteLabel notePlaceholder />`: the one pick control for every place (a header, a floating bar, a pop-up footer, a deck sheet), so they cannot drift. One slim row: variant chips (A B C) that toggle a pick with a clear picked state (a tick, a lit edge; `current` rings the one being looked at), a Default control only when more than one is picked, ⋯ for secondary actions (`overflow`), an **Add a Note** pill (it reads **Note ●** when there is a note, **Hide Note** when open) and the one big primary button. The note ("Feedback") opens in a panel above the bar, over the page, so the page behind never shrinks; ⌘ Enter in it presses the button. All spacing is the `--space-*` scale. On a phone the button takes its own full-width row.

The button never dies: `pickAction(chosen, current, note)` gives its words ("Pick B and Send", "Send 2 Picks", "Send Feedback", or a disabled "Pick a Variant or Write a Note") and `picks`; `onSend(action)` gets that action and the page picks and records.

## ThumbCard, ThumbTile, ThumbRail

A list of cards with a thumbnail, for a left column that has to carry status. `ThumbCard` is a link (`href`) or a button: `thumb` (a `ThumbTile hue` with a mark, or any picture), `title`, `badge` (the status chip at the end of the title line), `meta` (a dim line), `tags`, `selected`. `ThumbRail` is the slim form: an expand button over `ThumbRailItem` buttons (one small thumbnail each), with a `footer`. The page owns the list, search, filters and keyboard; the library owns how a card looks.

## Filmstrip

`<Filmstrip items value onChange orientation="vertical|horizontal" />`: the deck's map. One small button per slide (`id`, `label`, `thumb`, `mark`), the current one ringed and scrolled into view, "2 of 7" in its accessible name. Down one side or along the bottom. Spacing is the `--space-*` scale only.

## DeviceFrame

`<DeviceFrame device="iphone|ipad-744|ipad-1024|ipad-1133|mac|window" label title>`: a dark device frame for showing a piece in a real place. The content lays out at the device's real width (390, 744, 1024, 1133, 1440) and the whole frame scales down to fit its container; overflow is clipped by the screen, so nothing spills into the next piece. The label above says the place and size ("iPad · 744"). `window` is any other piece: its own width, a title bar. `deviceFromText("iPad mini portrait 744")` reads a device from a place's name (`'multi'` when a name lists several, `null` for none); `frameScale` is the scale rule.

## SlideDeck tabs and sheet, ThumbStage

`SlideDeck` takes `tabs` (a row under the bar: a Segmented of Overview, A, B, C, and a second one for a variant's own screens) and `sheet` (a pick sheet over the foot, such as a PickBar). The slide notes are behind a **Slide Note** button in the foot. Slides lay out inside the stage's padding, and the deck keeps clear of a host's bottom bar (`--host-bottom-inset`). `ThumbStage` shows a live piece at its real `width`, scaled to a clipped box that takes no clicks: wrap it in a button for an Overview card.
