// New in maia-ui (not in merope @ snapshot/flow-engine), 15 Dec 2026, for long pages on a phone. ScrubIndex: a slim column of short marks down the edge of
// the screen, like the A to Z rail in a contacts list. Press a mark to jump to its section; drag a finger (or the
// pointer) along the column to scrub through them. Keys: it is one tab stop, and the arrows, Home and End move between
// marks, Enter or Space jumps. Marks can be anything short (letters, commit hashes, section numbers); the full label
// is the accessible name and shows beside the mark under the finger. Brand-neutral: colours from the tokens. No
// motion except a tiny lift on the active mark, which is off under Reduce Motion.
import { useRef, useState, type KeyboardEvent, type PointerEvent } from 'react';
import { captureDrag } from '../lib/dragLock';

export interface ScrubItem {
  id: string;
  /** Up to about five characters: "a1f0", "B", "03". */
  mark: string;
  /** The section's name: the accessible name, and the bubble while scrubbing. */
  label: string;
}

export interface ScrubIndexProps {
  items: ScrubItem[];
  /** Names the whole rail (default "Jump to a section"). */
  label?: string;
  /** The section in view, if the page tracks it; drawn as current. */
  current?: string;
  /** Jump to this section (the page scrolls; ScrubIndex never touches the scroll itself). */
  onJump: (id: string) => void;
  /** Which edge it sits on (default right). */
  side?: 'left' | 'right';
  className?: string;
}

/** Which item a point along the rail lands on: y from the rail's top, clamped to the ends. */
export function scrubPick(y: number, height: number, count: number): number {
  if (count <= 0 || !(height > 0)) return 0;
  return Math.max(0, Math.min(count - 1, Math.floor((y / height) * count)));
}

/** The next item for a key, or null for a key the rail does not use. */
export function scrubKey(i: number, key: string, count: number): number | null {
  if (key === 'ArrowDown' || key === 'ArrowRight') return Math.min(count - 1, i + 1);
  if (key === 'ArrowUp' || key === 'ArrowLeft') return Math.max(0, i - 1);
  if (key === 'Home') return 0;
  if (key === 'End') return count - 1;
  return null;
}

export function ScrubIndex({ items, label = 'Jump to a section', current, onJump, side = 'right', className }: ScrubIndexProps) {
  const list = useRef<HTMLOListElement>(null);
  const [focus, setFocus] = useState(() => Math.max(0, items.findIndex((x) => x.id === current)));
  const [held, setHeld] = useState<number | null>(null);
  const last = useRef(-1);
  const at = (e: PointerEvent) => { const r = list.current!.getBoundingClientRect(); return scrubPick(e.clientY - r.top, r.height, items.length); };
  const jump = (i: number) => { if (i === last.current) return; last.current = i; setFocus(i); onJump(items[i].id); };
  const down = (e: PointerEvent<HTMLOListElement>) => {
    e.preventDefault(); captureDrag(e, { target: list.current }); last.current = -1;
    const i = at(e); setHeld(i); jump(i);
  };
  const move = (e: PointerEvent<HTMLOListElement>) => { if (held === null) return; const i = at(e); setHeld(i); jump(i); };
  const up = () => { setHeld(null); last.current = -1; };
  const key = (e: KeyboardEvent<HTMLOListElement>) => {
    if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); last.current = -1; jump(focus); return; }
    const n = scrubKey(focus, e.key, items.length);
    if (n === null) return;
    e.preventDefault(); setFocus(n);
  };
  const cur = items.findIndex((x) => x.id === current);
  return (
    <nav className={className ? `scrub-index ${className}` : 'scrub-index'} data-side={side} aria-label={label}>
      <ol ref={list} role="listbox" aria-label={label} tabIndex={0} aria-activedescendant={items[focus] ? `scrub-${items[focus].id}` : undefined}
        onPointerDown={down} onPointerMove={move} onPointerUp={up} onPointerCancel={up} onKeyDown={key}>
        {items.map((x, i) => (
          <li key={x.id} id={`scrub-${x.id}`} role="option" aria-selected={i === cur} aria-label={x.label}
            data-focus={i === focus || undefined} data-held={i === held || undefined} data-current={i === cur || undefined}>
            <span className="scrub-mark" aria-hidden="true">{x.mark}</span>
            {i === held ? <span className="scrub-bubble" aria-hidden="true">{x.label}</span> : null}
          </li>
        ))}
      </ol>
    </nav>
  );
}
