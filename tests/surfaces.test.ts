// The surface scale (15 Dec 2026): the Holo Arsenal dock look is maia-ui's default surface for every panel. Every
// panel-like stylesheet draws its background, border, radius and shadow from the levels in tokens.css, so a theme or an
// app restyles a level once and nothing drifts:
//   --surface-field (the page) · --panel-surface (the dock glass) · --surface-section (the inset card inside a panel)
//   · --surface-raised (popovers, menus, float-outs) · --surface-sunken (wells and inputs).
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const styles = join(import.meta.dir, '..', 'src/styles');
const files = readdirSync(styles).filter((f) => f.endsWith('.css')).sort();
// A stylesheet that moved into its control's folder (docs/PARADIGM.md) leaves a forwarder here: read the file it imports.
const read = (f: string): string => {
  const text = readFileSync(join(styles, f), 'utf8');
  const moved = /^\/\* Moved to [^*]*\*\/\s*@import "([^"]+)";\s*$/.exec(text);
  return moved ? readFileSync(join(styles, moved[1]), 'utf8') : text;
};

type Rule = { file: string; selector: string; body: string; atRules: string[] };

/** Every style rule with its selector, body and enclosing at-rules (comments blanked). */
function rulesOf(file: string): Rule[] {
  const src = read(file).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const out: Rule[] = [];
  const stack: string[] = [];
  let buf = '';
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '{') { stack.push(buf.trim()); buf = ''; }
    else if (c === '}') {
      const selector = stack.pop() ?? '';
      if (selector && !selector.startsWith('@')) out.push({ file, selector: selector.replace(/\s+/g, ' '), body: buf.trim(), atRules: stack.filter((s) => s.startsWith('@')) });
      buf = '';
    } else if (c === ';' && stack.length === 0) buf = '';
    else buf += c;
  }
  return out;
}

const all = files.filter((f) => f !== 'tokens.css').flatMap(rulesOf);
const decls = (body: string) => {
  const out: { prop: string; value: string }[] = [];
  let depth = 0, cur = '';
  for (const ch of body + ';') {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ';' && depth === 0) {
      const i = cur.indexOf(':');
      if (i > 0) out.push({ prop: cur.slice(0, i).trim().toLowerCase(), value: cur.slice(i + 1).trim().replace(/\s+/g, ' ') });
      cur = '';
    } else cur += ch;
  }
  return out;
};
/** The declarations a selector ends up with in one file (plain rules, outside any at-rule; later ones win). */
function effective(file: string, selector: string): Record<string, string> {
  const hits = all.filter((r) => r.file === file && r.selector === selector && !r.atRules.length);
  if (!hits.length) throw new Error(`no rule ${file} ${selector}`);
  return Object.fromEntries(hits.flatMap((r) => decls(r.body)).map((d) => [d.prop, d.value]));
}

type Level = 'panel' | 'section' | 'raised' | 'sunken';
const TOKENS: Record<Level, { background: RegExp; border: RegExp; radius: RegExp; shadow?: RegExp; blur?: RegExp }> = {
  panel: { background: /^var\(--panel-surface\)$/, border: /var\(--panel-surface-border\)/, radius: /^var\(--panel-surface-radius\)$/, shadow: /^var\(--panel-surface-shadow\)$/, blur: /^var\(--panel-surface-blur\)$/ },
  raised: { background: /^var\(--surface-raised\)$/, border: /var\(--surface-raised-border\)/, radius: /^var\(--surface-raised-radius\)$/, shadow: /^var\(--surface-raised-shadow\)$/, blur: /^var\(--surface-raised-blur\)$/ },
  section: { background: /^var\(--surface-section\)$/, border: /var\(--surface-section-border\)/, radius: /^var\(--surface-section-radius\)$/ },
  sunken: { background: /^var\(--surface-sunken\)$/, border: /var\(--surface-sunken-border\)/, radius: /^var\(--surface-sunken-radius\)$/ },
};

