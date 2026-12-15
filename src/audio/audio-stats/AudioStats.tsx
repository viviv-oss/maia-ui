// AudioStatsReadout: a compact "under the hood" strip that opens to a small panel of measured numbers from the
// visitor's own browser (src/audioStats.ts). New in maia-ui, in the style of merope @ snapshot/flow-engine (df1621e). Two levels: Simple (four numbers) and Full (every audio
// fact, downloads, memory, device), remembered per browser. Reads at most twice a second (once a second under the
// comfort settings), only while on screen and the tab is visible; the numbers never animate.
import { useEffect, useId, useRef, useState, type ReactNode } from 'react';
import { AudioStatsCollector, fullRows, simpleRows, statusLines, type AudioStatsSnapshot, type StatRow } from '../../audioStats';
import { Segmented } from '../../components/Controls';

export type StatsLevel = 'simple' | 'full';
const LEVEL_KEY = 'maia-ui.audio-stats.level';
export const readStatsLevel = (): StatsLevel => { try { return localStorage.getItem(LEVEL_KEY) === 'full' ? 'full' : 'simple'; } catch { return 'simple'; } };
const saveLevel = (l: StatsLevel) => { try { localStorage.setItem(LEVEL_KEY, l); } catch { /* memory only */ } };

const GROUPS: { id: StatRow['group']; title: string }[] = [
  { id: 'sound', title: 'Sound' }, { id: 'audio', title: 'Audio engine' }, { id: 'page', title: 'Page' }, { id: 'device', title: 'This device' },
];

export interface AudioStatsReadoutProps {
  collector: AudioStatsCollector;
  /** Collect and show (false hides it and stops collecting). */
  active?: boolean;
  defaultOpen?: boolean;
  title?: string;
  /** A line at the foot of the panel (e.g. what is and isn't streamed). */
  note?: ReactNode;
  /** The comparison stream's bitrate. */
  kbps?: number;
  refreshMs?: number;
  /** inline (a strip in the flow, default) or overlay (a corner of the screen, on top of visuals). */
  mode?: 'inline' | 'overlay';
  corner?: 'top-left' | 'top-right' | 'bottom-left' | 'bottom-right';
  /** overlay only: fixed to the screen (default) or absolute inside the nearest positioned parent. */
  within?: 'screen' | 'parent';
  className?: string;
}

const calmNow = () => {
  if (typeof document === 'undefined') return false;
  const el = document.documentElement;
  return el.getAttribute('data-calm') === 'on' || el.getAttribute('data-performance') === 'on' || el.getAttribute('data-motion') === 'reduce'
    || (typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches);
};

export function AudioStatsReadout({ collector, active = true, defaultOpen = false, title = 'Under the hood', note, kbps = 160, refreshMs = 500, mode = 'inline', corner = 'bottom-right', within = 'screen', className }: AudioStatsReadoutProps) {
  const [open, setOpen] = useState(defaultOpen);
  const [level, setLevel] = useState<StatsLevel>('simple');
  const [snap, setSnap] = useState<AudioStatsSnapshot | null>(null);
  const root = useRef<HTMLDivElement>(null);
  const panelId = useId();

  useEffect(() => { setLevel(readStatsLevel()); }, []);

  useEffect(() => {
    if (!active) return;
    collector.start();
    let visible = true, id = 0;
    const io = typeof IntersectionObserver === 'function' && root.current ? new IntersectionObserver(([e]) => { visible = e.isIntersecting; }) : null;
    if (io && root.current) io.observe(root.current);
    const tick = () => {
      if (visible && !document.hidden) setSnap(collector.snapshot());
      id = window.setTimeout(tick, Math.max(500, refreshMs) * (calmNow() ? 2 : 1));
    };
    tick();
    const onVis = () => { if (document.hidden) collector.stop(); else collector.start(); };
    document.addEventListener('visibilitychange', onVis);
    return () => { clearTimeout(id); io?.disconnect(); document.removeEventListener('visibilitychange', onVis); collector.stop(); };
  }, [collector, active, refreshMs]);

  if (!active) return null;
  const overlay = mode === 'overlay';
  const simple = snap ? simpleRows(snap) : [];
  const lines = snap ? statusLines(snap) : [];
  const chips = lines.length ? (
    <ul className="audio-stats-status" aria-label="Status">
      {lines.map((l) => <li key={l.key} className={`audio-stats-chip is-${l.tone}`} title={l.hint}><span aria-hidden="true" />{l.text}</li>)}
    </ul>
  ) : null;
  const rows = snap ? (level === 'full' ? fullRows(snap, { kbps }) : simple) : [];
  const pick = (l: StatsLevel) => { setLevel(l); saveLevel(l); };

  return (
    <div ref={root} className={['audio-stats', open && 'is-open', overlay && `is-overlay at-${corner} in-${within}`, className].filter(Boolean).join(' ')}>
      {overlay ? chips : null}
      <button type="button" className="audio-stats-strip" aria-expanded={open} aria-controls={panelId} onClick={() => setOpen((o) => !o)}>
        <span className="audio-stats-title">{title}</span>
        <span className="audio-stats-line">
          {simple.length ? simple.map((r) => <span key={r.key}><b>{r.value}</b> {r.label.toLowerCase()}</span>) : 'reading…'}
        </span>
        <span className="audio-stats-chev" aria-hidden="true">{open ? '–' : '+'}</span>
      </button>
      {open ? (
        <div id={panelId} className="audio-stats-panel" role="region" aria-label={title}>
          <div className="audio-stats-head">
            <Segmented label="Detail" value={level} onChange={pick} options={[{ value: 'simple', label: 'Simple' }, { value: 'full', label: 'Full' }]} />
            <span className="audio-stats-src">measured in this browser</span>
          </div>
          {overlay ? null : chips}
          {level === 'full'
            ? GROUPS.map((g) => {
              const list = rows.filter((r) => r.group === g.id);
              return list.length ? (
                <section key={g.id} aria-label={g.title}>
                  <h4>{g.title}</h4>
                  <dl>{list.map((r) => <div key={r.key} className="audio-stats-row" title={r.hint}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl>
                </section>
              ) : null;
            })
            : <dl>{rows.map((r) => <div key={r.key} className="audio-stats-row" title={r.hint}><dt>{r.label}</dt><dd>{r.value}</dd></div>)}</dl>}
          {note ? <p className="audio-stats-note">{note}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
