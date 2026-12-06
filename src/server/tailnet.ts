// maia-ui/tailnet: server-side helpers for reaching a local dev server from your own phone over Tailscale.
// `tailscale serve` (tailnet only, never Funnel) proxies https://<this machine>.<tailnet>.ts.net:<port> to
// http://127.0.0.1:<port>, so a server keeps binding to 127.0.0.1 and learns here:
//   - this machine's tailnet name, read at runtime from `tailscale status --json` (cached), never written in a repo;
//   - whether a request came through the tailnet (Tailscale sets Tailscale-User-Login and X-Forwarded-For);
//   - whether that tailnet user is the machine's own owner (the login of the user this machine is signed in as).
// Server only (it runs the tailscale CLI); pages get the link from their server.
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';

export interface TailnetSelf {
  /** This machine's MagicDNS name, without the trailing dot ("box.tailXXXX.ts.net"). */
  host: string;
  /** The login this machine is signed in as: the owner whose requests may reach owner-only routes. */
  login: string;
}

/** Reads `tailscale status --json` output; null when Tailscale is stopped, signed out or has no MagicDNS name. */
export function parseStatus(json: unknown): TailnetSelf | null {
  const s = json as { BackendState?: string; Self?: { DNSName?: string; UserID?: number }; User?: Record<string, { LoginName?: string }> };
  if (!s || s.BackendState !== 'Running' || !s.Self?.DNSName) return null;
  const host = s.Self.DNSName.replace(/\.$/, '').toLowerCase();
  if (!/^[a-z0-9-]+(\.[a-z0-9-]+)*\.ts\.net$/.test(host)) return null;
  const login = s.User?.[String(s.Self.UserID)]?.LoginName ?? '';
  return { host, login: login.toLowerCase() };
}

const CLIS = ['/Applications/Tailscale.app/Contents/MacOS/Tailscale', '/opt/homebrew/bin/tailscale', '/usr/local/bin/tailscale', '/usr/bin/tailscale'];
let cache: { at: number; self: TailnetSelf | null } | null = null;

/** This machine on the tailnet, or null. Asks the CLI at most once per `maxAgeMs` (default five minutes). */
export function tailnetSelf(maxAgeMs = 5 * 60_000): TailnetSelf | null {
  if (cache && Date.now() - cache.at < maxAgeMs) return cache.self;
  let self: TailnetSelf | null = null;
  const cli = process.env.TAILSCALE_CLI || CLIS.find((c) => existsSync(c)) || 'tailscale';
  try {
    // TAILSCALE_BE_CLI: the macOS app's binary starts its GUI instead of acting as the CLI when it is run without a
    // terminal (a login item, a server started by launchd); this tells it to be the CLI.
    const r = spawnSync(cli, ['status', '--json'], { encoding: 'utf8', timeout: 3000, env: { ...process.env, TAILSCALE_BE_CLI: '1' } });
    if (r.status === 0) self = parseStatus(JSON.parse(r.stdout));
  } catch { self = null; }
  cache = { at: Date.now(), self };
  return self;
}

/** For tests: set what tailnetSelf returns (null clears the cache so the CLI is asked again). */
export function setTailnetSelf(self: TailnetSelf | null | undefined): void {
  cache = self === undefined ? null : { at: Date.now(), self };
}

/** This machine's tailnet name, or null. */
export const tailnetHost = (): string | null => tailnetSelf()?.host ?? null;

/** The link to open on a phone: https on the tailnet name when there is one, else the loopback address. */
export function shareUrl(port: number, path = '/', host: string | null = tailnetHost()): string {
  const p = path.startsWith('/') ? path : `/${path}`;
  if (!host) return `http://127.0.0.1:${port}${p}`;
  return `https://${host}${port === 443 ? '' : `:${port}`}${p}`;
}

/** Both links for a port, for a dashboard: `local` always, `tailnet` when Tailscale is up. */
export const links = (port: number, path = '/') => ({ local: shareUrl(port, path, null), tailnet: tailnetHost() ? shareUrl(port, path) : null });

type HeaderBag = Headers | Record<string, string | string[] | undefined>;
const header = (h: HeaderBag, name: string): string => {
  if (typeof (h as Headers).get === 'function') return (h as Headers).get(name) ?? '';
  const v = (h as Record<string, string | string[] | undefined>)[name.toLowerCase()];
  return (Array.isArray(v) ? v[0] : v) ?? '';
};

/** Whether the request came in through `tailscale serve` (or another proxy) rather than straight from this machine. */
export const viaTailnet = (h: HeaderBag): boolean => Boolean(header(h, 'tailscale-user-login') || header(h, 'x-forwarded-for'));

/** Whether a host name (no port) is this machine's tailnet name. */
export function isTailnetHost(hostname: string, host: string | null = tailnetHost()): boolean {
  return Boolean(host) && hostname.replace(/\.$/, '').toLowerCase() === host;
}

/** Whether a tailnet request is from this machine's owner: Tailscale-User-Login equals the owner's login. */
export function ownerOnTailnet(h: HeaderBag, owner: string | undefined = tailnetSelf()?.login): boolean {
  const who = header(h, 'tailscale-user-login').trim().toLowerCase();
  return Boolean(owner) && who === owner;
}

/**
 * The rule for owner-only routes (secrets' names, audits, staging writes): a request with a loopback Host straight
 * from this machine, or one through the tailnet to this machine's own name from the owner's login. Anything else
 * (another tailnet user, a shared or tagged device, a page on some other host) is refused.
 */
export function localOrOwner(hostname: string, h: HeaderBag, self: TailnetSelf | null = tailnetSelf()): boolean {
  const loop = /^(localhost|127(\.\d{1,3}){3}|\[?::1\]?)$/i.test(hostname);
  if (loop) return !header(h, 'tailscale-user-login');
  return Boolean(self) && isTailnetHost(hostname, self!.host) && ownerOnTailnet(h, self!.login);
}

/**
 * Whether a page's Origin may send writes: one on this machine (loopback) or this machine's tailnet name. A
 * missing Origin passes (not a browser, or a same-origin GET); pair it with localOrOwner for owner-only writes.
 */
export function originHere(origin: string | null | undefined, host: string | null = tailnetHost()): boolean {
  if (!origin) return true;
  try {
    const u = new URL(origin);
    if (u.protocol !== 'http:' && u.protocol !== 'https:') return false;
    return /^(localhost|127(\.\d{1,3}){3}|\[?::1\]?)$/i.test(u.hostname) || (u.protocol === 'https:' && isTailnetHost(u.hostname, host));
  } catch { return false; }
}
