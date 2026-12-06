// maia-ui themes: the bundled colour schemes and their credits. New in maia-ui; the theme tokens they fill are merope's
// (@ snapshot/flow-engine, df1621e) plus the music tokens. Every scheme below is open source under a licence that allows
// reuse with attribution (checked 6 Dec 2026, LICENSE files read on GitHub); each one names its credit, and the credit
// travels with the theme into every picker. Palette values are the projects' published hex values.
//
// Logos: none are bundled. No project below publishes logo terms beyond its code licence (One Dark defers to GitHub's
// logo guidelines), so the picker shows the name, licence and a link, and a monogram swatch in place of a logo.

import { fromBase16 } from './import';
import { resolveTheme, type Palette, type Theme, type ThemeSpec } from './tokens';

export interface Credit {
  id: string;
  project: string;
  /** As written in the project's LICENSE. */
  author: string;
  /** SPDX id. */
  licence: string;
  url: string;
  licenceUrl: string;
  /** A bundled logo path, only when the project's brand terms allow it. */
  logo: string | null;
  /** Why there is or isn't a logo, and anything unusual about the licence. */
  note?: string;
}

export const CREDITS: readonly Credit[] = [
  { id: 'catppuccin', project: 'Catppuccin', author: 'Catppuccin', licence: 'MIT', url: 'https://github.com/catppuccin/catppuccin',
    licenceUrl: 'https://github.com/catppuccin/catppuccin/blob/main/LICENSE', logo: null, note: 'No logo terms published; logo not bundled.' },
  { id: 'dracula', project: 'Dracula', author: 'Dracula Theme (Zeno Rocha and contributors)', licence: 'MIT', url: 'https://draculatheme.com',
    licenceUrl: 'https://github.com/dracula/dracula-theme/blob/main/LICENSE', logo: null, note: 'No logo terms published; logo not bundled.' },
  { id: 'nord', project: 'Nord', author: 'Sven Greb', licence: 'MIT', url: 'https://www.nordtheme.com',
    licenceUrl: 'https://github.com/nordtheme/nord/blob/develop/license', logo: null, note: 'Logos live in nordtheme/assets; not bundled.' },
  { id: 'gruvbox', project: 'Gruvbox', author: 'Pavel Pertsev (morhetz)', licence: 'MIT', url: 'https://github.com/morhetz/gruvbox',
    licenceUrl: 'https://github.com/morhetz/gruvbox#license', logo: null,
    note: 'The README states MIT/X11; the repo has no LICENSE file.' },
  { id: 'tokyo-night', project: 'Tokyo Night', author: 'Enkia', licence: 'MIT', url: 'https://github.com/tokyo-night/tokyo-night-vscode-theme',
    licenceUrl: 'https://github.com/tokyo-night/tokyo-night-vscode-theme/blob/master/LICENSE.txt', logo: null,
    note: 'Its Tokyo Tower icon is a third-party Smashicons image; not bundled.' },
  { id: 'rose-pine', project: 'Rosé Pine', author: 'Rosé Pine', licence: 'MIT', url: 'https://rosepinetheme.com',
    licenceUrl: 'https://github.com/rose-pine/rose-pine-theme/blob/main/LICENSE', logo: null, note: 'Brand assets have no stated terms; not bundled.' },
  { id: 'solarized', project: 'Solarized', author: 'Ethan Schoonover', licence: 'MIT', url: 'https://ethanschoonover.com/solarized/',
    licenceUrl: 'https://github.com/altercation/solarized/blob/master/LICENSE', logo: null },
  { id: 'one-dark', project: 'One Dark (Atom)', author: 'GitHub Inc.', licence: 'MIT', url: 'https://github.com/atom/atom/tree/master/packages/one-dark-syntax',
    licenceUrl: 'https://github.com/atom/atom/blob/master/LICENSE.md', logo: null, note: 'Atom logos follow GitHub\'s logo guidelines; not bundled.' },
  { id: 'ayu', project: 'Ayu', author: 'Konstantin Pschera', licence: 'MIT', url: 'https://github.com/ayu-theme/ayu-colors',
    licenceUrl: 'https://github.com/ayu-theme/ayu-colors/blob/master/license', logo: null },
  { id: 'everforest', project: 'Everforest', author: 'sainnhe', licence: 'MIT', url: 'https://github.com/sainnhe/everforest',
    licenceUrl: 'https://github.com/sainnhe/everforest/blob/master/LICENSE', logo: null },
  { id: 'kanagawa', project: 'Kanagawa', author: 'Tommaso Laurenzi (rebelot)', licence: 'MIT', url: 'https://github.com/rebelot/kanagawa.nvim',
    licenceUrl: 'https://github.com/rebelot/kanagawa.nvim/blob/master/LICENSE', logo: null },
  { id: 'base16', project: 'base16 schemes (Tinted Theming)', author: 'Chris Kempson (schemes); Tinted Theming (collection)', licence: 'MIT',
    url: 'https://github.com/tinted-theming/schemes', licenceUrl: 'https://github.com/tinted-theming/schemes/blob/spec-0.11/LICENSE', logo: null },
];

