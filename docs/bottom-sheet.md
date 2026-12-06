# BottomSheet

New in maia-ui on 6 Dec 2026. BottomSheet puts a phone's controls over full-screen visuals, so the visuals keep most of the screen and the controls stay one tap away.

```tsx
const [detent, setDetent] = useState<SheetDetent>('peek');
const tapVisuals = useSheetBackdrop(detent, setDetent);   // put on the visuals' onClick
<BottomSheet label="Player controls" detent={detent} onDetent={setDetent}
  peek={<><PlayButton/><span>genre · key · BPM</span><PillButton size="sm">♥ Keep</PillButton></>}>
  …the controls…
</BottomSheet>
```

## Detents

| Detent | What shows |
| --- | --- |
| `hidden` | Nothing: the clean view. |
| `peek` | A slim bar holding `peek` and the grab handle, 64 px plus the bottom safe area. |
| `half` | The body opens to about half the screen. |
| `full` | The body fills the screen up to the top safe area. It scrolls inside the sheet. |

## Gestures and keys

- **Drag the bar:** a slow drag settles on the nearest detent, one detent for every 30% of the screen. A flick moves one detent in its direction (`snapDetent`).
- **Tap the handle:** steps up, peek → half → full → peek (`stepDetent`).
- **Visuals:** from `useSheetBackdrop` / `backdropTap`. One tap goes back to peek. A double tap (within 300 ms) hides the sheet. Any tap while it is hidden brings the peek back. A single tap waits out the double-tap window, so a double tap never closes the sheet first.
- **Keys:** the handle is a real button. Enter or Space steps up, Arrow Up and Arrow Down move one detent, and Escape goes to peek.

## Short landscape

This applies under `(orientation: landscape) and (max-height: 500px)` (`SIDE_QUERY`):

- **Open:** the sheet is a slim panel on the right, `--bsheet-side`, 288 px by default.
- **Peek:** a compact pill in the bottom-right corner, holding the same peek content.
- **Handle:** a vertical grab tab. A tap opens the panel fully or closes it back to the pill (`stepSide`).

## Accessibility, safe areas and motion

- **Screen readers:** the sheet is a labelled region. The handle's `aria-expanded` and label give the state ("Player controls: half open. Show more").
- **Closed body:** while closed, the body is `inert` and `aria-hidden`.
- **Safe areas:** padding comes from `env(safe-area-inset-*)`. The page needs `<meta name="viewport" content="…, viewport-fit=cover">`.
- **Reduced motion:** with Reduce Motion (from the OS, or `data-motion="reduce"`) or Performance mode, the sheet snaps between detents instead of sliding.
- **Tokens:**
  - `--bsheet-peek` sets the peek height.
  - `--bsheet-side` sets the side panel width.
  - `--bsheet-z` sets the stacking level, 40 by default.

## Also in this change

`reset.css` sets `text-size-adjust: 100%` on `html`. iOS Safari no longer inflates text, and the controls with it, in narrow columns.
