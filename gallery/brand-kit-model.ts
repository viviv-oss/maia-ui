// The brand kit's data (15 Dec 2026): which tokens each part of the page shows, the fallback chains for tokens that may
// not exist in every brand yet, and the small pure helpers that turn a live token value into words and shapes.
// brand-kit.tsx draws the page from these; pure, so tests/gallery-brand-kit.test.ts checks them plainly.

/** A token to show, and what to fall back to when a brand (or an older tokens.css) does not set it. The first name in
 *  the chain that has a value is the one shown; the swatch paints var(first, var(second, ...)). */
export interface KitToken { label: string; chain: readonly string[]; note?: string }

const tk = (label: string, ...chain: string[]): KitToken => ({ label, chain });

/** Colour: the field and ink ramps, the hairlines, the accent, the holo spectrum and the status hues. `ink` groups show
 *  as letters on the field (an ink is a colour for text, and a light block would break the dark-only rule). */
export const COLOUR_GROUPS: readonly { id: string; title: string; blurb: string; as: 'fill' | 'ink'; tokens: readonly KitToken[] }[] = [
  {
    id: 'field', title: 'Field', blurb: 'The ground everything sits on, from the page to what floats.', as: 'fill',
    tokens: [tk('Field', '--field'), tk('Glass', '--glass'), tk('Glass strong', '--glass-strong'), tk('Raised', '--surface-raised', '--glass-strong'), tk('Overlay', '--surface-overlay', '--glass-strong')],
  },
  {
    id: 'ink', title: 'Ink', blurb: 'Text, from the words that matter to the ones that whisper.', as: 'ink',
    tokens: [tk('Ink', '--ink'), tk('Ink dim', '--ink-dim'), tk('Ink faint', '--ink-faint'), tk('Ink solid', '--ink-solid', '--ink')],
  },
  {
    id: 'hairline', title: 'Hairlines', blurb: 'Edges and dividers: structure, never decoration.', as: 'fill',
    tokens: [tk('Soft', '--hairline-soft'), tk('Hairline', '--hairline'), tk('Strong', '--hairline-strong', '--hairline'), tk('Hover', '--hairline-hover', '--hairline')],
  },
  {
    id: 'accent', title: 'Accent', blurb: 'One accent at a time: focus, selection and the value a control moves.', as: 'fill',
    tokens: [tk('Accent', '--accent'), tk('Accent 2', '--accent-2', '--accent'), tk('Focus', '--focus', '--accent'), tk('Selection', '--selection')],
  },
  {
    id: 'holo', title: 'Holo spectrum', blurb: 'The light along a divider, a grip, an arc. Three stops, one sheen.', as: 'fill',
    tokens: [tk('Holo 1', '--holo-1', '--divider-light', '--accent'), tk('Holo 2', '--holo-2', '--divider-light-2', '--accent-2'), tk('Holo 3', '--holo-3', '--divider-light-3', '--accent-2')],
  },
  {
    id: 'status', title: 'Status', blurb: 'Said once, quietly, with words beside the colour.', as: 'fill',
    tokens: [tk('Live', '--live'), tk('Info', '--info'), tk('Warn', '--warn'), tk('Error', '--error')],
  },
];

/** The type scale, top to bottom. `size` is a token or a plain size; `font` the family token. */
export const TYPE_SCALE: readonly { id: string; label: string; size: string; font: '--font' | '--mono'; weight: number; tracking?: string; caps?: boolean; sample: string }[] = [
  { id: 'display', label: 'Display', size: 'clamp(30px, 5vw, 44px)', font: '--font', weight: 600, tracking: '-0.035em', sample: 'Calm, quiet, precise' },
  { id: 'h1', label: 'Heading 1', size: '28px', font: '--font', weight: 600, tracking: '-0.025em', sample: 'Sessions you can hear' },
  { id: 'h2', label: 'Heading 2', size: '22px', font: '--font', weight: 600, tracking: '-0.02em', sample: 'The dock holds your tools' },
  { id: 'h3', label: 'Heading 3', size: '--text-xl', font: '--font', weight: 600, tracking: '-0.01em', sample: 'Routing and sends' },
  { id: 'body', label: 'Body', size: '--text-lg', font: '--font', weight: 400, sample: 'Every control says what it changes, right beside it.' },
  { id: 'small', label: 'Small', size: '--text-md', font: '--font', weight: 400, sample: 'Changes apply as you make them.' },
  { id: 'eyebrow', label: 'Eyebrow', size: '9.5px', font: '--font', weight: 600, tracking: '0.26em', caps: true, sample: 'Live session' },
  { id: 'mono', label: 'Numbers', size: '--text-lg', font: '--mono', weight: 500, sample: '124.0 BPM  -6.2 dB  00:42.180' },
  { id: 'caption', label: 'Caption', size: '--text-xs', font: '--font', weight: 400, sample: 'Recorded 15 Dec, 2:14 pm' },
];

