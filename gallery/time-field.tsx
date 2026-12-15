// TimeField is new in maia-ui (15 Dec 2026).
// Gallery card for TimeField: a segmented time of day. Switch the face, type or step a time, and read back the 24-hour
// value it hands on.
import { useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, Segmented } from '../src/index';
import { TimeField, type TimeClock } from '../src/components/TimeField';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const READOUT: CSSProperties = { fontFamily: 'var(--mono)', fontSize: 'var(--control-value)', color: 'var(--ink-dim)' };

export function TimeFieldSection() {
  const [hours, setHours] = useState<TimeClock>('system');
  const [starts, setStarts] = useState('19:30'), [ends, setEnds] = useState('');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="TimeField" meta="a time of day as typed parts, HH : MM, on a 12 or 24 hour face; the value is always 24-hour" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 16 }}>
        <Segmented label="Face" value={hours} options={[{ value: 'system', label: 'Locale' }, { value: '12', label: '12 hour' }, { value: '24', label: '24 hour' }]} onChange={setHours} />
      </div>
      <div style={{ display: 'flex', gap: 28, flexWrap: 'wrap', alignItems: 'flex-end' }}>
        <div style={{ display: 'grid', gap: 6 }}>
          <TimeField label="Starts" value={starts} onChange={setStarts} hours={hours} showLabel />
          <span style={READOUT}>value "{starts}"</span>
        </div>
        <div style={{ display: 'grid', gap: 6 }}>
          <TimeField label="Ends" value={ends} onChange={setEnds} hours={hours} showLabel />
          <span style={READOUT}>value "{ends}"</span>
        </div>
        <TimeField label="Locked" value="07:00" onChange={() => {}} hours={hours} showLabel disabled />
      </div>
    </GlassCard>
  );
}
