// maia-ui gallery card for ResponseGraph, moved here from gallery/kit.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useMemo, useState, type CSSProperties } from 'react';
import { VIVIV_HUES, Toggle, ResponseGraph, GlassCard, SectionHeading, Popover, InlineNumber, formatHz, type GraphAnchor } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 10 };

/** Analytic RBJ peaking-bell magnitude in dB, for the gallery only (an app passes its own curves). */
function bellDb(f0: number, g: number, q: number, hz: number, sr = 48000): number {
  const A = 10 ** (g / 40), w0 = (2 * Math.PI * f0) / sr, al = Math.sin(w0) / (2 * q), cs = Math.cos(w0), w = (2 * Math.PI * hz) / sr;
  const mag = (c0: number, c1: number, c2: number) => Math.hypot(c0 + c1 * Math.cos(w) + c2 * Math.cos(2 * w), c1 * Math.sin(w) + c2 * Math.sin(2 * w));
  return 20 * Math.log10(mag(1 + al * A, -2 * cs, 1 - al * A) / mag(1 + al / A, -2 * cs, 1 - al / A));
}

const RG_FREQS = Array.from({ length: 240 }, (_, i) => 20 * 1000 ** (i / 239));

export function ResponseGraphSection() {
  const [nodes, setNodes] = useState([
    { id: 1, freq: 90, gain: 3, q: 0.8, on: true }, { id: 2, freq: 900, gain: -4, q: 2, on: true }, { id: 3, freq: 6000, gain: 2, q: 1, on: true },
  ]);
  const [sel, setSel] = useState<string | number | null>(2);
  const [perf, setPerf] = useState(false);
  const [pop, setPop] = useState(true);
  const [holo, setHolo] = useState(true);
  const [anchor, setAnchor] = useState<GraphAnchor | null>(null);
  const canvasRef = useMemo(() => ({ current: anchor?.element ?? null }), [anchor]);
  const band = nodes.find((n) => n.id === sel);
  const curve = (n: (typeof nodes)[number], extra = 0) => RG_FREQS.map((hz) => (n.on ? bellDb(n.freq, n.gain + extra, n.q, hz) : 0));
  const per = nodes.map((n) => curve(n));
  const total = RG_FREQS.map((_, i) => per.reduce((a, c) => a + c[i]!, 0));
  const set = (id: string | number, f: (n: (typeof nodes)[number]) => Partial<(typeof nodes)[number]>) => setNodes((ns) => ns.map((n) => (n.id === id ? { ...n, ...f(n) } : n)));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ResponseGraph" meta="EQ editor: drag, scroll for width, double-click to add, Alt-click off; Tab, arrows, [ ], Delete; a live shaded range" />
      <ResponseGraph label="Example EQ" freqs={RG_FREQS} height={240} performance={perf} sheen={holo ? { stops: VIVIV_HUES, core: '#d8fbff' } : undefined} selected={sel} onSelect={setSel}
        nodes={nodes.map((n) => ({ id: n.id, freq: n.freq, gain: n.gain, q: n.q, tag: String(n.id), label: `Band ${n.id}`, off: !n.on, color: `var(--track-${n.id})` }))}
        curves={[...per.map((db, i) => ({ db, dim: true, color: `var(--track-${nodes[i]!.id})` })), { db: total, main: true }]}
        live={() => {
          // Band 2 behaves like a dynamic band: it dips a little further and back, every two seconds.
          const t = (performance.now() / 2000) % 1, move = -4 * Math.sin(Math.PI * t) ** 2;
          const n = nodes[1]!;
          return { shades: [{ lo: curve(n, -4), hi: curve(n), color: 'var(--track-2)' }], dynamic: { 2: move } };
        }}
        marks={[{ lo: 60, hi: 120, label: 'Kick masks here' }]}
        onMove={(id, freq, gain) => set(id, () => ({ freq, gain }))}
        onQ={(id, k) => set(id, (n) => ({ q: Math.min(18, Math.max(0.1, n.q * k)) }))}
        onToggle={(id) => set(id, (n) => ({ on: !n.on }))}
        onRemove={(id) => setNodes((ns) => ns.filter((n) => n.id !== id))}
        onSelectedAnchor={setAnchor}
        onAdd={(freq, gain) => setNodes((ns) => ns.length >= 8 ? ns : [...ns, { id: Math.max(0, ...ns.map((n) => n.id)) + 1, freq, gain, q: 1, on: true }])}
      />
      <Popover open={pop && !!band && !!anchor} anchor={canvasRef} at={anchor?.box} prefer="above" label={band ? `Band ${band.id}` : 'Band'}
        onClose={() => setSel(null)}>
        {band ? (
          <div style={{ ...ROW, gap: 4, padding: '6px 8px' }}>
            <InlineNumber label="Frequency" value={band.freq} min={20} max={20000} step={1} scale="log" format={formatHz} onChange={(freq) => set(band.id, () => ({ freq }))} />
            <InlineNumber label="Gain" value={band.gain} min={-18} max={18} step={0.1} unit="dB" defaultValue={0} onChange={(gain) => set(band.id, () => ({ gain }))} />
            <InlineNumber label="Q" value={band.q} min={0.1} max={18} step={0.01} scale="log" showLabel defaultValue={1} onChange={(q) => set(band.id, () => ({ q }))} />
          </div>
        ) : null}
      </Popover>
      <div style={{ ...ROW, marginTop: 10 }}>
        <Toggle label="Holo sheen (ozo's look)" checked={holo} onChange={setHolo} />
        <Toggle label="Performance mode (this card)" checked={perf} onChange={setPerf} />
        <Toggle label="Band popover (InlineNumber, anchored Popover)" checked={pop} onChange={setPop} />
      </div>
    </GlassCard>
  );
}
