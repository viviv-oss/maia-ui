// New in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// New in maia-ui, 8 Dec 2026, from ozo (src/ui/bits.tsx ConfirmHost, src/api.ts toast), shared by ozo and Starfield.
// Ask and tell from anywhere, without passing state down:
// - `await confirm({ title, body, ok, danger })` answers true or false; `await promptText({ title, input })` answers the
//   text or null. One <ConfirmHost /> in the app draws them (on ConfirmDialog, a Combobox for the text). With no host
//   mounted they fall back to the browser's own confirm and prompt.
// - `toast(text, tone)` shows a short notice; one <ToastHost /> draws them (on ToastStack, the last four kept).
//   `onToast(f)` hears every toast (an app's sound or haptic on errors); it returns the unsubscribe.
import { useEffect, useRef, useState, useSyncExternalStore, type ReactNode } from 'react';
import { Combobox, ConfirmDialog, ToastStack, type ToastItem, type ToastStackProps } from './Overlays';
import type { Tone } from './Forms';

/* confirm / promptText ----------------------------------------------------- */

export interface ConfirmAsk {
  title: string;
  body?: ReactNode;
  /** The yes button's words. Default "OK". */
  ok?: string;
  /** Marks the yes as destructive. */
  danger?: boolean;
}
export interface PromptAsk extends ConfirmAsk {
  input: { placeholder?: string; value?: string; /** Suggestions to pick from; any text is still allowed. */ list?: string[] };
}
type Ask = ConfirmAsk & { input?: PromptAsk['input']; resolve: (yes: boolean, text?: string) => void };

let host: ((a: Ask) => void) | null = null;

/** Asks a yes-or-no question. Resolves true for yes. */
export const confirm = (a: ConfirmAsk): Promise<boolean> =>
  new Promise((resolve) => (host ? host({ ...a, resolve }) : resolve(typeof window !== 'undefined' && window.confirm(a.title))));

/** Asks for one line of text (a tag, a name). Resolves to the trimmed text, or null when cancelled or empty. */
export const promptText = (a: PromptAsk): Promise<string | null> =>
  new Promise((resolve) => {
    if (host) host({ ...a, resolve: (yes, t) => resolve(yes && t?.trim() ? t.trim() : null) });
    else resolve(typeof window !== 'undefined' ? window.prompt(a.title, a.input.value ?? '')?.trim() || null : null);
  });

/** Draws confirm() and promptText(). Mount one, near the app's root. */
export function ConfirmHost() {
  const [a, setA] = useState<Ask | null>(null);
  useEffect(() => { host = setA; return () => { if (host === setA) host = null; }; }, []);
  const [text, setText] = useState('');
  const latest = useRef(''); // Return in the field confirms in the same event that sets the text
  const put = (t: string) => { latest.current = t; setText(t); };
  useEffect(() => { put(a?.input?.value ?? ''); }, [a]);
  const done = (yes: boolean) => { if (!a) return; a.resolve(yes, latest.current); setA(null); };
  const options = (a?.input?.list ?? []).slice(0, 400).map((t) => ({ value: t, label: t }));
  return (
    <ConfirmDialog open={!!a} title={a?.title ?? ''} body={a?.body} confirmLabel={a?.ok ?? 'OK'} danger={a?.danger}
      onConfirm={() => done(true)} onCancel={() => done(false)}>
      {a?.input ? <Combobox label={a.title} hideLabel freeText autoFocus value={text} onChange={put}
        options={options} placeholder={a.input.placeholder} emptyText="Type a new one" /> : null}
    </ConfirmDialog>
  );
}

/* toast -------------------------------------------------------------------- */

/** 'ok' is a plain notice (the neutral tone). */
export type ToastTone = 'ok' | Tone;
export interface ToastNote { id: number; text: ReactNode; tone: ToastTone }

let notes: ToastNote[] = [];
let nextId = 0;
const shown = new Set<() => void>();
const heard = new Set<(t: ToastNote) => void>();
const changed = () => shown.forEach((f) => f());

/** Shows a short notice in the ToastHost. Returns its id. */
export function toast(text: ReactNode, tone: ToastTone = 'ok'): number {
  const t: ToastNote = { id: ++nextId, text, tone };
  notes = [...notes.slice(-3), t];
  changed();
  heard.forEach((f) => f(t));
  return t.id;
}
/** Takes a toast down early. */
export function dismissToast(id: number): void {
  notes = notes.filter((t) => t.id !== id);
  changed();
}
/** Hears every toast as it is shown. Returns the unsubscribe. */
export function onToast(f: (t: ToastNote) => void): () => void {
  heard.add(f);
  return () => { heard.delete(f); };
}
/** The toasts showing now (for tests). */
export const toastsNow = (): readonly ToastNote[] => notes;

/** The ToastStack tone for a toast tone. Pure. */
export const toastTone = (t: ToastTone): Tone => (t === 'ok' ? 'neutral' : t);

/** Draws toast(). Mount one, near the app's root. */
export function ToastHost({ duration = 5000, placement }: Pick<ToastStackProps, 'duration' | 'placement'>) {
  const list = useSyncExternalStore((f) => { shown.add(f); return () => { shown.delete(f); }; }, () => notes, () => notes);
  const items: ToastItem[] = list.map((t) => ({ id: t.id, text: t.text, tone: toastTone(t.tone) }));
  return <ToastStack toasts={items} duration={duration} placement={placement} onDismiss={(id) => dismissToast(Number(id))} />;
}
