// maia-ui theme tests: importer mapping, contrast checks on every bundled scheme, per-engine override precedence,
// serialisation, wire prefs, and the picker's markup. New in maia-ui.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';
import {
  applyWirePack, checkContrast, contrast, createThemeStore, CREDITS, defaultThemePrefs, fromBase16, fromTerminal, fromVSCode,
  importTheme, MAIA_DARK, normaliseWirePrefs, parseJsonc, parseThemePrefs, resolveTheme, resolveThemeId, SCHEMES,
  serializeThemePrefs, setThemeChoice, ThemeRegistry, themeVars, TOKENS, CSS_VAR, wirePath, wireStyle, WIRE_PACKS,
} from '../src/theme';

const root = join(import.meta.dir, '..');

describe('colour maths', () => {
  test('WCAG contrast matches known values', () => {
    expect(contrast('#000000', '#ffffff')).toBeCloseTo(21, 1);
    expect(contrast('#777777', '#ffffff')).toBeCloseTo(4.48, 1);
    expect(contrast('#ffffff80', '#000000')).toBeGreaterThan(5); // translucent text is composited first
  });
});

describe('importers', () => {
  const vscode = `{
    // a VS Code theme, JSONC with comments and trailing commas
    "name": "Test Night", "type": "dark",
    "colors": {
      "editor.background": "#101018", "editor.foreground": "#e0e0f0", "sideBar.background": "#0c0c12",
      "descriptionForeground": "#a0a0b8", "focusBorder": "#7aa2f7",
      "terminal.ansiRed": "#f7768e", "terminal.ansiGreen": "#9ece6a", "terminal.ansiYellow": "#e0af68",
      "terminal.ansiBlue": "#7aa2f7", "terminal.ansiMagenta": "#bb9af7", "terminal.ansiCyan": "#7dcfff",
      "track.3": "#123456", /* our own key wins */
    },
    "tokenColors": [{ "scope": "constant.numeric", "settings": { "foreground": "#ff9e64" } }],
  }`;
  test('parseJsonc keeps // inside strings', () => {
    expect(parseJsonc('{"u": "http://x", // c\n "a": [1,2,],}')).toEqual({ u: 'http://x', a: [1, 2] });
  });
  test('VS Code theme maps surfaces, text, hues and keeps our own keys', () => {
    const { spec, notes } = fromVSCode(vscode);
    expect(notes).toEqual([]);
    expect(spec.id).toBe('test-night');
    expect(spec.type).toBe('dark');
    const t = resolveTheme(spec);
    expect(t.colors['surface.field']).toBe('#101018');
    expect(t.colors['surface.raised']).toBe('#0c0c12');
    expect(t.colors['text.primary']).toBe('#e0e0f0');
    expect(t.colors['text.dim']).toBe('#a0a0b8');
    expect(t.colors['accent.primary']).toBe('#7aa2f7');
    expect(t.colors['signal.error']).toBe('#f7768e');
    expect(t.colors['meter.high']).toBe('#ff9e64'); // orange from the syntax scope
    expect(t.colors['cable.audio']).toBe('#7dcfff');
    expect(t.colors['track.3']).toBe('#123456');
    expect(t.authored).toContain('track.3');
  });
  test('VS Code theme without terminal colours falls back to syntax scopes, then notes stock hues', () => {
    const { spec, notes } = fromVSCode({ name: 'Bare', colors: { 'editor.background': '#fafafa', 'editor.foreground': '#222222' },
      tokenColors: [{ scope: ['string'], settings: { foreground: '#22863a' } }] });
    expect(spec.type).toBe('light'); // from luminance
    expect(spec.palette.green).toBe('#22863a');
    expect(notes.some((n) => n.startsWith('red'))).toBe(true);
  });
  test('base16 YAML maps base00..0E', () => {
    const yaml = `scheme: "Ocean"\nauthor: "Chris Kempson"\nbase00: "2b303b"\nbase01: "343d46"\nbase02: "4f5b66"\nbase03: "65737e"
base04: "a7adba"\nbase05: "c0c5ce"\nbase06: "dfe1e8"\nbase07: "eff1f5"\nbase08: "bf616a"\nbase09: "d08770"\nbase0A: "ebcb8b"
base0B: "a3be8c"\nbase0C: "96b5b4"\nbase0D: "8fa1b3"\nbase0E: "b48ead"\nbase0F: "ab7967"`;
    const t = resolveTheme(fromBase16(yaml).spec);
    expect(t.id).toBe('base16-ocean');
    expect(t.colors['surface.field']).toBe('#2b303b');
    expect(t.colors['text.primary']).toBe('#c0c5ce');
    expect(t.colors['signal.warn']).toBe('#ebcb8b');
    expect(t.colors['accent.primary']).toBe('#8fa1b3');
  });
  test('tinted-theming layout (palette block) and terminal schemes import too', () => {
    const b = fromBase16({ name: 'X', variant: 'dark', palette: Object.fromEntries(
      ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09', '0A', '0B', '0C', '0D', '0E', '0F'].map((k, i) => [`base${k}`, `#${(i * 16).toString(16).padStart(2, '0').repeat(3)}`])) });
    expect(b.spec.type).toBe('dark');
    const term = fromTerminal({ name: 'Campbell', background: '#0c0c0c', foreground: '#cccccc', red: '#c50f1f', green: '#13a10e',
      yellow: '#c19c00', blue: '#0037da', purple: '#881798', cyan: '#3a96dd' });
    expect(resolveTheme(term.spec).colors['cable.mod']).toBe('#881798');
    expect(importTheme(JSON.stringify({ name: 'C', background: '#000000', foreground: '#ffffff', red: '#f00', green: '#0f0', yellow: '#ff0', blue: '#00f', magenta: '#f0f', cyan: '#0ff' })).spec.name).toBe('C');
  });
  test('derived music tokens: 12 clip colours, a velocity ramp that rises to the accent', () => {
    const t = resolveTheme(MAIA_DARK);
    const tracks = Array.from({ length: 12 }, (_, i) => t.colors[`track.${i}` as keyof typeof t.colors]);
    expect(new Set(tracks).size).toBe(12);
    expect(t.colors['velocity.4']).toBe(t.colors['accent.primary']);
    expect(contrast(t.colors['velocity.0'], t.colors['surface.field'])).toBeLessThan(contrast(t.colors['velocity.4'], t.colors['surface.field']));
  });
});

describe('bundled schemes', () => {
  const reg = new ThemeRegistry();
  const all = reg.list();
  test('every scheme resolves every token and has a credit with a licence and link', () => {
    for (const t of all) {
      for (const k of TOKENS) expect(t.colors[k], `${t.id} ${k}`).toMatch(/^#[0-9a-f]{6}([0-9a-f]{2})?$/);
      if (t.id === 'maia-dark') continue;
      const c = CREDITS.find((x) => x.id === t.credit);
      expect(c, t.id).toBeDefined();
      expect(c!.licence).toBe('MIT');
      expect(c!.url).toMatch(/^https:\/\//);
    }
  });
  test('dark schemes come first; the light ones exist but are marked light', () => {
    const firstLight = all.findIndex((t) => t.type === 'light');
    expect(all.slice(firstLight).every((t) => t.type === 'light')).toBe(true);
    expect(all.filter((t) => t.type === 'dark').length).toBeGreaterThanOrEqual(18);
    expect(all.find((t) => t.id === 'catppuccin-latte')?.type).toBe('light');
  });
  test('WCAG AA: primary text passes on every scheme, and derived (not scheme-written) text always passes', () => {
    for (const t of all) {
      const issues = checkContrast(t);
      const primary = issues.filter((i) => i.fg === 'text.primary' && i.bg === 'surface.field');
      expect(primary, t.id).toEqual([]);
      expect(issues.filter((i) => i.kind === 'text' && !i.authored && i.fg === 'text.dim'), t.id).toEqual([]);
    }
  });
  test('the contrast report in docs is current', () => {
    const { contrastReport } = ui;
    const doc = readFileSync(join(root, 'docs/themes-contrast.md'), 'utf8');
    expect(doc).toContain(contrastReport(all));
  });
  test('themeVars writes every token to its CSS variable, keeping merope names', () => {
    const v = themeVars(reg.get('nord')!);
    expect(v['--field']).toBe('#2e3440');
    expect(v['--ink']).toBe('#eceff4');
    expect(v['color-scheme']).toBe('dark');
    for (const k of TOKENS) expect(v[CSS_VAR[k]]).toBeDefined();
  });
  test('tokens.css defaults equal the maia dark theme', () => {
    const css = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
    const v = themeVars(resolveTheme(MAIA_DARK));
    for (const name of ['--accent', '--track-0', '--track-11', '--vel-2', '--cable-mod', '--meter-clip']) {
      expect(css, name).toContain(`${name}: ${v[name]}`);
    }
  });
  test('scheme count matches the docs table', () => {
    const doc = readFileSync(join(root, 'docs/themes.md'), 'utf8');
    for (const s of SCHEMES) expect(doc, s.id).toContain(s.name);
  });
});

describe('prefs: precedence and serialisation', () => {
  const has = (id: string) => ['nord', 'dracula', 'rose-pine', 'viviv-dark'].includes(id);
  test('engine beats app beats global beats default; unknown ids fall through', () => {
    let p = defaultThemePrefs();
    expect(resolveThemeId(p, { app: 'ozo', engine: 'sub37' }, has, 'viviv-dark')).toEqual({ id: 'viviv-dark', source: 'default' });
    p = setThemeChoice(p, 'global', 'nord');
    expect(resolveThemeId(p, { app: 'ozo', engine: 'sub37' }, has, 'viviv-dark')).toEqual({ id: 'nord', source: 'global' });
    p = setThemeChoice(p, { app: 'ozo' }, 'dracula');
    expect(resolveThemeId(p, { app: 'ozo', engine: 'sub37' }, has, 'viviv-dark').source).toBe('app');
    p = setThemeChoice(p, { engine: 'sub37' }, 'rose-pine');
    expect(resolveThemeId(p, { app: 'ozo', engine: 'sub37' }, has, 'viviv-dark')).toEqual({ id: 'rose-pine', source: 'engine' });
    expect(resolveThemeId(p, { app: 'ozo', engine: 'fm' }, has, 'viviv-dark').id).toBe('dracula');
    p = setThemeChoice(p, { engine: 'fm' }, 'uninstalled-theme');
    expect(resolveThemeId(p, { app: 'ozo', engine: 'fm' }, has, 'viviv-dark').id).toBe('dracula');
    p = setThemeChoice(p, { engine: 'sub37' }, null);
    expect(p.engines.sub37).toBeUndefined();
  });
  test('round-trips through JSON; junk falls back field by field', () => {
    let p = setThemeChoice(defaultThemePrefs(), { engine: 'pipip' }, 'nord');
    p = { ...p, wires: { ...applyWirePack('quiet'), thickness: 1 }, custom: [MAIA_DARK] };
    expect(parseThemePrefs(serializeThemePrefs(p))).toEqual(p);
    const junk = parseThemePrefs('{"global": 3, "engines": {"a": "nord", "b": 4}, "custom": [{"id": "x"}], "wires": {"thickness": 99, "pack": "nope"}}');
    expect(junk.global).toBe('');
    expect(junk.engines).toEqual({ a: 'nord' });
    expect(junk.custom).toEqual([]);
    expect(junk.wires.pack).toBe('classic');
    expect(junk.wires.thickness).toBe(8);
    expect(parseThemePrefs('not json')).toEqual(defaultThemePrefs());
  });
  test('the store saves to storage and tells subscribers', () => {
    const mem = new Map<string, string>();
    const storage = { getItem: (k: string) => mem.get(k) ?? null, setItem: (k: string, v: string) => void mem.set(k, v) };
    const store = createThemeStore(storage, 'k');
    let seen = '';
    store.subscribe((p) => { seen = p.global; });
    store.update((p) => setThemeChoice(p, 'global', 'nord'));
    expect(seen).toBe('nord');
    expect(createThemeStore(storage, 'k').get().global).toBe('nord');
  });
});

describe('wires', () => {
  const t = resolveTheme(MAIA_DARK);
  test('colour by signal, theme or mono; mono and theme fall back to dashes per signal', () => {
    const p = applyWirePack('classic');
    expect(wireStyle(p, 'mod', t).stroke).toBe(t.colors['cable.mod']);
    expect(wireStyle({ ...p, colorBy: 'theme' }, 'mod', t).stroke).toBe(t.colors['accent.primary']);
    expect(wireStyle({ ...p, colorBy: 'mono' }, 'gate', t).dash).toBe('2 4');
    expect(wireStyle(p, 'gate', t).dash).toBe('');
  });
  test('Reduce Motion stops pulse whatever the prefs say', () => {
    const s = wireStyle(applyWirePack('neon'), 'audio', t, { reducedMotion: true });
    expect(s.animate).toBe(false);
    expect(s.pulse).toBe(0);
  });
  test('packs are clamped data; the quiet pack really is quieter', () => {
    const quiet = WIRE_PACKS.find((p) => p.id === 'quiet')!.tunables, classic = WIRE_PACKS[0].tunables;
    expect(quiet.thickness).toBeLessThan(classic.thickness);
    expect(quiet.glow + quiet.pulse).toBeLessThan(classic.glow + classic.pulse);
    expect(normaliseWirePrefs({ pack: 'neon', sag: -1 }).sag).toBe(0);
    ui.registerWirePack({ id: 'test-pack', name: 'Test', note: '', tunables: { ...classic, thickness: 40 }, look: { ribbon: true } });
    expect(ui.wirePack('test-pack')!.tunables.thickness).toBe(8);
  });
  test('wirePath sags below a straight line', () => {
    expect(wirePath(0, 0, 300, 0, 0)).toBe('M 0 0 C 100 0, 200 0, 300 0');
    expect(wirePath(0, 0, 300, 0, 1)).toContain('C 100 135');
  });
});

describe('ThemePicker markup', () => {
  const reg = new ThemeRegistry();
  const html = (el: React.ReactElement) => renderToStaticMarkup(el);
  test('a listbox with the selected theme, an inherit row and credits', () => {
    const out = html(<ui.ThemePicker label="Theme" themes={reg.list()} value="nord" onChange={() => {}}
      inherit={{ label: 'Use global (Dracula)', theme: reg.get('dracula') }} />);
    expect(out).toContain('role="listbox"');
    expect(out).toMatch(/aria-selected="true"[^>]*>.*?Nord/);
    expect(out).toContain('Use global (Dracula)');
    expect(out).toContain('Scheme credits');
    expect(out).toContain('Light schemes (4), never the default');
    expect(out).not.toContain('Catppuccin Latte'); // light group starts closed
  });
  test('ThemeScope writes the token variables on its wrapper', () => {
    const out = html(<ui.ThemeScope theme={reg.get('nord')}><span>x</span></ui.ThemeScope>);
    expect(out).toContain('data-theme="nord"');
    expect(out).toContain('--field:#2e3440');
  });
  test('ThemeCredits links each project and its licence', () => {
    const out = html(<ui.ThemeCredits defaultOpen />);
    expect(out).toContain('href="https://github.com/catppuccin/catppuccin"');
    expect(out).toContain('MIT licence');
  });
  test('WirePreview draws four cables', () => {
    const out = html(<ui.WirePreview prefs={applyWirePack('classic')} theme={reg.get('nord')!} />);
    expect(out.match(/<circle/g)?.length).toBe(8);
  });
});
