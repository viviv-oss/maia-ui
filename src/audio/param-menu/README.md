# ParamMenu

The right-click menu every parameter control shares, and `ContextMenuHost`, which draws it (and any menu a page opens
with `openContextMenu`). Drawn with `ContextMenu`.

```tsx
// once, near the app's root
<ContextMenuHost />

// every Knob, Dial, Fader, Slider, HardwareSlider and InlineNumber then has the standard menu
<Knob label="Cutoff" value={hz} min={20} max={20000} step={1} display={`${hz} Hz`} defaultValue={1000} onChange={setHz} />

// a control's own items come after the standard ones; menu={false} turns it off
<Knob ... menu={[{ title: 'Macro', items: [{ id: 'assign', label: 'Assign to Macro 1', run: assign }] }]} />

// any other menu, at a point
openContextMenu({ at: { x: e.clientX, y: e.clientY }, title: 'Band 2', sections });
```

- **Opens on** a right-click, a Ctrl-click on a Mac, and Shift+F10 or the context-menu key on the focused control (the
  menu then sits under it, and focus goes back to it when the menu closes). A menu press never starts a drag.
- **An ancestor's menu wins:** the control only marks the event (`askParamMenu`); the host opens the standard menu when
  the event reaches the document (`answerParamMenu`). A wrapper with its own menu for the same press (a macro, a
  mappable control) that stops the event keeps the right-click, and can offer the standard items itself with
  `paramMenuSections`.
- **The standard items:** Reset to Default (with a `defaultValue`; greyed when it is there already), Type a Value…
  (asks with `promptText`, so mount `ConfirmHost` too), Copy Value and Paste Value. Paste is greyed until something
  was copied; the copied value is held for every control in the page, and its text goes to the clipboard too. A
  disabled control offers Copy Value only.
- **Typing** is offered when the control reads typed text (`InlineNumber`'s `parse`), or when its shown text is its
  value to the precision shown (`paramTypable`: "1.2 kHz" for 1234, "Off"); a control that shows something else than its
  value (a 0 to 1 position shown in Hz) gets no Type a Value…, as a typed number would land wrong.
- Every menu edit is one gesture (`onGesture` start and end around it, where the control has one) and is snapped to the
  step and held in range.
- **Without a host** the controls leave the right-click alone, so the browser's own menu shows.
- Pure pieces, exported and tested: `paramMenuSections`, `paramTypable`, `paramApply`, `paramSnap`, `isMenuKey`,
  `isMenuPress`, `menuPointFor`.
- Labels are Title Case. Checked items wear the drawn check (`CheckIcon`), never a text character.
- Tokens: the menu is `ContextMenu`'s (the popover tokens); it adds none.