/** Looked at and left out, with the reason (shown in the docs, not the picker). */
export const NOT_BUNDLED = [
  { project: 'Monokai (original)', reason: 'No open licence: monokai.com states none (Monokai Pro is commercial).' },
  { project: 'VS Code Monokai', reason: 'Marked MIT in microsoft/vscode, but its upstream (Colorsublime) was not checked; left out until it is.' },
  { project: 'base16 Default Dark', reason: 'The scheme file could not be fetched to confirm its author line.' },
] as const;

const P = (bg: string, fg: string, accent: string, hues: [string, string, string, string, string, string, string, string],
  extra: Partial<Palette> = {}): Palette => {
  const [red, orange, yellow, green, cyan, blue, purple, pink] = hues;
  return { bg, fg, accent, red, orange, yellow, green, cyan, blue, purple, pink, ...extra };
};

const spec = (id: string, name: string, type: 'dark' | 'light', credit: string, palette: Palette, family = credit): ThemeSpec =>
  ({ id, name, type, family, credit, palette });

/** Catppuccin flavours share one shape: 14 accents, three text greys, three surfaces. */
const catppuccin = (id: string, name: string, type: 'dark' | 'light', c: Record<string, string>) => spec(id, name, type, 'catppuccin',
  P(c.base, c.text, c.mauve, [c.red, c.peach, c.yellow, c.green, c.sky, c.blue, c.mauve, c.pink], {
    bgAlt: c.mantle, overlay: c.surface0, fgDim: c.subtext1, fgFaint: c.overlay1, accent2: c.lavender,
    track: [c.red, c.peach, c.yellow, c.green, c.teal, c.sky, c.sapphire, c.blue, c.lavender, c.mauve, c.pink, c.flamingo],
  }));

const base16 = (id: string, scheme: string, b: string[]) => fromBase16(
  { scheme, author: 'Chris Kempson', ...Object.fromEntries(b.map((v, i) => [`base0${i.toString(16).toUpperCase()}`, v])) },
  { id, credit: 'base16', family: 'base16' }).spec;

