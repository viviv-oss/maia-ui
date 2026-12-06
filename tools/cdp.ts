// A tiny Chrome DevTools Protocol driver for maia-ui's browser checks: launches Chrome, Brave or Chromium headless with
// a throwaway profile (never a window, never focus, never anyone's open browser), opens one page, evaluates scripts and
// takes screenshots. Bun and the standard library only.
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const BROWSERS = [
  process.env.CHROME_PATH,
  '/Applications/Brave Browser.app/Contents/MacOS/Brave Browser',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/Applications/Chromium.app/Contents/MacOS/Chromium',
  '/usr/bin/chromium', '/usr/bin/chromium-browser', '/usr/bin/google-chrome',
].filter((b): b is string => Boolean(b));
export const findBrowser = (prefer?: string) => [prefer, ...BROWSERS].find((b): b is string => !!b && existsSync(b));

export interface Headless {
  goto(url: string): Promise<void>;
  eval<T = unknown>(expression: string): Promise<T>;
  viewport(w: number, h: number, scale?: number): Promise<void>;
  shot(clip?: { x: number; y: number; width: number; height: number }): Promise<Buffer>;
  close(): Promise<void>;
}

export async function launch(binary: string): Promise<Headless> {
  const profile = mkdtempSync(join(tmpdir(), 'maia-cdp-'));
  const proc = Bun.spawn([binary, '--headless=new', `--user-data-dir=${profile}`, '--remote-debugging-port=0', '--no-first-run',
    '--no-default-browser-check', '--hide-scrollbars', '--mute-audio', '--enable-unsafe-swiftshader', 'about:blank'], { stdout: 'ignore', stderr: 'ignore' });
  const portFile = join(profile, 'DevToolsActivePort');
  const until = Date.now() + 60_000;
  while (!existsSync(portFile) || readFileSync(portFile, 'utf8').split('\n').length < 2) {
    if (Date.now() > until) { proc.kill(); throw new Error('the browser did not open a debugging port within 60 s'); }
    await Bun.sleep(150);
  }
  const [port, path] = readFileSync(portFile, 'utf8').split('\n');
  const ws = new WebSocket(`ws://127.0.0.1:${port}${path}`);
  await new Promise<void>((ok, fail) => { ws.addEventListener('open', () => ok()); ws.addEventListener('error', () => fail(new Error('could not reach the browser'))); });
  let id = 0, session: string | undefined;
  const waiting = new Map<number, (m: any) => void>(), events = new Map<string, (p: any) => void>();
  ws.addEventListener('message', (ev) => {
    const m = JSON.parse(String(ev.data));
    if (m.id && waiting.has(m.id)) { waiting.get(m.id)!(m); waiting.delete(m.id); }
    else if (m.method && events.has(m.method)) events.get(m.method)!(m.params);
  });
  const send = (method: string, params: Record<string, unknown> = {}, withSession = true) => new Promise<any>((ok, fail) => {
    const n = ++id;
    const t = setTimeout(() => { waiting.delete(n); fail(new Error(`${method}: timed out`)); }, 120_000);
    waiting.set(n, (m) => { clearTimeout(t); m.error ? fail(new Error(`${method}: ${m.error.message}`)) : ok(m.result); });
    ws.send(JSON.stringify({ id: n, method, params, ...(withSession && session ? { sessionId: session } : {}) }));
  });
  const { targetId } = await send('Target.createTarget', { url: 'about:blank' }, false);
  session = (await send('Target.attachToTarget', { targetId, flatten: true }, false)).sessionId;
  await send('Page.enable');
  return {
    async goto(url) {
      const loaded = new Promise<void>((ok) => events.set('Page.loadEventFired', () => ok()));
      await send('Page.navigate', { url });
      await loaded;
    },
    async eval(expression) {
      const r = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error(`page: ${r.exceptionDetails.exception?.description ?? r.exceptionDetails.text}`);
      return r.result.value;
    },
    async viewport(w, h, scale = 1) { await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: scale, mobile: false }); },
    async shot(clip) {
      const r = await send('Page.captureScreenshot', { format: 'png', ...(clip ? { clip: { ...clip, scale: 1 } } : {}) });
      return Buffer.from(r.data, 'base64');
    },
    async close() {
      try { await send('Browser.close', {}, false); } catch { /* already gone */ }
      ws.close(); proc.kill(); await proc.exited;
      rmSync(profile, { recursive: true, force: true });
    },
  };
}
