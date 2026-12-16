// Gallery card for the shared drag lock (16 Dec 2026, src/lib/dragLock.ts): drag a dial or the slider across the text
// beside it and nothing gets selected; the text itself, and the typed value below, still select and copy. The badge shows the lock live.
import { useEffect, useState } from 'react';
import { DialField, DRAG_ATTR, GlassCard, SectionHeading, Slider, StatusPill, TextField } from '../src/index';

function useLockShown() {
  const [on, setOn] = useState(false);
  useEffect(() => {
    const root = document.documentElement;
    const watch = new MutationObserver(() => setOn(root.hasAttribute(DRAG_ATTR)));
    watch.observe(root, { attributes: true, attributeFilter: [DRAG_ATTR] });
    return () => watch.disconnect();
  }, []);
  return on;
}

export function DragLockSection() {
  const [drive, setDrive] = useState(40);
  const [mix, setMix] = useState(0.6);
  const [note, setNote] = useState('Copy me: 440 Hz');
  const on = useLockShown();
  return (
    <section>
      <SectionHeading title="Drag lock" meta="No text selection while a control is dragged; the rest of the page selects normally" />
      <GlassCard>
        <div style={{ display: 'flex', gap: 24, alignItems: 'center', flexWrap: 'wrap' }}>
          <DialField label="Drive" value={drive} onChange={setDrive} show={`${drive}%`} defaultValue={40} />
          <div style={{ flex: '1 1 220px', minWidth: 0 }}>
            <Slider label="Mix" value={mix} min={0} max={1} step={0.01} display={`${Math.round(mix * 100)}%`} onChange={setMix} look="hardware" />
          </div>
          <span aria-live="polite"><StatusPill on={on}>{on ? 'Drag lock on' : 'Drag lock off'}</StatusPill></span>
        </div>
        <p className="muted" style={{ marginBottom: 12 }}>
          Press a dial or the slider and drag across this sentence: it never turns blue. Drag across it on its own and it
          selects as usual. The lock lets go when the pointer lifts, is cancelled, loses capture or the window loses focus.
        </p>
        <TextField label="A typed value (selectable)" value={note} onChange={setNote} />
      </GlassCard>
    </section>
  );
}
