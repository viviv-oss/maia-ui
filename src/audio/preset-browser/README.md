# PresetBrowser

New in maia-ui, 16 Dec 2026. The panel that drops down under a `PresetBar`: sources (All, Favourites, Factory, Yours,
Cloud) and categories on the left, search and the list on the right, the loaded preset's notes at the foot.

```tsx
{open && <PresetBrowser presets={list} currentId={id} edited={edited} favourites={favs} onFavourite={toggleFav}
  onLoad={load} onKeep={keep} onRevert={revert} lastEdit={last} style={{ position: 'absolute', top: 46, left: 60 }} />}
```

- **Try as you go:** a press loads the preset at once; ↑ ↓ load the next one in what the search shows; Return keeps it
  and closes; Escape goes back to the sound from before the browser opened. The app keeps that "before" and does the loading.
- **Your Last Edit:** pass `lastEdit` ({from, onRestore}) when a load replaced unsaved edits; it is offered first.
- **Sources:** each row shows where it lives (pin: built in, folder: yours, cloud: synced). `away` marks a synced preset
  that isn't downloaded yet (dim; loading it is the app's cue to download).
- **compact:** no side column; a segmented source filter sits next to the search.
- **Logic without UI** (`presetModel.ts`): `filterPresets`, `presetCategories`, `stepPreset` (wraps), `presetLabel`,
  `PRESET_FILTERS`, `PRESET_SOURCE_NAMES`, `PRESET_SOURCE_GLYPHS`, types `PresetEntry`, `PresetSource`, `PresetFilter`.
- **Accessibility:** a dialog named Preset browser; a listbox whose options read name, category, source, favourite, edited.
- **Tokens:** `--preset-row-hover`, `--preset-row-on` (row fills); `--glass-strong`, `--blur-glass`, `--radius-panel`,
  `--panel-surface-shadow`, `--info` (the cloud mark).
