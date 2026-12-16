// maia-ui gallery card for DrumVisuals (ozo port, 15 Dec 2026): a made-up five-voice kit, its stage, one hit's anatomy,
// a tail per voice and the swing and weight ruler. Nothing makes sound; the hit is a little offline sketch below.
import { useMemo, useState, type CSSProperties } from 'react';
import { GlassCard, Note, SectionHeading, Segmented, Slider } from '../../index';
import {
  DrumStage, HitAnatomy, TailSpark, WeightRuler, stepWeights, type DrumParamKey, type DrumVoiceSound,
} from './DrumVisuals';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 12, marginBottom: 10 };
const LANE: CSSProperties = { display: 'grid', gridTemplateColumns: '64px 150px', alignItems: 'center', gap: 8, fontSize: 'var(--text-sm)', color: 'var(--ink-dim)' };

type Id = 'kick' | 'snare' | 'hat' | 'clap' | 'tom';
interface Voice extends DrumVoiceSound { label: string; short: string; colour?: string; extraLabel?: string; noise: number }

/** A made-up kit. `noise` is how much of the sketched hit is noise rather than a falling sine. */
const KIT: Record<Id, Voice> = {
  kick: { label: 'Kick', short: 'BD', tune: -2, decay: 0.45, tone: 0.35, level: 0.9, pan: 0, drive: 0.25, punch: 0.6, extra: 0.3, extraLabel: 'Click', noise: 0 },
  snare: { label: 'Snare', short: 'SD', tune: 2, decay: 0.22, tone: 0.6, level: 0.75, pan: 0.1, drive: 0.1, extra: 0.45, extraLabel: 'Snap', noise: 0.6 },
  hat: { label: 'Hat', short: 'HH', tune: 7, decay: 0.06, tone: 0.85, level: 0.5, pan: 0.45, drive: 0, noise: 1 },
  clap: { label: 'Clap', short: 'CP', tune: 0, decay: 0.3, tone: 0.55, level: 0.6, pan: -0.3, drive: 0.15, noise: 0.9 },
  tom: { label: 'Tom', short: 'LT', tune: -5, decay: 0.6, tone: 0.4, level: 0.65, pan: -0.6, drive: 0.05, noise: 0.1 },
};
const IDS = Object.keys(KIT) as Id[];

/** Sixteen steps per voice, levels 0..4 (off, ghost, soft, hit, accent). */
const PATTERN: Record<Id, number[]> = {
  kick: [4, 0, 0, 0, 0, 0, 3, 0, 0, 0, 4, 0, 0, 0, 0, 0],
  snare: [0, 0, 0, 0, 4, 0, 0, 1, 0, 0, 0, 0, 4, 0, 1, 0],
  hat: [2, 1, 3, 1, 2, 1, 3, 1, 2, 1, 3, 1, 2, 1, 3, 2],
  clap: [0, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 3, 0, 0, 0],
  tom: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 2, 0, 0, 3, 0],
};

/** A sketch of one hit at these values (not a real drum voice): a sine falling from tune plus punch, mixed with
 *  seeded noise, a decay to -60 dB, tone as a one-pole smoothing, drive as a soft clip, then level. */
function sketchHit(v: Voice, sr = 16000): Float32Array {
  const seconds = Math.min(4, Math.max(0.12, v.decay * 1.5));
  const n = Math.round(seconds * sr), out = new Float32Array(n);
  let seed = 7, phase = 0, lp = 0;
  const base = 55 * Math.pow(2, (v.tune + 24) / 12) / 4;
  const k = Math.log(1000) / Math.max(0.01, v.decay); // -60 dB at `decay`
  for (let i = 0; i < n; i++) {
    const t = i / sr;
    const f = base * (1 + (v.punch ?? 0) * 3 * Math.exp(-t * 40));
    phase += (2 * Math.PI * f) / sr;
    seed = (seed * 16807) % 2147483647;
    const noise = (seed / 2147483647) * 2 - 1;
    let x = (Math.sin(phase) * (1 - v.noise) + noise * v.noise) * Math.exp(-k * t);
    if (i < sr * 0.003) x += (v.extra ?? 0) * noise; // the click or snap: a short burst at the start
    lp += (x - lp) * (0.05 + v.tone * 0.95);
    out[i] = Math.tanh(lp * (1 + v.drive * 4)) / Math.tanh(1 + v.drive * 4) * v.level * 0.9;
  }
  return out;
}

export function DrumVisualsSection() {
  const [kit, setKit] = useState(KIT);
  const [selected, setSelected] = useState<Id>('kick');
  const [swing, setSwing] = useState(0.58);
  const set = (id: Id, key: DrumParamKey, value: number) => setKit((k) => ({ ...k, [id]: { ...k[id], [key]: value } }));
  const voice = kit[selected];
  const samples = useMemo(() => sketchHit(voice), [voice]);
  const weights = useMemo(() => stepWeights(IDS.map((id) => ({ level: kit[id].level, steps: PATTERN[id].map((level) => ({ level })) })), 16), [kit]);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Drum visuals" meta="ozo port: tail, stage, hit anatomy and weight ruler, drawn from plain values" />
      <DrumStage selected={selected} onSelect={(id) => setSelected(id as Id)} onChange={(id, key, v) => set(id as Id, key, v)}
        voices={IDS.map((id) => ({ id, ...kit[id], colour: id === 'kick' ? 'var(--accent-2)' : undefined }))} />
      <div style={{ ...ROW, marginTop: 12 }}>
        <Segmented label="Voice" value={selected} onChange={setSelected} options={IDS.map((id) => ({ value: id, label: kit[id].label }))} />
      </div>
      <HitAnatomy label={voice.label} samples={samples} sampleRate={16000} values={voice} extraLabel={voice.extraLabel}
        onChange={(key, v) => set(selected, key, v)} />
      <div style={{ ...ROW, alignItems: 'flex-start', marginTop: 12, gap: 24 }}>
        <div style={{ display: 'grid', gap: 6 }}>
          {IDS.map((id) => (
            <div key={id} style={LANE}>
              <span>{kit[id].label}</span>
              <TailSpark label={kit[id].label} decay={kit[id].decay} tone={kit[id].tone} drive={kit[id].drive} tune={kit[id].tune}
                punch={kit[id].punch} onDecayChange={(v) => set(id, 'decay', v)} />
            </div>
          ))}
        </div>
        <div style={{ display: 'grid', gap: 8, justifyItems: 'start' }}>
          <div style={{ width: 200 }}>
            <Slider label="Swing" value={swing} min={0.5} max={0.75} step={0.01} display={`${Math.round(swing * 100)} %`} onChange={setSwing} />
          </div>
          <WeightRuler steps={weights} swing={swing} rowH={14} w={160} />
        </div>
      </div>
      <Note>Drag a voice on the stage (Shift-drag tunes, Alt-drag drives, its rim sets decay), or Tab to it and use the
        arrows, T and D. Every handle on the hit is a slider. The hit here is a sketch; give HitAnatomy your own render.</Note>
    </GlassCard>
  );
}
