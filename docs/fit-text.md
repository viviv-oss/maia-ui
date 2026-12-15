# FitText

**FitText** is new in maia-ui (15 Dec 2026). Long strings (paths, urls, ids, file and branch names, titles) that must
fit a box without being cut off for good. Whatever is hidden is revealed **in place**: the box grows calmly while the
text, or the row it sits in, is hovered or focused. Nothing pops over the neighbours and nothing jumps elsewhere.

```tsx
<FitText text={url} />                              // wrap, 2 lines
<FitText text={url} lines={3} focusable />
<FitText text={path} mode="middle" tip />           // keeps the file name
<FitText text={title} mode="ellipsis" />

// In a flex row: the text grows and shrinks, the badges keep their size, the whole row reveals.
<div className="fit-text-host" style={{ display: 'flex', gap: 8 }}>
  <Badge variant="outline">GET</Badge>
  <FitText className="fit-text-grow" mode="middle" text={path} />
  <Badge variant="outline">200</Badge>
</div>

// Custom content (highlighted matches) while `text` stays the title:
<FitText text={name} tip><mark>ord</mark>ers.csv</FitText>
```

**Modes**
- `wrap` (default): breaks where a reader would, after `/ ? & = . - _ :` (and friends), around `{{variables}}`, and
  between camelCase words inside long pieces. A run of separators (`//`, `?&`) stays together. Clamped to `lines`.
- `middle`: one line; the middle is elided and the informative tail stays (the last path segment or file name, capped
  at 26 characters; `tail={n}` sets it). Strings of 14 characters or fewer are never cut.
- `ellipsis`: one line, ordinary end truncation, for plain names.

**Props**

| Prop | Type | Notes |
|---|---|---|
| `text` | string | the full string (and the title when `tip` is on) |
| `mode` | `'wrap' \| 'middle' \| 'ellipsis'` | default `wrap` |
| `lines` | number? | wrap: lines shown before the rest hides (default 2) |
| `maxLines` | number? | how far the reveal may grow (default 12, never below `lines`) |
| `tail` | number? | middle: characters kept at the end |
| `as` | ElementType? | element to render (default `span`); `href`, `target`, `rel` pass through |
| `focusable` | boolean? | `tabIndex=0`, so keyboard users can reveal it |
| `tip` | boolean? | a native title with the full text, only while it really is cut |
| `children` | ReactNode? | drawn instead of the plain text |
| `className`, `style`, other HTML attributes | | passed through; your `onPointerEnter` and `onFocus` still run |

**Helpers** (pure, no DOM): `fitTextPieces` (where a string may break; the pieces join back to it), `fitTextMiddle`
(`[head, tail]` for middle mode), `fitTextTail` (the automatic tail length), `fitTextCut` and `fitTextTitle` (the tip
check).

**Classes:** `fit-text-host` on a row reveals every FitText inside while the row is hovered or holds focus.
`fit-text-grow` is `flex: 1; min-width: 0` for a FitText in a flex row. A flex or grid child holding text always needs
`min-width: 0`, or it can never shrink below its content.

**Accessibility**
- The full string is always in the page: screen readers hear it whole, and selecting and copying give the exact text
  (`<wbr>` adds break chances, never characters).
- `focusable` when the text is not already inside a focusable row. Focus shows the focus ring and a thin holo spectrum
  edge under the text.
- `tip` reads sizes only on hover or focus, never while laying out.
- Reduced motion, Calm and Performance mode make the reveal instant. Higher contrast draws the focus edge in solid ink;
  forced colours use the system ring.

**Tokens:** `--fit-text-edge` (the focus edge, a gradient; default the viviv spectrum), `--fit-text-line-height`
(default 1.4), `--fit-text-speed` (default 0.24s, on `--ease`). The component sets `--fit-text-lines` and
`--fit-text-max` itself. No fills or colours of its own: it takes the ink around it.

**Don't** put it inside an element with `overflow: hidden` and a fixed height (the reveal cannot grow), use it for
paragraphs of prose, or add a hover tooltip on top of the in-place reveal.
