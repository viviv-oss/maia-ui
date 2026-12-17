// maia-ui gallery card for ParamMenu (new, 17 Dec 2026). main.tsx lists it in SECTIONS.
import { useState, type CSSProperties } from 'react';
import { ConfirmHost, ContextMenuHost, GlassCard, InlineNumber, Knob, Note, SectionHeading, formatHz } from '../../index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'center', gap: 18 };

export function ParamMenuSection() {
  const [mix, setMix] = useState(40), [drive, setDrive] = useState(6), [freq, setFreq] = useState(1200), [ran, setRan] = useState('');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ParamMenu" meta={ran ? `ran: ${ran}` : 'right-click, Ctrl-click or Shift+F10 on a control'} />
      <div style={ROW}>
        <Knob label="Mix" value={mix} min={0} max={100} step={1} display={`${mix} %`} defaultValue={100} onChange={setMix} />
        <Knob label="Drive" value={drive} min={0} max={36} step={0.5} display={`${drive.toFixed(1)} dB`} defaultValue={0} onChange={setDrive}
          menu={[{ title: 'Macro', items: [{ id: 'assign', label: 'Assign to Macro 1', run: () => setRan('Assign to Macro 1') }] }]} />
        <InlineNumber label="Frequency" showLabel value={freq} min={20} max={20000} step={1} scale="log" format={formatHz} defaultValue={1000} onChange={setFreq} />
      </div>
      <Note>Reset to Default, Type a Value…, Copy Value and Paste Value on every parameter control; Drive adds its own item.</Note>
      <ContextMenuHost />
      <ConfirmHost />
    </GlassCard>
  );
}
