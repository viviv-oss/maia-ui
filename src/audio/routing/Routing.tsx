// maia-ui component built here (not in Merope), in Merope's style: RoutingMatrix, SendKnobRow and ChannelStrip for a
// mixer's routing. Style source: the hairline cells, .outline-pill and --live light of merope src/styles/base.css
// @ snapshot/flow-engine (df1621e). Built on Knob, Fader and Meter; new 6 Dec 2026 for ozo's bus and routing core.
import { useRef, useState, type KeyboardEvent, type PointerEvent, type ReactNode } from 'react';
import { PillButton } from '../../components/Buttons';
import { Meter, levelDb, levelPosition } from '../../components/Extras';
import { Fader, Knob } from '../../components/Studio';

export interface MatrixLine { id: string; label: string; /** A heading the line is grouped under (Sources, Buses). */ group?: string }
/** What a cell holds: the main output, a send (level 0..1 for its arc, pre-fader or post), or a sidechain key. */
export interface MatrixCell { kind: 'out' | 'send' | 'key'; level?: number; pre?: boolean; on?: boolean }

export interface RoutingMatrixProps {
  label: string;
  rows: readonly MatrixLine[];
  cols: readonly MatrixLine[];
  cell: (row: string, col: string) => MatrixCell | null;
  /** true when the row may feed the column; else the reason it may not (shown as the cell's title). */
  allowed: (row: string, col: string) => true | string;
  /** Click, Enter or Space on a cell. */
  onToggle: (row: string, col: string) => void;
  /** Dragged a routed cell to another column in its row (move the out or the send). */
  onMove?: (row: string, from: string, to: string) => void;
  /** The cell in focus (a strip's sends follow it). */
  onFocusCell?: (row: string, col: string) => void;
  /** Column names: 'down' (turned on their side, for many columns; the default) or 'across' (level, for a few short
   *  names, as a plugin's own sends). */
  head?: 'down' | 'across';
  /** The cell's size in px (26 by default). */
  cellSize?: number;
  /** The row names' column width in px (by default 120 to 180). */
  labelWidth?: number;
}

const cellText = (c: MatrixCell | null, row: string, col: string): string => {
  if (!c) return `${row} to ${col}: not routed`;
  if (c.kind === 'out') return `${row} out to ${col}`;
  if (c.kind === 'key') return `${row} keys ${col}`;
  return `${row} sends to ${col}${c.pre ? ' pre-fader' : ''}${c.on === false ? ', off' : ''}${c.level !== undefined ? `, ${Math.round(c.level * 100)}%` : ''}`;
};

/** Sources down the side, destinations across the top. Arrow keys move between cells (one tab stop), Enter or Space
 *  toggles, a drag along a row moves a route. Cells that would loop or mismatch are disabled with their reason. */
