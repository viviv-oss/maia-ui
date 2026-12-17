# PresetBar

New in maia-ui, 16 Dec 2026. The one preset strip for an audio plugin's header, so loading, stepping and saving presets
look and feel the same in every plugin: ◀ the preset's name ▶, a favourite star, Save, a ⋯ menu of the other actions,
and room after it for `AbSlots`. Pressing the name opens a `PresetBrowser` under it.

```tsx
<PresetBar current={preset} edited={edited} open={open} onOpenChange={setOpen} onStep={step}
  favourite={favs.has(preset.id)} onFavourite={toggleFav} onSave={save} actions={menu}
  keys={{ previous: '⌥←', next: '⌥→', save: '⌘S' }}>
  <AbSlots … />
</PresetBar>
```

- **Edited:** a dot after the name when the sound differs from the loaded preset; the name button says ", edited".
- **Why one strip:** a plugin family feels like one tool only if the preset flow is identical in each; the bar draws and
  reports, and the app owns the files, the keys and what "edited" means (a hash of the sound, for example).
- **Props:** `current` (a `PresetEntry`), `edited`, `open`, `onOpenChange`, `onStep(±1)`, `favourite`, `onFavourite`,
  `onSave`, `actions` (`MenuEntry[]`), `keys` (tooltip hints only), `compact` (hides the star and Save), `nameWidth`
  (default 184, 168 compact), `children`.
- **Accessibility:** a group named Presets; the name button has `aria-expanded` and `aria-haspopup="dialog"`, its name
  reads "Preset: Pick Grit, edited"; its tooltip is the preset's notes.
- **Tokens:** `--preset-dot` (the edited dot, default `--accent`); otherwise `--hairline*`, `--surface-section`,
  `--radius-field`, `--focus-ring`.
