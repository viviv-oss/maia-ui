// SyncStatus is new in maia-ui (15 Dec 2026). Tests: the "ago" wording, the tone, the line, button vs a plain status,
// aria-busy while syncing, no live region, the tick schedule, and the calm and focus rules in the stylesheet.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { SyncStatus, syncAgo, syncTickMs, syncTone, syncWhat, syncWords } from '../src/components/SyncStatus';

const NOW = 1_800_000_000_000;
const S = 1000, M = 60 * S, H = 60 * M, D = 24 * H;
const css = readFileSync(`${import.meta.dir}/../src/styles/sync-status.css`, 'utf8');

describe('syncAgo', () => {
  test('just now under 5 s, then seconds, minutes, hours, days', () => {
    expect(syncAgo(NOW, NOW)).toBe('just now');
    expect(syncAgo(NOW - 4 * S, NOW)).toBe('just now');
    expect(syncAgo(NOW - 5 * S, NOW)).toBe('5s ago');
    expect(syncAgo(NOW - 12 * S, NOW)).toBe('12s ago');
    expect(syncAgo(NOW - 59 * S, NOW)).toBe('59s ago');
    expect(syncAgo(NOW - 60 * S, NOW)).toBe('1m ago');
    expect(syncAgo(NOW - 3 * M - 40 * S, NOW)).toBe('3m ago');
    expect(syncAgo(NOW - 7 * H - 59 * M, NOW)).toBe('7h ago');
    expect(syncAgo(NOW - 2 * D - 3 * H, NOW)).toBe('2d ago');
  });
  test('a time in the future reads as just now', () => {
    expect(syncAgo(NOW + 30 * S, NOW)).toBe('just now');
  });
});

describe('syncTone', () => {
  test('syncing is busy, whatever else is true', () => {
    expect(syncTone({ at: NOW, loading: true, error: true }, NOW)).toBe('busy');
    expect(syncTone({ at: null, loading: true }, NOW)).toBe('busy');
  });
  test('failed or never synced is bad', () => {
    expect(syncTone({ at: NOW, error: true }, NOW)).toBe('bad');
    expect(syncTone({ at: null }, NOW)).toBe('bad');
  });
  test('older than staleMs (default 5 minutes) is warn, otherwise good', () => {
    expect(syncTone({ at: NOW - 5 * M }, NOW)).toBe('good');
    expect(syncTone({ at: NOW - 5 * M - 1 }, NOW)).toBe('warn');
    expect(syncTone({ at: NOW - 20 * S, staleMs: 10 * S }, NOW)).toBe('warn');
    expect(syncTone({ at: NOW - 20 * M, staleMs: H }, NOW)).toBe('good');
  });
});

describe('wording', () => {
  test('each state says what is true', () => {
    expect(syncWhat({ at: NOW, loading: true }, NOW)).toBe('Syncing…');
    expect(syncWhat({ at: NOW - 2 * H, error: true }, NOW)).toBe('Sync failed · last 2h ago');
    expect(syncWhat({ at: null, error: true }, NOW)).toBe('Sync failed');
    expect(syncWhat({ at: NOW - 3 * M }, NOW)).toBe('Synced 3m ago');
    expect(syncWhat({ at: null }, NOW)).toBe('Not synced yet');
  });
  test('auto follows the time, but not while syncing', () => {
    expect(syncWords({ at: NOW - 3 * M, auto: 'every 30s' }, NOW)).toBe('Synced 3m ago · auto every 30s');
    expect(syncWords({ at: NOW, loading: true, auto: 'every 30s' }, NOW)).toBe('Syncing…');
  });
});

