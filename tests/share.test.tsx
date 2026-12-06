// ShareLink, the QR encoder and maia-ui/tailnet (links to open on a phone over Tailscale).
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';
import { qrMatrix, qrSvg, qrText } from '../src/qr.js';
import { isTailnetHost, links, localOrOwner, originHere, ownerOnTailnet, parseStatus, setTailnetSelf, shareUrl, viaTailnet } from '../src/server/tailnet';

const SELF = { host: 'box.tail0000.ts.net', login: 'owner@example.com' };

describe('qr', () => {
  test('picks the smallest version and draws the finder patterns', () => {
    expect(qrMatrix('a').length).toBe(21);
    expect(qrMatrix('https://box.tail0000.ts.net:5847/').length).toBe(29);
    expect(qrMatrix('x'.repeat(200)).length).toBe(57);
    const m = qrMatrix('a');
    for (const [x, y] of [[0, 0], [14, 0], [0, 14]]) {
      expect(m[y][x] && m[y + 6][x + 6] && m[y + 3][x + 3]).toBe(true);
      expect(m[y + 1][x + 1]).toBe(false);
    }
    expect(m[6].slice(8, 13)).toEqual([true, false, true, false, true]);
  });
  test('throws past version 10', () => { expect(() => qrMatrix('x'.repeat(300))).toThrow(); });
  test('SVG and text forms', () => {
    const s = qrSvg('hi', { size: 100, title: 'Code "x"' });
    expect(s).toStartWith('<svg');
    expect(s).toContain('viewBox="0 0 29 29"');
    expect(s).toContain('aria-label="Code &quot;x&quot;"');
    const t = qrText('hi').split('\n');
    expect(t.length).toBe(13);
    expect(t.every((l) => l.length === 25)).toBe(true);
  });
});

describe('ShareLink', () => {
  test('a link, a named Copy button and a QR toggle tied to its panel', () => {
    const out = renderToStaticMarkup(<ui.ShareLink url="https://box.tail0000.ts.net:5847/" label="ozo dev" defaultOpen />);
    expect(out).toContain('href="https://box.tail0000.ts.net:5847/"');
    expect(out).toContain('aria-label="Copy the ozo dev link"');
    expect(out).toContain('aria-expanded="true"');
    expect(out).toContain('aria-label="QR code for the ozo dev link"');
    const closed = renderToStaticMarkup(<ui.ShareLink url="https://x.ts.net/" />);
    expect(closed).toContain('aria-expanded="false"');
    expect(closed).not.toContain('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 2');
  });
});

describe('tailnet', () => {
  test('parseStatus reads the name and login; null when not running', () => {
    const st = { BackendState: 'Running', Self: { DNSName: 'Box.tail0000.ts.net.', UserID: 7 }, User: { '7': { LoginName: 'Owner@Example.com' } } };
    expect(parseStatus(st)).toEqual(SELF);
    expect(parseStatus({ ...st, BackendState: 'Stopped' })).toBeNull();
    expect(parseStatus({ ...st, Self: { DNSName: 'evil.com.', UserID: 7 } })).toBeNull();
    expect(parseStatus(null)).toBeNull();
  });
  test('shareUrl and links fall back to loopback', () => {
    expect(shareUrl(5847, '/x', SELF.host)).toBe('https://box.tail0000.ts.net:5847/x');
    expect(shareUrl(443, '/', SELF.host)).toBe('https://box.tail0000.ts.net/');
    expect(shareUrl(5847, 'x', null)).toBe('http://127.0.0.1:5847/x');
    setTailnetSelf(null);
    expect(links(1112)).toEqual({ local: 'http://127.0.0.1:1112/', tailnet: null });
    setTailnetSelf(SELF);
    expect(links(1112).tailnet).toBe('https://box.tail0000.ts.net:1112/');
    setTailnetSelf(undefined);
  });
  test('localOrOwner: loopback, or the owner through this machine\'s tailnet name; nobody else', () => {
    const h = (o: Record<string, string>) => new Headers(o);
    expect(localOrOwner('127.0.0.1', h({}), SELF)).toBe(true);
    expect(localOrOwner('localhost', h({}), SELF)).toBe(true);
    expect(localOrOwner('127.0.0.1', h({ 'tailscale-user-login': 'owner@example.com' }), SELF)).toBe(false);
    expect(localOrOwner('box.tail0000.ts.net', h({ 'tailscale-user-login': 'Owner@example.com', 'x-forwarded-for': '100.1.2.3' }), SELF)).toBe(true);
    expect(localOrOwner('box.tail0000.ts.net', h({ 'tailscale-user-login': 'friend@example.com' }), SELF)).toBe(false);
    expect(localOrOwner('box.tail0000.ts.net', h({ 'x-forwarded-for': '100.1.2.3' }), SELF)).toBe(false);
    expect(localOrOwner('other.tail0000.ts.net', h({ 'tailscale-user-login': 'owner@example.com' }), SELF)).toBe(false);
    expect(localOrOwner('box.tail0000.ts.net', h({ 'tailscale-user-login': 'owner@example.com' }), null)).toBe(false);
    expect(localOrOwner('box.tail0000.ts.net', { 'tailscale-user-login': 'owner@example.com' }, SELF)).toBe(true);
  });
  test('viaTailnet, ownerOnTailnet, isTailnetHost, originHere', () => {
    expect(viaTailnet(new Headers({ 'x-forwarded-for': '100.1.2.3' }))).toBe(true);
    expect(viaTailnet(new Headers())).toBe(false);
    expect(ownerOnTailnet(new Headers({ 'tailscale-user-login': 'owner@example.com' }), '')).toBe(false);
    expect(isTailnetHost('BOX.tail0000.ts.net.', SELF.host)).toBe(true);
    expect(originHere(null, SELF.host)).toBe(true);
    expect(originHere('http://127.0.0.1:5847', SELF.host)).toBe(true);
    expect(originHere('https://box.tail0000.ts.net:5847', SELF.host)).toBe(true);
    expect(originHere('http://box.tail0000.ts.net:5847', SELF.host)).toBe(false);
    expect(originHere('https://evil.example', SELF.host)).toBe(false);
    expect(originHere('null', SELF.host)).toBe(false);
  });
});
