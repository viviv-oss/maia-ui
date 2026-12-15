// The Playground's model (gallery, 15 Dec 2026): which components can go in a panel and their props as PropFields
// specs, the panel's state (brand, width, frame, items, your token changes), how it saves to a link and to
// localStorage, and the code it copies as. The drawing is playground.tsx; this file has no React so it tests plainly.
import { BRANDS, brandCss, brandTokens, fieldDefaults, type BrandId, type FieldSpec, type FieldValues } from '../src/index';

export type Kind = 'dial' | 'knob' | 'slider' | 'select' | 'segmented' | 'toggle' | 'divider' | 'button' | 'play' | 'text' | 'color' | 'xy' | 'heading';

const opts = (...xs: string[]) => xs.map((x) => ({ value: x, label: x[0].toUpperCase() + x.slice(1) }));
const label = (d: string): FieldSpec => ({ kind: 'text', id: 'label', label: 'Label', default: d });

export interface Entry {
  kind: Kind;
  name: string;
  /** The maia-ui component it is, for the code. */
  component: string;
  fields: FieldSpec[];
}

/** Every component the Playground can add, with the props you can change. */
export const REGISTRY: readonly Entry[] = [
  { kind: 'dial', name: 'Dial', component: 'Dial', fields: [label('Drive'),
    { kind: 'number', id: 'value', label: 'Value', min: 0, max: 100, step: 1, default: 40 },
    { kind: 'number', id: 'size', label: 'Size', min: 32, max: 120, step: 2, unit: 'px', default: 64 },
    { kind: 'bool', id: 'disabled', label: 'Disabled' }] },
  { kind: 'knob', name: 'Knob', component: 'Param', fields: [label('Zoom'),
    { kind: 'number', id: 'value', label: 'Value', min: 0.5, max: 3, step: 0.05, default: 1 },
    { kind: 'choice', id: 'look', label: 'Look', options: opts('hardware', 'line'), control: 'segmented' },
    { kind: 'choice', id: 'layout', label: 'Layout', options: opts('beside', 'stacked'), control: 'segmented' },
    { kind: 'text', id: 'unit', label: 'Unit', default: '×' }] },
  { kind: 'slider', name: 'Slider', component: 'Slider', fields: [label('Cutoff'),
    { kind: 'number', id: 'value', label: 'Value', min: 0, max: 100, step: 1, default: 60 },
    { kind: 'choice', id: 'look', label: 'Look', options: opts('hardware', 'line'), control: 'segmented' },
    { kind: 'choice', id: 'orientation', label: 'Orientation', options: opts('horizontal', 'vertical'), control: 'segmented' },
    { kind: 'bool', id: 'centre', label: 'Fill from the middle', hint: 'origin={50}: a pan or a detune (hardware look)' },
    { kind: 'bool', id: 'disabled', label: 'Disabled' }] },
  { kind: 'select', name: 'Select', component: 'Select', fields: [label('Wave'),
    { kind: 'choice', id: 'value', label: 'Value', options: opts('sine', 'saw', 'square', 'noise') },
    { kind: 'choice', id: 'layout', label: 'Layout', options: opts('stack', 'row', 'bare'), control: 'segmented' },
    { kind: 'bool', id: 'wide', label: 'Wide', default: true }] },
  { kind: 'segmented', name: 'Segmented', component: 'Segmented', fields: [label('Mode'),
    { kind: 'choice', id: 'value', label: 'Value', options: opts('mono', 'poly', 'legato') },
    { kind: 'bool', id: 'showLabel', label: 'Show label', default: true },
    { kind: 'bool', id: 'wide', label: 'Wide', default: true }] },
  { kind: 'toggle', name: 'Toggle', component: 'Toggle', fields: [label('Sync'),
    { kind: 'bool', id: 'checked', label: 'On', default: true },
    { kind: 'text', id: 'description', label: 'Description', default: 'Follow the tempo' }] },
  { kind: 'divider', name: 'Divider', component: 'Divider', fields: [
    { kind: 'choice', id: 'look', label: 'Look', options: opts('spotlight', 'lean', 'bead'), control: 'segmented' },
    { kind: 'choice', id: 'tone', label: 'Tone', options: opts('neutral', 'attention', 'live'), control: 'segmented' },
    { kind: 'bool', id: 'follow', label: 'Follow the pointer', default: true }] },
  { kind: 'button', name: 'Button', component: 'PrimaryButton', fields: [
    { kind: 'text', id: 'text', label: 'Words', default: 'Save' },
    { kind: 'choice', id: 'variant', label: 'Kind', options: opts('primary', 'pill'), control: 'segmented' },
    { kind: 'choice', id: 'size', label: 'Size', options: opts('md', 'sm'), control: 'segmented' },
    { kind: 'bool', id: 'danger', label: 'Danger' }] },
  { kind: 'play', name: 'Play', component: 'PlayButton', fields: [
    { kind: 'bool', id: 'playing', label: 'Playing' },
    { kind: 'choice', id: 'stopKind', label: 'Stops with', options: opts('pause', 'stop'), control: 'segmented' },
    { kind: 'bool', id: 'small', label: 'Small' }] },
  { kind: 'text', name: 'Text field', component: 'TextField', fields: [label('Name'),
    { kind: 'text', id: 'value', label: 'Value', default: '' },
    { kind: 'text', id: 'placeholder', label: 'Placeholder', default: 'Untitled' }] },
  { kind: 'color', name: 'Colour', component: 'ColorPicker', fields: [label('Accent'),
    { kind: 'color', id: 'value', label: 'Value', default: '#7cf3ff' }] },
  { kind: 'xy', name: 'XY pad', component: 'XYPad', fields: [label('Position'),
    { kind: 'number', id: 'x', label: 'X', min: 0, max: 1, step: 0.01, default: 0.5 },
    { kind: 'number', id: 'y', label: 'Y', min: 0, max: 1, step: 0.01, default: 0.5 }] },
  { kind: 'heading', name: 'Heading', component: 'SectionHeading', fields: [
    { kind: 'text', id: 'title', label: 'Title', default: 'Sound' },
    { kind: 'text', id: 'meta', label: 'Meta', default: '' }] },
];