describe('SyncStatus', () => {
  test('with an action: a button named "Refresh: Synced …", the bold action after the words', () => {
    const at = Date.now() - 3 * M - 10 * S;
    const h = renderToStaticMarkup(<SyncStatus at={at} action="Refresh" auto="every 30s" />);
    expect(h).toStartWith('<button type="button" class="sync-status"');
    expect(h).toContain('aria-label="Refresh: Synced 3m ago"');
    expect(h).toContain('title="Synced 3m ago · auto every 30s"');
    expect(h).toContain('<span>Synced 3m ago · auto every 30s</span><b>Refresh</b>');
    expect(h).toContain('data-tone="good"');
    expect(h).not.toContain('disabled');
    expect(h).not.toContain('aria-busy');
  });
  test('without an action: a status only, no button, no name override, no action word', () => {
    const h = renderToStaticMarkup(<SyncStatus at={null} />);
    expect(h).toStartWith('<span class="sync-status"');
    expect(h).not.toContain('<button');
    expect(h).not.toContain('aria-label');
    expect(h).not.toContain('<b>');
    expect(h).toContain('Not synced yet');
    expect(h).toContain('data-tone="bad"');
  });
  test('syncing: disabled and aria-busy, the action word hidden, the busy tone', () => {
    const h = renderToStaticMarkup(<SyncStatus at={Date.now()} loading action="Refresh" auto="every 30s" />);
    expect(h).toContain('disabled=""');
    expect(h).toContain('aria-busy="true"');
    expect(h).toContain('aria-label="Refresh: Syncing…"');
    expect(h).not.toContain('<b>');
    expect(h).toContain('data-tone="busy"');
  });
  test('stale and failed tones; expanded opens it', () => {
    expect(renderToStaticMarkup(<SyncStatus at={Date.now() - 10 * M} />)).toContain('data-tone="warn"');
    expect(renderToStaticMarkup(<SyncStatus at={Date.now()} error />)).toContain('data-tone="bad"');
    expect(renderToStaticMarkup(<SyncStatus at={Date.now()} expanded />)).toContain('data-open="true"');
    expect(renderToStaticMarkup(<SyncStatus at={Date.now()} />)).not.toContain('data-open');
  });
  test('not a live region: no role="status", no aria-live; the dot is hidden from screen readers', () => {
    const h = renderToStaticMarkup(<SyncStatus at={Date.now()} action="Refresh" />) + renderToStaticMarkup(<SyncStatus at={Date.now()} />);
    expect(h).not.toContain('aria-live');
    expect(h).not.toContain('role="status"');
    expect(h).toContain('<i class="sync-status-dot" aria-hidden="true"></i>');
  });
});

describe('tick', () => {
  test('every 1 s for the first minute, every 15 s up to an hour, then every 60 s', () => {
    expect(syncTickMs(0)).toBe(1000);
    expect(syncTickMs(59_999)).toBe(1000);
    expect(syncTickMs(60_000)).toBe(15_000);
    expect(syncTickMs(H - 1)).toBe(15_000);
    expect(syncTickMs(H)).toBe(60_000);
    expect(syncTickMs(3 * D)).toBe(60_000);
  });
});

describe('sync-status.css', () => {
  test('the glow: a 3px ring at 18% and a 12px glow at 55% of the tone', () => {
    expect(css).toContain('0 0 0 3px color-mix(in srgb, var(--_ss-c) 18%, transparent), 0 0 12px 1px color-mix(in srgb, var(--_ss-c) 55%, transparent)');
  });
  test('tones come from maia status tokens, the edge and fill from --hairline and --ink', () => {
    for (const t of ['var(--live', 'var(--warn', 'var(--error', 'var(--viviv-violet']) expect(css).toContain(t);
    expect(css).toContain('border-color: var(--hairline');
    expect(css).toContain('color-mix(in srgb, var(--ink, #f6f6f3) 6%, transparent)');
  });
  test('opens on hover, focus-visible and data-open; the words ease open over .3 s', () => {
    expect(css).toContain('.sync-status:hover .sync-status-words, .sync-status:focus-visible .sync-status-words, .sync-status[data-open] .sync-status-words');
    expect(css).toContain('transition: max-width 0.3s');
  });
  test('the focus ring is the holo spectrum', () => {
    expect(css).toMatch(/\.sync-status:focus-visible::after \{[^}]*background: linear-gradient\(90deg, var\(--_ss-holo\)\)/);
    expect(css).toContain('var(--viviv-ecto');
  });
  test('reduced motion, Calm and Performance: no pulse, no transitions', () => {
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{[^@]*animation: none;[^@]*transition: none;/);
    expect(css).toContain('html:is([data-motion="reduce"], [data-calm="on"], [data-performance="on"]) .sync-status[data-tone="busy"] .sync-status-dot { animation: none; }');
  });
});
