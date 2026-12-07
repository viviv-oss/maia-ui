# CodeField

New in maia-ui, 7 Dec 2026 (`src/components/CodeField.tsx`, `src/styles/code-field.css`). A short numeric code (a PIN, a guest code) in one masked box.

```tsx
<CodeField label="Guest code" value={code} onChange={setCode} length={4} onSubmit={(c) => set(c)} />
```

- Digits only: anything else typed or pasted is dropped (`cleanCode`), and the box holds at most `length` digits (default 4).
- Dots until **Show** is pressed (`type="password"`, `inputMode="numeric"`); `revealed` starts it unmasked.
- Never auto-filled, auto-corrected or spell-checked; the code is not stored by the control.
- Return with a full code calls `onSubmit`. A hint under it says how many digits so far (read by screen readers).
- The label is a real `<label>`, the Show button names what it shows ("Show the Guest code").
