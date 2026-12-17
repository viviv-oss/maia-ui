// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e). 
// maia-ui ChainSlot (17 Dec 2026, for ozo's deked, the Viviv FX Rack; design pass ozo-rack-page, variant A Rail). New in
// maia-ui. One effect in a chain, as a row: its place, its name and what it is, an On switch, its latency and CPU, a
// slot for its own controls (and something beside them), and buttons to move it, open its own page and take it out.
// Rows stack top to bottom in signal order; a thin arrow between two rows shows the flow.
import type { CSSProperties, ReactNode } from 'react';
import { ChevronDownIcon, ChevronUpIcon, CloseIcon, ExpandIcon, RestoreIcon } from '../../components/Icons';

/** A latency as a chip says it: "0" for none, else samples and milliseconds ("4096 smp · 85 ms"). */
export function chainLatencyText(samples: number, sampleRate = 48000): string {
  const n = Math.max(0, Math.round(Number.isFinite(samples) ? samples : 0));
  if (n === 0) return '0';
  const ms = (n / (sampleRate > 0 ? sampleRate : 48000)) * 1000;
  return `${n} smp · ${ms < 10 ? ms.toFixed(1) : Math.round(ms)} ms`;
}

/** A chain's latency: every slot's, On or not (an Off slot still delays by its own, so the timing never shifts). */
export function chainLatency(slots: readonly { latency: number }[]): number {
  return slots.reduce((sum, s) => sum + Math.max(0, Math.round(Number.isFinite(s.latency) ? s.latency : 0)), 0);
}

export interface ChainSlotProps {
  /** Its place in the chain, from 1. */
  index: number;
  /** The effect's name ("lowol") and what it is ("Bass Clipper"). */
  name: string;
  subtitle?: string;
  on: boolean;
  onToggle?: (on: boolean) => void;
  /** Samples of delay this slot adds, and the rate to say it in ms. */
  latency?: number;
  sampleRate?: number;
  /** CPU as shown ("2.8 %"), or omitted. */
  cpu?: string;
  /** Its own page is open below the row. */
  open?: boolean;
  onOpen?: (open: boolean) => void;
  onMoveUp?: () => void;
  onMoveDown?: () => void;
  onRemove?: () => void;
  /** The effect isn't in this build: the slot passes audio through and says what it needs ("Needs lowol 0.4"). */
  missing?: string;
  /** In the head row, before the chips (a mode switch). */
  extra?: ReactNode;
  /** Beside the controls, filling the rest of the row (a small view of the effect). */
  aside?: ReactNode;
  /** Under the row while open (the effect's own page). */
  page?: ReactNode;
  /** Its controls. */
  children?: ReactNode;
  selected?: boolean;
  onSelect?: () => void;
  className?: string;
  style?: CSSProperties;
}

/** One effect in a chain, as a row. */
export function ChainSlot(p: ChainSlotProps) {
  const label = `${p.index}: ${p.name}`;
  return (
    <article className={`chain-slot${p.className ? ` ${p.className}` : ''}`} aria-label={`${label}${p.subtitle ? `, ${p.subtitle}` : ''}`}
      data-off={p.on ? undefined : ''} data-open={p.open ? '' : undefined} data-missing={p.missing ? '' : undefined}
      data-selected={p.selected ? '' : undefined} style={p.style} onPointerDownCapture={p.onSelect}>
      <div className="chain-slot-head">
        <button type="button" className="chain-slot-power" role="switch" aria-checked={p.on} aria-label={`${p.name} On`}
          disabled={!p.onToggle} onClick={() => p.onToggle?.(!p.on)} />
        <span className="chain-slot-index">{p.index}</span>
        <b className="chain-slot-name">{p.name}</b>
        {p.subtitle ? <span className="chain-slot-sub">{p.subtitle}</span> : null}
        <span className="chain-slot-gap" />
        {p.extra}
        {p.missing ? <span className="chain-slot-chip" data-warn="">{p.missing}</span> : null}
        {p.latency !== undefined ? <span className="chain-slot-chip" title="Latency this slot adds">{chainLatencyText(p.latency, p.sampleRate)}</span> : null}
        {p.cpu !== undefined ? <span className="chain-slot-chip" title="CPU">CPU {p.cpu}</span> : null}
        <span className="chain-slot-tools">
          {p.onMoveUp ? <button type="button" className="chain-slot-tool" aria-label={`Move ${p.name} up`} onClick={p.onMoveUp}><ChevronUpIcon /></button> : null}
          {p.onMoveDown ? <button type="button" className="chain-slot-tool" aria-label={`Move ${p.name} down`} onClick={p.onMoveDown}><ChevronDownIcon /></button> : null}
          {p.onOpen ? <button type="button" className="chain-slot-tool" aria-pressed={!!p.open} aria-label={p.open ? `Close ${p.name}'s page` : `Open ${p.name}'s page`}
            onClick={() => p.onOpen?.(!p.open)}>{p.open ? <RestoreIcon /> : <ExpandIcon />}</button> : null}
          {p.onRemove ? <button type="button" className="chain-slot-tool" aria-label={`Remove ${p.name}`} onClick={p.onRemove}><CloseIcon /></button> : null}
        </span>
      </div>
      {p.children || p.aside ? (
        <div className="chain-slot-body">
          {p.children ? <div className="chain-slot-controls">{p.children}</div> : null}
          {p.aside ? <div className="chain-slot-aside">{p.aside}</div> : null}
        </div>
      ) : null}
      {p.open && p.page ? <div className="chain-slot-page">{p.page}</div> : null}
    </article>
  );
}