/** Every panel-like surface and its level. `own` names the parts it keeps on purpose, each with its reason. */
const SURFACES: { file: string; selector: string; level: Level; own?: Record<string, string> }[] = [
  { file: 'glass.css', selector: '.glass-card', level: 'panel' },
  { file: 'glass.css', selector: '.glass-sheet', level: 'panel' },
  { file: 'glass.css', selector: '.sheet-section', level: 'section' },
  { file: 'glass.css', selector: '.surface-panel', level: 'panel' },
  { file: 'glass.css', selector: '.surface-section', level: 'section' },
  { file: 'glass.css', selector: '.surface-raised', level: 'raised' },
  { file: 'glass.css', selector: '.surface-sunken', level: 'sunken' },
  { file: 'glass.css', selector: '.text-field input', level: 'sunken' },
  { file: 'command.css', selector: '.dock-panel', level: 'panel' },
  { file: 'command.css', selector: '.command-palette', level: 'raised' },
  { file: 'dock.css', selector: '.dock-deck .dock-panel', level: 'panel', own: { border: 'only the ground is restated inside a deck', radius: 'as .dock-panel', shadow: 'as .dock-panel', blur: 'as .dock-panel' } },
  { file: 'panel-layer.css', selector: '.float-panel', level: 'panel' },
  { file: 'panel-layer.css', selector: '.panel-add-menu', level: 'raised' },
  { file: 'side-panel.css', selector: '.side-panel', level: 'panel' },
  { file: 'side-panel.css', selector: '.glyph-strip', level: 'panel' },
  { file: 'bottom-panel.css', selector: '.bottom-panel', level: 'panel' },
  { file: 'bottom-sheet.css', selector: '.bsheet', level: 'panel', own: { radius: 'a bottom sheet rounds its top corners only, at the sheet radius' } },
  { file: 'island.css', selector: '.island-panel', level: 'panel' },
  { file: 'island.css', selector: '.island-pill', level: 'panel', own: { radius: 'the resting island is a pill' } },
  { file: 'popover.css', selector: '.popover', level: 'raised' },
  { file: 'overlays.css', selector: '.modal', level: 'raised' },
  { file: 'overlays.css', selector: '.popover-menu', level: 'raised' },
  { file: 'overlays.css', selector: '.combobox-list', level: 'raised' },
  { file: 'overlays.css', selector: '.tooltip-bubble', level: 'raised', own: { radius: 'a one-line bubble takes the field radius, not a panel\'s' } },
  { file: 'overlays.css', selector: '.toast-card', level: 'raised', own: { border: 'the edge carries the toast\'s tone (--toast)' } },
  { file: 'overlays.css', selector: '.combobox-field input', level: 'sunken' },
  { file: 'extras.css', selector: '.select-list', level: 'raised' },
  { file: 'extras.css', selector: '.number-field input', level: 'sunken' },
  { file: 'extras.css', selector: '.output-log-body', level: 'sunken' },
  { file: 'calendar.css', selector: '.datepicker-pop', level: 'raised' },
  { file: 'comfort.css', selector: '.comfort-popover', level: 'raised' },
  { file: 'context-rail.css', selector: '.context-rail', level: 'panel' },
  { file: 'search-deck.css', selector: '.search-deck', level: 'panel' },
  { file: 'panel-grid.css', selector: '.panel-grid-bar', level: 'panel' },
  { file: 'tile-grid.css', selector: '.tile-grid-item', level: 'section' },
  { file: 'tour.css', selector: '.tour-card', level: 'raised' },
  { file: 'station.css', selector: '.station-card', level: 'section' },
  { file: 'station.css', selector: '.station-tile', level: 'panel', own: { shadow: 'tiles sit in a row on the page; no lift' } },
  { file: 'audio-stats.css', selector: '.audio-stats-panel', level: 'panel' },
  { file: 'find-bar.css', selector: '.find-bar', level: 'raised' },
  { file: 'mini-transport.css', selector: '.volume-pop-panel', level: 'raised' },
  { file: 'sound-locator.css', selector: '.sound-locate-panel', level: 'raised' },
  { file: 'pane-tools.css', selector: '.collapse-card', level: 'section' },
  { file: 'pane-tools.css', selector: '.thumb-card', level: 'section' },
  { file: 'pane-tools.css', selector: '.pick-bar-menu', level: 'raised' },
  { file: 'pane-tools.css', selector: '.pick-bar-sheet .pick-bar-body', level: 'raised' },
  { file: 'studio.css', selector: '.settings-shell', level: 'panel' },
  { file: 'studio.css', selector: '.now-bar', level: 'panel' },
  { file: 'studio.css', selector: '.column-list', level: 'section' },
  { file: 'studio.css', selector: '.text-area textarea', level: 'sunken' },
  { file: 'workbench.css', selector: '.readout-strip', level: 'sunken' },
  { file: 'link-tile.css', selector: '.link-tile', level: 'section' },
  { file: 'routing.css', selector: '.channel-strip', level: 'section' },
  { file: 'command-line.css', selector: '.command-line', level: 'sunken' },
  { file: 'diff.css', selector: '.diff-view', level: 'sunken' },
  { file: 'color-picker.css', selector: '.maia-color-hex input', level: 'sunken' },
  { file: 'charts.css', selector: '.time-series-tip', level: 'raised', own: { shadow: 'a hover readout inside the chart, flat on purpose' } },
];

