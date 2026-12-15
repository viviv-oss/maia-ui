// ErrorBoundary is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// ErrorBoundary is new in maia-ui (15 Dec 2026).
// A crash card instead of a blank page. A part of the page that throws while it renders, or a lazy chunk whose file is
// gone (a tab left open across a deploy), would otherwise blank the whole app. This catches it and shows a maia glass
// card with the message, Reload page and Copy details. A stale chunk reloads the page by itself, at most once a minute,
// so a genuinely broken deploy cannot loop. React only catches render errors through a class component (there is no
// hook for it); the logic worth testing is in the plain functions below.
//
//   <ErrorBoundary resetKey={route}><Suspense fallback={...}><Page /></Suspense></ErrorBoundary>
import { Component, type ErrorInfo, type ReactNode } from 'react';
import { PillButton, PrimaryButton } from './Buttons';
import { GlassCard } from './Glass';
import { CheckIcon, CopyIcon } from './Icons';

/* The plain half: no React and no DOM (storage and reload are passed in) ----------------------------------- */

/**
 * What the browser says when a lazily loaded chunk is gone: after a rebuild or deploy the old hashed file name no
 * longer exists, so a tab that was left open fails the next time it opens a page that was not loaded yet. Browsers word
 * it differently; Vite adds the CSS one.
 */
const STALE_CHUNK = [
  /Failed to fetch dynamically imported module/i, // Chrome, Edge
  /Importing a module script failed/i, // Safari
  /error loading dynamically imported module/i, // Firefox
  /ChunkLoadError/i, // webpack-style loaders
  /Unable to preload CSS/i, // Vite
];

/** True when the crash is a lazy chunk that no longer exists (reloading loads the new version). */
export function isStaleChunkError(error: unknown): boolean {
  const e = error as { name?: unknown; message?: unknown } | null | undefined;
  const name = typeof e?.name === 'string' ? e.name : '';
  const message = typeof e?.message === 'string' ? e.message : String(error ?? '');
  return STALE_CHUNK.some((re) => re.test(`${name} ${message}`));
}

/** Where the time of the last automatic reload lives (sessionStorage: per tab, gone when the tab closes). */
export const CRASH_RELOAD_KEY = 'maia:crash-reload';
/** At most one automatic reload per this long, so a deploy that is genuinely broken cannot reload the page in a loop. */
export const CRASH_RELOAD_WINDOW_MS = 60_000;

/** May the page reload by itself now? Yes the first time, then once per window; a clock that went backwards says no. */
export function shouldCrashReload(now: number, lastReloadAt: number | null): boolean {
  if (lastReloadAt === null || !Number.isFinite(lastReloadAt)) return true;
  return now - lastReloadAt >= CRASH_RELOAD_WINDOW_MS;
}

export interface CrashReloadDeps { now: number; storage: Pick<Storage, 'getItem' | 'setItem'>; reload: () => void }

/**
 * Reload the page once if the last automatic reload was long enough ago. Returns true when it reloaded (the page is
 * going away), false when it must not. If the time cannot be remembered (storage refuses writes) it does not reload at
 * all: without a memory the same error would loop.
 */
export function crashReload({ now, storage, reload }: CrashReloadDeps): boolean {
  let last: number | null = null;
  try { const raw = storage.getItem(CRASH_RELOAD_KEY); last = raw === null ? null : Number(raw); } catch { /* unreadable: treat as never reloaded */ }
  if (!shouldCrashReload(now, last)) return false;
  try { storage.setItem(CRASH_RELOAD_KEY, String(now)); } catch { return false; }
  reload();
  return true;
}

/** The message to show for anything that can be thrown. */
export const crashMessage = (error: unknown): string => (error instanceof Error && error.message ? error.message : String(error ?? 'Unknown error'));

export interface CrashInfo { error: unknown; componentStack?: string | null; url: string; at: number }

/** Everything worth pasting into a bug report: message, stack, the component stack React gives, where and when. */
export function describeCrash({ error, componentStack, url, at }: CrashInfo): string {
  const stack = error instanceof Error && error.stack ? error.stack : '';
  return [
    crashMessage(error),
    stack && `\nStack:\n${stack}`,
    componentStack && `\nComponent stack:${componentStack}`,
    `\nPage: ${url}`,
    `Time: ${new Date(at).toISOString()}`,
  ].filter(Boolean).join('\n');
}

/** Copy to the clipboard, with the old textarea route when the async API is missing (an insecure context) or refused. */
export async function copyCrashText(text: string): Promise<boolean> {
  try { await navigator.clipboard.writeText(text); return true; } catch { /* fall back */ }
  try {
    const ta = document.createElement('textarea');
    ta.value = text; ta.style.position = 'fixed'; ta.style.opacity = '0';
    document.body.appendChild(ta); ta.select();
    const ok = typeof document.execCommand === 'function' && document.execCommand('copy');
    ta.remove();
    return ok;
  } catch { return false; }
}

