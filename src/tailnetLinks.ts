// New in maia-ui, 8 Dec 2026, from ozo src/ui/tailnet.ts, shared by ozo and Starfield. Page-side partner of
// maia-ui/tailnet (server only): links to the same page on this Mac's tailnet name (https through `tailscale serve`,
// tailnet only), so a dashboard can show a phone link and QR (ShareLink). The name comes from the page's own server
// (`endpoint`, answering { host }) read at runtime, never written in a repo, or from the address bar when the page is
// already open over the tailnet. A build with no such server passes `enabled: false` and shows no phone links.
import { useEffect, useState } from 'react';

const LOOP = /^(localhost|127(\.\d{1,3}){3}|\[?::1\]?)$/i;
const asked = new Map<string, Promise<string | null>>();

/** True when this page itself was opened over the tailnet (on the phone, loopback links lead nowhere). */
export const onTailnet = (): boolean => typeof location !== 'undefined' && location.hostname.endsWith('.ts.net');

export interface TailnetAsk {
  /** Where the page's server tells the tailnet name. Default /api/tailnet. */
  endpoint?: string;
  /** False in a build with no server to ask. Default true. */
  enabled?: boolean;
}

/** This Mac's tailnet name, or null (asked once per endpoint). */
export function tailnetHost({ endpoint = '/api/tailnet', enabled = true }: TailnetAsk = {}): Promise<string | null> {
  if (onTailnet()) return Promise.resolve(location.hostname);
  if (!enabled || typeof fetch === 'undefined') return Promise.resolve(null);
  let p = asked.get(endpoint);
  if (!p) {
    p = fetch(endpoint).then((r) => (r.ok ? r.json() : null)).then((j: { host?: string | null } | null) => j?.host ?? null).catch(() => null);
    asked.set(endpoint, p);
  }
  return p;
}

/** A loopback http link (http://127.0.0.1:5847/x) as its tailnet https link, or null when it is not one or there is no name. Pure. */
export function phoneUrl(url: string | undefined, host: string | null, base = typeof location !== 'undefined' ? location.href : 'http://127.0.0.1/'): string | null {
  if (!url || !host) return null;
  try {
    const u = new URL(url, base);
    if (u.protocol !== 'http:' || !LOOP.test(u.hostname) || !u.port) return null;
    return `https://${host}:${u.port}${u.pathname}${u.search}${u.hash}`;
  } catch { return null; }
}

/** This Mac's tailnet name, once known (null while asking or when Tailscale is off). */
export function useTailnet(ask: TailnetAsk = {}): string | null {
  const [host, setHost] = useState<string | null>(onTailnet() ? location.hostname : null);
  useEffect(() => { let live = true; void tailnetHost(ask).then((h) => { if (live) setHost(h); }); return () => { live = false; }; }, [ask.endpoint, ask.enabled]);
  return host;
}

/** Where an Open link should go: on the phone, the tailnet link (loopback is the phone itself); here, the link as given. */
export const openHref = (url: string | undefined, host: string | null): string | undefined => (onTailnet() ? phoneUrl(url, host) ?? url : url);
