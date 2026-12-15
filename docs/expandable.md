# Expandable

A picture that grows when pressed, without a heavy modal.

```tsx
<div className="grid"><Expandable src="/shot.jpg" full="/shot-1600.jpg" alt="The session view." width={640} height={400} caption="senes" /></div>
```

- **Wide screens:** opens in place across its grid's full row (`grid-column: 1 / -1`), as a view-transition morph where the browser supports one, and instantly under reduced motion. A second press, Escape or a press outside collapses it, and focus returns to the picture.
- **Phones** (`mode="auto"`, max-width 760px, or `mode="sheet"`): opens a full-width sheet over a scrim, with a clear close button (focused on open), Escape, a tap on the scrim, or a downward swipe (`sheetDismisses`) to close.
- `full` is the larger file shown once open; the thumbnail loads lazily.
- The button says "Enlarge" or "Shrink" with the alt text, and carries `aria-expanded`.
- Accent: `--expand-accent`. Styles: `styles/expandable.css`. Helpers: `sheetDismisses`, `morph`.
