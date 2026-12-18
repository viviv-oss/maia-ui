# MacColumn

Made 18 Dec 2026 for 3D editing: a left inspector column whose options follow the thing being added. Size holds the grid unit, X Y Z handles and measurements. General holds toggles and thickness. Elements lists what is already in the scene.

```tsx
<MacColumn
  label="Inspector"
  title="Bin"
  meta="Grid unit 42 mm"
  sections={[
    { id: 'size', title: 'Size', fields: [
      { kind: 'handle', id: 'x', label: 'X units', axis: 'x', value: 2, min: 1, max: 8, unit: 'u' },
      { kind: 'slider', id: 'h', label: 'Height', value: 4, min: 1, max: 12, unit: 'u' },
    ] },
    { id: 'general', title: 'General', fields: [
      { kind: 'toggle', id: 'magnets', label: 'Magnets', checked: true },
      { kind: 'slider', id: 'wall', label: 'Wall thickness', value: 1.2, min: 0.6, max: 3, step: 0.1, unit: 'mm' },
    ] },
  ]}
  items={[{ id: 'bin-1', label: 'Bin 2×2' }]}
  onFieldChange={(id, value) => …}
/>
```

- **ColumnSlider:** compact name, value and a round handle.
- **ControlHandle:** drag an axis (X and Z sideways, Y up). Shift is finer. Keys match a slider.
- The column draws what the app passes. Changing `title` and `sections` is how options follow the thing being added.
- Tokens only. No product colour.

Pure helpers: `columnSnap`, `columnKey`.
