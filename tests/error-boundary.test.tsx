// ErrorBoundary is new in maia-ui (15 Dec 2026).
// The crash card: the plain half (stale chunks, the once-a-minute reload, the report text), then the boundary itself,
// driven through its lifecycle the way React calls it (no DOM here), and its markup.
import { afterEach, beforeEach, describe, expect, mock, spyOn, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import type { ErrorInfo } from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  CRASH_RELOAD_KEY, CRASH_RELOAD_WINDOW_MS, ErrorBoundary, type ErrorBoundaryProps, type ErrorBoundaryState,
  crashMessage, crashReload, describeCrash, isStaleChunkError, shouldCrashReload,
} from '../src/components/ErrorBoundary';

const css = readFileSync(`${import.meta.dir}/../src/styles/error-boundary.css`, 'utf8');
const STALE = new TypeError('Failed to fetch dynamically imported module: /assets/Settings-ab12.js');
const INFO = { componentStack: '\n    at Bomb\n    at Page' } as ErrorInfo;

const fakeStorage = (initial: Record<string, string> = {}) => {
  const map = new Map(Object.entries(initial));
  return { map, getItem: (k: string) => map.get(k) ?? null, setItem: (k: string, v: string) => { map.set(k, v); }, clear: () => map.clear() };
};

describe('isStaleChunkError', () => {
  test('matches how every browser words a missing lazy chunk', () => {
    expect(isStaleChunkError(new TypeError('Failed to fetch dynamically imported module: http://localhost:3000/assets/Settings-ab12.js'))).toBe(true);
    expect(isStaleChunkError(new Error('Importing a module script failed.'))).toBe(true);
    expect(isStaleChunkError(new TypeError('error loading dynamically imported module: /assets/x.js'))).toBe(true);
    expect(isStaleChunkError(Object.assign(new Error('Loading chunk 7 failed.'), { name: 'ChunkLoadError' }))).toBe(true);
    expect(isStaleChunkError(new Error('Unable to preload CSS for /assets/files-1f.css'))).toBe(true);
    expect(isStaleChunkError('Failed to fetch dynamically imported module')).toBe(true); // a thrown string
  });
  test('leaves ordinary crashes and odd values alone', () => {
    expect(isStaleChunkError(new Error("Cannot read properties of undefined (reading 'tasks')"))).toBe(false);
    expect(isStaleChunkError(new TypeError('Failed to fetch'))).toBe(false); // an API call, not a chunk
    expect(isStaleChunkError(null)).toBe(false);
    expect(isStaleChunkError(undefined)).toBe(false);
    expect(isStaleChunkError({})).toBe(false);
  });
});

describe('shouldCrashReload and crashReload', () => {
  test('allows the first reload and then one per window', () => {
    expect(shouldCrashReload(1_000_000, null)).toBe(true);
    expect(shouldCrashReload(1_000_000, Number.NaN)).toBe(true); // a garbled stored value counts as never
    expect(shouldCrashReload(1_000_000 + CRASH_RELOAD_WINDOW_MS - 1, 1_000_000)).toBe(false);
    expect(shouldCrashReload(1_000_000 + CRASH_RELOAD_WINDOW_MS, 1_000_000)).toBe(true);
    expect(shouldCrashReload(500_000, 1_000_000)).toBe(false); // the clock went backwards: do not risk a loop
  });
  test('reloads once, remembers the time, and refuses a second reload inside the window', () => {
    const storage = fakeStorage();
    let reloads = 0;
    const reload = () => { reloads++; };
    expect(crashReload({ now: 5_000_000, storage, reload })).toBe(true);
    expect(storage.map.get(CRASH_RELOAD_KEY)).toBe('5000000');
    expect(crashReload({ now: 5_000_000 + 10_000, storage, reload })).toBe(false);
    expect(reloads).toBe(1);
    expect(crashReload({ now: 5_000_000 + CRASH_RELOAD_WINDOW_MS, storage, reload })).toBe(true);
    expect(reloads).toBe(2);
  });
  test('never reloads when it cannot remember that it did (storage that throws would loop)', () => {
    let reloads = 0;
    const noWrite = { getItem: () => null, setItem: () => { throw new Error('QuotaExceededError'); } };
    expect(crashReload({ now: 1, storage: noWrite, reload: () => { reloads++; } })).toBe(false);
    expect(reloads).toBe(0);
    const noRead = { getItem: () => { throw new Error('SecurityError'); }, setItem: () => undefined };
    expect(crashReload({ now: 1, storage: noRead, reload: () => { reloads++; } })).toBe(true); // unreadable counts as never; the write works
    expect(reloads).toBe(1);
  });
});

