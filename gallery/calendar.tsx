// Calendar is new in maia-ui (15 Dec 2026).
// Gallery card for Calendar, WeekStrip and DatePicker: pick a day or a range, turn on marks and heat, week numbers and
// the week start, and try the date field with its popover.
import { useState, type CSSProperties } from 'react';
import { Calendar, DatePicker, GlassCard, SectionHeading, Segmented, WeekStrip, calendarDates, type DateRange, type DayMark, type WeekStart } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const ROW: CSSProperties = { display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 };
const today = calendarDates.localKey();
const month = calendarDates.monthOf(today);
/** A month of made-up activity around today: some dots, some counts, one of each tone. */
const MARKS: Record<string, DayMark> = (() => {
  const out: Record<string, DayMark> = {};
  const tones = ['accent', 'live', 'info', 'warn', 'error'] as const;
  for (let i = 0; i < 28; i += 1) {
    const k = calendarDates.addDays(month, i);
    if (i % 5 === 1) out[k] = { tone: tones[i % tones.length], label: 'Review due' };
    else if (i % 3 === 0) out[k] = { count: (i * 7) % 23 + 1, tone: tones[(i / 3) % tones.length] };
  }
  return out;
})();

export function CalendarSection() {
  const [mode, setMode] = useState<'day' | 'range'>('day');
  const [day, setDay] = useState(today);
  const [range, setRange] = useState<DateRange>({});
  const [show, setShow] = useState<'none' | 'marks' | 'heat'>('marks');
  const [ws, setWs] = useState<WeekStart>(1);
  const [weeks, setWeeks] = useState(false);
  const [due, setDue] = useState(today);
  const marks = show === 'none' ? undefined : MARKS;
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Calendar" meta="a month grid for a day or a range, with marks and heat; a week strip; a date field" />
      <div style={ROW}>
        <Segmented label="Pick" value={mode} options={[{ value: 'day', label: 'A day' }, { value: 'range', label: 'A range' }]} onChange={(v) => setMode(v as 'day' | 'range')} />
        <Segmented label="Show" value={show} options={[{ value: 'none', label: 'Plain' }, { value: 'marks', label: 'Marks' }, { value: 'heat', label: 'Heat' }]} onChange={(v) => setShow(v as 'none' | 'marks' | 'heat')} />
        <Segmented label="Week starts" value={String(ws)} options={[{ value: '1', label: 'Mon' }, { value: '0', label: 'Sun' }, { value: '6', label: 'Sat' }]} onChange={(v) => setWs(Number(v) as WeekStart)} />
        <Segmented label="Week numbers" value={weeks ? 'on' : 'off'} options={[{ value: 'off', label: 'Off' }, { value: 'on', label: 'On' }]} onChange={(v) => setWeeks(v === 'on')} />
      </div>
      <div style={{ display: 'flex', gap: 24, flexWrap: 'wrap', alignItems: 'flex-start' }}>
        {mode === 'day'
          ? <Calendar value={day} onChange={setDay} marks={marks} heat={show === 'heat'} weekStart={ws} showWeekNumbers={weeks} aria-label="Pick a day" />
          : <Calendar range={range} onRangeChange={setRange} marks={marks} heat={show === 'heat'} weekStart={ws} showWeekNumbers={weeks} aria-label="Pick a range" />}
        <div style={{ display: 'grid', gap: 16, minWidth: 260, flex: '1 1 260px' }}>
          <p style={{ margin: 0, fontSize: 12, color: 'var(--ink-dim)' }}>
            {mode === 'day' ? `Chosen: ${day}` : `Range: ${range.from ?? '…'} to ${range.to ?? '…'}`}
          </p>
          <WeekStrip value={day} onChange={setDay} marks={marks} heat={show === 'heat'} weekStart={ws} size="sm" fill />
          <DatePicker value={due} onChange={setDue} weekStart={ws} marks={marks} clearable aria-label="Due date" width={240} />
        </div>
      </div>
    </GlassCard>
  );
}
