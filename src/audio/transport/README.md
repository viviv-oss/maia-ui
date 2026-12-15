# Transport

Previous, play and next in one row: the controls under a player.

```tsx
<Transport playing={playing} onClick={toggle} onPrevious={previous} onNext={next} />
```

- Takes every `PlayButton` prop (`playing`, `onClick`, `stopKind`, `small`, `label`) and passes them to the middle button.
  As with `PlayButton`, audio only starts from its click.
- `onPrevious` and `onNext`: optional. A side button is drawn only when you pass its handler.
- **Accessibility:** plain buttons named "Previous" and "Next"; the middle one is a `PlayButton` (named for the action it
  will take, `aria-pressed` while playing). Tab order runs left to right. The icons are decorative.
- The side buttons are 27 px circles in dim ink that brighten on hover; hover changes colour only.
- **Motion:** a 0.18 s colour fade on hover, cut to nothing under Reduce Motion.
- Tokens: `--ink-dim`, `--ink`, plus the `PlayButton`'s.

## Colour tokens

Set any of these on the control or an ancestor to restyle it; unset, it keeps its look (docs/PARADIGM.md).

- `--transport-button-hover`: default `rgba(255, 255, 255, 0.08)`.
