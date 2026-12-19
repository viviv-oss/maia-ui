# Icons

maia-ui's glyphs live in `src/components/Icons.tsx`: 24-unit outlines in `currentColor`, hidden from screen readers
(name the button, not the glyph), `size` in px (16 by default). The gallery's **Icons** card shows them all.

Never stand a text character in for one (▾ › ✕ ⋯ ♥): draw it here first.

- **HeartIcon** (17 Dec 2026): "keep this" or a favourite. Outline; `filled` once kept.
- **TuckIcon** (17 Dec 2026): a chevron dropping onto a bar, "tuck this panel away" (fold it to the edge). Use
  ChevronDownIcon for "open a list", so the two never sit side by side looking the same.
- **MixerIcon** (17 Dec 2026): three faders at different heights, "open the channel mixer" (ozo fm's player).

Project parts and actions (18 Dec 2026), same grid and export (`src/components/Icons.tsx` → `maia-ui`):

- **BinIcon**, **PlateIcon**, **DrawerIcon**, **WallIcon**: the four part kinds.
- **CutoutIcon**: a plate with a hole. **CableIcon**, **ConnectorIcon**, **StorageIcon**: cutout families.
- **FilamentIcon**: a spool. **MaterialsIcon**: stacked sheets.
- **WedgeIcon**: a ramp with a hook. **ClampIcon**: a C-jaw.
- **AutofillIcon**: a hole grid with a plus. **ManifestIcon**: a sheet of lanes.
- **SaveIcon**: a disk. **FrameIcon**: four corner marks ("fit this view"); not FramesIcon (pictures) or ExpandIcon (grow).
- Search stays **SearchIcon**.

Column options and extra parts (18 Dec 2026):

- **MagnetIcon**, **ScrewIcon**, **LipIcon**, **ScoopIcon**, **ThicknessIcon**: General options. Walls stay **WallIcon**.
- **GridSizeIcon**, **UnitsIcon**, **SelectionIcon**, **RangeIcon**, **HoleIcon**.
- **XlrIcon**, **MidiIcon**, **UsbIcon**, **M2Icon**, **PatchCableIcon**: cutouts.
- **XlrFemaleIcon**, **XlrMaleIcon**, **MidiFemaleIcon**, **MidiMaleIcon**: panel jack (face-on) and plug (side view). **XlrIcon** and **MidiIcon** draw the female jack.
- **QuarterInchFemaleIcon**, **QuarterInchMaleIcon**: 1/4 inch TRS/TS jack and plug.
- **Jack35FemaleIcon**, **Jack35MaleIcon**: 3.5 mm jack and plug.
- **OrientationIcon**, **BaselineIcon**, **BarcodeIcon**, **PhotoIcon**, **PrinterIcon**, **SliceIcon**, **WeightIcon**.
- **ClampSizeIcon**: a desk clamp with a size mark. Clamps stay **ClampIcon**. Lock stays **LockIcon**.

Selection rail (19 Dec 2026):

- **MoveIcon**: four arrows from the centre, slide the selection.
- **RotateIcon**: a ring with a turn arrow. Not UndoIcon, RedoIcon, or OrientationIcon.
