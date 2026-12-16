// maia-ui gallery: comfort settings and Performance mode. New in maia-ui.
import type { CSSProperties } from 'react';
import { Captioned, ComfortControls, ComfortPanel, CornerRoundnessControl, GlassCard, IconButton, LockIcon, MotionFullIcon, MotionGentleIcon, MotionStillIcon, MusicIcon, ShareIcon, KeysIcon, ChevronDownIcon, PanelOpacityControl, PickList, SectionHeading, StarIcon, useComfort } from '../src/index';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

function Spinner() {
  return <span data-decor data-idle style={{ display: 'inline-block', width: 18, height: 18, borderRadius: '50%', border: '2px solid var(--hairline)', borderTopColor: 'var(--live)', animation: 'comfort-gallery-spin 1s linear infinite' }} />;
}

export function ComfortSection() {
  const { state } = useComfort();
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Comfort and Performance mode" meta="ComfortMenu · PerformanceToggle · ComfortPanel · useComfort · Captioned" />
      <style>{'@keyframes comfort-gallery-spin { to { transform: rotate(360deg); } }'}</style>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', flexWrap: 'wrap' }}>
        <ComfortControls sounds align="start" />
        <Spinner />
        <code style={{ fontFamily: 'var(--mono)', fontSize: 11, color: 'var(--ink-dim)' }}>
          motion {state.reduceMotion ? 'reduce' : 'full'} · calm {state.calm ? 'on' : 'off'} · performance {state.performance ? 'on' : 'off'}
        </code>
      </div>
      <div style={{ display: 'flex', gap: 8, alignItems: 'flex-start', margin: '12px 0' }} aria-label="Captioned row">
        <ComfortControls captions glyph={20} size="lg" align="start" />
        <Captioned word="Lock"><IconButton size="lg" aria-label="Lock the colours or the look"><LockIcon size={20} /></IconButton></Captioned>
        <Captioned word="New"><IconButton size="lg" aria-label="What's new"><StarIcon size={20} /></IconButton></Captioned>
      </div>
      <div style={{ display: 'flex', gap: 16, alignItems: 'center', margin: '12px 0', color: 'var(--ink)' }} aria-label="Motion icons">
        <MotionFullIcon size={20} /><MotionGentleIcon size={20} /><MotionStillIcon size={20} /><span style={{ color: 'var(--ink-dim)', fontSize: 12 }}>Full · Gentle · Still</span><MusicIcon size={20} /><span style={{ color: "var(--ink-dim)", fontSize: 12 }}>Music</span><ShareIcon size={20} /><span style={{ color: "var(--ink-dim)", fontSize: 12 }}>Share</span><KeysIcon size={20} /><span style={{ color: "var(--ink-dim)", fontSize: 12 }}>Keys</span><ChevronDownIcon size={20} /><span style={{ color: "var(--ink-dim)", fontSize: 12 }}>Collapse</span>
      </div>
      <p style={{ color: 'var(--ink-dim)', fontSize: 12 }}>With <code>captions</code> each button wears one word (Lighter, Calmer) so people can tell what it is for; <code>Captioned</code> does the same for any button, so a row of one size lines up (ozo fm's top buttons).</p>
      <p style={{ color: 'var(--ink-dim)', fontSize: 12 }}>The spinner is marked data-decor and data-idle: Reduce motion, Calm visuals and Performance mode all stop it. The settings below are the same store (one per machine).</p>
      <div style={{ maxWidth: 420 }}><ComfortPanel sounds /></div>
    </GlassCard>
  );
}

/** Panel opacity on its own: the control, and a row of glass and strong-glass cards over a busy ground, so a change
 *  shows on real surfaces at once. */
export function PanelOpacitySection() {
  const { state } = useComfort();
  const ground: CSSProperties = {
    display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 12, padding: 16, borderRadius: 'var(--radius-card)',
    background: 'repeating-linear-gradient(135deg, var(--accent) 0 8px, transparent 8px 20px), linear-gradient(90deg, var(--live), var(--accent-2))',
  };
  const card = (bg: string): CSSProperties => ({ padding: 14, borderRadius: 'var(--radius-card)', background: bg, border: '1px solid var(--hairline)', backdropFilter: 'var(--blur-glass)', color: 'var(--ink)' });
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Panel opacity and corners" meta="PanelOpacityControl · CornerRoundnessControl · --panel-opacity · --radius-scale" />
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0, 360px) minmax(0, 1fr)', gap: 16, alignItems: 'start' }}>
        <div><PanelOpacityControl /><CornerRoundnessControl /></div>
        <div style={ground}>
          <div style={card('var(--glass)')}><b>--glass</b><p style={{ margin: '4px 0 0', color: 'var(--ink-dim)', fontSize: 12 }}>Cards, rails, docks: {state.panelOpacity}%</p></div>
          <div style={card('var(--glass-strong)')}><b>--glass-strong</b><p style={{ margin: '4px 0 0', color: 'var(--ink-dim)', fontSize: 12 }}>Menus, dialogs, sheets</p></div>
          <div style={card('var(--glass-strong)')}><PickList label="Rows" value="b" onPick={() => {}} items={[{ id: 'a', label: 'A song', meta: 'spec' }, { id: 'b', label: 'Another song', meta: 'credited' }, { id: 'c', label: 'Third song' }]} /></div>
        </div>
      </div>
    </GlassCard>
  );
}
