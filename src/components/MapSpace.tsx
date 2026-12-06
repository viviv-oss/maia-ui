// maia-ui MapSpacePad, new here (not in merope; its controls @ snapshot/flow-engine (df1621e)), 6 Dec 2026: one control with two views of the same points.
//   Map:   the XYPad (two axes, semantic zoom), as before.
//   Space: SpacePad (x, y and a third axis, a fourth value as colour), loaded only when Space is first chosen.
// A Segmented Map / Space toggle in the header, remembered per device (localStorage). Going to Space unfolds the flat
// field into the space and going back flattens it, so the two read as one thing (a cut under Reduce Motion). If the
// device draws the space too slowly, it falls back to the Map and says so.
//
// Points carry an optional heat (0..1, how visited: a fog of war) and `loved` (a star) in both views.

import { lazy, Suspense, useEffect, useMemo, useRef, useState, type ReactNode } from 'react';
import { Segmented, XYPad } from './Controls';
import type { SpacePadProps } from './SpacePad';
import type { SpacePoint, SpaceZoomOptions, Vec3 } from './spaceMath';
import { zoomMarks } from './xyZoom';

const SpacePad = lazy(() => import('./SpacePad'));

export type MapSpaceMode = 'map' | 'space';

export interface MapSpacePadProps {
  label: string;
  x: number;
  y: number;
  z: number;
  /** The readout (e.g. the blend under the puck); wraps, never clips. */
  display: string;
  /** In Map, z is passed back unchanged. */
  onChange: (x: number, y: number, z: number) => void;
  onCommit?: (x: number, y: number, z: number) => void;
  points: readonly SpacePoint[];
  xAxis?: [string, string];
  yAxis?: [string, string];
  zAxis?: [string, string];
  wAxis?: [string, string];
  palette?: readonly string[];
  starColor?: string;
  trail?: readonly Vec3[];
  kept?: SpacePadProps['kept'];
  /** Where the chosen view is remembered on this device. Default `maia:map-space:<label>`. */
  storageKey?: string;
  /** Labels for the toggle. Default Map / Space. */
  modeLabels?: [string, string];
  /** Map zoom: the XYPad marks' reach, near and child labels. */
  zoom?: { reach?: number; near?: number; labels?: number };
  spaceZoom?: SpaceZoomOptions;
  autoRotate?: boolean;
  /** Under the view, e.g. "12 of 55 heard" and an Explore button. */
  footer?: ReactNode;
  /** Live field effects on the Map (needs an EffectsProvider). Default true. */
  effects?: boolean;
}

const readMode = (key: string): MapSpaceMode => {
  try { return localStorage.getItem(key) === 'space' ? 'space' : 'map'; } catch { return 'map'; }
};

/** A two-mode map: Map (XYPad) and Space (SpacePad, lazy). See the header. */
export function MapSpacePad(props: MapSpacePadProps) {
  const { label, x, y, z, display, onChange, onCommit, points, xAxis, yAxis, zAxis, wAxis, palette, starColor, trail, kept, footer, zoom, effects = true } = props;
  const key = props.storageKey ?? `maia:map-space:${label}`;
  const [mode, setMode] = useState<MapSpaceMode>(() => readMode(key));
  // `shown` lags `mode` while Space flattens back into the Map
  const [shown, setShown] = useState<MapSpaceMode>(mode);
  const [weak, setWeak] = useState(false);
  const field = useRef<HTMLDivElement>(null);
  const [px, setPx] = useState<{ width: number; height: number } | undefined>();

  const choose = (m: MapSpaceMode) => {
    setMode(m);
    try { localStorage.setItem(key, m); } catch { /* storage off: this page only */ }
    if (m === 'space') { setWeak(false); setShown('space'); }
  };

  // the Map's field size, so its labels declutter for the real width (a narrow rail hides more)
  useEffect(() => {
    const el = field.current;
    if (!el || shown !== 'map' || typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(([e]) => { const r = e?.contentRect; if (r) setPx({ width: r.width, height: r.width * 0.75 }); });
    ro.observe(el);
    return () => ro.disconnect();
  }, [shown]);

  const marks = useMemo(() => {
    const ms = zoomMarks(points, { x, y }, { labels: zoom?.labels ?? 4, reach: zoom?.reach ?? 0.22, near: zoom?.near ?? 0.07, fieldPx: px });
    const by = new Map(points.map((p) => [p.id, p]));
    return ms.map((m) => { const p = by.get(m.id); return { ...m, heat: p?.heat, loved: p?.loved }; });
  }, [points, x, y, px, zoom?.labels, zoom?.reach, zoom?.near]);

  const map = (
    <div ref={field}>
      <XYPad bare label={label} x={x} y={y} display={display} marks={marks} xAxis={xAxis} yAxis={yAxis} effects={effects}
        onChange={(nx, ny) => onChange(nx, ny, z)} onCommit={onCommit ? (nx, ny) => onCommit(nx, ny, z) : undefined} />
    </div>
  );

  return (
    <div className="map-space" data-mode={shown}>
      <div className="map-space-head">
        <span className="slider-label">{label}</span>
        <Segmented<MapSpaceMode> label={`${label} view`} value={mode} onChange={choose}
          options={[{ value: 'map', label: props.modeLabels?.[0] ?? 'Map' }, { value: 'space', label: props.modeLabels?.[1] ?? 'Space' }]} />
      </div>
      <p className="map-space-readout" aria-hidden="true">{display}</p>
      {shown === 'space' ? (
        <Suspense fallback={map}>
          <SpacePad label={label} x={x} y={y} z={z} display={display} onChange={onChange} onCommit={onCommit} points={points}
            xAxis={xAxis} yAxis={yAxis} zAxis={zAxis} wAxis={wAxis} palette={palette} starColor={starColor} trail={trail} kept={kept}
            zoom={props.spaceZoom} autoRotate={props.autoRotate}
            flatten={mode === 'map'} onFlat={() => setShown('map')}
            onWeak={() => { setWeak(true); setMode('map'); setShown('map'); }} />
        </Suspense>
      ) : map}
      {weak ? <p className="map-space-note" role="status">Space is drawn too slowly on this device, so the Map is showing.</p> : null}
      {footer}
    </div>
  );
}
