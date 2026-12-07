# PanelPortal, and `portal` on VolumePopover and SoundLocatePopover

New in maia-ui, 7 Dec 2026. A popover inside a rail, a scroll area or a glass card with a backdrop filter is clipped (a
fixed child of a filtered parent is placed against the parent). Pass `portal` to `VolumePopover` or `SoundLocatePopover`
and the panel is drawn into `document.body`, fixed beside the button.

- `placePanel(anchorRect, w, h, vw, vh)`: below the button with an 8 px gap; above it when it does not fit below; always
  inside the viewport (8 px margin). Re-placed on resize and scroll and once after it has its real size.
- `PanelPortal` is the primitive: `open`, `anchor` (a ref), optional `panelRef`, `className`, `width`, `label`.
- Outside presses are measured against the button and the portal panel, so clicking in the panel never closes it.
