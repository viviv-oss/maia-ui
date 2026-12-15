// maia-ui ScopeFrame: a quiet window around a canvas, built here (not in Merope) in its style; split out of Extras.tsx (15 Dec 2026, docs/PARADIGM.md).
// Style source merope src/styles/player.css @ snapshot/flow-engine (df1621e).
import { type Ref } from 'react';

/** Quiet glass window around a canvas (spectrum, waveform). The caller draws into the canvas. */
export function ScopeFrame({
  label,
  height = 120,
  canvasRef,
}: {
  label?: string;
  height?: number;
  canvasRef: Ref<HTMLCanvasElement>;
}) {
  return (
    <div className="scope-frame" style={{ height }}>
      <canvas ref={canvasRef} />
      {label ? <span className="scope-label">{label}</span> : null}
    </div>
  );
}
