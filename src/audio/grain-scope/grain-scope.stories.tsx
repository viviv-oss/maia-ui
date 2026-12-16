// maia-ui gallery card for GrainScope (ozo port, 15 Dec 2026). main.tsx lists it in SECTIONS.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { GlassCard, Note, PillButton, SectionHeading } from '../../index';
import { GrainScope, type Grain } from './GrainScope';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10, marginBottom: 10 };

/** A made-up source: a few swells, as a stored sound's peaks would look. */
const PEAKS = (() => {
  const n = 300, p = new Float32Array(n);
  for (let i = 0; i < n; i++) p[i] = Math.abs(Math.sin(i / 23) * 0.6 + Math.sin(i / 7) * 0.25) * (0.5 + 0.5 * Math.sin(i / 90));
  return p;
})();

/** Made-up grains that cloud around a drifting play head, only while Play is pressed. */
function useCloud(playing: boolean) {
  const [pos, setPos] = useState(0.35);
  const grains = useRef<{ at: number; pitch: number; born: number; life: number }[]>([]);
  useEffect(() => {
    if (!playing) { grains.current = []; return; }
    let seed = 7;
    const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
    const t = setInterval(() => {
      const now = performance.now(), head = 0.35 + 0.25 * Math.sin(now / 3000);
      setPos(head);
      grains.current = grains.current.filter((g) => now - g.born < g.life);
      for (let k = 0; k < 3; k++) grains.current.push({ at: head + (rnd() - 0.5) * 0.12, pitch: [0, 7, 12, -12][Math.floor(rnd() * 4)]!, born: now, life: 300 + rnd() * 500 });
    }, 60);
    return () => clearInterval(t);
  }, [playing]);
  const poll = (): Grain[] => {
    const now = performance.now();
    return grains.current.map((g) => ({ at: g.at, pitch: g.pitch, level: Math.sin(Math.PI * Math.min(1, (now - g.born) / g.life)) }));
  };
  return { pos, poll };
}

export function GrainScopeSection() {
  const [playing, setPlaying] = useState(false);
  const cloud = useCloud(playing);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="GrainScope" meta="ozo port: a granular synth's source and live grains" />
      <div style={ROW}>
        <PillButton pressed={playing} onClick={() => setPlaying((p) => !p)}>{playing ? 'Stop' : 'Play grains'}</PillButton>
      </div>
      <GrainScope label="Made-up pad · root C4" peaks={PEAKS} position={cloud.pos} spray={0.06} grains={cloud.poll} live={playing} />
      <Note>Across by where each grain reads, up by its pitch, bigger and brighter as its window opens. It draws one still frame while silent; Reduce Motion drops the trails and slows it to twice a second.</Note>
    </GlassCard>
  );
}
