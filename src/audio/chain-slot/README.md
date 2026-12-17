# ChainSlot

Added 17 Dec 2026 for ozo's **deked**, the Viviv FX Rack (design pass `ozo-rack-page`, variant A Rail). New in maia-ui.
The **ozo ports** folder in the gallery.

One effect in a chain, as a row. The head shows its place, its name and what it is ("lowol", "Bass Clipper"), a
round On switch, the latency it adds and its CPU, and the tools that are wired (move up, move down, open its own page,
remove). Its controls go in the body, with an optional `aside` filling the rest of the row (a small view of the
effect), and its own `page` shows under the row while open. Stack rows top to bottom in signal order: a small wedge
between two rows shows the flow. An Off slot dims its body (it still delays by its latency, so the timing never
shifts); a `missing` slot (an effect this build doesn't have) says what it needs.

```tsx
<ChainSlot index={3} name="lowol" subtitle="Bass Clipper" on={on} onToggle={setOn} latency={1192} sampleRate={48000}
  onMoveUp={up} onRemove={remove} open={open} onOpen={setOpen} aside={<MiniCurve />} page={<LowolPage />}>
  <Knob label="Low Drive" … />
</ChainSlot>
```

Helpers: `chainLatencyText(samples, sampleRate)` ("0", or "4096 smp · 85 ms") and `chainLatency(slots)` (the sum of
every slot's, On or not).

## Props

`index`, `name`, `subtitle`, `on`, `onToggle`, `latency`, `sampleRate`, `cpu`, `open`, `onOpen`, `onMoveUp`,
`onMoveDown`, `onRemove`, `missing`, `extra` (in the head, before the chips: a mode switch), `aside`, `page`,
`children` (the controls), `selected`, `onSelect` (a press anywhere in the row), `className`, `style`.
