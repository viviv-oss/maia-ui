// Gallery card for the charts (new in maia-ui): StatTile, Sparkline, TimeSeries, RankedBars and ShareBar on made-up numbers.
import type { CSSProperties } from 'react';
import { GlassCard, RankedBars, SectionHeading, ShareBar, Sparkline, StatTile, TimeSeries, formatBytes } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const GRID: CSSProperties = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(160px, 1fr))', gap: 10 };
const DAYS = [120, 180, 140, 260, 310, 220, 290].map((value, i) => ({ label: `${i + 1} Dec`, value }));

export function ChartsSection() {
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="Charts" meta="StatTile, Sparkline, TimeSeries, RankedBars, ShareBar; hover or Tab into the plot and use the arrows" />
      <div style={{ display: 'grid', gap: 16 }}>
        <div style={GRID}>
          <StatTile label="Visits" value={1540} delta="+18% vs the week before" deltaGood trend={DAYS.map((d) => d.value)} />
          <StatTile label="Bandwidth" value={formatBytes(4_820_000_000)} />
          <StatTile label="LCP" value="1.8 s" note="p75 · good" status="good" />
          <StatTile label="CLS" value="0.21" note="p75 · needs work" status="warning" />
        </div>
        <TimeSeries label="Visits per day" points={DAYS} unit="visits" />
        <div style={{ ...GRID, gridTemplateColumns: 'repeat(auto-fit, minmax(220px, 1fr))' }}>
          <RankedBars label="Top pages" mono share items={[{ name: '/', value: 820 }, { name: '/listen', value: 310 }, { name: '/about', value: 96 }, { name: '/press', value: 41 }]} />
          <RankedBars label="Countries" items={[{ name: 'Germany', value: 300 }, { name: 'United States', value: 280 }, { name: 'Japan', value: 90 }]} />
          <ShareBar label="Status codes" parts={[{ name: '2xx', value: 9400, status: 'good' }, { name: '3xx', value: 800, status: 'neutral' }, { name: '4xx', value: 300, status: 'warning' }, { name: '5xx', value: 12, status: 'critical' }]} />
          <ShareBar label="Devices" parts={[{ name: 'Desktop', value: 600 }, { name: 'Mobile', value: 380 }, { name: 'Tablet', value: 40 }]} />
        </div>
        <p style={{ color: 'var(--ink-dim)', fontSize: 12, margin: 0, display: 'flex', alignItems: 'center', gap: 8 }}>A bare sparkline: <Sparkline label="Requests" values={[3, 5, 4, 8, 6, 9]} /></p>
      </div>
    </GlassCard>
  );
}
