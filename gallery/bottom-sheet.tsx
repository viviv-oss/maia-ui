// Gallery: BottomSheet in a phone-sized frame (the frame's transform keeps the sheet's fixed position inside it).
// Tap the "visuals" to go back to peek, double-tap them to hide the sheet, drag or tap the handle to open it.
import { useState, type CSSProperties } from 'react';
import { BottomSheet, GlassCard, PillButton, PlayIcon, PauseIcon, IconButton, SectionHeading, useSheetBackdrop, type SheetDetent } from '../src/index';

const FRAME: CSSProperties = { position: 'relative', transform: 'translateZ(0)', width: 360, height: 640, overflow: 'hidden', borderRadius: 28,
  border: '1px solid var(--hairline)', background: 'radial-gradient(circle at 30% 30%, #2a1d5a, #05050a 70%)', margin: '0 auto' };

export function BottomSheetSection() {
  const [d, setD] = useState<SheetDetent>('peek');
  const [on, setOn] = useState(false);
  const tap = useSheetBackdrop(d, setD);
  return (
    <GlassCard style={{ marginBottom: 'var(--space-5)' }}>
      <SectionHeading title="BottomSheet" meta="phone controls over visuals" />
      <p style={{ color: 'var(--ink-dim)' }}>Detent: <b>{d}</b>. Tap the picture for peek, double-tap it to hide, drag or tap the handle to open.</p>
      <div style={FRAME}>
        <div style={{ position: 'absolute', inset: 0 }} onClick={tap} aria-label="Visuals" role="presentation" />
        <BottomSheet label="Player controls" detent={d} onDetent={setD}
          peek={<>
            <IconButton aria-label={on ? 'Pause' : 'Play'} onClick={() => setOn(!on)}>{on ? <PauseIcon size={16} /> : <PlayIcon size={16} />}</IconButton>
            <span style={{ flex: 1, minWidth: 0, fontSize: 13, whiteSpace: 'nowrap', overflow: 'hidden', textOverflow: 'ellipsis' }}>deep house · F minor · 122 BPM</span>
            <PillButton size="sm">♥ Keep</PillButton>
          </>}>
          {Array.from({ length: 12 }, (_, i) => <p key={i} style={{ margin: '0 0 12px' }}>Control row {i + 1}</p>)}
        </BottomSheet>
      </div>
    </GlassCard>
  );
}
