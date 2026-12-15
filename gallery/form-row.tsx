// Row and Field are new in maia-ui (15 Dec 2026). Gallery card: a run of settings rows with their controls on the right,
// and two stacked fields whose labels and hints are wired to their inputs. Tab into a control to see the holo edge.
import { useState, type CSSProperties } from 'react';
import { Field, GlassCard, PillButton, Row, SectionHeading, Segmented } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };

export function FormRowSection() {
  const [theme, setTheme] = useState<'dark' | 'auto'>('dark'), [weekly, setWeekly] = useState<'on' | 'off'>('on');
  const [name, setName] = useState('night-render'), [email, setEmail] = useState('');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Row and Field" meta="a settings row (words left, control right) and a stacked form field" />
      <Row title="Theme" hint="Dark follows the maia look; Auto follows the system.">
        <Segmented label="Theme" value={theme} options={[{ value: 'dark', label: 'Dark' }, { value: 'auto', label: 'Auto' }]} onChange={setTheme} />
      </Row>
      <Row title="Weekly summary" hint="A short note every Monday.">
        <Segmented label="Weekly summary" value={weekly} options={[{ value: 'on', label: 'On' }, { value: 'off', label: 'Off' }]} onChange={setWeekly} />
      </Row>
      <Row title="Version" hint="0.1.0" />
      <Row title="Reset settings" hint="Puts every option back to its default.">
        <PillButton danger aria-label="Reset settings">Reset</PillButton>
      </Row>
      <div style={{ marginTop: 'var(--group-gap)', maxWidth: 420 }}>
        <Field label="Service name" hint="Lowercase letters and dashes.">
          {(id, hintId) => <input id={id} aria-describedby={hintId} value={name} onChange={(e) => setName(e.target.value)} spellCheck={false} />}
        </Field>
        <Field label="Email">
          {(id) => <input id={id} type="email" value={email} placeholder="you@example.com" onChange={(e) => setEmail(e.target.value)} />}
        </Field>
      </div>
    </GlassCard>
  );
}
