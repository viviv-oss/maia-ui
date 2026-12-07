// Gallery cards for MediaFrame and MonthCalendar.
import { useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading } from '../src/index';
import { MediaFrame, MonthCalendar } from '../src/components/Media';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };
const ROW: CSSProperties = { display: 'flex', flexWrap: 'wrap', alignItems: 'flex-end', gap: 16, marginTop: 12 };
const swatch = (w: number, h: number, a: string, b: string) => `data:image/svg+xml;utf8,${encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${w} ${h}"><defs><linearGradient id="g" x2="1" y2="1"><stop offset="0" stop-color="${a}"/><stop offset="1" stop-color="${b}"/></linearGradient></defs><rect width="${w}" height="${h}" fill="url(#g)"/></svg>`)}`;

export function MediaSection() {
  const [pick, setPick] = useState('square');
  const [month, setMonth] = useState('2026-12'), [day, setDay] = useState<string | null>('2026-12-08');
  return (
    <>
      <GlassCard variant="panel" style={CARD}>
        <SectionHeading title="MediaFrame" meta="a still or loop at its own ratio, its size under it; click to pick" />
        <div style={ROW}>
          {[['square', 1080, 1080, '#8fb3ff', '#c79bff'], ['story', 1080, 1920, '#7fe0d0', '#8fb3ff'], ['wide', 1920, 1080, '#c79bff', '#7fe0d0']].map(([k, w, h, a, b]) => (
            <MediaFrame key={k as string} src={swatch(w as number, h as number, a as string, b as string)} alt={`${k} sample gradient`} width={w as number} height={h as number} label={`${k} ${w}×${h}`} maxHeight={160} selected={pick === k} onOpen={() => setPick(k as string)} />
          ))}
        </div>
      </GlassCard>
      <GlassCard variant="panel" style={{ ...CARD, maxWidth: 520 }}>
        <SectionHeading title="MediaFrame: fill, poster and a still mode" meta="fills a card, crops to its ratio; under Reduce Motion a loop with a poster is its still" />
        <div style={{ ...ROW, flexWrap: 'nowrap' }}>
          <div style={{ flex: 1, minWidth: 0 }}><MediaFrame src={swatch(1600, 900, '#7fe0d0', '#c79bff')} alt="wide sample, filling" width={16} height={9} fill label="fill, 16:9" /></div>
          <div style={{ flex: 1, minWidth: 0 }}><MediaFrame src="/missing-loop.mp4" kind="video" poster={swatch(1600, 900, '#c79bff', '#8fb3ff')} alt="a loop shown as its still" width={16} height={9} fill reducedMotion label="loop, held still" /></div>
        </div>
      </GlassCard>
      <GlassCard variant="panel" style={{ ...CARD, maxWidth: 380 }}>
        <SectionHeading title="MonthCalendar" meta="days with marks (planned posts); pick a day" />
        <div style={{ marginTop: 12 }}>
          <MonthCalendar label="Post calendar" month={month} onMonthChange={setMonth} today="2026-12-06" selected={day} onSelect={setDay} marks={{ '2026-12-08': { count: 2, title: 'Bluesky, X' }, '2026-12-03': { done: true, title: 'Instagram' }, '2026-12-12': { count: 1, tone: 'warn', title: 'TikTok' } }} />
        </div>
      </GlassCard>
    </>
  );
}
