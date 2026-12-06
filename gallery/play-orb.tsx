// Gallery: PlayOrb and AudioStatsReadout. New in maia-ui. Pressing the orb plays a quiet test tone through a real
// AudioContext, so the readout's numbers are this browser's own.
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { AudioStatsCollector, AudioStatsReadout, GlassCard, OfflineBadge, PlayOrb, SectionHeading } from '../src/index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

export function PlayOrbSection() {
  const [playing, setPlaying] = useState(false);
  const [ever, setEver] = useState(false);
  const ctx = useRef<AudioContext | null>(null);
  const an = useRef<AnalyserNode | null>(null);
  const osc = useRef<OscillatorNode | null>(null);
  const buf = useRef<Uint8Array<ArrayBuffer> | null>(null);
  const collector = useMemo(() => new AudioStatsCollector({ context: () => ctx.current, analyser: () => an.current, voices: () => (osc.current ? 1 : 0), engines: () => (osc.current ? 1 : 0), worklets: () => 0 }), []);
  const level = () => {
    const a = an.current; if (!a) return 0;
    buf.current ??= new Uint8Array(a.fftSize); a.getByteTimeDomainData(buf.current);
    let p = 0; for (const v of buf.current) p = Math.max(p, Math.abs(v - 128) / 128);
    return Math.min(1, p * 6);
  };
  const toggle = async () => {
    if (playing) { osc.current?.stop(); osc.current = null; collector.markStop(); setPlaying(false); return; }
    collector.markPress();
    const c = (ctx.current ??= new AudioContext());
    await c.resume();
    an.current ??= Object.assign(c.createAnalyser(), { fftSize: 1024 });
    const g = c.createGain(); g.gain.value = 0.04;
    const o = c.createOscillator(); o.frequency.value = 220 + Math.random() * 220;
    o.connect(g).connect(an.current).connect(c.destination); o.start();
    osc.current = o; setPlaying(true); setEver(true);
  };
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="PlayOrb and AudioStatsReadout" meta="a big play/pause with a level ring, an idle hint and a slow pulse · measured audio stats, Simple and Full" />
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 32, alignItems: 'center', marginTop: 16 }}>
        <PlayOrb playing={playing} onToggle={() => { void toggle(); }} getLevel={level} label={{ play: 'Play test tone', pause: 'Pause test tone' }}
          status={playing ? 'A quiet test tone' : ''} hint="Press play: a quiet test tone" hintDelay={3000} />
        <PlayOrb playing={false} onToggle={() => {}} size={64} pulse={false} label={{ play: 'Play (small, no pulse)', pause: 'Pause' }} />
        <PlayOrb playing={false} onToggle={() => {}} size={44} label={{ play: 'Play (44 px minimum)', pause: 'Pause' }} style={{ ['--orb-a' as string]: 'var(--live)' }} />
      </div>
      <div style={{ marginTop: 16 }}>
        <AudioStatsReadout collector={collector} active={ever} note="The tone is made here: nothing is streamed." />
      </div>
      <div style={{ position: 'relative', height: 260, marginTop: 16, borderRadius: 14, overflow: 'hidden', background: 'radial-gradient(circle at 30% 40%, #2a2350, #07070d 70%)' }}>
        <p style={{ position: 'absolute', left: 16, top: 12, fontSize: 12, color: 'var(--ink-dim)' }}>Overlay mode on a visual (within its parent, top right); press the orb above for live numbers</p>
        <AudioStatsReadout collector={collector} active={ever} mode="overlay" corner="top-right" within="parent" title="Performance" />
      </div>
      <div style={{ display: 'flex', flexWrap: 'wrap', gap: 12, alignItems: 'center', marginTop: 24 }}>
        <span style={{ fontSize: 12, color: 'var(--ink-dim)' }}>OfflineBadge (fixed states for the gallery):</span>
        <OfflineBadge state={{ kind: 'saving', cached: 7, total: 19 }} explainer="Everything you hear is made on your device; no connection needed after the first load." />
        <OfflineBadge state={{ kind: 'ready', total: 19 }} explainer="Everything you hear is made on your device; no connection needed after the first load." />
        <span style={{ fontSize: 12, color: 'var(--ink-dim)' }}>Live check of this page (nothing shows: the gallery has no service worker):</span>
        <OfflineBadge explainer="This page works offline." />
      </div>
      <p style={{ color: 'var(--ink-dim)', fontSize: 12 }}>Skins go in the orb's children (behind the icon); colours come from --orb-a, --orb-b, --orb-face and --orb-ink. Reduce motion, Calm visuals and Performance mode stop the pulse.</p>
    </GlassCard>
  );
}