describe('crashMessage and describeCrash', () => {
  test('cope with anything that can be thrown', () => {
    expect(crashMessage(new Error('boom'))).toBe('boom');
    expect(crashMessage('plain string')).toBe('plain string');
    expect(crashMessage(null)).toBe('Unknown error');
    const text = describeCrash({ error: new Error('boom'), componentStack: '\n    at Bomb\n    at Page', url: 'http://localhost:3000/files', at: Date.UTC(2026, 10, 15, 12, 30) });
    expect(text).toMatch(/^boom\n/);
    expect(text).toMatch(/Stack:\nError: boom/);
    expect(text).toMatch(/Component stack:\n {4}at Bomb/);
    expect(text).toMatch(/Page: http:\/\/localhost:3000\/files/);
    expect(text).toMatch(/Time: 2026-11-15T12:30:00\.000Z/);
    const bare = describeCrash({ error: 'oops', url: 'u', at: 0 });
    expect(bare.includes('Stack:')).toBe(false);
    expect(bare.includes('Component stack')).toBe(false);
  });
});

/** The boundary, with setState applied at once (as React would after the commit). */
function boundary(props: Partial<ErrorBoundaryProps> = {}) {
  const b = new ErrorBoundary({ children: <p>All good</p>, ...props });
  b.setState = ((next: Partial<ErrorBoundaryState> | ((s: ErrorBoundaryState) => Partial<ErrorBoundaryState>)) => {
    b.state = { ...b.state, ...(typeof next === 'function' ? next(b.state) : next) };
  }) as typeof b.setState;
  return b;
}
/** What React does when a child throws: derive the failed state, then componentDidCatch. */
function crash(b: ErrorBoundary, error: unknown, info: ErrorInfo = INFO) {
  b.setState(ErrorBoundary.getDerivedStateFromError(error) as ErrorBoundaryState);
  b.componentDidCatch(error, info);
}
const html = (b: ErrorBoundary) => renderToStaticMarkup(<>{b.render()}</>);

