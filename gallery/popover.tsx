// Popover is new in maia-ui (15 Dec 2026). Gallery card: a small glass layer tied to a control. Open it from a button at
// the top or the bottom of the card, try it above or below, the anchor's width or its own, and lined up left or right;
// scroll the page or shrink the window to watch it flip and stay inside the viewport.
import { useRef, useState, type CSSProperties } from 'react';
import { GlassCard, PillButton, SectionHeading, Segmented } from '../src/index';
import { Popover } from '../src/components/Popover';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const STAGE: CSSProperties = { display: 'flex', flexDirection: 'column', justifyContent: 'space-between', minHeight: 220, padding: 16, borderRadius: 12, border: '1px solid var(--hairline-soft)' };
const ROWS = ['Room tone, 48 kHz', 'Kick bus, -6 dB', 'Vocal take 3, 2:41', 'Tape hiss, 12 s', 'Click, 120 bpm', 'Reverb return', 'Sidechain key', 'Field recording, rain'];

function Demo({ label, prefer, wide, align, onOpen }: { label: string; prefer: 'below' | 'above'; wide: boolean; align: 'start' | 'end'; onOpen: () => void }) {
  const [open, setOpen] = useState(false);
  const anchor = useRef<HTMLButtonElement>(null);
  return (
    <div style={{ display: 'flex', justifyContent: align === 'end' ? 'flex-end' : 'flex-start' }}>
      <PillButton ref={anchor} aria-expanded={open} aria-haspopup="dialog" onClick={() => setOpen((o) => !o)}>{label}</PillButton>
      <Popover open={open} anchor={anchor} onClose={() => setOpen(false)} onOpen={onOpen} prefer={prefer} matchWidth={!wide} align={align} label={label} maxHeight={240}>
        <div style={{ display: 'grid', gap: 2, padding: 6 }}>
          {ROWS.map((r) => <div key={r} style={{ padding: '6px 8px', color: 'var(--ink-dim)', whiteSpace: 'nowrap' }}>{r}</div>)}
        </div>
      </Popover>
    </div>
  );
}

export function PopoverSection() {
  const [prefer, setPrefer] = useState<'below' | 'above'>('below');
  const [wide, setWide] = useState(true);
  const [align, setAlign] = useState<'start' | 'end'>('start');
  const [opens, setOpens] = useState(0);
  const count = () => setOpens((n) => n + 1);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Popover" meta="an anchored glass layer: flips above or below, stays in the viewport, Escape or a press outside closes it" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <Segmented label="Prefer" value={prefer} options={[{ value: 'below', label: 'Below' }, { value: 'above', label: 'Above' }]} onChange={(v) => setPrefer(v as 'below' | 'above')} />
        <Segmented label="Width" value={wide ? 'content' : 'anchor'} options={[{ value: 'content', label: 'Its own' }, { value: 'anchor', label: 'The anchor\'s' }]} onChange={(v) => setWide(v === 'content')} />
        <Segmented label="Align" value={align} options={[{ value: 'start', label: 'Left' }, { value: 'end', label: 'Right' }]} onChange={(v) => setAlign(v as 'start' | 'end')} />
        <span style={{ color: 'var(--ink-faint)', fontFamily: 'var(--mono)', fontSize: 'var(--control-value)' }}>opened {opens}</span>
      </div>
      <div style={STAGE}>
        <Demo label="Sources" prefer={prefer} wide={wide} align={align} onOpen={count} />
        <Demo label="More sources" prefer={prefer} wide={wide} align={align} onOpen={count} />
      </div>
    </GlassCard>
  );
}