export function RoutingMatrix({ label, rows, cols, cell, allowed, onToggle, onMove, onFocusCell, head = 'down', cellSize, labelWidth }: RoutingMatrixProps) {
  const [focus, setFocus] = useState<[number, number]>([0, 0]);
  const [drag, setDrag] = useState<{ row: string; from: string; over: string | null } | null>(null);
  const grid = useRef<HTMLDivElement | null>(null);
  const move = (r: number, c: number) => {
    const rr = Math.max(0, Math.min(rows.length - 1, r)), cc = Math.max(0, Math.min(cols.length - 1, c));
    setFocus([rr, cc]);
    grid.current?.querySelector<HTMLElement>(`[data-cell="${rr}:${cc}"]`)?.focus();
    if (rows[rr] && cols[cc]) onFocusCell?.(rows[rr]!.id, cols[cc]!.id);
  };
  const onKey = (e: KeyboardEvent, r: number, c: number) => {
    const k = e.key;
    const to: Record<string, [number, number]> = { ArrowUp: [r - 1, c], ArrowDown: [r + 1, c], ArrowLeft: [r, c - 1], ArrowRight: [r, c + 1], Home: [r, 0], End: [r, cols.length - 1] };
    if (to[k]) { e.preventDefault(); move(...to[k]!); }
  };
  const groups = (lines: readonly MatrixLine[]) => lines.some((l) => l.group);
  return (
    <div className="routing-matrix" role="grid" aria-label={label} ref={grid} data-head={head === 'across' ? 'across' : undefined}
      style={{
        ['--matrix-cols' as string]: cols.length,
        ...(cellSize ? { ['--cell' as string]: `${cellSize}px` } : {}),
        ...(labelWidth ? { ['--matrix-label' as string]: `${labelWidth}px` } : {}),
      }}
      onPointerUp={() => setDrag(null)} onPointerLeave={() => setDrag(null)}>
      <div className="routing-matrix-row routing-matrix-head" role="row">
        <span className="routing-matrix-corner" role="columnheader" aria-label="Source" />
        {cols.map((c, i) => (
          <span key={c.id} role="columnheader" className="routing-matrix-col" data-group-start={groups(cols) && c.group !== cols[i - 1]?.group ? '' : undefined} title={c.group ? `${c.group}: ${c.label}` : c.label}>
            <span>{c.label}</span>
          </span>
        ))}
      </div>
      {rows.map((r, ri) => (
        <div key={r.id} className="routing-matrix-row" role="row" data-group-start={groups(rows) && r.group !== rows[ri - 1]?.group ? r.group : undefined}>
          <span role="rowheader" className="routing-matrix-label" title={r.group ? `${r.group}: ${r.label}` : r.label}>{r.label}</span>
          {cols.map((c, ci) => {
            const v = cell(r.id, c.id);
            const ok = allowed(r.id, c.id);
            const blocked = ok !== true && !v;
            const target = drag && drag.row === r.id && drag.over === c.id && drag.from !== c.id;
            return (
              <span key={c.id} role="gridcell" className="routing-matrix-gridcell">
                <button type="button" className="routing-matrix-cell" data-cell={`${ri}:${ci}`} data-kind={v?.kind} data-pre={v?.pre ? '' : undefined}
                  data-off={v?.on === false ? '' : undefined} data-target={target ? '' : undefined}
                  tabIndex={focus[0] === ri && focus[1] === ci ? 0 : -1}
                  aria-pressed={!!v} aria-disabled={blocked || undefined} aria-label={cellText(v, r.label, c.label)}
                  title={blocked ? ok as string : cellText(v, r.label, c.label)}
                  style={v?.kind === 'send' ? { ['--send-level' as string]: (v.level ?? 0).toFixed(3) } : undefined}
                  onFocus={() => { setFocus([ri, ci]); onFocusCell?.(r.id, c.id); }}
                  onKeyDown={(e) => onKey(e, ri, ci)}
                  onClick={() => { if (!blocked) onToggle(r.id, c.id); }}
                  onPointerDown={(e: PointerEvent) => { if (v && onMove && e.button === 0) setDrag({ row: r.id, from: c.id, over: c.id }); }}
                  onPointerEnter={() => { if (drag && drag.row === r.id) setDrag({ ...drag, over: c.id }); }}
                  onPointerUp={(e) => {
                    if (drag && drag.row === r.id && drag.from !== c.id && ok === true) { e.preventDefault(); onMove?.(r.id, drag.from, c.id); }
                    setDrag(null);
                  }}>
                  <span className="routing-matrix-mark" aria-hidden="true" />
                </button>
              </span>
            );
          })}
        </div>
      ))}
    </div>
  );
}

export interface SendItem {
  id: string; label: string; value: number; pre: boolean; on?: boolean;
  /** false: this send has no pre-fader choice, so no Pre toggle under it (a feedback, a return). */
  canPre?: boolean;
}
export interface SendKnobRowProps {
  label: string;
  sends: readonly SendItem[];
  min: number; max: number; step?: number;
  format: (v: number) => string;
  onChange: (id: string, value: number) => void;
  onPre?: (id: string, pre: boolean) => void;
  defaultValue?: number;
  empty?: ReactNode;
}

/** A strip's sends: one knob each, with a Pre toggle under it (pressed = pre-fader). */
export function SendKnobRow({ label, sends, min, max, step, format, onChange, onPre, defaultValue, empty = 'No sends' }: SendKnobRowProps) {
  if (!sends.length) return <div className="send-row send-row-empty" role="group" aria-label={label}>{empty}</div>;
  return (
    <div className="send-row" role="group" aria-label={label}>
      {sends.map((s) => (
        <div key={s.id} className="send-row-item" data-off={s.on === false ? '' : undefined}>
          <Knob label={s.label} value={s.value} min={min} max={max} step={step} display={format(s.value)} defaultValue={defaultValue} effects={false} onChange={(v) => onChange(s.id, v)} />
          {onPre && s.canPre !== false ? <PillButton size="sm" pressed={s.pre} aria-label={`${s.label} pre-fader`} onClick={() => onPre(s.id, !s.pre)}>Pre</PillButton> : null}
        </div>
      ))}
    </div>
  );
}

