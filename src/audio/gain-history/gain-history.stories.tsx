// maia-ui gallery card for GainHistory and DynamicsCurve (17 Dec 2026, for Viviv Audio's Level): a made-up drum loop
// through a plain textbook compressor curve (no product's), so the history moves and the dot rides the curve. Drag the
// threshold. Nothing makes sound.
import { useCallback, useMemo, useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, Slider, Toggle } from '../../index';
import { DynamicsCurve } from '../dynamics-curve/DynamicsCurve';
import { GainHistory, type GainFrame } from './GainHistory';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 14, marginBottom: 10 };

/** A soft-knee curve's reduction (dB) at a level. */
function reduction(db: number, thr: number, ratio: number, knee = 6): number {
  const over = db - thr, slope = 1 - 1 / ratio;
  if (over <= -knee / 2) return 0;
  if (over < knee / 2) return (slope * (over + knee / 2) ** 2) / (2 * knee);
  return slope * over;
}

export function GainHistorySection() {
  const [thr, setThr] = useState(-24);
  const [ratio, setRatio] = useState(4);
  const [perf, setPerf] = useState(false);
  const curve = useMemo(() => (x: number) => x - reduction(x, thr, ratio), [thr, ratio]);
  // A kick on the beat and a snare on two and four, with a noisy bed, at 120 bpm; the reduction follows with a release.
  const state = useMemo(() => ({ gr: 0, last: 0 }), []);
  const level = () => {
    const t = performance.now() / 1000, beat = (t * 2) % 1, bar = Math.floor(t * 2) % 2;
    return -28 + 26 * Math.exp(-beat * (bar ? 9 : 6)) + 2 * Math.sin(t * 37);
  };
  const sample = useCallback((): GainFrame => {
    const inDb = level(), want = reduction(inDb, thr, ratio);
    state.gr = want > state.gr ? state.gr + 0.7 * (want - state.gr) : state.gr + 0.12 * (want - state.gr);
    return { inDb, outDb: inDb - state.gr, grDb: state.gr };
  }, [thr, ratio, state]);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="GainHistory and DynamicsCurve" meta="A compressor's last seconds (drag the threshold) and its static curve on dB axes" />
      <div style={ROW}>
        <GainHistory label="Gain reduction history" sample={sample} threshold={thr} onThreshold={setThr} width={520} height={200} performance={perf} />
        <DynamicsCurve label={`Curve: ${ratio.toFixed(1)} to 1 from ${thr.toFixed(1)} dB`} curve={curve} point={level} threshold={thr} size={200} performance={perf} />
        <DynamicsCurve label="Curve, small" curve={curve} point={level} threshold={thr} size={64} performance={perf} />
      </div>
      <div style={{ ...ROW, alignItems: 'center' }}>
        <div style={{ width: 180 }}><Slider label="Ratio" value={ratio} min={1} max={20} step={0.1} display={`${ratio.toFixed(1)} : 1`} defaultValue={4} onChange={setRatio} /></div>
        <Toggle label="Performance mode (this card)" checked={perf} onChange={setPerf} />
      </div>
    </GlassCard>
  );
}
