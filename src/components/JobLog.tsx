// New in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// New in maia-ui, 8 Dec 2026, replacing ozo's RunLog (src/ui/bits.tsx); shared by ozo and Starfield.
// JobLog: a running job's live output in an OutputLog. The app passes how to follow a job (its own event stream:
// `follow(id, onLine, onEnd)` returns a stop function) and, optionally, how to stop it; maia-ui knows no server.
// useJobLines is the same stream as state, for a page that draws the lines itself.
import { useEffect, useState } from 'react';
import { OutputLog, type OutputLogStatus } from './Extras';
import { TextButton } from './Buttons';

/** A job as the log needs it. */
export interface JobRef { id: string | number; title: string }

/** Follows a job: calls onLine for each line and onEnd once with its end status; returns a stop function. */
export type FollowJob = (id: JobRef['id'], onLine: (line: string) => void, onEnd: (status: string) => void) => () => void;

/** OutputLog's status for a job's status word ("running", "done", "failed", "stopped", "closed"...). Pure. */
export function jobLogStatus(status: string): OutputLogStatus {
  if (status === 'running') return 'running';
  if (status === 'done') return 'done';
  if (status === 'idle') return 'idle';
  return status === 'stopped' ? 'done' : 'failed';
}

/** A job's lines and status, following it while `job` is set (the last `max` lines kept). */
export function useJobLines(job: JobRef | null, follow: FollowJob, onEnd?: (status: string) => void, max = 400): { lines: string[]; status: string } {
  const [lines, setLines] = useState<string[]>([]);
  const [status, setStatus] = useState('running');
  useEffect(() => {
    if (!job) return;
    setLines([]);
    setStatus('running');
    return follow(job.id, (l) => setLines((x) => [...x.slice(-max), l]), (s) => { setStatus(s); onEnd?.(s); });
  }, [job?.id]);
  return { lines, status };
}

export interface JobLogProps {
  job: JobRef | null;
  follow: FollowJob;
  /** Called once when the job ends, with its status. */
  onEnd?: (status: string) => void;
  /** Shows a Stop button while the job runs. */
  onStop?: (job: JobRef) => void;
  max?: number;
  maxHeight?: number;
}

/** A job's live output, or nothing while there is no job. */
export function JobLog({ job, follow, onEnd, onStop, max = 400, maxHeight = 320 }: JobLogProps) {
  const { lines, status } = useJobLines(job, follow, onEnd, max);
  if (!job) return null;
  return (
    <OutputLog label={job.title} lines={lines} status={jobLogStatus(status)} statusText={status} max={max} maxHeight={maxHeight}
      empty="Waiting for output…"
      actions={status === 'running' && onStop ? <TextButton onClick={() => onStop(job)}>Stop</TextButton> : undefined} />
  );
}