export interface ChannelStripProps {
  name: string;
  /** A small glyph before the name (an instrument's mark). */
  icon?: ReactNode;
  /** A small tag over the name: Channel, Group, Aux, Master, or the source kind. */
  kind?: string;
  /** Linear RMS and peak 0..1 (null: no signal yet). */
  level: { rms: number; peak: number } | null;
  /** Reduce Motion: the meter is a still reading (rounded dB text), not a moving bar. */
  still?: boolean;
  fader: { value: number; min: number; max: number; step?: number; display: string; defaultValue?: number; onChange: (v: number) => void };
  pan?: { value: number; onChange: (v: number) => void };
  mute?: { on: boolean; onChange: (on: boolean) => void };
  solo?: { on: boolean; onChange: (on: boolean) => void };
  inserts?: ReactNode;
  sends?: ReactNode;
  output?: ReactNode;
  selected?: boolean;
  onSelect?: () => void;
  /** A warning under the name (a device that failed). */
  warning?: string;
}

const panText = (v: number) => (Math.abs(v) < 0.005 ? 'C' : `${v < 0 ? 'L' : 'R'}${Math.round(Math.abs(v) * 100)}`);

/** One mixer strip, top to bottom: name, inserts, sends, pan, meter beside the fader, mute and solo, output. */
export function ChannelStrip({ name, icon, kind, level, still = false, fader, pan, mute, solo, inserts, sends, output, selected, onSelect, warning }: ChannelStripProps) {
  const db = level ? levelDb(level.rms) : -60;
  const pk = level ? levelDb(level.peak) : -60;
  return (
    <section className="channel-strip" aria-label={`${name} strip`} data-selected={selected ? '' : undefined} onPointerDown={onSelect} onFocus={onSelect}>
      <header className="channel-strip-head">
        {kind ? <span className="channel-strip-kind">{kind}</span> : null}
        <span className="channel-strip-name" title={name}>
          {icon ? <span className="channel-strip-icon" aria-hidden="true">{icon}</span> : null}
          <span className="channel-strip-label">{name}</span>
        </span>
        {warning ? <span className="channel-strip-warn" role="status">{warning}</span> : null}
      </header>
      {inserts ? <div className="channel-strip-slot" data-slot="inserts">{inserts}</div> : null}
      {sends ? <div className="channel-strip-slot" data-slot="sends">{sends}</div> : null}
      {pan ? <Knob label="Pan" value={pan.value} min={-1} max={1} step={0.01} defaultValue={0} display={panText(pan.value)} effects={false} onChange={pan.onChange} /> : null}
      <div className="channel-strip-body">
        {still
          ? <span className="channel-strip-still" role="meter" aria-label={`${name} level`} aria-valuemin={-60} aria-valuemax={0} aria-valuenow={Math.round(db)}>{db <= -60 ? '−∞' : Math.round(db)}</span>
          : <Meter label={`${name} level`} orientation="vertical" value={levelPosition(db)} peak={levelPosition(pk)} />}
        <Fader label={`${name} volume`} value={fader.value} min={fader.min} max={fader.max} step={fader.step} display={fader.display} defaultValue={fader.defaultValue} onChange={fader.onChange} />
      </div>
      {mute || solo ? (
        <div className="channel-strip-buttons">
          {mute ? <PillButton size="sm" pressed={mute.on} aria-label={`Mute ${name}`} onClick={() => mute.onChange(!mute.on)}>M</PillButton> : null}
          {solo ? <PillButton size="sm" pressed={solo.on} aria-label={`Solo ${name}`} onClick={() => solo.onChange(!solo.on)}>S</PillButton> : null}
        </div>
      ) : null}
      {output ? <div className="channel-strip-slot" data-slot="output">{output}</div> : null}
    </section>
  );
}
