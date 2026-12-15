// inside(): did a press land inside any of these elements? Used by every popover's "close on a press outside".
// It reads the event's composed path, so a popover drawn inside a shadow root (a player mounted as a plugin, say)
// still counts its own presses as inside: a window listener only sees the shadow host as `e.target`, and a plain
// `contains(e.target)` then took a press on the popover's own slider for a press outside and closed it.

/** True when the event's target is inside one of `els` (nulls are skipped), shadow roots included. */
export function inside(e: Event, ...els: (Node | null | undefined)[]): boolean {
  const path = typeof e.composedPath === 'function' ? e.composedPath() : [];
  const t = e.target as Node | null;
  return els.some((el) => !!el && (path.includes(el) || (!!t && el.contains(t))));
}