export const SCHEMES: readonly ThemeSpec[] = [
  catppuccin('catppuccin-mocha', 'Catppuccin Mocha', 'dark', {
    base: '#1e1e2e', mantle: '#181825', surface0: '#313244', text: '#cdd6f4', subtext1: '#bac2de', overlay1: '#7f849c',
    rosewater: '#f5e0dc', flamingo: '#f2cdcd', pink: '#f5c2e7', mauve: '#cba6f7', red: '#f38ba8', peach: '#fab387',
    yellow: '#f9e2af', green: '#a6e3a1', teal: '#94e2d5', sky: '#89dceb', sapphire: '#74c7ec', blue: '#89b4fa', lavender: '#b4befe' }),
  catppuccin('catppuccin-macchiato', 'Catppuccin Macchiato', 'dark', {
    base: '#24273a', mantle: '#1e2030', surface0: '#363a4f', text: '#cad3f5', subtext1: '#b8c0e0', overlay1: '#8087a2',
    rosewater: '#f4dbd6', flamingo: '#f0c6c6', pink: '#f5bde6', mauve: '#c6a0f6', red: '#ed8796', peach: '#f5a97f',
    yellow: '#eed49f', green: '#a6da95', teal: '#8bd5ca', sky: '#91d7e3', sapphire: '#7dc4e4', blue: '#8aadf4', lavender: '#b7bdf8' }),
  catppuccin('catppuccin-frappe', 'Catppuccin Frappé', 'dark', {
    base: '#303446', mantle: '#292c3c', surface0: '#414559', text: '#c6d0f5', subtext1: '#b5bfe2', overlay1: '#838ba7',
    rosewater: '#f2d5cf', flamingo: '#eebebe', pink: '#f4b8e4', mauve: '#ca9ee6', red: '#e78284', peach: '#ef9f76',
    yellow: '#e5c890', green: '#a6d189', teal: '#81c8be', sky: '#99d1db', sapphire: '#85c1dc', blue: '#8caaee', lavender: '#babbf1' }),
  spec('dracula', 'Dracula', 'dark', 'dracula',
    P('#282a36', '#f8f8f2', '#bd93f9', ['#ff5555', '#ffb86c', '#f1fa8c', '#50fa7b', '#8be9fd', '#6272a4', '#bd93f9', '#ff79c6'],
      { bgAlt: '#21222c', overlay: '#44475a', fgFaint: '#6272a4', accent2: '#ff79c6', blue: '#8be9fd', selection: '#44475a' })),
  spec('nord', 'Nord', 'dark', 'nord',
    P('#2e3440', '#eceff4', '#88c0d0', ['#bf616a', '#d08770', '#ebcb8b', '#a3be8c', '#8fbcbb', '#81a1c1', '#b48ead', '#c895bf'],
      { bgAlt: '#3b4252', overlay: '#434c5e', fgDim: '#d8dee9', fgFaint: '#7b88a1', accent2: '#5e81ac', selection: '#434c5e' })),
  spec('gruvbox-dark', 'Gruvbox Dark', 'dark', 'gruvbox',
    P('#282828', '#ebdbb2', '#fabd2f', ['#fb4934', '#fe8019', '#fabd2f', '#b8bb26', '#8ec07c', '#83a598', '#d3869b', '#e8a3b5'],
      { bgAlt: '#3c3836', overlay: '#504945', fgDim: '#d5c4a1', fgFaint: '#a89984', accent2: '#8ec07c' })),
  spec('gruvbox-dark-hard', 'Gruvbox Dark Hard', 'dark', 'gruvbox',
    P('#1d2021', '#ebdbb2', '#fe8019', ['#fb4934', '#fe8019', '#fabd2f', '#b8bb26', '#8ec07c', '#83a598', '#d3869b', '#e8a3b5'],
      { bgAlt: '#282828', overlay: '#3c3836', fgDim: '#d5c4a1', fgFaint: '#a89984', accent2: '#fabd2f' })),
  spec('tokyo-night', 'Tokyo Night', 'dark', 'tokyo-night',
    P('#1a1b26', '#c0caf5', '#7aa2f7', ['#f7768e', '#ff9e64', '#e0af68', '#9ece6a', '#7dcfff', '#7aa2f7', '#bb9af7', '#c49ae0'],
      { bgAlt: '#16161e', overlay: '#292e42', fgDim: '#a9b1d6', fgFaint: '#565f89', accent2: '#bb9af7',
        track: ['#f7768e', '#ff9e64', '#e0af68', '#9ece6a', '#73daca', '#1abc9c', '#7dcfff', '#2ac3de', '#7aa2f7', '#9d7cd8', '#bb9af7', '#db4b4b'] })),
  spec('tokyo-night-storm', 'Tokyo Night Storm', 'dark', 'tokyo-night',
    P('#24283b', '#c0caf5', '#7aa2f7', ['#f7768e', '#ff9e64', '#e0af68', '#9ece6a', '#7dcfff', '#7aa2f7', '#bb9af7', '#c49ae0'],
      { bgAlt: '#1f2335', overlay: '#292e42', fgDim: '#a9b1d6', fgFaint: '#565f89', accent2: '#bb9af7' })),
  spec('rose-pine', 'Rosé Pine', 'dark', 'rose-pine',
    P('#191724', '#e0def4', '#c4a7e7', ['#eb6f92', '#ebbcba', '#f6c177', '#3e8fb0', '#9ccfd8', '#31748f', '#c4a7e7', '#eb6f92'],
      { bgAlt: '#1f1d2e', overlay: '#26233a', fgDim: '#908caa', fgFaint: '#6e6a86', accent2: '#ebbcba', selection: '#403d52',
        green: '#9ccfd8', track: ['#eb6f92', '#ebbcba', '#f6c177', '#9ccfd8', '#31748f', '#c4a7e7', '#e0a2b5', '#f2d1a0', '#5fa8c4', '#b8e0e6', '#d7c0f0', '#a98fd0'] })),
  spec('rose-pine-moon', 'Rosé Pine Moon', 'dark', 'rose-pine',
    P('#232136', '#e0def4', '#c4a7e7', ['#eb6f92', '#ea9a97', '#f6c177', '#9ccfd8', '#9ccfd8', '#3e8fb0', '#c4a7e7', '#eb6f92'],
      { bgAlt: '#2a273f', overlay: '#393552', fgDim: '#908caa', fgFaint: '#6e6a86', accent2: '#ea9a97', selection: '#44415a' })),
  spec('solarized-dark', 'Solarized Dark', 'dark', 'solarized',
    P('#002b36', '#93a1a1', '#268bd2', ['#dc322f', '#cb4b16', '#b58900', '#859900', '#2aa198', '#268bd2', '#6c71c4', '#d33682'],
      { bgAlt: '#073642', overlay: '#073642', fgDim: '#839496', fgFaint: '#586e75', accent2: '#2aa198' })),
  spec('one-dark', 'One Dark', 'dark', 'one-dark',
    P('#282c34', '#abb2bf', '#61afef', ['#e06c75', '#d19a66', '#e5c07b', '#98c379', '#56b6c2', '#61afef', '#c678dd', '#e38fb1'],
      { bgAlt: '#21252b', overlay: '#2c313c', fgFaint: '#5c6370', accent2: '#c678dd', selection: '#3e4451' })),
  spec('ayu-dark', 'Ayu Dark', 'dark', 'ayu',
    P('#0d1017', '#bfbdb6', '#e6b450', ['#f07178', '#ff8f40', '#ffb454', '#aad94c', '#95e6cb', '#59c2ff', '#d2a6ff', '#f29668'],
      { bgAlt: '#0b0e14', overlay: '#131721', fgFaint: '#636a72', accent2: '#39bae6' })),
  spec('ayu-mirage', 'Ayu Mirage', 'dark', 'ayu',
    P('#242936', '#cccac2', '#ffcc66', ['#f28779', '#ffad66', '#ffd173', '#d5ff80', '#95e6cb', '#73d0ff', '#dfbfff', '#f29e74'],
      { bgAlt: '#1f2430', overlay: '#2d3340', fgFaint: '#707a8c', accent2: '#5ccfe6' })),
  spec('everforest-dark', 'Everforest Dark', 'dark', 'everforest',
    P('#2d353b', '#d3c6aa', '#a7c080', ['#e67e80', '#e69875', '#dbbc7f', '#a7c080', '#83c092', '#7fbbb3', '#d699b6', '#e0a3bd'],
      { bgAlt: '#232a2e', overlay: '#3d484d', fgDim: '#9da9a0', fgFaint: '#859289', accent2: '#83c092' })),
  spec('kanagawa-wave', 'Kanagawa Wave', 'dark', 'kanagawa',
    P('#1f1f28', '#dcd7ba', '#7e9cd8', ['#e46876', '#ffa066', '#e6c384', '#98bb6c', '#7aa89f', '#7e9cd8', '#957fb8', '#d27e99'],
      { bgAlt: '#16161d', overlay: '#2a2a37', fgDim: '#c8c093', fgFaint: '#727169', accent2: '#957fb8',
        track: ['#e46876', '#ffa066', '#e6c384', '#98bb6c', '#7aa89f', '#a3d4d5', '#7fb4ca', '#7e9cd8', '#938aa9', '#957fb8', '#d27e99', '#c0a36e'] })),
  base16('base16-ocean', 'Ocean', ['#2b303b', '#343d46', '#4f5b66', '#65737e', '#a7adba', '#c0c5ce', '#dfe1e8', '#eff1f5',
    '#bf616a', '#d08770', '#ebcb8b', '#a3be8c', '#96b5b4', '#8fa1b3', '#b48ead', '#ab7967']),
  base16('base16-eighties', 'Eighties', ['#2d2d2d', '#393939', '#515151', '#747369', '#a09f93', '#d3d0c8', '#e8e6df', '#f2f0ec',
    '#f2777a', '#f99157', '#ffcc66', '#99cc99', '#66cccc', '#6699cc', '#cc99cc', '#d27b53']),
  base16('base16-tomorrow-night', 'Tomorrow Night', ['#1d1f21', '#282a2e', '#373b41', '#969896', '#b4b7b4', '#c5c8c6', '#e0e0e0', '#ffffff',
    '#cc6666', '#de935f', '#f0c674', '#b5bd68', '#8abeb7', '#81a2be', '#b294bb', '#a3685a']),
  // Light variants, for other people. Never a default; the picker keeps them in a closed, marked group.
  catppuccin('catppuccin-latte', 'Catppuccin Latte', 'light', {
    base: '#eff1f5', mantle: '#e6e9ef', surface0: '#ccd0da', text: '#4c4f69', subtext1: '#5c5f77', overlay1: '#8c8fa1',
    rosewater: '#dc8a78', flamingo: '#dd7878', pink: '#ea76cb', mauve: '#8839ef', red: '#d20f39', peach: '#fe640b',
    yellow: '#df8e1d', green: '#40a02b', teal: '#179299', sky: '#04a5e5', sapphire: '#209fb5', blue: '#1e66f5', lavender: '#7287fd' }),
  spec('rose-pine-dawn', 'Rosé Pine Dawn', 'light', 'rose-pine',
    P('#faf4ed', '#575279', '#907aa9', ['#b4637a', '#d7827e', '#ea9d34', '#56949f', '#56949f', '#286983', '#907aa9', '#b4637a'],
      { bgAlt: '#fffaf3', overlay: '#f2e9e1', fgDim: '#797593', fgFaint: '#9893a5', accent2: '#d7827e' })),
  spec('solarized-light', 'Solarized Light', 'light', 'solarized',
    P('#fdf6e3', '#586e75', '#268bd2', ['#dc322f', '#cb4b16', '#b58900', '#859900', '#2aa198', '#268bd2', '#6c71c4', '#d33682'],
      { bgAlt: '#eee8d5', overlay: '#eee8d5', fgDim: '#657b83', fgFaint: '#93a1a1', accent2: '#2aa198' })),
  spec('gruvbox-light', 'Gruvbox Light', 'light', 'gruvbox',
    P('#fbf1c7', '#3c3836', '#b57614', ['#9d0006', '#af3a03', '#b57614', '#79740e', '#427b58', '#076678', '#8f3f71', '#b0577f'],
      { bgAlt: '#ebdbb2', overlay: '#d5c4a1', fgDim: '#504945', fgFaint: '#7c6f64', accent2: '#427b58' })),
];

