# Charts

New in maia-ui, 7 Dec 2026 (made for an analytics dashboard). Small, quiet data figures for dark pages.

```tsx
<StatTile label="Visits" value={1540} delta="+18% vs the week before" deltaGood trend={days.map((d) => d.value)} />
<TimeSeries label="Visits per day" points={[{ label: '1 Dec', value: 120 }, …]} unit="visits" />
<RankedBars label="Top pages" items={[{ name: '/', value: 820 }, …]} mono share max={8} />
<ShareBar label="Status codes" parts={[{ name: '2xx', value: 9400, status: 'good' }, { name: '5xx', value: 12, status: 'critical' }]} />
<Sparkline label="Requests" values={[3, 5, 4, 8]} />
```

- **StatTile**: a label (sentence case), the figure (numbers are compacted: 1,284 / 12.9K / 4.2M), an optional worded
  change (`deltaGood` adds a ▲ or ▼ in the good or critical colour; the words still say it), a note, a trend
  sparkline, and a `status` dot for a figure with a verdict (a Core Web Vital), always with its word in `note`.
- **TimeSeries**: one series over time. Area wash at 10 %, a 2 px line, a hairline grid on clean ticks
  (`niceTicks`), an end dot, first, middle and last x labels. Hover shows a crosshair and a tooltip (value first, then
  the label); the plot is one tab stop and the arrows, Home and End step through the points. "Show as a table" gives
  every value without hovering. One series needs no legend: the label says what is plotted.
- **RankedBars**: a top-N list (`rankRows`: biggest first, zeros dropped, past `max` folded into one Other row). Each
  row prints its name and value, optionally its share, with a 6 px bar under it. `mono` for paths and hosts.
- **ShareBar**: one whole split into parts, an 8 px segmented bar with 2 px gaps and a legend of names, values and
  shares. Parts take the categorical order, or a `status` colour (good, warning, serious, critical, neutral) where the
  part's meaning is a state (2xx, 5xx).
- **Helpers**: `compactNumber`, `formatBytes`, `niceTicks`, `shares`, `nearestIndex`, `sparkPoints`, `rankRows`.

Colours are tokens in `charts.css`, so an app can override them: `--chart-1` to `--chart-5` (a categorical order
validated as a set on the dark surface: OKLCH L 0.48 to 0.70, adjacent CVD ΔE ≥ 10, normal-vision ΔE ≥ 21, every
slot ≥ 3:1 on `#0c0c0f`), and the status steps `--chart-good`, `-warning`, `-serious`, `-critical`, kept apart from the
categorical ones. Text wears the ink tokens, never a series colour. Under forced colours the marks draw in
CanvasText. No motion beyond a short colour change, off under Reduce Motion.
