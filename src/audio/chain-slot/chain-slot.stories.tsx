// maia-ui gallery card for ChainSlot and MacroRange (17 Dec 2026, for ozo's deked, the Viviv FX Rack): a small made-up
// chain of three effects, each with two knobs; one macro moves a knob in each, and MacroRange shows its range under the
// knob it owns. Drag the range ends, turn the macro, switch slots off, move them. Nothing makes sound.
import { useState, type CSSProperties } from 'react';
import { GlassCard, Knob, SectionHeading, Segmented, VIVIV_HUES } from '../../index';
import { MACRO_CURVES, MacroRange, macroMap, type MacroCurve } from '../macro-range/MacroRange';
import { ChainSlot, chainLatency, chainLatencyText } from './ChainSlot';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const CTL: CSSProperties = { display: 'grid', justifyItems: 'center', gap: 3 };

interface Fx { id: string; name: string; sub: string; on: boolean; latency: number; knobs: { key: string; label: string; v: number }[] }
const START: Fx[] = [
  { id: 'a', name: 'Tamer', sub: 'Resonance', on: true, latency: 0, knobs: [{ key: 'amount', label: 'Amount', v: 0.4 }, { key: 'speed', label: 'Speed', v: 0.3 }] },
  { id: 'b', name: 'Shaper', sub: 'Dynamic EQ', on: true, latency: 4096, knobs: [{ key: 'air', label: 'Air', v: 0.5 }, { key: 'out', label: 'Output', v: 0.5 }] },
  { id: 'c', name: 'Clipper', sub: 'Bass Clipper', on: true, latency: 0, knobs: [{ key: 'drive', label: 'Drive', v: 0.2 }, { key: 'mix', label: 'Mix', v: 1 }] },
];

export function ChainSlotSection() {
  const [fx, setFx] = useState(START);
  const [macro, setMacro] = useState(0.35);
  const [curve, setCurve] = useState<MacroCurve>('linear');
  const [ranges, setRanges] = useState<Record<string, { from: number; to: number }>>({ 'a:amount': { from: 0, to: 0.8 }, 'b:air': { from: 0.7, to: 0.2 }, 'c:drive': { from: 0.1, to: 0.9 } });
  const [open, setOpen] = useState<string | null>(null);
  const hue = VIVIV_HUES[1];
  const move = (i: number, d: number) => setFx((all) => { const n = [...all]; const [x] = n.splice(i, 1); n.splice(i + d, 0, x!); return n; });
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ChainSlot + MacroRange" meta="One effect per row; a macro's range under each control it moves" />
      <div style={{ display: 'flex', gap: 14, alignItems: 'center', flexWrap: 'wrap', marginBottom: 10 }}>
        <div style={{ ['--accent' as string]: hue } as CSSProperties}>
          <Knob label="Macro" value={macro * 100} min={0} max={100} step={0.5} display={`${Math.round(macro * 100)}`} defaultValue={0} look="hardware" size={44}
            onChange={(v) => setMacro(v / 100)} />
        </div>
        <Segmented label="Curve" value={curve} options={MACRO_CURVES} onChange={setCurve} />
        <span style={{ fontSize: 'var(--text-xs)', color: 'var(--ink-dim)' }}>Chain latency {chainLatencyText(chainLatency(fx), 48000)}</span>
      </div>
      <div style={{ display: 'grid', gap: 8, maxWidth: 640 }}>
        {fx.map((f, i) => (
          <ChainSlot key={f.id} index={i + 1} name={f.name} subtitle={f.sub} on={f.on} latency={f.latency} sampleRate={48000}
            onToggle={(on) => setFx((all) => all.map((x) => (x.id === f.id ? { ...x, on } : x)))}
            onMoveUp={i > 0 ? () => move(i, -1) : undefined} onMoveDown={i < fx.length - 1 ? () => move(i, 1) : undefined}
            open={open === f.id} onOpen={(o) => setOpen(o ? f.id : null)} page={<div style={{ height: 60, borderRadius: 8, background: 'color-mix(in srgb, var(--ink) 5%, transparent)' }} />}>
            {f.knobs.map((k) => {
              const r = ranges[`${f.id}:${k.key}`];
              const v = r ? macroMap(r.from, r.to, curve, macro) : k.v;
              return (
                <div key={k.key} style={{ ...CTL, ...(r ? { ['--accent' as string]: hue } : {}) }}>
                  <Knob label={k.label} value={v * 100} min={0} max={100} step={0.5} display={`${Math.round(v * 100)} %`}
                    onChange={(x) => (r ? null : setFx((all) => all.map((y) => (y.id === f.id ? { ...y, knobs: y.knobs.map((z) => (z.key === k.key ? { ...z, v: x / 100 } : z)) } : y))))} />
                  {r ? <MacroRange label={`Macro to ${k.label}`} from={r.from} to={r.to} value={v} color={hue}
                    onChange={(nr) => setRanges((all) => ({ ...all, [`${f.id}:${k.key}`]: nr }))} /> : null}
                </div>
              );
            })}
          </ChainSlot>
        ))}
      </div>
    </GlassCard>
  );
}
