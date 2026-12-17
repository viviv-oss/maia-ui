# AbSlots

New in maia-ui, 16 Dec 2026. Whole sets of settings side by side: A and B to start, up to eight. Joined letter segments.

```tsx
<AbSlots count={slots.length} active={i} edited={dirty} matchDb={trimDb} onSwitch={go} onCopy={copyHere} onAdd={add} />
```

- **Press** a letter to switch; **shift-press** copies the active slot there; **+** adds a copy of the active slot.
- **Level-matched:** the app trims the switch so louder never wins; `matchDb` shows the trim ("≈ -0.4 dB",
  `abMatchText`). Separate from bypass: a slot is a setting, bypass is the dry signal.
- **Edited:** a dot on a slot whose sound changed since its preset loaded.
- **Props:** `count` (clamped to 1..8), `active`, `edited[]`, `titles[]` (tooltips, e.g. the preset in each),
  `onSwitch`, `onCopy`, `onAdd`, `matchDb`, `compact` (no + and no readout). `AB_SLOT_NAMES`, `AB_SLOTS_MAX`.
- **Accessibility:** a radiogroup named A/B slots; each radio reads "Slot B, edited".
- **Tokens:** `--ab-slot-on` (the active edge and fill, default `--accent`), `--ab-slot-dot`.
