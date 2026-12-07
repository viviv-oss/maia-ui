// Gallery card for DockDeck and DockWindow (many panels, zones stacked or tabbed, idle fade, H and Shift+H), with
// BufferWave (a live look-back waveform with its meter) and TrimView (stereo, start, loop, end, fade, tune and gain).
import { useMemo, useRef, useState, type CSSProperties } from 'react';
import { CaptureButton, GlassCard, PillButton, SectionHeading, Segmented, Toggle } from '../src/index';
import { DockDeck, DockWindow, dockDeck } from '../src/components/Dock';
import { DOCK_ACCENTS } from '../src/components/Command';
import { BufferWave, TrimView, type TrimMarks } from '../src/components/Buffer';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const KEY = 'maia.gallery.dock.v1';

/** A made-up rolling buffer: 8 columns a second, a wobbling tone. */
function useFakeBuffer(seconds: number) {
  const cap = seconds * 8;
  const r = useRef({ lo: new Float32Array(cap), hi: new Float32Array(cap), count: 0, t: 0 });
  if (r.current.lo.length !== cap) r.current = { lo: new Float32Array(cap), hi: new Float32Array(cap), count: 0, t: 0 };
  const step = () => {
    const b = r.current; b.t++;
    const a = 0.15 + 0.6 * Math.abs(Math.sin(b.t / 9)) * (0.6 + 0.4 * Math.random());
    if (b.count < cap) { b.lo[b.count] = -a; b.hi[b.count] = a; b.count++; }
    else { b.lo.copyWithin(0, 1); b.hi.copyWithin(0, 1); b.lo[cap - 1] = -a; b.hi[cap - 1] = a; }
    return a;
  };
  return { cap, peaks: () => r.current, step };
}

export function DockSection() {
  const deck = dockDeck(KEY);
  const [seconds, setSeconds] = useState<30 | 60>(30);
  const [on, setOn] = useState(true);
  const buf = useFakeBuffer(seconds);
  const lvl = useRef(0);
  useMemo(() => setInterval(() => { lvl.current = on ? buf.step() : 0; }, 125), []); // eslint-disable-line react-hooks/exhaustive-deps
  const clip = useMemo(() => { const n = 4000, l = new Float32Array(n), rr = new Float32Array(n); for (let i = 0; i < n; i++) { const e = Math.exp(-i / 1400); l[i] = Math.sin(i / 7) * e; rr[i] = Math.sin(i / 7.3) * e * 0.8; } return [l, rr]; }, []);
  const [marks, setMarks] = useState<TrimMarks>({ start: 0.05, loop: 0.3, end: 0.85, fade: 0.04 });
  return (
    // --dock-glow / --dock-glow-2: the app's hue for the fully collapsed peek bubble (here two spectrum colours)
    <div style={{ display: 'contents', '--dock-glow': 'var(--track-7)', '--dock-glow-2': 'var(--track-4)' } as CSSProperties}>
    <DockDeck page="/gallery" storageKey={KEY} dissolveColors={DOCK_ACCENTS}>
      <GlassCard variant="panel" style={CARD}>
        <SectionHeading title="DockDeck, BufferWave and TrimView" meta="H shows or hides every panel · Shift+H clean view" />
        <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 }}>
          <PillButton onClick={() => deck.toggle('g-capture')}>Capture panel</PillButton>
          <PillButton onClick={() => deck.toggle('g-tools')}>Tools panel</PillButton>
          <PillButton onClick={() => deck.toggle('g-trim')}>Trim panel</PillButton>
        </div>
        <p style={{ color: "var(--ink-dim)", fontSize: 12 }}>Each header: Move, Size, Fold | Close, dim until the pointer or focus reaches it (always lit on touch), each with a tooltip naming its key (M, F, C, Esc while the header has focus). Press H to hide them all: the Panels bubble glows in the app's hue. Close one to see it dissolve; open it to see it pop. Dock two on the same side to stack them; the ⧉ button turns the zone into tabs. Leave the pointer away for six seconds and they fade; move near them to bring them back.</p>
      </GlassCard>
      <DockWindow id="g-capture" title="Capture" defaultSide="bottom-right"
        strip={<><CaptureButton size="sm" onCapture={() => {}} held={seconds} window={on ? seconds : 0} /></>}>
        <Toggle label={`Keep the last ${seconds} seconds`} description="In memory on this device only" checked={on} onChange={setOn} />
        <BufferWave peaks={buf.peaks} capacity={buf.cap} on={on} label="Look-back buffer" level={() => lvl.current} />
        <Segmented label="Length" showLabel value={String(seconds)} options={[{ value: '30', label: '30 s' }, { value: '60', label: '60 s' }]} onChange={(v) => setSeconds(Number(v) as 30 | 60)} />
      </DockWindow>
      <DockWindow id="g-tools" title="Colour-mapped" defaultSide="right" accents={DOCK_ACCENTS}>
        {['Speed', 'Tone', 'Wear', 'Mix'].map((n, i) => (
          <p key={n} style={{ display: 'flex', justifyContent: 'space-between', margin: '6px 0' }}>
            <span><span className="accent-dot" data-accent={i + 1} /> {n}</span><span className="accent-value" data-accent={i + 1}>{(i + 1) * 17}%</span>
          </p>
        ))}
      </DockWindow>
      <DockWindow id="g-trim" title="Trim" defaultSide="bottom" accents={DOCK_ACCENTS}>
        <TrimView channels={clip} label="Demo take" seconds={2.5} tune={-3} gain={1.2} marks={marks} onMarks={setMarks} />
      </DockWindow>
    </DockDeck>
    </div>
  );
}