/** The surface levels, back to front. */
export const SURFACES: readonly { id: string; label: string; role: string; fill: KitToken; border: readonly string[]; radius: readonly string[]; shadow?: readonly string[]; blur?: readonly string[] }[] = [
  { id: 'field', label: 'Page field', role: 'The page itself.', fill: tk('Field', '--surface-field', '--field'), border: ['--hairline-soft'], radius: ['--radius-card'] },
  { id: 'panel', label: 'Dock glass', role: 'Docks, sheets, side panels, cards.', fill: tk('Panel', '--surface-panel', '--panel-surface', '--glass'), border: ['--surface-panel-border', '--panel-surface-border', '--hairline'], radius: ['--surface-panel-radius', '--panel-surface-radius', '--radius-card'], shadow: ['--surface-panel-shadow', '--panel-surface-shadow'], blur: ['--surface-panel-blur', '--panel-surface-blur', '--blur-glass'] },
  { id: 'section', label: 'Inset section', role: 'A group inside a panel.', fill: tk('Section', '--surface-section', '--glass'), border: ['--surface-section-border', '--hairline-soft'], radius: ['--surface-section-radius', '--radius-field'] },
  { id: 'raised', label: 'Raised popover', role: 'Menus, popovers, toasts.', fill: tk('Raised', '--surface-raised', '--glass-strong'), border: ['--surface-raised-border', '--hairline-strong', '--hairline'], radius: ['--surface-raised-radius', '--radius-menu'], shadow: ['--surface-raised-shadow', '--shadow-card'], blur: ['--surface-raised-blur', '--blur-glass'] },
  { id: 'sunken', label: 'Sunken well', role: 'Fields, meters, wells.', fill: tk('Sunken', '--surface-sunken', '--field'), border: ['--surface-sunken-border', '--hairline-soft'], radius: ['--surface-sunken-radius', '--radius-field'] },
];

export const RADII: readonly KitToken[] = [
  tk('Row', '--radius-row'), tk('Field', '--radius-field'), tk('Menu', '--radius-menu'), tk('Card', '--radius-card'),
  tk('Panel', '--radius-panel'), tk('Sheet', '--radius-sheet'), tk('Pill', '--radius-pill'),
];

export const HAIRLINES: readonly KitToken[] = [tk('Soft', '--hairline-soft'), tk('Hairline', '--hairline'), tk('Strong', '--hairline-strong', '--hairline')];

export const SPACES: readonly KitToken[] = ['1', '2', '3', '4', '5', '6', '7'].map((n) => tk(`Space ${n}`, `--space-${n}`));

export const RHYTHM: readonly KitToken[] = [
  tk('Label gap', '--label-gap'), tk('Panel gap', '--panel-gap'), tk('Form gap', '--form-gap'), tk('Group gap', '--group-gap'),
  tk('Card pad', '--card-pad'), tk('Control height', '--control-height'),
];

/** Every token the page reads, once each, so one observer keeps them all live. */
export function kitTokenNames(): string[] {
  const names = new Set<string>(['--font', '--mono', '--ease', '--radius-scale', '--focus-ring', '--focus-ring-inset']);
  const add = (chain: readonly string[] | undefined) => chain?.forEach((n) => names.add(n));
  for (const g of COLOUR_GROUPS) for (const t of g.tokens) add(t.chain);
  for (const t of TYPE_SCALE) { if (t.size.startsWith('--')) names.add(t.size); names.add(t.font); }
  for (const s of SURFACES) { add(s.fill.chain); add(s.border); add(s.radius); add(s.shadow); add(s.blur); }
  for (const t of [...RADII, ...HAIRLINES, ...SPACES, ...RHYTHM]) add(t.chain);
  return [...names];
}

