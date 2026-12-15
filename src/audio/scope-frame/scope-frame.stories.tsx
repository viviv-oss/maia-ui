// maia-ui gallery card for Signal, moved here from gallery/main.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { GlassCard, Meter, ScopeFrame, SectionHeading, Slider } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

export function SignalSection() {
  const [level, setLevel] = useState(0.64);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const dpr = window.devicePixelRatio || 1;
    canvas.width = Math.max(1, Math.round(rect.width * dpr));
    canvas.height = Math.max(1, Math.round(rect.height * dpr));
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.scale(dpr, dpr);
    const w = Math.max(1, rect.width);
    const h = Math.max(1, rect.height);
    ctx.clearRect(0, 0, w, h);
    const count = 48;
    const gap = 3;
    const barWidth = (w - gap * (count - 1)) / count;
    for (let i = 0; i < count; i += 1) {
      const t = i / (count - 1);
      const wave = 0.42 + 0.3 * Math.sin(t * Math.PI * 2.4) + 0.16 * Math.sin(t * 13.7);
      const barHeight = Math.max(6, Math.min(h - 16, wave * (h - 16)));
      const alpha = 0.1 + (0.4 * (i % 9)) / 8;
      ctx.fillStyle = `rgba(255,255,255,${alpha.toFixed(2)})`;
      ctx.beginPath();
      ctx.roundRect(i * (barWidth + gap), h - 10 - barHeight, Math.max(1, barWidth), barHeight, Math.min(3, barWidth / 2));
      ctx.fill();
    }
  }, []);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Meter & scope" meta="new" />
      <Slider label="Level" value={level} min={0} max={1} step={0.01} display={`${Math.round(level * 100)}%`} onChange={setLevel} />
      <div style={{ marginTop: 10 }}><Meter value={level} label="Level" /></div>
      <div style={{ marginTop: 18 }}>
        <ScopeFrame label="Spectrum" height={120} canvasRef={canvasRef} />
      </div>
    </GlassCard>
  );
}