export const entry = (k: Kind): Entry => REGISTRY.find((e) => e.kind === k) ?? REGISTRY[0];

export interface Item { uid: string; kind: Kind; props: FieldValues }

export type Width = 'phone' | 'tablet' | 'desktop' | 'free';
export const WIDTHS: Record<Width, { label: string; px: number | null }> = {
  phone: { label: 'Phone', px: 390 }, tablet: { label: 'Tablet', px: 768 }, desktop: { label: 'Desktop', px: null }, free: { label: 'Free', px: null },
};
export type Frame = 'card' | 'dock' | 'float';
export type Columns = '1' | '2' | 'auto';

export interface PlayState {
  v: 1;
  brand: BrandId;
  width: Width;
  /** The free width, in px. */
  free: number;
  frame: Frame;
  columns: Columns;
  title: string;
  items: Item[];
  /** Your token changes over the brand ('' drops one). */
  tokens: Record<string, string>;
}

let n = 0;
export const uid = () => `i${Date.now().toString(36)}${(n++).toString(36)}`;
export const newItem = (kind: Kind): Item => ({ uid: uid(), kind, props: fieldDefaults(entry(kind).fields) });

export const START: PlayState = {
  v: 1, brand: 'holo', width: 'phone', free: 560, frame: 'dock', columns: 'auto', title: 'Sound', tokens: {},
  items: (['heading', 'dial', 'knob', 'slider', 'select', 'divider', 'toggle', 'button'] as Kind[]).map((k, i) => ({ ...newItem(k), uid: `s${i}` })),
};

/** Move the item at `from` by `by` places (clamped); the same list when it can't move. */
export function move<T>(list: readonly T[], from: number, by: number): T[] {
  const to = Math.max(0, Math.min(list.length - 1, from + by));
  if (to === from || from < 0 || from >= list.length) return [...list];
  const out = [...list];
  const [x] = out.splice(from, 1);
  out.splice(to, 0, x);
  return out;
}

const KINDS = new Set(REGISTRY.map((e) => e.kind));
const WIDTH_IDS = new Set(Object.keys(WIDTHS));

/** A state read from a link or storage, checked: anything unknown falls back to START's. */
export function sanitize(raw: unknown): PlayState {
  const r = (raw && typeof raw === 'object' ? raw : {}) as Partial<PlayState>;
  const items = Array.isArray(r.items) ? r.items.filter((i): i is Item => !!i && typeof i === 'object' && KINDS.has((i as Item).kind))
    .map((i) => ({ uid: typeof i.uid === 'string' ? i.uid : uid(), kind: i.kind, props: { ...fieldDefaults(entry(i.kind).fields), ...(i.props && typeof i.props === 'object' ? i.props : {}) } })) : START.items;
  const tokens: Record<string, string> = {};
  if (r.tokens && typeof r.tokens === 'object') for (const [k, v] of Object.entries(r.tokens)) if (k.startsWith('--') && typeof v === 'string' && !/[;{}<>]/.test(v)) tokens[k] = v;
  return {
    v: 1,
    brand: BRANDS.some((b) => b.id === r.brand) ? r.brand! : START.brand,
    width: WIDTH_IDS.has(r.width as string) ? r.width! : START.width,
    free: typeof r.free === 'number' && r.free >= 280 && r.free <= 2400 ? r.free : START.free,
    frame: r.frame === 'card' || r.frame === 'dock' || r.frame === 'float' ? r.frame : START.frame,
    columns: r.columns === '1' || r.columns === '2' || r.columns === 'auto' ? r.columns : START.columns,
    title: typeof r.title === 'string' ? r.title.slice(0, 80) : START.title,
    items, tokens,
  };
}

