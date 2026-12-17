// maia-ui PickerButton, new in maia-ui (not in merope), in the style of merope's Select @ snapshot/flow-engine (df1621e).
// Added 17 Dec 2026 for ozo fm's station picker: a Select-shaped trigger, the value and a drawn chevron,
// that opens a panel of its own (a grid, a search, anything) instead of a list. Escape or a press outside closes it
// and puts focus back on the button.
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { ChevronDownIcon } from '../../components/Icons';
import { PanelPortal, type PanelPrefer } from '../../components/PanelPortal';

export interface PickerButtonProps {
  /** What is picked now: the button's visible text (ends in an ellipsis when long). */
  value: string;
  /** The button's accessible name, e.g. "Station: Deep and dubby. Open the station grid." */
  label: string;
  /** The panel's accessible name, e.g. "Pick a station". */
  panelLabel: string;
  /** The panel; a function gets `close` (call it after a pick). */
  children: ReactNode | ((close: () => void) => ReactNode);
  /** Open from outside (controlled); leave both out to let the button keep its own state. */
  open?: boolean;
  onOpenChange?: (open: boolean) => void;
  /** Panel width in px and where it prefers to open. */
  width?: number;
  prefer?: PanelPrefer;
  className?: string;
  panelClassName?: string;
}

export function PickerButton({ value, label, panelLabel, children, open: openProp, onOpenChange, width = 360, prefer = 'below', className, panelClassName }: PickerButtonProps) {
  const [own, setOwn] = useState(false);
  const open = openProp ?? own;
  const set = (o: boolean) => { if (openProp === undefined) setOwn(o); onOpenChange?.(o); };
  const btn = useRef<HTMLButtonElement>(null), panel = useRef<HTMLDivElement>(null);
  const setRef = useRef(set);
  setRef.current = set;
  useEffect(() => {
    if (!open) return;
    const down = (e: PointerEvent) => {
      const t = e.target as Node;
      if (btn.current?.contains(t) || panel.current?.contains(t)) return;
      setRef.current(false);
    };
    const key = (e: KeyboardEvent) => { if (e.key === 'Escape') { e.stopPropagation(); setRef.current(false); btn.current?.focus(); } };
    addEventListener('pointerdown', down, true);
    addEventListener('keydown', key, true);
    return () => { removeEventListener('pointerdown', down, true); removeEventListener('keydown', key, true); };
  }, [open]);
  const close = () => { set(false); btn.current?.focus(); };
  return (
    <span className="picker-button">
      <button ref={btn} type="button" className={['picker-button-trigger', className].filter(Boolean).join(' ')} aria-haspopup="dialog" aria-expanded={open}
        aria-label={label} onClick={() => set(!open)}>
        <span className="picker-button-value">{value}</span>
        <ChevronDownIcon size={14} className="picker-button-chev" />
      </button>
      <PanelPortal open={open} anchor={btn} panelRef={panel} label={panelLabel} className={panelClassName} width={width} prefer={prefer}>
        {typeof children === 'function' ? children(close) : children}
      </PanelPortal>
    </span>
  );
}
