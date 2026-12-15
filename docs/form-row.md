# Row and Field

**Row and Field are new in maia-ui (15 Dec 2026):** two layouts for a labelled control, on the form rhythm.
`Row` is a settings row: a title and a one-line hint on the left, the control on the right, dropping under the text
when the row is narrow. `Field` is a stacked form field: label, control, hint, with the label wired to the control.

```tsx
import { Field, Row } from 'maia-ui';

<Row title="Weekly summary" hint="A short note every Monday">
  <Segmented label="Weekly summary" value={v} options={onOff} onChange={setV} />
</Row>

<Field label="Service name" hint="Lowercase letters and dashes">
  {(id, hintId) => <input id={id} aria-describedby={hintId} />}
</Field>
```

## When to use them

`Row` for a list of settings where each line is one thing you can change (a segmented choice, a select, a button).
`Field` in forms where the label sits above the input. For a plain on/off setting, `Toggle` is already a whole row.

## Props

`Row`

| Prop | Type | Notes |
|---|---|---|
| `title` | ReactNode | |
| `hint` | ReactNode? | one short line under the title |
| `children` | ReactNode? | the control(s), on the right |
| `className`, `style` | | |

`Field`

| Prop | Type | Notes |
|---|---|---|
| `label` | ReactNode | |
| `hint` | ReactNode? | one short line under the control |
| `children` | `(id: string, hintId?: string) => ReactNode` | render the control with these ids |
| `className`, `style` | | |

## How it looks

- **The text flexes, the control doesn't.** In a `Row` the text block grows (220px minimum), so the control keeps
  to the end of the row and, when there is no room, wraps under the text instead of squashing it.
- **Hairlines, not fills.** Rows in a run are split by `--hairline-soft`; nothing is boxed or filled.
- **Form rhythm.** A `Field` spaces label, control and hint by `--label-gap`; fields in a run, and a field next to a
  row, are `--form-gap` apart. Title and label use `--control-label`; hints `--text-xs` in `--ink-faint`.
- **Holo edge on focus.** When the control inside has focus, a thin spectrum edge (accent to accent-2) lights the
  start side, 1px, 1.5px on sharp screens. It fades in calmly; with reduced motion, Calm or Performance it appears
  at once.

## Accessibility

- `Field` makes an id with `useId` and passes it to your control, so `<label for>` always points at it: clicking the
  label focuses the input, and screen readers name it. With a hint, its id comes too: put it on `aria-describedby`.
  Without a hint, `hintId` is `undefined`.
- `Row` with a control is a `role="group"` named by its title (`aria-labelledby`) and described by its hint
  (`aria-describedby`), so a screen reader hears both on entering it. A row with no control is plain text. The title
  is not a `<label>`, so still give the control its own name (most maia controls take a `label` prop), usually the
  same words.
- Higher contrast firms up the hairlines and hints; forced colours use the system ones. The focus edge is extra:
  each control keeps its own focus ring.

## Tokens

`--form-row-edge` (the focus edge, a gradient), `--form-row-edge-width`. It reads `--ink`, `--ink-faint`,
`--hairline-soft`, `--control-label`, `--text-xs`, `--label-gap`, `--form-gap`, `--space-*`, `--accent`, `--accent-2`
and `--ease`. Classes: `form-row`, `form-row-text`, `form-row-title`, `form-row-hint`, `form-row-actions`,
`form-field`, `form-field-label`, `form-field-hint`.

## Don'ts

Don't put more than one setting in a row, don't write paragraphs in a hint, and don't build a label by hand next to
a `Field`.
