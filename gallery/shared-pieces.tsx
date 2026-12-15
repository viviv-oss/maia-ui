// Gallery card for the pieces ozo and Starfield share (8 Dec 2026): PageFrame, SummaryCard, StatusDot, LineGlyph,
// StationGlyph, confirm and toast with their hosts, JobLog on a made-up job, the formatters and the viviv spectrum.
import { useMemo, useState } from 'react';
import {
  Badge, ConfirmHost, GlassCard, GLYPH_STYLES, JobLog, LINE_GLYPH_NAMES, LineGlyph, PageFrame, PillButton, SectionHeading,
  StationGlyph, StatusDot, SummaryCard, ToastHost, VIVIV_SPECTRUM, confirm, duration, matchesAllWords, percent, plural,
  promptText, shortDateTime, stationGlyphData, timeAgo, toast, toneFor, type FollowJob, type GlyphStyle, type JobRef,
} from '../src/index';

/** A made-up job: a line every 300 ms, done after ten. */
const fakeFollow: FollowJob = (_id, onLine, onEnd) => {
  let i = 0;
  const t = setInterval(() => { i += 1; onLine(`step ${i} of 10`); if (i === 10) { clearInterval(t); onEnd('done'); } }, 300);
  return () => clearInterval(t);
};
const RING = [{ el: 'circle', a: { cx: 24, cy: 24, r: 14 } }, { el: 'circle', a: { cx: 24, cy: 24, r: 4 }, fill: true }] as const;
// Wide in the library: the page frame on one side, the glyphs, overlays, job log and formatters beside it.
const SPLIT = { display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 340px), 1fr))', gap: 'var(--space-5)', alignItems: 'start' } as const;
const PIX = ['..####..', '.#....#.', '#..++..#', '#.++++.#', '#.++++.#', '#..++..#', '.#....#.', '..####..'];

export function SharedPiecesSection() {
  const [job, setJob] = useState<JobRef | null>(null);
  const [said, setSaid] = useState('');
  const [q, setQ] = useState('dns');
  const now = useMemo(() => Date.now(), []);
  return (
    <GlassCard variant="panel" style={{ width: '100%', maxWidth: 880 }}>
      <SectionHeading title="Shared pieces" meta="ozo and Starfield: page frame, summary cards, glyphs, confirm, toast, job log, formatters" />
      <div style={SPLIT}>
        <div>
          <div style={{ border: '1px dashed var(--hairline)', borderRadius: 12, padding: 16 }}>
            <PageFrame title="Records" line="Domains, DNS and services. Secrets stay in the Keychain." actions={<PillButton size="sm">Refresh</PillButton>}>
              <SummaryCard title="Records" status="ready" line={<>{plural(3, 'record')}: domains, DNS and services.</>} href="#records" openLabel="Open records"
                badges={<><Badge tone="warn" dot>1 missing from the Keychain</Badge></>} />
              <SummaryCard title="Sites" status="loading" loadingText="Checking…" href="#sites" openLabel="Open sites" />
              <SummaryCard title="Scripts" status="error" errorText="Could not read the scripts list" errorHint="is the dev server running with --dev?" />
              <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
                {['present', 'missing', 'not checked', 'running', 'failed'].map((s) => <StatusDot key={s} state={s} />)}
              </div>
            </PageFrame>
          </div>
        </div>
        <div>
          <h4>LineGlyph ({LINE_GLYPH_NAMES.length})</h4>
          <div style={{ display: 'flex', gap: 10, flexWrap: 'wrap', color: 'var(--ink-dim)' }}>
            {LINE_GLYPH_NAMES.map((n) => <span key={n} title={n} style={{ display: 'inline-grid', placeItems: 'center', width: 28, height: 28 }}><LineGlyph name={n} size={16} /></span>)}
          </div>
          <h4>StationGlyph</h4>
          <div style={{ display: 'flex', gap: 16 }}>
            {GLYPH_STYLES.map((s, i) => (
              <span key={s.id} style={{ display: 'grid', justifyItems: 'center', gap: 4 }}>
                <StationGlyph glyph={stationGlyphData([...RING], PIX, s.id as GlyphStyle, { tint: Object.values(VIVIV_SPECTRUM)[i]!, ink: VIVIV_SPECTRUM.pink })} size={40} playing={s.id === 'C'} />
                <small className="dim">{s.id} {s.name}</small>
              </span>
            ))}
          </div>
          <h4>confirm, promptText, toast</h4>
          <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
            <PillButton size="sm" onClick={async () => setSaid(String(await confirm({ title: 'Delete the draft?', body: 'It cannot be undone.', ok: 'Delete', danger: true })))}>confirm()</PillButton>
            <PillButton size="sm" onClick={async () => setSaid(String(await promptText({ title: 'Tag', input: { placeholder: 'A tag', list: ['dub', 'garage', 'house'] } })))}>promptText()</PillButton>
            <PillButton size="sm" onClick={() => toast('Saved')}>toast()</PillButton>
            <PillButton size="sm" onClick={() => toast('Could not reach the server', 'error')}>toast(error)</PillButton>
            {said ? <small className="dim">Answer: {said}</small> : null}
          </div>
          <h4>JobLog</h4>
          <PillButton size="sm" onClick={() => setJob({ id: Date.now(), title: 'Scan the library' })}>Run a made-up job</PillButton>
          <div style={{ marginTop: 8 }}><JobLog job={job} follow={fakeFollow} onStop={() => setJob(null)} /></div>
          <h4>Formatters, toneFor, matchesAllWords</h4>
          <ul className="dim" style={{ fontSize: 13 }}>
            <li>timeAgo: {timeAgo(now - 12 * 60_000, now)}, {timeAgo(now - 3 * 3600_000, now)}, {timeAgo(now - 20_000, now, { seconds: true })}</li>
            <li>duration: {duration(185)}, {duration(7800)}; percent: {percent(0.42)}; shortDateTime: {shortDateTime(now)}</li>
            <li>toneFor: waiting → {toneFor('waiting')}, landed → {toneFor('landed')}, down → {toneFor('down')}</li>
            <li>
              matchesAllWords(["Cloudflare DNS", "viviv.io"], <input value={q} onChange={(e) => setQ(e.target.value)} aria-label="Query" style={{ width: 100 }} />):{' '}
              {String(matchesAllWords(['Cloudflare DNS', 'viviv.io'], q))}
            </li>
          </ul>
          <h4>viviv spectrum</h4>
          <div style={{ display: 'flex', gap: 8 }}>
            {Object.keys(VIVIV_SPECTRUM).map((k) => <span key={k} style={{ width: 56, height: 28, borderRadius: 8, background: `var(--viviv-${k})`, display: 'grid', placeItems: 'center', color: 'var(--viviv-field)', fontSize: 11 }}>{k}</span>)}
          </div>
        </div>
      </div>
      <ConfirmHost />
      <ToastHost />
    </GlassCard>
  );
}