/** var(--a, var(--b, var(--c))): paints the first of a chain that is set. */
export function varChain(chain: readonly string[], last?: string): string {
  if (!chain.length) return last ?? 'initial';
  return chain.reduceRight<string | undefined>((inner, name) => (inner === undefined ? `var(${name})` : `var(${name}, ${inner})`), last) ?? 'initial';
}

/** A size token or a plain size, ready for CSS. */
export const sizeCss = (size: string) => (size.startsWith('--') ? `var(${size})` : size);

/** The first name in a chain that has a value, and that value ('' when none does). */
export function pick(values: Readonly<Record<string, string>>, chain: readonly string[]): { name: string; value: string; fallback: boolean } {
  for (let i = 0; i < chain.length; i++) {
    const v = (values[chain[i]!] ?? '').trim();
    if (v) return { name: chain[i]!, value: v, fallback: i > 0 };
  }
  return { name: chain[0] ?? '', value: '', fallback: false };
}

/** A live value made short and readable: "calc(14px * 1)" → "14px", whitespace folded, long stacks trimmed. */
export function readable(value: string, max = 48): string {
  let v = value.replace(/\s+/g, ' ').trim();
  if (!v) return '—';
  const calc = /^calc\(\s*(-?[\d.]+)px\s*\*\s*(-?[\d.]+)\s*\)$/.exec(v);
  if (calc) v = `${Math.round(Number(calc[1]) * Number(calc[2]) * 10) / 10}px`;
  return v.length > max ? `${v.slice(0, max - 1)}…` : v;
}

/** The four numbers of a cubic-bezier(), or null for a keyword or anything else. */
export function parseBezier(value: string): [number, number, number, number] | null {
  const m = /cubic-bezier\(\s*([^)]*)\)/.exec(value);
  if (!m) return null;
  const n = m[1]!.split(',').map((x) => Number(x.trim()));
  return n.length === 4 && n.every(Number.isFinite) ? (n as [number, number, number, number]) : null;
}

/** The --ease curve as an SVG path on a size × size square (y up), and the y span it needs (a springy curve overshoots). */
export function easePath(b: readonly [number, number, number, number], size = 100): { d: string; minY: number; maxY: number } {
  const [x1, y1, x2, y2] = b;
  const X = (x: number) => +(x * size).toFixed(2), Y = (y: number) => +((1 - y) * size).toFixed(2);
  return {
    d: `M0 ${Y(0)} C${X(x1)} ${Y(y1)} ${X(x2)} ${Y(y2)} ${X(1)} ${Y(1)}`,
    minY: Math.min(0, y1, y2), maxY: Math.max(1, y1, y2),
  };
}

/** The icons maia-ui exports: every function export whose name ends in Icon, sorted, with its plain name. */
export function iconExports(mod: Readonly<Record<string, unknown>>): { id: string; name: string }[] {
  return Object.keys(mod)
    .filter((k) => /^[A-Z]\w*Icon$/.test(k) && typeof mod[k] === 'function')
    .sort()
    .map((id) => ({ id, name: id.replace(/Icon$/, '').replace(/([a-z0-9])([A-Z])/g, '$1 $2') }));
}

/** The kit's nine parts, in page order (the jump chips and the tests read these). */
export const KIT_PARTS = [
  { id: 'cover', title: 'Cover' }, { id: 'colour', title: 'Colour' }, { id: 'type', title: 'Type' },
  { id: 'surfaces', title: 'Surfaces' }, { id: 'shape', title: 'Shape and space' }, { id: 'motion', title: 'Motion' },
  { id: 'focus', title: 'Focus and states' }, { id: 'icons', title: 'Icons' }, { id: 'in-use', title: 'In use' },
] as const;
