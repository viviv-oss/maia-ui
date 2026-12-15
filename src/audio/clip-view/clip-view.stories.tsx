// maia-ui gallery card for ClipView, moved here from gallery/kit.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useState, type CSSProperties } from 'react';
import { type ScopePalette, ClipView, type ClipRegion, Toggle, GlassCard, PillButton, SectionHeading, Select } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 };

const SCOPE_PALETTE: ScopePalette = { stops: ['#8fb3ff', '#c79bff', '#ff9bd2', '#ffc97a'], core: '#f6f6f3' };

/** A made-up two-bar clip: sixteen decaying noise hits, so ClipView has slices to show. */
const CLIP = (() => {
  const n = 48000 * 2, l = new Float32Array(n);
  let seed = 7;
  const rnd = () => ((seed = (seed * 16807) % 2147483647) / 2147483647) * 2 - 1;
  for (let k = 0; k < 16; k++) {
    const at = (k * n) / 16, amp = k % 4 === 0 ? 0.9 : k % 2 ? 0.35 : 0.6;
    for (let i = 0; i < n / 16; i++) l[at + i] = rnd() * amp * Math.exp(-i / (k % 4 === 0 ? 2400 : 900));
  }
  return [l];
})();

const CLIP_MARKS = Array.from({ length: 15 }, (_, i) => (i + 1) / 16);

const CLIP_REGIONS: ClipRegion[] = Array.from({ length: 16 }, (_, i) => ({
  start: i / 16, end: (i + 1) / 16,
  tint: i === 5 ? '#ff9bd2' : i === 11 ? '#ffc97a' : undefined,
  faded: i === 14,
}));

export function ClipViewSection() {
  const [playing, setPlaying] = useState(false);
  const [sel, setSel] = useState(3);
  const [perf, setPerf] = useState(false);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ClipView" meta="a clip's waveform: slice markers, tinted and faded regions, a selected slice, a glowing playhead; the still layer is drawn once" />
      <div style={{ ...ROW, marginBottom: 12 }}>
        <PillButton size="md" pressed={playing} onClick={() => setPlaying((p) => !p)}>{playing ? 'Stop playhead' : 'Run the playhead'}</PillButton>
        <PillButton size="md" onClick={() => setSel((s) => (s + 1) % 16)}>Select next slice</PillButton>
        <Toggle label="Performance mode" description="Flat fill, thin playhead, 8 fps" checked={perf} onChange={setPerf} />
      </div>
      <ClipView label="Example clip, sixteen slices" caption="Sixteen slices · 6 reversed (pink), 12 stuttered (gold), 15 muted" channels={CLIP} height={140}
        markers={CLIP_MARKS} regions={CLIP_REGIONS} selected={sel} palette={SCOPE_PALETTE} performance={perf} playing={playing}
        position={() => (playing ? (performance.now() / 4000) % 1 : null)} />
    </GlassCard>
  );
}
