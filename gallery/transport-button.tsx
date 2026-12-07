// Gallery card for TransportButton (new in maia-ui): the global stop/start pill. Silent: nothing here makes sound.
import { useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, TransportButton, type TransportState } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };

export function TransportButtonSection() {
  const [state, setState] = useState<TransportState>('playing');
  const [note, setNote] = useState('');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="TransportButton" meta="stop and start everything that is playing; hold (or the Panic button) for a hard stop" />
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'center' }}>
        <TransportButton state={state} count={3} getLevel={() => 0.1 + 0.2 * Math.abs(Math.sin(Date.now() / 400))}
          title="Stops every sound source in this tab. Local only: the Nova stream output is a separate path."
          onToggle={() => { setState(state === 'playing' ? 'stopped' : 'playing'); setNote(''); }} onStop={() => { setState('stopped'); setNote('Stop pressed'); }}
          onPanic={() => { setState('stopped'); setNote('Panic pressed'); }} />
        <TransportButton state="idle" count={0} onToggle={() => {}} onPanic={() => {}} />
        <TransportButton state="playing" count={5} compact onToggle={() => {}} onPanic={() => {}} />
        <span style={{ color: 'var(--ink-dim)', fontSize: 'var(--text-sm)' }}>{state} {note && `· ${note}`}</span>
      </div>
    </GlassCard>
  );
}
