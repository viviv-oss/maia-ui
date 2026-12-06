// maia-ui themes: importers. A VS Code colour theme (JSON or JSONC), a base16 / base24 scheme (YAML text or object, old
// or tinted-theming layout) and a terminal scheme (Windows Terminal / iTerm-style names) each become a ThemeSpec whose
// palette feeds resolveTheme, so the music tokens are derived the same way for all of them. New in maia-ui, for the
// merope-derived tokens @ snapshot/flow-engine (df1621e).

import { isDark, isHex, mix, normHex, opaque } from './colour';
import { isTokenKey, type Palette, type ThemeSpec, type ThemeType, type TokenKey } from './tokens';

export const slug = (s: string) =>
  s.normalize('NFKD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'theme';

/** Parse JSON with // and /* comments and trailing commas (VS Code theme files are JSONC). Strings are left alone. */
export function parseJsonc(text: string): unknown {
  let out = '', i = 0, inStr = false;
  while (i < text.length) {
    const ch = text[i], nx = text[i + 1];
    if (inStr) {
      out += ch;
      if (ch === '\\') { out += nx ?? ''; i += 2; continue; }
      if (ch === '"') inStr = false;
      i++;
    } else if (ch === '"') { inStr = true; out += ch; i++; }
    else if (ch === '/' && nx === '/') { while (i < text.length && text[i] !== '\n') i++; }
    else if (ch === '/' && nx === '*') { i += 2; while (i < text.length && !(text[i] === '*' && text[i + 1] === '/')) i++; i += 2; }
    else { out += ch; i++; }
  }
  return JSON.parse(out.replace(/,(\s*[}\]])/g, '$1'));
}

const hexOr = (...vals: unknown[]): string | undefined => {
  for (const v of vals) if (isHex(v)) return normHex(v as string);
  return undefined;
};

/** A VS Code theme's `tokenColors` foreground for the first matching scope (exact or prefix). */
function scopeColor(tokenColors: unknown, scopes: string[]): string | undefined {
  if (!Array.isArray(tokenColors)) return undefined;
  for (const want of scopes) {
    for (const rule of tokenColors as { scope?: string | string[]; settings?: { foreground?: string } }[]) {
      const list = Array.isArray(rule?.scope) ? rule.scope : typeof rule?.scope === 'string' ? rule.scope.split(',') : [];
      if (list.some((s) => s.trim() === want || s.trim().startsWith(want + '.')) && isHex(rule.settings?.foreground)) {
        return normHex(rule.settings!.foreground!);
      }
    }
  }
  return undefined;
}

export interface ImportResult { spec: ThemeSpec; notes: string[] }

/** Map a VS Code colour theme onto our tokens. Uses the editor and workbench colours for surfaces and text, the
 *  terminal ANSI colours for hues (falling back to syntax scopes, then to fixed hues), and keeps any of our own dotted
 *  keys (`track.3`, `cable.audio`) found in `colors` as explicit values. */
export function fromVSCode(input: string | Record<string, unknown>, opts: { id?: string; credit?: string; family?: string } = {}): ImportResult {
  const json = (typeof input === 'string' ? parseJsonc(input) : input) as {
    name?: string; type?: string; colors?: Record<string, string>; tokenColors?: unknown;
  };
  const c = json.colors ?? {};
  const notes: string[] = [];
  const bgRaw = hexOr(c['editor.background'], c['background'], c['sideBar.background']);
  if (!bgRaw) notes.push('no editor.background; used a dark default');
  const bg = opaque(bgRaw ?? '#1e1e1e');
  const fg = opaque(hexOr(c['editor.foreground'], c['foreground']) ?? (isDark(bg) ? '#d4d4d4' : '#1f1f1f'), bg);
  const tc = json.tokenColors;
  const flat = (v: string | undefined) => (v ? opaque(v, bg) : undefined);
  const hue = (ansi: string, scopes: string[], fixed: string) => {
    const v = flat(hexOr(c[`terminal.ansi${ansi}`], c[`terminal.ansiBright${ansi}`])) ?? scopeColor(tc, scopes);
    if (!v) notes.push(`${ansi.toLowerCase()} not in theme; used a stock hue`);
    return v ?? mix(fixed, fg, 0.15);
  };
  const red = hue('Red', ['invalid', 'markup.deleted', 'variable.language'], '#e06c75');
  const yellow = hue('Yellow', ['entity.name.type', 'support.type', 'constant.numeric'], '#e5c07b');
  const green = hue('Green', ['string', 'markup.inserted'], '#98c379');
  const blue = hue('Blue', ['entity.name.function', 'support.function'], '#61afef');
  const purple = hue('Magenta', ['keyword', 'storage'], '#c678dd');
  const cyan = hue('Cyan', ['support.type.property-name', 'constant.character.escape', 'string.regexp'], '#56b6c2');
  const orange = scopeColor(tc, ['constant.numeric', 'constant.language']) ?? mix(red, yellow, 0.5);
  const pink = flat(hexOr(c['terminal.ansiBrightMagenta'])) ?? mix(purple, red, 0.45);
  const palette: Palette = {
    bg, fg, red, orange, yellow, green, cyan, blue, purple, pink,
    bgAlt: flat(hexOr(c['sideBar.background'], c['editorWidget.background'], c['panel.background'])),
    overlay: flat(hexOr(c['editorWidget.background'], c['dropdown.background'], c['list.hoverBackground'])),
    fgDim: flat(hexOr(c['descriptionForeground'], c['tab.inactiveForeground'], c['sideBar.foreground'])),
    fgFaint: flat(hexOr(c['editorLineNumber.foreground'])),
    accent: flat(hexOr(c['focusBorder'], c['button.background'], c['activityBarBadge.background'], c['textLink.foreground'])) ?? blue,
    accent2: flat(hexOr(c['textLink.foreground'], c['badge.background'])),
    selection: hexOr(c['editor.selectionBackground']),
  };
  const colors: Partial<Record<TokenKey, string>> = {};
  for (const [k, v] of Object.entries(c)) if (isTokenKey(k) && isHex(v)) colors[k] = normHex(v);
  const type: ThemeType = json.type === 'light' || json.type === 'hcLight' ? 'light'
    : json.type === 'dark' || json.type === 'hc' || json.type === 'hcDark' ? 'dark' : isDark(bg) ? 'dark' : 'light';
  const name = json.name ?? 'Imported theme';
  return { spec: { id: opts.id ?? slug(name), name, type, family: opts.family, credit: opts.credit, palette, colors }, notes };
}

