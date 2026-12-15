# Sandbox

New in maia-ui, 14 Dec 2026 (made for holo-arsenal's gallery dock). The pieces that make a page of settings feel like a
sandbox: try things, take them back, keep two versions, and pull the controls you care about out onto the screen.

## History

```ts
const history = new History<Look>(100, 600); // keep 100 steps; changes within 600 ms are one step
history.record(current);   // just before each change
const back = history.undo(current); // null when there is nothing to undo
```

A drag is many changes close together, so it undoes in one go. `cut()` makes the next change a step of its own (Remix
calls it, so each Remix is one step).

## flipSnapshot

```ts
const { slots, show } = flipSnapshot(slots, current, 'A', 'B');
```

A and B are two versions to flip between. The first flip copies what is showing into both; after that each side keeps
its own changes.

## RemixBar and LockToggle

```tsx
<RemixBar onRemix={remix} onUndo={undo} onRedo={redo} canUndo canRedo={false} slot={slot} onSlot={flip}
  onCopyLink={copy} onReset={reset} captions />
<LockToggle label="Zoom" locked={locked} onChange={setLocked} />
```

A toolbar (`role="toolbar"`) of Remix, Undo, Redo, the A/B `Segmented`, Copy link (left out when there is no
`onCopyLink`) and Reset. `captions` puts a word under each icon; `vertical` stacks it. The remix itself is the app's:
`LockToggle` is how a setting says Remix should leave it alone.

## Loose widgets: DragOutGrip and WidgetHome

A control dragged out of its panel becomes a compact `FloatPanel` in a `PanelLayer` (see panel-layer.md), which keeps it
on screen and off everything else, and remembers where it is.

```tsx
const panels = usePanels();
{panels.isOpen('zoom')
  ? <WidgetHome label="Zoom" onReturn={() => panels.close('zoom')} />
  : <><DragOutGrip label="Zoom" within={() => panel.getBoundingClientRect()} onOut={(at) => panels.open('zoom', at)} /><Param … /></>}
<FloatPanel id="zoom" title="Zoom" defaultRect={{ x: 24, y: 120, w: 196, h: 104 }} docks={[]} sheet={false} compact><Param … /></FloatPanel>
```

- Drag the grip outside `within` and let go: `onOut(at)` with where it was dropped. Return or Space on the grip does the
  same from the keyboard, just above the panel.
- `docks={[]}` keeps the widget floating, `sheet={false}` keeps it loose on a phone, and `compact` gives it a slim header.
  The panel's close button or Escape on its header sends it home.
- `WidgetHome` sits where the control was: "Zoom is on the screen", with Bring back.

## PropFields

New 15 Dec 2026. Settings described as data, drawn with maia-ui's own controls, so an app with a spec of its settings
gets an editing panel without hand-rolling one.

```tsx
const fields: FieldSpec[] = [
  { kind: 'number', id: 'size', label: 'Size', min: 32, max: 120, step: 2, unit: 'px', default: 64 },   // hardware Slider
  { kind: 'number', id: 'turn', label: 'Turn', min: 0, max: 1, control: 'dial' },                        // Dial-look knob
  { kind: 'choice', id: 'look', label: 'Look', options, control: 'segmented' },                         // or a Select
  { kind: 'bool', id: 'glow', label: 'Glow' },                                                           // Toggle
  { kind: 'color', id: 'accent', label: 'Accent' },                                                      // ColorPicker
  { kind: 'text', id: 'name', label: 'Name' },                                                           // TextField
];
<PropFields fields={fields} values={values} onChange={(id, v) => …} trailing={(f) => <LockToggle … />} />
```

`fieldDefaults(fields)` gives each field's starting value.

## The Playground

The gallery's Playground (`#playground`, or the Playground button at the top of the gallery) is where to try all of it:

- **Add** any component (Dial, Knob, Slider, Select, Segmented, Toggle, Divider, buttons, Play, text, colour, XY pad,
  heading) to a panel; move it up or down, or take it out. Press a component to change its props in the inspector.
- **Frame** it as a dock card (holo-arsenal's), a glass card, or a real FloatPanel floating on the page.
- **Width**: Phone (390), Tablet (768), Desktop (1280), or Free with a grip to drag. **Device frame** puts the phone, tablet
  or desktop preview in an iPhone, iPad or Mac `DeviceFrame` at its real width, scaled to fit. The frame is a size container, so the
  panel answers to its width, not the window's.
- **Brand**: Generic, Holo, ozo or viviv (`BRANDS`, token sets only). The Tokens tab changes colours, corners, control
  and slider sizes and easing over the brand; Remix tries new ones and leaves locked tokens alone.
- **Its tokens**: under a component's props, its own variables (a Divider's light and glow, a Slider's thumb and
  groove, an XY pad's colours, a Dial's arc), set on that one component and copied with it.
- **Code** copies the panel as JSX and the brand with your changes as CSS.
- Undo, redo, A/B and Reset work over the whole thing. It is kept in this browser and in the address, so Copy link
  (or the address itself) opens the same panel anywhere.

## Gallery routes

Every gallery section has its own address, `#/<slug>` (`#/dial`, `#/bottom-tab-bar`), and the bar at the top searches
the sections and lists a chip for each. All brings the whole page back; `#playground` is the Playground.
