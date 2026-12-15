// maia-ui gallery card for Routing, moved here from gallery/main.tsx (15 Dec 2026, docs/PARADIGM.md): a control's
// stories sit in its folder. main.tsx lists it in SECTIONS.
import { useEffect, useState, type CSSProperties } from 'react';
import { GlassCard, Note, SectionHeading, RoutingMatrix, SendKnobRow, ChannelStrip } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

const R_ROWS = [{ id: 'kick', label: 'Kick', group: 'Sources' }, { id: 'pad', label: 'Pad', group: 'Sources' }, { id: 'drums', label: 'Drums bus', group: 'Buses' }, { id: 'verb', label: 'Reverb return', group: 'Buses' }];

const R_COLS = [{ id: 'drums', label: 'Drums bus', group: 'Buses' }, { id: 'verb', label: 'Reverb return', group: 'Buses' }, { id: 'master', label: 'Master', group: 'Buses' }];

export function RoutingSection() {
  const [outs, setOuts] = useState<Record<string, string>>({ kick: 'drums', pad: 'master', drums: 'master', verb: 'master' });
  const [sends, setSends] = useState<Record<string, { level: number; pre: boolean }>>({ 'pad>verb': { level: -12, pre: false } });
  const [fader, setFader] = useState(0.75);
  const [mute, setMute] = useState(false);
  const [pan, setPan] = useState(0);
  const [t, setT] = useState(0);
  useEffect(() => { const id = setInterval(() => setT((x) => x + 1), 90); return () => clearInterval(id); }, []);
  const rms = 0.08 + 0.2 * (0.5 + 0.5 * Math.sin(t / 7));
  const allowed = (r: string, c: string): true | string => (r === c ? 'a bus can’t feed itself' : r === 'drums' && c === 'verb' ? true : r === 'verb' && c === 'drums' ? true : true);
  const cell = (r: string, c: string) => {
    if (outs[r] === c) return { kind: 'out' as const };
    const s = sends[`${r}>${c}`];
    return s ? { kind: 'send' as const, level: (s.level + 60) / 66, pre: s.pre } : null;
  };
  const toggle = (r: string, c: string) => {
    const k = `${r}>${c}`;
    if (outs[r] === c) return;
    if (c === 'master' || c === 'drums') { setOuts({ ...outs, [r]: c }); return; }
    const n = { ...sends }; if (n[k]) delete n[k]; else n[k] = { level: -12, pre: false }; setSends(n);
  };
  const padSends = Object.entries(sends).filter(([k]) => k.startsWith('pad>')).map(([k, v]) => ({ id: k, label: k.split('>')[1] === 'verb' ? 'Reverb' : k, value: v.level, pre: v.pre }));
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Routing" meta="new: RoutingMatrix, SendKnobRow, ChannelStrip" />
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        <RoutingMatrix label="Demo routing" rows={R_ROWS} cols={R_COLS} cell={cell} allowed={allowed} onToggle={toggle}
          onMove={(r, from, to) => { if (outs[r] === from) setOuts({ ...outs, [r]: to }); }} />
        <ChannelStrip name="Pad" kind="Channel" level={mute ? { rms: 0, peak: 0 } : { rms, peak: Math.min(1, rms * 2) }}
          fader={{ value: fader, min: 0, max: 1, display: `${Math.round(fader * 100)}%`, onChange: setFader }}
          pan={{ value: pan, onChange: setPan }} mute={{ on: mute, onChange: setMute }} solo={{ on: false, onChange: () => {} }}
          sends={<SendKnobRow label="Pad sends" sends={padSends} min={-60} max={6} format={(v) => `${Math.round(v)} dB`}
            onChange={(id, v) => setSends({ ...sends, [id]: { ...sends[id]!, level: v } })} onPre={(id, pre) => setSends({ ...sends, [id]: { ...sends[id]!, pre } })} />} />
        <ChannelStrip name="Still" kind="Reduce Motion" still level={{ rms, peak: rms * 2 }} fader={{ value: 0.6, min: 0, max: 1, display: '60%', onChange: () => {} }} />
      </div>
      <Note>Click a cell to route, drag a routed cell along its row to move it. A filled dot is the main output, a ring is a send (blue: pre-fader). Refused cells are hatched and say why.</Note>
    </GlassCard>
  );
}
