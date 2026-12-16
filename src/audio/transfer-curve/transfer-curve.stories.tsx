// maia-ui gallery card for TransferCurve (16 Dec 2026, for ozo's lowol): a few plain clipper curves (textbook shapes,
// not any product's), each at the strip sizes, with a dot riding it on a made-up plucked note. Nothing makes sound.
import { useCallback, useMemo, useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, Segmented, Slider, Toggle, VIVIV_HUES } from '../../index';
import { TransferCurve, type TransferFn } from './TransferCurve';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 14, marginBottom: 10 };
const CELL: CSSProperties = { display: 'grid', justifyItems: 'center', gap: 4, fontSize: 'var(--text-xs)', color: 'var(--ink-dim)' };

type Shape = 'clean' | 'soft' | 'hard' | 'diode' | 'asym' | 'fold';
const SHAPES: { value: Shape; label: string }[] = [
  { value: 'clean', label: 'Clean' }, { value: 'soft', label: 'Soft' }, { value: 'hard', label: 'Hard' },
  { value: 'diode', label: 'Diode' }, { value: 'asym', label: 'Asym' }, { value: 'fold', label: 'Fold' },
];
/** Plain shapes for the card: tanh, a knee into a flat top, a diode-like soft knee, a lopsided exponential, a sine fold. */
function shaped(s: Shape, x: number): number {
  const a = Math.abs(x), sg = Math.sign(x);
  switch (s) {
    case 'clean': return x;
    case 'soft': return Math.tanh(x);
    case 'hard': return a < 0.8 ? x : sg * Math.min(1, 0.8 + 0.2 * Math.tanh((a - 0.8) / 0.2));
    case 'diode': return x / (1 + a ** 2.5) ** (1 / 2.5);
    case 'asym': return x >= 0 ? 1 - Math.exp(-1.2 * x) : -(1 - Math.exp(2 * x)) / 1.6;
    case 'fold': return Math.sin(1.4 * x);
  }
}

export function TransferCurveSection() {
  const [shape, setShape] = useState<Shape>('diode');
  const [drive, setDrive] = useState(12);
  const [glow, setGlow] = useState(true);
  const [perf, setPerf] = useState(false);
  const gain = 10 ** (drive / 20);
  // The curve the view gets: the shape hit `gain` times harder, brought back down so loudness stays about the same.
  const curve = useMemo<TransferFn>(() => (x) => shaped(shape, x * gain) / Math.max(1, Math.min(gain, 1.5)), [shape, gain]);
  // A plucked note: a sine dying away, every 1.6 seconds.
  const point = useCallback(() => { const t = performance.now() / 1000; return 1.1 * Math.exp(-((t % 1.6) * 2.5)) * Math.sin(t * 9); }, []);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="TransferCurve" meta="A clipper's curve (input across, output up) with a dot riding it at the input level; 40 to 168 px" />
      <div style={ROW}>
        {[40, 58, 96, 168].map((size, i) => (
          <div key={size} style={CELL}>
            <TransferCurve label={`${SHAPES.find((s) => s.value === shape)!.label} curve, ${size} px`} curve={curve} point={point}
              size={size} color={VIVIV_HUES[i % VIVIV_HUES.length]} glow={glow} performance={perf} />
            <span>{size} px</span>
          </div>
        ))}
      </div>
      <div style={ROW}>
        {SHAPES.map((s, i) => (
          <div key={s.value} style={CELL}>
            <TransferCurve label={`${s.label} at rest`} curve={(x) => shaped(s.value, x * 2)} point={0.5} size={58} color={VIVIV_HUES[i % VIVIV_HUES.length]} glow={glow} performance={perf} />
            <span>{s.label}</span>
          </div>
        ))}
      </div>
      <div style={{ ...ROW, alignItems: 'center' }}>
        <Segmented label="Shape" value={shape} onChange={setShape} options={SHAPES} />
        <div style={{ width: 180 }}><Slider label="Drive" value={drive} min={0} max={36} step={0.5} display={`${drive.toFixed(1)} dB`} defaultValue={12} onChange={setDrive} /></div>
        <Toggle label="Glow (off for Plain)" checked={glow} onChange={setGlow} />
        <Toggle label="Performance mode (this card)" checked={perf} onChange={setPerf} />
      </div>
    </GlassCard>
  );
}
