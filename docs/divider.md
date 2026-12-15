# Divider

New in maia-ui, 15 Dec 2026 (made for holo-arsenal's dock). A thin rule between a title and what is under it, or a bar
and a panel. Its light follows the pointer along the line and fades when the pointer moves away; `tone` says the panel
needs a look.

```tsx
<Divider />                                  // spotlight: a soft pool of light under the pointer
<Divider look="lean" />                      // the gradient leans toward the pointer
<Divider look="bead" />                      // a hairline with a glowing bead
<Divider tone="attention" />                 // tinted, breathing gently: something here needs a look
<Divider follow={false} />                   // a still line
```

- **Cheap:** one shared `pointermove` listener for every divider on the page, at most one write per frame, and only CSS
  variables (`--divider-at`, `--divider-on`) change: no React renders, nothing in a canvas's loop. Touch pointers are
  ignored.
- **Still** under `prefers-reduced-motion`, a coarse pointer, or maia's comfort switches (`html[data-motion="reduce"]`,
  `html[data-calm="on"]`): a quiet gradient, no following, no breath.
- **Assistive tech** hears a horizontal separator.

## Restyling

A little opinionated by default (the theme's hairline and ink); every part is a variable on `.divider`, so a brand sets
them on `:root`, a panel, or one divider:

| Variable | Default | What |
|---|---|---|
| `--divider-line` | `var(--hairline)` | the rule |
| `--divider-light` | `var(--ink)` | the light that follows the pointer |
| `--divider-light-2`, `--divider-light-3` | the light before it | a theme with several accents: spotlight melds them along the line |
| `--divider-attention` / `--divider-live` | `var(--warn)` / `var(--live)` | the tones |
| `--divider-thickness` | `1px` | |
| `--divider-spread` | `22%` | how wide the light is |
| `--divider-strength` | `0.55` | the light's peak opacity |
| `--divider-glow` | `6px` | glow around it (0 for none) |
| `--divider-bead` | `5px` | the bead (look="bead") |
| `--divider-fade` / `--divider-pulse` | `0.35s` / `2.8s` | come and go; the attention breath |

```css
.my-brand .divider { --divider-light: #ff7ad9; --divider-line: #ff7ad933; --divider-thickness: 2px; --divider-glow: 10px; }
```

A theme with more than one accent lets the spotlight meld them: the colours run along the line and the light under the
pointer shows whichever it is over.

```css
.my-theme .divider { --divider-light: var(--accent); --divider-light-2: var(--accent-2); }
```

## Later (an idea, not built)

The same pointer-following light on control outlines (dropdowns, fields, cards), so the glow travels round the edge
nearest the pointer. Picked up from the holo dock pass (15 Dec 2026); parked until the divider has settled.
