# Experimental

One switch, per machine, that turns on experimental pieces wherever an app gates them: wilder visuals, live feeds,
new tools. Off is the default, and off means nothing changes.

## The rules

- **Off keeps everything as it is.** A gated piece is not drawn at all; nothing else moves.
- **New things get a gentle cue.** When an app registers a new item, the switch gets a small static glow, the piece
  gets a "new" badge, and the settings row lists one line per new item: "New: name · where — note".
- **The cue clears once the piece is opened** (`useMarkSeen`, or `<Experimental id>` mounting while on).
- **No sound, no flashing, no pulsing.** The glow is still; Reduce motion and Performance mode drop its blur.

## API

```ts
import { ExperimentalToggle, ExperimentalBadge, Experimental, useExperimental, useMarkSeen, registerExperimental } from 'maia-ui';

registerExperimental(items);          // ExperimentalItem[]: { id, name, where, note?, added_at, seen? }, merged by id
<ExperimentalToggle />                // settings row: labelled switch + the new items
<ExperimentalToggle variant="icon" /> // a flask button for a header or HUD
<ExperimentalBadge id="shader-graph" />  // "experimental", plus "new" while unseen
<Experimental id="shader-graph" fallback={null}>…</Experimental>  // only while on; marks seen when opened
```

Plain code: `experimentalState()`, `experimentalOn()`, `setExperimental(on)`, `toggleExperimental()`,
`subscribeExperimental(f)`, `markExperimentalSeen(id)`. Tests and other stores: `createExperimentalStore(storage)`.

## Storage and attributes

- localStorage `maia:experimental`: `{ v: 1, on, seen: [ids] }`. Other tabs follow.
- On `<html>`: `data-experimental="on|off"` and `data-experimental-new="yes|no"`, for CSS.
- The item list belongs to the app (for example a JSON file in its repo that other surfaces can read too); an item
  with `seen: true` there counts as seen everywhere.