const B16 = ['00', '01', '02', '03', '04', '05', '06', '07', '08', '09', '0A', '0B', '0C', '0D', '0E', '0F'] as const;

/** Read the flat `key: "value"` YAML a base16 / base24 scheme file uses (both the old layout and tinted-theming's
 *  `palette:` block). Not a general YAML parser. */
export function parseSchemeYaml(text: string): Record<string, string> {
  const out: Record<string, string> = {};
  for (const line of text.split(/\r?\n/)) {
    const m = /^\s*([A-Za-z0-9_-]+)\s*:\s*"?([^"#\n]*?)"?\s*(#.*)?$/.exec(line);
    if (m && m[2] !== '') out[m[1]] = m[2].trim();
  }
  return out;
}

/** Map a base16 (or base24) scheme: base00 background, 01 raised, 02 selection, 03 comments, 04 dim text,
 *  05 text, 08-0E the hues; 0F (brown, deprecated) is ignored and pink is derived. */
export function fromBase16(input: string | Record<string, unknown>, opts: { id?: string; credit?: string; family?: string } = {}): ImportResult {
  const raw = typeof input === 'string' ? parseSchemeYaml(input) : (input as Record<string, unknown>);
  const flat: Record<string, unknown> = { ...raw, ...((raw.palette as Record<string, unknown>) ?? {}) };
  const get = (k: string) => {
    const v = flat[`base${k}`] ?? flat[`base${k.toLowerCase()}`];
    if (!isHex(v)) throw new Error(`base16 scheme is missing base${k}`);
    return normHex(v as string);
  };
  const b = Object.fromEntries(B16.map((k) => [k, get(k)])) as Record<(typeof B16)[number], string>;
  const name = String(flat.name ?? flat.scheme ?? 'base16 scheme');
  const variant = String(flat.variant ?? '');
  const type: ThemeType = variant === 'light' ? 'light' : variant === 'dark' ? 'dark' : isDark(b['00']) ? 'dark' : 'light';
  const palette: Palette = {
    bg: b['00'], bgAlt: b['01'], overlay: b['02'], selection: b['02'], fgFaint: b['03'], fgDim: b['04'], fg: b['05'],
    red: b['08'], orange: b['09'], yellow: b['0A'], green: b['0B'], cyan: b['0C'], blue: b['0D'], purple: b['0E'],
    pink: mix(b['0E'], b['08'], 0.45), accent: b['0D'], accent2: b['0E'],
  };
  return { spec: { id: opts.id ?? `base16-${slug(name)}`, name, type, family: opts.family ?? 'base16', credit: opts.credit, palette }, notes: [] };
}

/** Map a terminal scheme with Windows Terminal / iTerm-style names (background, foreground, black … brightWhite,
 *  `purple` or `magenta`). */
export function fromTerminal(input: string | Record<string, unknown>, opts: { id?: string; credit?: string; family?: string } = {}): ImportResult {
  const t = (typeof input === 'string' ? parseJsonc(input) : input) as Record<string, string>;
  const need = (...ks: string[]) => {
    const v = hexOr(...ks.map((k) => t[k]));
    if (!v) throw new Error(`terminal scheme is missing ${ks[0]}`);
    return v;
  };
  const bg = need('background'), fg = need('foreground');
  const red = need('red'), yellow = need('yellow'), green = need('green'), blue = need('blue'), cyan = need('cyan');
  const purple = need('purple', 'magenta');
  const palette: Palette = {
    bg, fg, red, yellow, green, blue, cyan, purple,
    orange: mix(red, yellow, 0.5),
    pink: hexOr(t.brightPurple, t.brightMagenta) ?? mix(purple, red, 0.45),
    fgDim: hexOr(t.white), fgFaint: hexOr(t.brightBlack),
    accent: blue,
    selection: hexOr(t.selectionBackground),
  };
  const name = t.name ?? 'Terminal scheme';
  const type: ThemeType = isDark(bg) ? 'dark' : 'light';
  return { spec: { id: opts.id ?? slug(name), name, type, family: opts.family, credit: opts.credit, palette }, notes: [] };
}

/** Guess the format and import. */
export function importTheme(text: string, opts: { id?: string; credit?: string } = {}): ImportResult {
  const trimmed = text.trim();
  if (/^\s*[{[]/.test(trimmed)) {
    const json = parseJsonc(trimmed) as Record<string, unknown>;
    if (json.palette && typeof json.palette === 'object' && 'bg' in (json.palette as object)) {
      return { spec: json as unknown as ThemeSpec, notes: [] };
    }
    if ('base00' in json || (json.palette && 'base00' in (json.palette as object))) return fromBase16(json, opts);
    if ('colors' in json || 'tokenColors' in json) return fromVSCode(json, opts);
    if ('background' in json && 'red' in json) return fromTerminal(json, opts);
    throw new Error('Not a theme this importer knows (VS Code, base16, terminal or maia theme JSON)');
  }
  return fromBase16(trimmed, opts);
}