/** sessionStorage can throw just by being read (a locked-down browser): no storage means no automatic reload, the safe side. */
const tabStorage = (): Storage | null => { try { return typeof sessionStorage === 'undefined' ? null : sessionStorage; } catch { return null; } };
const here = () => { try { return location.href; } catch { return ''; } };

/* The boundary ------------------------------------------------------------------------------------------------ */

export interface ErrorBoundaryProps {
  children: ReactNode;
  /** When it changes the error is cleared, so navigating elsewhere recovers without a reload. */
  resetKey?: unknown;
  /** Replaces the default card. `reset` clears the error and renders the children again. */
  fallback?: (error: unknown, reset: () => void) => ReactNode;
  /** Report the crash (to your logger). Without it the crash goes to console.error. */
  onError?: (error: unknown, info: ErrorInfo) => void;
  /** Reload the page by itself when a lazy chunk is gone, at most once a minute. Default true. */
  reloadOnStaleChunk?: boolean;
  /** How to reload. Default `location.reload()`. */
  reload?: () => void;
  /** The card's heading. Default "This page crashed". */
  title?: string;
  className?: string;
}

export interface ErrorBoundaryState { failed: boolean; error: unknown; componentStack: string; reloading: boolean; copied: boolean }

const CLEAR: ErrorBoundaryState = { failed: false, error: null, componentStack: '', reloading: false, copied: false };

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  state: ErrorBoundaryState = CLEAR;
  private copiedTimer: ReturnType<typeof setTimeout> | undefined;

  static getDerivedStateFromError(error: unknown): Partial<ErrorBoundaryState> { return { failed: true, error }; }

  doReload = () => (this.props.reload ?? (() => location.reload()))();

  componentDidCatch(error: unknown, info: ErrorInfo) {
    if (this.props.onError) this.props.onError(error, info);
    else console.error(`ErrorBoundary caught: ${crashMessage(error)}${info.componentStack ?? ''}`);
    const storage = tabStorage();
    if (this.props.reloadOnStaleChunk !== false && storage && isStaleChunkError(error) && crashReload({ now: Date.now(), storage, reload: this.doReload })) {
      this.setState({ reloading: true });
      return;
    }
    this.setState({ componentStack: info.componentStack ?? '' });
  }

  componentDidUpdate(prev: ErrorBoundaryProps) { if (this.state.failed && prev.resetKey !== this.props.resetKey) this.reset(); }
  componentWillUnmount() { clearTimeout(this.copiedTimer); }

  reset = () => this.setState(CLEAR);

  copy = async () => {
    const text = describeCrash({ error: this.state.error, componentStack: this.state.componentStack, url: here(), at: Date.now() });
    if (!(await copyCrashText(text))) return;
    this.setState({ copied: true });
    clearTimeout(this.copiedTimer);
    this.copiedTimer = setTimeout(() => this.setState({ copied: false }), 1600);
  };

  render() {
    const { failed, error, reloading, copied } = this.state;
    if (!failed) return this.props.children;
    const cls = ['error-boundary', this.props.className].filter(Boolean).join(' ');
    if (reloading) {
      return (
        <div className={cls} role="status" data-state="reloading">
          <GlassCard variant="panel" className="error-boundary-card"><b className="error-boundary-title">Loading the new version…</b></GlassCard>
        </div>
      );
    }
    if (this.props.fallback) return this.props.fallback(error, this.reset);
    const stale = isStaleChunkError(error);
    return (
      <div className={cls} role="alert" data-state="crashed">
        <GlassCard variant="panel" className="error-boundary-card">
          <b className="error-boundary-title">{this.props.title ?? 'This page crashed'}</b>
          <p className="error-boundary-msg">{crashMessage(error)}</p>
          {stale && <small className="error-boundary-hint">The app was probably updated while this tab was open. Reloading loads the new version.</small>}
          <div className="error-boundary-actions">
            <PrimaryButton size="sm" onClick={this.doReload}>Reload page</PrimaryButton>
            <PillButton size="sm" onClick={() => void this.copy()}>
              {copied ? <CheckIcon size={13} /> : <CopyIcon size={13} />}
              {copied ? 'Copied' : 'Copy details'}
            </PillButton>
          </div>
          {/* a live region on a button is read unreliably: the confirmation is spoken from its own status */}
          <span className="visually-hidden" role="status" aria-live="polite">{copied ? 'Details copied' : ''}</span>
        </GlassCard>
      </div>
    );
  }
}
