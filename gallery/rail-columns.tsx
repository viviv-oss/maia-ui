// Gallery card for RailColumns (new in maia-ui): columns that grow out of a left rail, like a column browser.
import { useState } from 'react';
import { GlassCard, RailColumn, RailColumns, SectionHeading, foldCount } from '../src/index';

const GROUPS: Record<string, string[]> = { Play: ['kekek', 'lopol'], Effects: ['punup', 'dusud'], Help: ['Cheat sheet'] };

export function RailColumnsSection() {
  const [group, setGroup] = useState<string | null>('Play');
  const [item, setItem] = useState<string | null>(null);
  const widths = [168, group ? 200 : 0, item ? 240 : 0].filter(Boolean);
  const folds = foldCount(widths, 520);
  const btn = (label: string, on: boolean, f: () => void) => <button key={label} type="button" className="pill-button" aria-pressed={on} onClick={f}>{label}</button>;
  return (
    <GlassCard variant="panel" style={{ width: '100%', maxWidth: 880 }}>
      <SectionHeading title="Rail columns" meta="RailColumns" />
      <div style={{ height: 260, display: 'flex' }}>
        <RailColumns label="Pops" onUp={() => (item ? setItem(null) : setGroup(null))}>
          <RailColumn title="Groups" width={168} folded={folds > 0} onUnfold={() => setItem(null)}>{Object.keys(GROUPS).map((g) => btn(g, g === group, () => { setGroup(g); setItem(null); }))}</RailColumn>
          {group ? <RailColumn title={group} width={200} folded={folds > 1} onBack={() => { setGroup(null); setItem(null); }}>{GROUPS[group].map((i) => btn(i, i === item, () => setItem(i)))}</RailColumn> : null}
          {group && item ? <RailColumn title={item} width={240} onBack={() => setItem(null)}><span style={{ fontSize: 12, color: 'var(--ink-dim)' }}>Its controls go here.</span></RailColumn> : null}
        </RailColumns>
      </div>
    </GlassCard>
  );
}
