# BatteryCell

Added 16 Dec 2026 for ozo's satas, a saturation plugin whose drive runs on a battery that sags under load (design pass
`ozo-satas-page`, from `ozo-grit-page`). New in maia-ui, in Merope's style. The **ozo ports** folder in the gallery.

A small read-only battery. The charge is the fill: green above half, amber above a fifth, red under. The rail now (what
the battery holds under load, never above the charge) is a bright line that dips as it sags. Upright, or lying down
with the terminal on the right. It draws what it is given and does no DSP.

```tsx
<BatteryCell charge={settings.charge} rail={meter.rail} />
<BatteryCell charge={0.6} rail={0.45} flat length={60} thickness={16} />
```

## Props

- `charge`: 0..1, the fill.
- `rail`: 0..1 of full, the line (held at or under the charge).
- `flat`: lying down instead of upright.
- `length` (default 84) and `thickness` (default 30): px along and across the cell.
- `glow`: the glow on the rail line (default on). Off in Performance mode and with Reduce Motion.
- `label`: the spoken name (default "Battery N %, rail N %").
- `className`, `style`.

## Tokens

`--meter-low`, `--warn` and `--error` colour the level; `--battery-cell-edge` (default `--hairline`) the outline.
