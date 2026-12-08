# Pieces ozo and Starfield share

New in maia-ui, 8 Dec 2026. Starfield (the Command center) moved out of ozo into its own repo. Every UI piece both of
them need now lives here, with these docs, tests (`tests/shared-pieces.test.tsx`) and a gallery card ("Shared pieces").
Neither repo keeps a copy.

| Piece | What it is | Came from |
|---|---|---|
| `PageFrame` | A page's frame: the one `h1`, a line under it, actions on the right, 1180 px wide (`wide`: 2280 px). | ozo `Page` |
| `useLoad(fn, deps, { every, onFocus })` | `{ data, error, loading, reload }`; can reload on a timer and on window focus. Data stays shown while it reloads. | ozo `useLoad`, Starfield Board's loader |
| `useClock(ms)` | The time now, every `ms`. | ozo fm `useClock` |
| `confirm`, `promptText`, `ConfirmHost` | `await confirm({ title, body, ok, danger })` from anywhere; `promptText` for one line of text with suggestions. Mount one `ConfirmHost`. No host: the browser's own dialog. | ozo `ConfirmHost` |
| `toast`, `onToast`, `ToastHost` | `toast(text, 'ok' \| 'warn' \| 'error' \| any Tone)`; the last four show in a `ToastStack`. `onToast` hears each one (a sound on errors). Mount one `ToastHost`. | ozo `toast` (src/api.ts) |
| `JobLog`, `useJobLines` | A job's live output in an `OutputLog`. The app passes `follow(id, onLine, onEnd)` (its own event stream) and `onStop`. | ozo `RunLog` |
| `LineGlyph`, `LINE_GLYPHS` | Named line glyphs on `GlyphMark` (dot, wave, eye, play, star, grid, bolt, shard, ring, cloud, gate, clock, the app places...). Unknown names draw the dot. | ozo `src/ui/glyphs.tsx`, Starfield Sites cards |
| `StationGlyph`, `stationGlyphData`, `GLYPH_STYLES`, `savedGlyphStyle(key)`, `saveGlyphStyle(key, s)`, `pixelParts` | A station's glyph in style A (line), B (pixel, two tones) or C (reel, turns while playing). The app passes each station's line parts, pixel rows and tones, and its storage key. | ozo fm `glyphs.ts`, `StationList.tsx` |
| `SummaryCard` | One dashboard place summed up: title, one line (loading words, error with a hint, or the summary), extras under it, badges, an Open link, actions. | six Starfield Command center cards |
| `StatusDot`, `toneFor` | A Badge with its dot, toned by `toneFor(word)`: error (fail, down, blocked), warn (waiting, missing), info (running, in progress), live (pass, up, done, landed, present), neutral (not checked, anything else). | Starfield sites, records and timeline tone maps |
| `timeAgo`, `shortAge`, `duration`, `clockTime`, `dayKey`, `dayLabel`, `shortDateTime`, `dateTime`, `recentTime`, `percent`, `plural` | Words for times and numbers; `—` (or `''` for dates) when there is no value. | a dozen copies across both |
| `matchesAllWords(fields, q)`, `queryWords` | Does the text hold every word of the query, any order, case ignored. | Starfield Records and Scripts |
| `VIVIV_SPECTRUM`, `VIVIV_HUES`, `VIVIV_SHEEN`, `VIVIV_FIELD`, `vivivHue(i)`; tokens `--viviv-ecto`, `--viviv-violet`, `--viviv-pink`, `--viviv-amber`, `--viviv-field` | The viviv spectrum in JS and CSS. | ozo `src/brand/viviv.ts`, app.css |
| `useTailnet({ endpoint, enabled })`, `tailnetHost`, `phoneUrl`, `openHref`, `onTailnet` | Page-side tailnet links (the partner of `maia-ui/tailnet` on the server): a loopback link as its `https://<mac>.ts.net:<port>` link for the phone. | ozo `src/ui/tailnet.ts` |

```tsx
<PageFrame title="Records" line="Domains, DNS and services." actions={<PillButton size="sm">Refresh</PillButton>}>
  <SummaryCard title="Scripts" status={err ? 'error' : !d ? 'loading' : 'ready'} loadingText="Reading…"
    errorText="Could not read the scripts list" errorHint="is the dev server running with --dev?"
    line={<>{plural(n, 'script')} with how to run each.</>} href="#/command/scripts" openLabel="Open scripts"
    badges={needs > 0 && <Badge tone="warn" dot>{needs} need you</Badge>} />
</PageFrame>
<JobLog job={job} follow={follow} onStop={(j) => post(`/api/jobs/${j.id}/stop`)} />
<ConfirmHost />
<ToastHost />
```

Notes:
- `confirm` and `toast` keep one module-level store, so the app mounts exactly one host of each.
- `LineGlyph`'s stroke is the set's own weight (1.4 units of 16) at any size, so it matches ozo's old glyphs; pass
  `stroke` for GlyphMark's optical weight instead.
- `StatusDot` and `SummaryCard`'s line are polite live regions; the line changes once, from loading to the summary.