describe('ErrorBoundary', () => {
  let quiet: ReturnType<typeof spyOn>;
  let storage: ReturnType<typeof fakeStorage>;
  beforeEach(() => {
    quiet = spyOn(console, 'error').mockImplementation(() => {});
    storage = fakeStorage();
    Object.defineProperty(globalThis, 'sessionStorage', { configurable: true, value: storage });
  });
  afterEach(() => { quiet.mockRestore(); delete (globalThis as { sessionStorage?: unknown }).sessionStorage; });

  test('renders its children when nothing throws', () => {
    const h = renderToStaticMarkup(<ErrorBoundary><p>All good</p></ErrorBoundary>);
    expect(h).toBe('<p>All good</p>');
  });

  test('a crash shows an alert glass card with the message and two actions', () => {
    const b = boundary({ onError: () => {} });
    crash(b, new Error('boom'));
    const h = html(b);
    expect(h).toContain('role="alert"');
    expect(h).toContain('class="glass-card panel error-boundary-card"');
    expect(h).toContain('This page crashed');
    expect(h).toContain('boom');
    expect(h).toContain('>Reload page</button>');
    expect(h).toContain('Copy details</button>');
    expect(h).toContain('<span class="visually-hidden" role="status" aria-live="polite"></span>');
    expect(h).not.toContain('updated while this tab was open');
  });

  test('title and className reach the card', () => {
    const b = boundary({ onError: () => {}, title: 'The mixer stopped', className: 'mine' });
    crash(b, new Error('boom'));
    const h = html(b);
    expect(h).toContain('class="error-boundary mine"');
    expect(h).toContain('The mixer stopped');
  });

  test('onError receives the error and the component stack; without it the crash goes to console.error', () => {
    const onError = mock();
    crash(boundary({ onError }), new Error('boom'));
    expect(onError).toHaveBeenCalledTimes(1);
    expect((onError.mock.calls[0]![0] as Error).message).toBe('boom');
    expect((onError.mock.calls[0]![1] as ErrorInfo).componentStack).toBe(INFO.componentStack);
    quiet.mockClear();
    crash(boundary(), 'plain');
    expect(quiet.mock.calls.some((c: unknown[]) => String(c[0]).startsWith('ErrorBoundary caught: plain'))).toBe(true);
  });

  test('a changed resetKey clears the error and renders the children again', () => {
    const b = boundary({ resetKey: 'a', onError: () => {} });
    crash(b, new Error('boom'));
    b.componentDidUpdate({ ...b.props }); // same key: still crashed
    expect(html(b)).toContain('role="alert"');
    (b as { props: ErrorBoundaryProps }).props = { ...b.props, resetKey: 'b' };
    b.componentDidUpdate({ ...b.props, resetKey: 'a' });
    expect(b.state.failed).toBe(false);
    expect(html(b)).toBe('<p>All good</p>');
  });

  test('fallback replaces the card and its reset recovers', () => {
    const b = boundary({ onError: () => {}, fallback: (error, reset) => <button type="button" onClick={reset}>Retry after {(error as Error).message}</button> });
    crash(b, new Error('nope'));
    const h = html(b);
    expect(h).not.toContain('role="alert"');
    expect(h).toContain('Retry after nope');
    let reset: (() => void) | undefined;
    (b as { props: ErrorBoundaryProps }).props = { ...b.props, fallback: (_e, r) => { reset = r; return null; } };
    b.render();
    reset!();
    expect(html(b)).toBe('<p>All good</p>');
  });

  test('Reload page calls the reload function', () => {
    const reload = mock();
    const b = boundary({ onError: () => {}, reload });
    crash(b, new Error('boom'));
    b.doReload();
    expect(reload).toHaveBeenCalledTimes(1);
  });

  test('a stale chunk reloads by itself once and shows a loading status', () => {
    const reload = mock();
    const b = boundary({ onError: () => {}, reload });
    crash(b, STALE);
    expect(reload).toHaveBeenCalledTimes(1);
    const h = html(b);
    expect(h).toContain('role="status"');
    expect(h).toContain('Loading the new version');
    expect(storage.getItem(CRASH_RELOAD_KEY)).not.toBeNull();
  });

  test('a second stale chunk inside the window shows the card with a hint instead of looping', () => {
    storage.setItem(CRASH_RELOAD_KEY, String(Date.now()));
    const reload = mock();
    const b = boundary({ onError: () => {}, reload });
    crash(b, STALE);
    expect(reload).not.toHaveBeenCalled();
    const h = html(b);
    expect(h).toContain('role="alert"');
    expect(h).toContain('updated while this tab was open');
  });

  test('reloadOnStaleChunk={false} never reloads by itself', () => {
    const reload = mock();
    const b = boundary({ onError: () => {}, reload, reloadOnStaleChunk: false });
    crash(b, STALE);
    expect(reload).not.toHaveBeenCalled();
    expect(html(b)).toContain('role="alert"');
  });

  test('no session storage (a locked-down browser) means no automatic reload', () => {
    delete (globalThis as { sessionStorage?: unknown }).sessionStorage;
    const reload = mock();
    const b = boundary({ onError: () => {}, reload });
    crash(b, STALE);
    expect(reload).not.toHaveBeenCalled();
    expect(html(b)).toContain('role="alert"');
  });

  test('Copy details puts the full report on the clipboard and says so', async () => {
    const writeText = mock(async (_t: string) => {});
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const b = boundary({ onError: () => {} });
    crash(b, new Error('boom'));
    await b.copy();
    expect(writeText).toHaveBeenCalledTimes(1);
    const text = writeText.mock.calls[0]![0];
    expect(text).toMatch(/^boom\n/);
    expect(text).toContain('Component stack:');
    expect(text).toContain('Page: ');
    expect(html(b)).toContain('Copied</button>');
    expect(html(b)).toContain('aria-live="polite">Details copied</span>');
    b.componentWillUnmount();
  });

  test('a refused clipboard with no fallback leaves the button as it was', async () => {
    const writeText = mock(async () => { throw new Error('NotAllowedError'); });
    Object.defineProperty(navigator, 'clipboard', { configurable: true, value: { writeText } });
    const b = boundary({ onError: () => {} });
    crash(b, new Error('boom'));
    await b.copy();
    expect(writeText).toHaveBeenCalledTimes(1);
    expect(b.state.copied).toBe(false);
    expect(html(b)).toContain('Copy details</button>');
  });

  test('maia tokens only, a spectrum edge, and a reduced-motion path', () => {
    expect(css).not.toMatch(/var\(--(fg|bg|bad|border|accent-fg)\b/);
    expect(css).toContain('.error-boundary .error-boundary-card::before');
    expect(css).toContain('@media (prefers-reduced-motion: reduce) { .error-boundary .error-boundary-card { animation: none; } }');
    for (const q of ['html[data-motion="reduce"] .error-boundary', 'html[data-calm="on"] .error-boundary', 'html[data-performance="on"] .error-boundary', '@media (forced-colors: active)']) expect(css).toContain(q);
  });
});
