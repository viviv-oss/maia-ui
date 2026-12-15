# Modulation display

Two display pieces for anything an LFO or a CV cable moves. They never take input: the control stays a `Param`, so
keys, drag and screen-reader output are unchanged.

- **ModMeter**: a hairline strip under a control. The tick is the knob's own position, the band is where modulation
  can take it (`span`, or base to value), the dot is where it is now (`value`). `on={false}` shows the tick only.
  It is a `meter` named "<label> modulation", with the reach in its value text.
- **LfoScope**: one cycle of a shape as a line. The caller samples the shape (`points`, -1..1), so any engine's
  shapes work; `phase` (0..1) puts a dot on it; `off` dims it.

**Still:** under Reduce Motion (maia-ui's comfort settings, the OS setting folded in) both go still on their own: no
moving dot, the band and the shape stay. `still` forces it either way. Nothing animates in CSS; the dot moves only
when the parent re-renders with a new `value` or `phase`.

```tsx
<Param label="Filter drop" min={0} max={1} step={0.01} value={knob} onChange={setKnob} />
<ModMeter label="Filter drop" base={knob} value={modulated} on={lfoOn} span={[knob - depth, knob + depth]} caption="1 LFO" />
<LfoScope label="LFO 1: triangle" points={samples} phase={phase} off={!lfoOn} />
```
