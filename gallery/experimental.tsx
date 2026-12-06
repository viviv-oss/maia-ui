// maia-ui gallery: the Experimental switch, badge and gate. New in maia-ui.
import { useEffect, type CSSProperties } from 'react';
import { Experimental, ExperimentalBadge, ExperimentalToggle, GlassCard, PillButton, SectionHeading, registerExperimental, useExperimental } from '../src/index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

export function ExperimentalSection() {
  const { on, unseen, markSeen } = useExperimental();
  useEffect(() => {
    registerExperimental([
      { id: 'gallery-shader-graph', name: 'Shader graph', where: 'Playground', note: 'patch shaders into each other like video feeds', added_at: '2026-12-06' },
      { id: 'gallery-feeds', name: 'Live feeds', where: 'Shader page', note: 'images, video and the camera as inputs', added_at: '2026-12-06' },
    ]);
  }, []);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Experimental" meta="ExperimentalToggle · ExperimentalBadge · Experimental · useExperimental" />
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <ExperimentalToggle variant="icon" />
        <span>Shader graph <ExperimentalBadge id="gallery-shader-graph" /></span>
        <span>Live feeds <ExperimentalBadge id="gallery-feeds" /></span>
        {unseen.length ? <PillButton size="sm" onClick={() => unseen.forEach((i) => markSeen(i.id))}>Mark all seen</PillButton> : null}
      </div>
      <div style={{ maxWidth: 460, marginTop: 12 }}><ExperimentalToggle /></div>
      <Experimental id="gallery-shader-graph" fallback={<p style={{ color: 'var(--ink-dim)', fontSize: 12 }}>Off: the gated piece is not drawn, and nothing else changes.</p>}>
        <p style={{ color: 'var(--ink)', fontSize: 12 }}>On: the gated piece shows here. Opening it cleared its "new" cue.</p>
      </Experimental>
      <code style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-dim)' }}>experimental {on ? 'on' : 'off'} · {unseen.length} new</code>
    </GlassCard>
  );
}
