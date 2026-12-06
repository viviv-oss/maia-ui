// maia-ui gallery: comfort settings and Performance mode. New in maia-ui.
import type { CSSProperties } from 'react';
import { ComfortControls, ComfortPanel, GlassCard, SectionHeading, useComfort } from '../src/index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

function Spinner() {
  return <span data-decor data-idle style={{ display: 'inline-block', width: 18, height: 18, borderRadius: '50%', border: '2px solid var(--hairline)', borderTopColor: 'var(--live)', animation: 'comfort-gallery-spin 1s linear infinite' }} />;
}

export function ComfortSection() {
  const { state } = useComfort();
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Comfort and Performance mode" meta="ComfortMenu · PerformanceToggle · ComfortPanel · useComfort" />
      <style>{'@keyframes comfort-gallery-spin { to { transform: rotate(360deg); } }'}</style>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <ComfortControls sounds align="start" />
        <Spinner />
        <code style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-dim)' }}>
          motion {state.reduceMotion ? 'reduce' : 'full'} · calm {state.calm ? 'on' : 'off'} · performance {state.performance ? 'on' : 'off'}
        </code>
      </div>
      <p style={{ color: 'var(--ink-dim)', fontSize: 12 }}>The spinner is marked data-decor and data-idle: Reduce motion, Calm visuals and Performance mode all stop it. The settings below are the same store (one per machine).</p>
      <div style={{ maxWidth: 420 }}><ComfortPanel sounds /></div>
    </GlassCard>
  );
}
