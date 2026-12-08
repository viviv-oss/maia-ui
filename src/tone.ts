// New in maia-ui, 8 Dec 2026, shared by ozo and Starfield (from Starfield's sites stateTone, records statusTone and
// timeline STATUS_TONE). toneFor: the Badge tone for a status word or line, the same everywhere. Pure.
//   error: fail, failed, failing, down, error, broken, blocked
//   warn:  waiting, missing, stalled, needs, todo, not added
//   info:  running, in progress, pending, being, partly
//   live:  pass, ok, on, up, live, gated, done, landed, working, complete, verified, set up, present, ready, recording
//   neutral: anything else, and "not checked" or "unknown" first of all.
import type { Tone } from './components/Forms';

const RULES: readonly [RegExp, Tone][] = [
  [/\b(not checked|unchecked|unknown)\b/, 'neutral'],
  [/\b(fail|failed|failing|down|error|errors|broken|blocked)\b/, 'error'],
  [/\b(waiting|missing|stalled|needs?|todo|to do|not added)\b/, 'warn'],
  [/\b(running|in progress|pending|being|partly|starting)\b/, 'info'],
  [/\b(pass|passed|ok|on|up|live|gated|done|landed|working|complete|verified|set up|present|ready|recording)\b/, 'live'],
];

export function toneFor(state: string | null | undefined): Tone {
  const s = (state ?? '').toLowerCase();
  for (const [re, tone] of RULES) if (re.test(s)) return tone;
  return 'neutral';
}