/** maia-ui's own neutral theme: the tokens in tokens.css as a scheme. Brand-neutral; apps bring their own default. */
export const MAIA_DARK: ThemeSpec = {
  id: 'maia-dark', name: 'maia dark', type: 'dark', family: 'maia',
  palette: P('#040405', '#f6f6f3', '#8fb3ff', ['#ff8f8f', '#ffb27a', '#ffc97a', '#8affc1', '#7fe0d0', '#8fb3ff', '#c79bff', '#ff9bd2'],
    { bgAlt: '#0c0c0f', overlay: '#141418', accent2: '#c79bff' }),
};

export const creditFor = (theme: { credit?: string }) => CREDITS.find((c) => c.id === theme.credit);

/** A registry of resolved themes: the bundled schemes plus whatever an app adds (its brand default, user imports). */
export class ThemeRegistry {
  private map = new Map<string, Theme>();
  constructor(specs: readonly ThemeSpec[] = [MAIA_DARK, ...SCHEMES]) { specs.forEach((s) => this.add(s)); }
  add(spec: ThemeSpec): Theme { const t = resolveTheme(spec); this.map.set(t.id, t); return t; }
  get(id: string | undefined): Theme | undefined { return id ? this.map.get(id) : undefined; }
  has(id: string | undefined): boolean { return !!id && this.map.has(id); }
  /** Dark first, then light; each in insertion order. */
  list(): Theme[] { const all = [...this.map.values()]; return [...all.filter((t) => t.type === 'dark'), ...all.filter((t) => t.type === 'light')]; }
}