/** The state as a URL-safe string (base64url of its JSON), for the link. */
export function encode(s: PlayState): string {
  const bytes = new TextEncoder().encode(JSON.stringify(s));
  let bin = '';
  for (const b of bytes) bin += String.fromCharCode(b);
  return btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
}

export function decode(text: string): PlayState | null {
  try {
    const b64 = text.replace(/-/g, '+').replace(/_/g, '/');
    const bin = atob(b64 + '==='.slice((b64.length + 3) % 4));
    return sanitize(JSON.parse(new TextDecoder().decode(Uint8Array.from(bin, (c) => c.charCodeAt(0)))));
  } catch { return null; }
}

// ---------- code ----------

const attr = (k: string, v: unknown): string | null => {
  if (v === '' || v === undefined || v === false) return null;
  if (v === true) return k;
  if (typeof v === 'number') return `${k}={${v}}`;
  return `${k}=${JSON.stringify(String(v))}`;
};
const tag = (name: string, props: (string | null)[], children?: string) => {
  const a = props.filter(Boolean).join(' ');
  return children === undefined ? `<${name}${a ? ` ${a}` : ''} />` : `<${name}${a ? ` ${a}` : ''}>${children}</${name}>`;
};

/** One item as JSX (values as written; wire value and onChange to your state). */
export function itemCode(item: Item): string {
  const p = item.props;
  const on = 'onChange={…}';
  switch (item.kind) {
    case 'dial': return tag('Dial', [attr('label', p.label), attr('value', p.value), attr('size', p.size), attr('disabled', p.disabled), on]);
    case 'knob': return tag('Param', [attr('label', p.label), attr('value', p.value), 'min={0.5} max={3} step={0.05}', attr('unit', p.unit), 'variant="dial"', attr('look', p.look), attr('layout', p.layout), on]);
    case 'slider': return tag('Slider', [attr('look', p.look === 'line' ? '' : p.look), attr('label', p.label), attr('value', p.value), 'min={0} max={100} step={1}',
      attr('orientation', p.orientation === 'vertical' ? 'vertical' : ''), p.centre ? 'origin={50}' : null, attr('disabled', p.disabled), on]);
    case 'select': return tag('Select', [attr('label', p.label), attr('value', p.value), 'options={waves}', attr('layout', p.layout), attr('wide', p.wide), on]);
    case 'segmented': return tag('Segmented', [attr('label', p.label), attr('value', p.value), 'options={modes}', attr('showLabel', p.showLabel), attr('wide', p.wide), on]);
    case 'toggle': return tag('Toggle', [attr('label', p.label), attr('description', p.description), `checked={${Boolean(p.checked)}}`, on]);
    case 'divider': return tag('Divider', [attr('look', p.look === 'spotlight' ? '' : p.look), attr('tone', p.tone === 'neutral' ? '' : p.tone), p.follow ? null : 'follow={false}']);
    case 'button': return tag(p.variant === 'pill' ? 'PillButton' : 'PrimaryButton', [attr('size', p.size === 'md' ? '' : p.size), attr('danger', p.danger)], String(p.text));
    case 'play': return tag('PlayButton', [`playing={${Boolean(p.playing)}}`, attr('stopKind', p.stopKind === 'pause' ? '' : p.stopKind), attr('small', p.small), 'onClick={…}']);
    case 'text': return tag('TextField', [attr('label', p.label), `value=${JSON.stringify(String(p.value ?? ''))}`, attr('placeholder', p.placeholder), on]);
    case 'color': return tag('ColorPicker', [attr('label', p.label), attr('value', p.value), on]);
    case 'xy': return tag('XYPad', [attr('label', p.label), attr('x', p.x), attr('y', p.y), 'display="…"', on]);
    case 'heading': return tag('SectionHeading', [attr('title', p.title), attr('meta', p.meta)]);
  }
}

/** The whole panel as JSX, in its frame. */
export function panelCode(s: PlayState): string {
  const body = s.items.map((i) => `  ${itemCode(i)}`).join('\n');
  const used = new Set(s.items.map((i) => (i.kind === 'button' && i.props.variant === 'pill' ? 'PillButton' : entry(i.kind).component)));
  const open = s.frame === 'float'
    ? `<PanelLayer page="my-page">\n<FloatPanel id="panel" title=${JSON.stringify(s.title)} defaultOpen>`
    : `<GlassCard variant="panel">`;
  const close = s.frame === 'float' ? `</FloatPanel>\n</PanelLayer>` : `</GlassCard>`;
  const frameParts = s.frame === 'float' ? ['PanelLayer', 'FloatPanel'] : ['GlassCard'];
  const imports = [...frameParts, ...used].sort().join(', ');
  return `import { ${imports} } from 'maia-ui';\n\n${open}\n${body}\n${close}`;
}

/** The brand with your changes, as CSS to paste on :root. */
export const tokensCode = (s: PlayState): string => brandCss(brandTokens(s.brand, s.tokens));