/** A surface token: var(--panel-surface…) or var(--surface-…). */
const SURFACE_VAR = /^var\(--(panel-surface|surface)(-[\w-]+)?\)$/;

/** True exceptions to the glass sweep: rules with a backdrop blur that are not panels, each with its reason. */
const GLASS_EXCEPTIONS: Record<string, string> = {
  'caption.css .caption': 'captions over a picture keep their own backing (--caption-backing, Solid or Glass, a Captions setting)',
  'chrome.css .preset-pill': 'a control floating over a picture, not a panel: its own frosted button fill',
  'chrome.css .icon-button': 'a control, not a panel: the frosted button fill every IconButton shares',
  'pane-tools.css .pane-overlay': 'the scrim behind PaneOverlay, a dimmer for the page, not a surface',
};

describe('tokens.css: the surface scale with the dock\'s values as defaults', () => {
  const tokens = read('tokens.css');
  test('the panel level is the Holo Arsenal dock glass', () => {
    expect(tokens).toMatch(/--panel-surface: rgba\(14, 15, 22, calc\(var\(--panel-opacity, 0\.8\) \* 0\.9\)\);/); // 0.72 at the default opacity
    expect(tokens).toContain('--panel-surface-blur: blur(14px);');
    expect(tokens).toContain('--panel-surface-border: rgba(190, 200, 230, 0.14);');
    expect(tokens).toContain('--panel-surface-shadow: 0 10px 28px rgba(0, 0, 0, 0.35);');
    expect(tokens).toMatch(/--panel-surface-radius: calc\(12px \* var\(--radius-scale, 1\)\);/);
  });
  test('every level has its fill, border and radius; the floating ones a blur and shadow', () => {
    for (const t of ['--surface-field:', '--surface-section:', '--surface-section-border:', '--surface-section-radius:', '--surface-raised:', '--surface-raised-border:',
      '--surface-raised-radius:', '--surface-raised-shadow:', '--surface-raised-blur:', '--surface-sunken:', '--surface-sunken-border:', '--surface-sunken-radius:']) expect(tokens).toContain(t);
  });
  test('the section is a faint ink fill (4 to 6 %) at a lower radius than the panel', () => {
    const pct = Number(tokens.match(/--surface-section: color-mix\(in srgb, var\(--ink\) ([\d.]+)%, transparent\)/)?.[1]);
    expect(pct).toBeGreaterThanOrEqual(4);
    expect(pct).toBeLessThanOrEqual(6);
    expect(tokens).toMatch(/--surface-section-radius: calc\(10px \* var\(--radius-scale, 1\)\);/);
  });
  test('the old names still work: --glass, --glass-strong and --panel-surface-*, and --surface-panel-* aliases', () => {
    for (const t of ['--glass:', '--glass-strong:', '--surface-overlay:', '--surface-panel: var(--panel-surface);', '--surface-panel-border: var(--panel-surface-border);', '--surface-panel-radius: var(--panel-surface-radius);']) expect(tokens).toContain(t);
  });
  test('the holo spectrum is a default and feeds the divider light', () => {
    expect(tokens).toContain('--holo-1: #7cf3ff;');
    expect(tokens).toContain('--holo-2: #a99bff;');
    expect(tokens).toContain('--holo-3: #ff8fd6;');
    expect(tokens).toContain('--divider-light: var(--holo-1);');
    expect(tokens).toContain('--divider-light-3: var(--holo-3);');
  });
  test('Reduce transparency makes the panel and raised levels solid and unblurred', () => {
    const comfort = read('comfort.css');
    expect(comfort).toMatch(/html\[data-transparency="reduce"\]:root \{[^}]*--panel-surface: var\(--glass-strong\) !important;[^}]*--surface-raised: var\(--glass-strong\) !important;[^}]*--surface-raised-blur: none !important;/);
    expect(read('capability.css')).toContain('--surface-raised-blur: none !important;');
  });
});

