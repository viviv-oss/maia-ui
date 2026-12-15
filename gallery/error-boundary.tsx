// ErrorBoundary is new in maia-ui (15 Dec 2026).
// Gallery card for ErrorBoundary: a crash card instead of a blank page. Break the demo part, see the card, recover with
// the reset key; try a stale chunk (automatic reload is off here, so the card shows its hint; Reload page only counts).
import { useState, type CSSProperties } from 'react';
import { ErrorBoundary, GlassCard, PillButton, SectionHeading, Segmented } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
type Kind = 'crash' | 'stale';
const ERRORS: Record<Kind, () => Error> = {
  crash: () => new Error("Cannot read properties of undefined (reading 'tracks')"),
  stale: () => new TypeError('Failed to fetch dynamically imported module: /assets/Mixer-ab12.js'),
};

function Fragile({ broken, kind }: { broken: boolean; kind: Kind }) {
  if (broken) throw ERRORS[kind]();
  return <p style={{ margin: 0, color: 'var(--ink-dim)' }}>This part is working. Break it to see the crash card.</p>;
}

export function ErrorBoundarySection() {
  const [kind, setKind] = useState<Kind>('crash'), [broken, setBroken] = useState(false), [run, setRun] = useState(0), [reloads, setReloads] = useState(0);
  const fix = () => { setBroken(false); setRun((n) => n + 1); };
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Error boundary" meta={`a crash card instead of a blank page; reloads asked for: ${reloads}`} />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <Segmented label="Error" value={kind} options={[{ value: 'crash', label: 'A crash' }, { value: 'stale', label: 'Stale chunk' }]} onChange={(v) => { setKind(v as Kind); fix(); }} />
        <PillButton onClick={() => setBroken(true)} disabled={broken}>Break it</PillButton>
        <PillButton onClick={fix} disabled={!broken}>Fix it</PillButton>
      </div>
      <ErrorBoundary resetKey={run} reloadOnStaleChunk={false} onError={() => {}} reload={() => { setReloads((n) => n + 1); fix(); }}>
        <Fragile broken={broken} kind={kind} />
      </ErrorBoundary>
    </GlassCard>
  );
}
