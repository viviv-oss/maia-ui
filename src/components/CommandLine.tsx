// New in maia-ui (not in Merope), in the style of merope @ snapshot/flow-engine (df1621e).
// CommandLine: one line of a shell. A prompt, a monospace input, Enter runs the line, the up and down arrows walk the
// history, Escape clears. For consoles that drive something (folof's shader shell, a test console). Dark only.
import { useRef, useState, type KeyboardEvent } from 'react';

export interface CommandLineProps {
  /** Read by screen readers (the prompt is decoration). */
  label: string;
  onRun: (line: string) => void;
  /** Shown before the input, e.g. "ozo@folof:~$". */
  prompt?: string;
  placeholder?: string;
  /** Lines run before, newest last (the caller keeps them, so other surfaces can add to it). */
  history?: readonly string[];
  disabled?: boolean;
}

/** Where the history cursor goes on an arrow key: -1 is the fresh line; 0 is the newest entry. Pure, for tests. */
export function historyStep(index: number, key: 'up' | 'down', length: number): number {
  if (length === 0) return -1;
  if (key === 'up') return Math.min(length - 1, index + 1);
  return Math.max(-1, index - 1);
}

export function CommandLine({ label, onRun, prompt = '$', placeholder, history = [], disabled }: CommandLineProps) {
  const [value, setValue] = useState('');
  const [at, setAt] = useState(-1);
  const draft = useRef('');
  const onKey = (e: KeyboardEvent<HTMLInputElement>) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      const line = value.trim();
      if (line) onRun(line);
      setValue(''); setAt(-1); draft.current = '';
    } else if (e.key === 'ArrowUp' || e.key === 'ArrowDown') {
      e.preventDefault();
      if (at === -1) draft.current = value;
      const next = historyStep(at, e.key === 'ArrowUp' ? 'up' : 'down', history.length);
      setAt(next);
      setValue(next === -1 ? draft.current : history[history.length - 1 - next] ?? '');
    } else if (e.key === 'Escape') { setValue(''); setAt(-1); }
    e.stopPropagation(); // page shortcuts (H, space) never fire while typing here
  };
  return (
    <label className="command-line" data-disabled={disabled ? '' : undefined}>
      <span className="command-line-prompt" aria-hidden="true">{prompt}</span>
      <input
        type="text" aria-label={label} value={value} placeholder={placeholder} disabled={disabled}
        spellCheck={false} autoComplete="off" autoCapitalize="off" autoCorrect="off"
        onChange={(e) => { setValue(e.target.value); setAt(-1); }} onKeyDown={onKey}
      />
    </label>
  );
}