describe('every panel-like surface draws from its level', () => {
  for (const s of SURFACES) {
    test(`${s.file} ${s.selector} → ${s.level}`, () => {
      const d = effective(s.file, s.selector);
      const want = TOKENS[s.level];
      const own = s.own ?? {};
      expect(d.background ?? d['background-color'] ?? '').toMatch(want.background);
      if (!own.border) expect(d.border ?? '').toMatch(want.border);
      if (!own.radius) expect(d['border-radius'] ?? '').toMatch(want.radius);
      if (want.shadow && !own.shadow) expect(d['box-shadow'] ?? '').toMatch(want.shadow);
      if (want.blur && !own.blur) expect(d['backdrop-filter'] ?? '').toMatch(want.blur);
    });
  }
});

describe('no stray glass outside tokens.css', () => {
  test('every blurred surface takes its fill and blur from the surface tokens (or is a listed exception)', () => {
    const bad: string[] = [];
    for (const r of all) {
      if (r.atRules.some((a) => /forced-colors/.test(a))) continue;
      const d = decls(r.body);
      if (!d.some((x) => /^(-webkit-)?backdrop-filter$/.test(x.prop) && !/^none/.test(x.value))) continue;
      if (GLASS_EXCEPTIONS[`${r.file} ${r.selector}`]) continue;
      for (const x of d) {
        if (/^(-webkit-)?backdrop-filter$/.test(x.prop) && !SURFACE_VAR.test(x.value)) bad.push(`${r.file} ${r.selector} { ${x.prop}: ${x.value} }`);
        if (/^background(-color)?$/.test(x.prop) && !SURFACE_VAR.test(x.value)) bad.push(`${r.file} ${r.selector} { ${x.prop}: ${x.value} }`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('no panel-like surface paints a literal rgba, rgb, hsl or hex background', () => {
    const bad = SURFACES.filter((s) => /rgba?\(|hsla?\(|#[0-9a-f]{3}/i.test(effective(s.file, s.selector).background ?? '')).map((s) => `${s.file} ${s.selector}`);
    expect(bad).toEqual([]);
  });

  test('the old silly looks are gone from panels: no gradients, no thick borders', () => {
    const bad: string[] = [];
    for (const s of SURFACES) {
      const d = effective(s.file, s.selector);
      if (/gradient\(/.test(d.background ?? '')) bad.push(`${s.file} ${s.selector} background gradient`);
      if (/^(\d+(\.\d+)?)px/.test(d.border ?? '') && parseFloat(d.border) > 1) bad.push(`${s.file} ${s.selector} border ${d.border}`);
    }
    expect(bad).toEqual([]);
  });

  test('every exception still exists', () => {
    for (const key of Object.keys(GLASS_EXCEPTIONS)) {
      const [file, ...sel] = key.split(' ');
      expect(all.some((r) => r.file === file && r.selector === sel.join(' '))).toBe(true);
    }
  });
});

describe('the dock\'s section card', () => {
  test('.surface-section-grid balances its cards down columns, never one long stack', () => {
    expect(effective('glass.css', '.surface-section-grid').columns).toBe('auto 300px');
    expect(effective('glass.css', '.surface-section-grid > .surface-section')['break-inside']).toBe('avoid');
  });
  test('a CollapseCard head is the small-caps section head', () => {
    const d = effective('pane-tools.css', '.collapse-card-toggle');
    expect(d['text-transform']).toBe('uppercase');
    expect(d.background).toBeUndefined();
  });
});

describe('a theme restyles the glass levels too', () => {
  test('themeVars writes the dock glass and the raised level from the theme\'s raised colour, at the dock alphas', async () => {
    const { themeVars, ThemeRegistry } = await import('../src/index');
    const v = themeVars(new ThemeRegistry().get('nord')!);
    expect(v['--panel-surface']).toMatch(/^rgba\(\d+, \d+, \d+, calc\(var\(--panel-opacity, 0\.8\) \* 0\.9\)\)$/);
    expect(v['--surface-raised']).toMatch(/^rgba\(\d+, \d+, \d+, calc\(var\(--panel-opacity-strong, 0\.9\) \* 0\.92\)\)$/);
  });
});
