// The Playground (gallery, 15 Dec 2026; at #playground): build a panel out of maia-ui's components, change any prop or
// theme token live, and see it at a phone's, a tablet's or any width, in each brand. Laid out like holo-arsenal's dock
// (a bar of the things you do to the whole look, then the add list, the panel and the inspector as cards). Every
// control here is maia-ui's own: PropFields draws the inspector from the registry's specs. The model (registry, link,
// code) is playground-model.ts.
import { useEffect, useMemo, useState, type CSSProperties } from 'react';
import {
  BRANDS, brandById, brandCss, brandTokens, CodeBlock, ColorPicker, CopyButton, Dial, DialField, Divider, FloatPanel, History, IconButton, LockToggle, Note,
  PanelLayer, Param, PillButton, PlayButton, PrimaryButton, PropFields, RemixBar, ResizeGrip, RestoreIcon, SectionHeading, Segmented, Select, Slider,
  CloseIcon, ChevronUpIcon, DeviceFrame, PlusIcon, Tabs, TextField, Toggle, XYPad, flipSnapshot, usePanels,
  type FieldValue, type Slot, type Snapshots,
} from '../src/index';
import {
  DEVICE_OF, KIND_TOKENS, REGISTRY, START, WIDTHS, tokenText, tokenValue, type TokenSpec, decode, encode, entry, itemCode, move, newItem, panelCode, sanitize, tokensCode,
  type Columns, type Frame, type Item, type Kind, type PlayState, type Width,
} from './playground-model';
import './playground.css';

const STORE = 'maia.playground.v1';
const HASH = '#playground';

// ---------- the tokens you can change ----------

const EASES = [
  { value: 'cubic-bezier(0.22, 0.8, 0.24, 1)', label: 'Standard' },
  { value: 'cubic-bezier(0.34, 1.4, 0.64, 1)', label: 'Springy' },
  { value: 'cubic-bezier(0.4, 0, 0.2, 1)', label: 'Even' },
  { value: 'linear', label: 'Linear' },
];
const TOKENS: TokenSpec[] = [
  { group: 'Colour', kind: 'color', id: '--accent', label: 'Accent', default: '#8fb3ff' },
  { group: 'Colour', kind: 'color', id: '--dial-arc-1', label: 'Fill start (Dial, Slider)', default: '#8fb3ff' },
  { group: 'Colour', kind: 'color', id: '--dial-arc-2', label: 'Fill middle', default: '#8fb3ff' },
  { group: 'Colour', kind: 'color', id: '--dial-arc-3', label: 'Fill end', default: '#8fb3ff' },
  { group: 'Colour', kind: 'color', id: '--dial-tip', label: 'Tip', default: '#f6f6f3' },
  { group: 'Colour', kind: 'color', id: '--field', label: 'Field', default: '#040405' },
  { group: 'Colour', kind: 'color', id: '--ink', label: 'Ink', default: '#f6f6f3' },
  { group: 'Colour', kind: 'color', id: '--focus', label: 'Focus ring', default: '#8fb3ff' },
  { group: 'Shape', kind: 'number', id: '--radius-scale', label: 'Corner roundness', min: 0, max: 2, step: 0.05, default: 1 },
  { group: 'Shape', kind: 'number', id: '--control-height', label: 'Control height', min: 24, max: 44, step: 1, unit: 'px', default: 30, suffix: 'px' },
  { group: 'Shape', kind: 'number', id: '--slider-thumb', label: 'Slider thumb', min: 12, max: 32, step: 1, unit: 'px', default: 20, suffix: 'px' },
  { group: 'Shape', kind: 'number', id: '--slider-height', label: 'Slider groove', min: 2, max: 12, step: 1, unit: 'px', default: 6, suffix: 'px' },
  { group: 'Motion', kind: 'choice', id: '--ease', label: 'Easing', options: EASES, default: EASES[0].value },
];
const HEX = /^#[0-9a-f]{6}$/i;

// ---------- one component, live ----------

const WAVES = ['sine', 'saw', 'square', 'noise'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));
const MODES = ['mono', 'poly', 'legato'].map((v) => ({ value: v, label: v[0].toUpperCase() + v.slice(1) }));

function Live({ item, set }: { item: Item; set: (p: Record<string, FieldValue>) => void }) {
  const p = item.props, s = (k: string) => String(p[k] ?? ''), num = (k: string) => Number(p[k] ?? 0);
  switch (item.kind) {
    case 'dial': return <DialField label={s('label')} value={num('value')} show={s('value')} size={num('size')} defaultValue={40} disabled={!!p.disabled} onChange={(v) => set({ value: v })} />;
    case 'knob': return <Param label={s('label')} value={num('value')} min={0.5} max={3} step={0.05} unit={s('unit')} defaultValue={1} variant="dial"
      look={p.look === 'line' ? 'line' : 'hardware'} layout={p.layout === 'stacked' ? 'stacked' : 'beside'} onChange={(v) => set({ value: v })} />;
    case 'slider': return <Slider look={p.look === 'line' ? 'line' : 'hardware'} label={s('label')} value={num('value')} min={0} max={100} step={1} defaultValue={60}
      display={`${num('value')}`} orientation={p.orientation === 'vertical' ? 'vertical' : 'horizontal'} origin={p.centre ? 50 : undefined} disabled={!!p.disabled} onChange={(v) => set({ value: v })} />;
    case 'select': return <Select label={s('label')} value={s('value')} options={WAVES} layout={(['stack', 'row', 'bare'] as const).find((x) => x === p.layout) ?? 'stack'} wide={!!p.wide} onChange={(v) => set({ value: v })} />;
    case 'segmented': return <Segmented label={s('label')} value={s('value')} options={MODES} showLabel={!!p.showLabel} wide={!!p.wide} onChange={(v) => set({ value: v })} />;
    case 'toggle': return <Toggle label={s('label')} description={s('description') || undefined} checked={!!p.checked} onChange={(v) => set({ checked: v })} />;
    case 'divider': return <Divider look={(['spotlight', 'lean', 'bead'] as const).find((x) => x === p.look) ?? 'spotlight'} tone={(['neutral', 'attention', 'live'] as const).find((x) => x === p.tone) ?? 'neutral'} follow={!!p.follow} />;
    case 'button': {
      const size = p.size === 'sm' ? 'sm' : undefined;
      return p.variant === 'pill' ? <PillButton size={size} danger={!!p.danger}>{s('text')}</PillButton> : <PrimaryButton size={size} danger={!!p.danger}>{s('text')}</PrimaryButton>;
    }
    case 'play': return <PlayButton playing={!!p.playing} stopKind={p.stopKind === 'stop' ? 'stop' : 'pause'} small={!!p.small} onClick={() => set({ playing: !p.playing })} />;
    case 'text': return <TextField label={s('label')} labelStyle="control" value={s('value')} placeholder={s('placeholder')} onChange={(v) => set({ value: v })} />;
    case 'color': return <ColorPicker label={s('label')} value={HEX.test(s('value')) ? s('value') : '#7cf3ff'} onChange={(v) => set({ value: v })} />;
    case 'xy': return <XYPad label={s('label')} x={num('x')} y={num('y')} display={`${num('x').toFixed(2)} · ${num('y').toFixed(2)}`} effects={false} onChange={(x, y) => set({ x: +x.toFixed(2), y: +y.toFixed(2) })} />;
    case 'heading': return <SectionHeading title={s('title')} meta={s('meta') || undefined} />;
  }
}

const WIDE: ReadonlySet<Kind> = new Set(['heading', 'divider', 'xy', 'color', 'segmented']);

// ---------- the panel you build ----------

interface PanelProps { state: PlayState; selected: string | null; onSelect: (uid: string) => void; onItem: (uid: string, p: Record<string, FieldValue>) => void; onMove: (i: number, by: number) => void; onRemove: (uid: string) => void }

function Composed({ state, selected, onSelect, onItem, onMove, onRemove }: PanelProps) {
  const { items } = state;
  return (
    <div className="pg-grid" data-columns={state.columns}>
      {items.length === 0 ? <Note>Nothing here yet: add a component from the list.</Note> : null}
      {items.map((item, i) => {
        const name = entry(item.kind).name;
        return (
          <div key={item.uid} className="pg-item" data-kind={item.kind} data-wide={WIDE.has(item.kind) || (item.kind === 'slider' && item.props.orientation !== 'vertical' && state.columns !== 'auto') || undefined}
            style={item.tokens as CSSProperties | undefined} data-selected={selected === item.uid || undefined} onPointerDownCapture={() => onSelect(item.uid)} onFocusCapture={() => onSelect(item.uid)}>
            <div className="pg-item-bar" role="group" aria-label={`${name}, place ${i + 1} of ${items.length}`}>
              <span className="pg-item-name">{name}</span>
              <IconButton size="sm" aria-label={`Move ${name} up`} title="Move up" disabled={i === 0} onClick={() => onMove(i, -1)}><ChevronUpIcon size={12} /></IconButton>
              <IconButton size="sm" className="pg-down" aria-label={`Move ${name} down`} title="Move down" disabled={i === items.length - 1} onClick={() => onMove(i, 1)}><ChevronUpIcon size={12} /></IconButton>
              <IconButton size="sm" aria-label={`Remove ${name}`} title="Remove" onClick={() => onRemove(item.uid)}><CloseIcon size={12} /></IconButton>
            </div>
            <div className="pg-item-body"><Live item={item} set={(p) => onItem(item.uid, p)} /></div>
          </div>
        );
      })}
    </div>
  );
}

function Framed(props: PanelProps) {
  const { state } = props;
  if (state.frame === 'card') return (
    <div className="glass-card panel pg-card">
      <h4 className="pg-panel-title">{state.title}</h4>
      <Composed {...props} />
    </div>
  );
  return (
    <section className="pg-dock-card" aria-label={state.title}>
      <h4 className="pg-panel-title">{state.title}</h4>
      <Divider className="pg-card-rule" />
      <Composed {...props} />
    </section>
  );
}

/** The panel floating on the page (frame "float"): a real FloatPanel in the Playground's PanelLayer. */
function Floating(props: PanelProps & { onBack: () => void }) {
  const panels = usePanels();
  const open = panels.isOpen('pg-panel');
  return (
    <>
      <div className="pg-float-note">
        <Note>{open ? 'Your panel is floating on the page: drag its header, dock it to a side, or resize it.' : 'Your panel is closed.'}</Note>
        <div className="pg-row">
          {open ? null : <PrimaryButton size="sm" onClick={() => panels.open('pg-panel')}>Open it</PrimaryButton>}
          <PillButton size="sm" onClick={props.onBack}>Back in the frame</PillButton>
        </div>
      </div>
      <FloatPanel id="pg-panel" title={props.state.title} defaultOpen defaultRect={{ x: 120, y: 140, w: 360, h: 460 }} min={{ w: 240, h: 160 }} docks={['left', 'right']}>
        <div className="pg-float-body"><Composed {...props} /></div>
      </FloatPanel>
    </>
  );
}

// ---------- the playground ----------

function initial(): PlayState {
  const h = location.hash.startsWith(`${HASH}/`) ? decode(location.hash.slice(HASH.length + 1)) : null;
  if (h) return h;
  try { const s = localStorage.getItem(STORE); if (s) return sanitize(JSON.parse(s)); } catch { /* none kept */ }
  return START;
}

export function Playground() {
  return <PanelLayer page="playground" storageKey="maia.playground.panels.v1" cssVars={false}><PlaygroundBody /></PanelLayer>;
}

function PlaygroundBody() {
  const [state, setState] = useState<PlayState>(initial);
  const [selected, setSelected] = useState<string | null>(state.items[1]?.uid ?? null);
  const [tab, setTab] = useState<'item' | 'tokens' | 'code'>('item');
  const [locks, setLocks] = useState<Set<string>>(new Set());
  const [slot, setSlot] = useState<Slot>('A');
  const [slots, setSlots] = useState<Snapshots<PlayState>>({ A: null, B: null });
  const history = useMemo(() => new History<PlayState>(), []);
  const [, bump] = useState(0);
  const change = (next: PlayState) => { history.record(state); setState(next); bump((n) => n + 1); };
  const patch = (p: Partial<PlayState>) => change({ ...state, ...p });

  const merged = useMemo(() => brandTokens(state.brand, state.tokens), [state.brand, state.tokens]);
  // The brand and your changes go on :root, as a brand's stylesheet would, so menus and popovers get them too.
  useEffect(() => {
    let el = document.getElementById('pg-brand') as HTMLStyleElement | null;
    if (!el) { el = document.createElement('style'); el.id = 'pg-brand'; document.head.append(el); }
    el.textContent = brandCss(merged, ':root');
    document.documentElement.dataset.brand = state.brand;
  }, [merged, state.brand]);
  useEffect(() => () => { document.getElementById('pg-brand')?.remove(); delete document.documentElement.dataset.brand; }, []);
  // Kept as you go: in this browser, and in the address (so a reload or a copied link opens the same panel).
  useEffect(() => {
    try { localStorage.setItem(STORE, JSON.stringify(state)); } catch { /* storage full or off */ }
    window.history.replaceState(null, '', `${location.pathname}${location.search}${HASH}/${encode(state)}`);
  }, [state, history]);

  const item = state.items.find((i) => i.uid === selected) ?? null;
  const setItem = (uid: string, p: Record<string, FieldValue>) => change({ ...state, items: state.items.map((i) => (i.uid === uid ? { ...i, props: { ...i.props, ...p } } : i)) });
  const add = (k: Kind) => { const it = newItem(k); history.cut(); change({ ...state, items: [...state.items, it] }); setSelected(it.uid); setTab('item'); };
  const remove = (uid: string) => { history.cut(); change({ ...state, items: state.items.filter((i) => i.uid !== uid) }); if (selected === uid) setSelected(null); };
  const reorder = (i: number, by: number) => { history.cut(); change({ ...state, items: move(state.items, i, by) }); };
  const setToken = (id: string, v: string) => change({ ...state, tokens: { ...state.tokens, [id]: v } });
  const resetToken = (id: string) => { const t = { ...state.tokens }; delete t[id]; change({ ...state, tokens: t }); };
  const setItemToken = (uid: string, id: string, v: string | null) => change({ ...state, items: state.items.map((i) => {
    if (i.uid !== uid) return i;
    const t = { ...(i.tokens ?? {}) };
    if (v === null) delete t[id]; else t[id] = v;
    return { ...i, tokens: t };
  }) });

  // Remix: new shapes and a new run of colours along the fills, leaving locked tokens as they are.
  const remix = () => {
    const t = { ...state.tokens };
    const r = (lo: number, hi: number, step: number) => Math.round((lo + Math.random() * (hi - lo)) / step) * step;
    const hue = Math.random() * 360;
    const hsl = (h: number, sat = 0.85, l = 0.7) => {
      const a = sat * Math.min(l, 1 - l);
      const f = (n: number) => { const k = (n + h / 30) % 12; return Math.round(255 * (l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)))).toString(16).padStart(2, '0'); };
      return `#${f(0)}${f(8)}${f(4)}`;
    };
    const next: Record<string, string> = {
      '--radius-scale': String(r(0.3, 1.8, 0.05)), '--control-height': `${r(26, 40, 1)}px`, '--slider-thumb': `${r(14, 28, 1)}px`, '--slider-height': `${r(3, 10, 1)}px`,
      '--dial-arc-1': hsl(hue), '--dial-arc-2': hsl(hue + 45), '--dial-arc-3': hsl(hue + 90), '--accent': hsl(hue + 45),
    };
    for (const [k, v] of Object.entries(next)) if (!locks.has(k)) t[k] = v;
    history.cut(); change({ ...state, tokens: t });
  };

  const copyLink = () => { void navigator.clipboard?.writeText(`${location.origin}${location.pathname}${location.search}${HASH}/${encode(state)}`).catch(() => {}); };
  const widthPx = state.width === 'free' ? state.free : WIDTHS[state.width].px;
  const frameStyle: CSSProperties = widthPx ? { width: widthPx } : { width: '100%' };
  const brand = brandById(state.brand);
  const panelProps: PanelProps = { state, selected, onSelect: setSelected, onItem: setItem, onMove: reorder, onRemove: remove };
  const device = state.device && state.width !== 'free' && state.frame !== 'float' ? DEVICE_OF[state.width] : null;
  const panel = state.frame === 'float' ? <Floating {...panelProps} onBack={() => patch({ frame: 'dock' })} /> : <Framed {...panelProps} />;

  return (
    <div className="pg">
      <header className="pg-bar">
        <div className="pg-bar-group pg-title">
          <PillButton size="sm" onClick={() => { location.hash = ''; }} title="Back to the gallery">Gallery</PillButton>
          <h1>Playground</h1>
        </div>
        <div className="pg-bar-group"><span className="pg-tag">Brand</span>
          <Segmented label="Brand" value={state.brand} options={BRANDS.map((b) => ({ value: b.id, label: b.name }))} onChange={(b) => patch({ brand: b })} />
        </div>
        <div className="pg-bar-group"><span className="pg-tag">Width</span>
          <Segmented label="Preview width" value={state.width} options={(Object.keys(WIDTHS) as Width[]).map((w) => ({ value: w, label: WIDTHS[w].label }))} onChange={(w) => patch({ width: w })} />
        </div>
        <div className="pg-bar-group pg-tools">
          <RemixBar onRemix={remix} canUndo={history.canUndo} canRedo={history.canRedo} size="sm"
            onUndo={() => { const v = history.undo(state); if (v) setState(v); bump((n) => n + 1); }}
            onRedo={() => { const v = history.redo(state); if (v) setState(v); bump((n) => n + 1); }}
            slot={slot} onSlot={(to) => { const r = flipSnapshot(slots, state, slot, to); setSlots(r.slots); setSlot(to); setState(r.show); }}
            onCopyLink={copyLink} onReset={() => { history.cut(); change(START); setSelected(START.items[1].uid); }} />
        </div>
      </header>
      <Divider className="pg-bar-rule" />

      <div className="pg-body">
        <aside className="pg-side pg-add" aria-label="Add and arrange">
          <h2 className="pg-h">Add</h2>
          <div className="pg-add-list">
            {REGISTRY.map((e) => <PillButton key={e.kind} size="sm" onClick={() => add(e.kind)} aria-label={`Add a ${e.name}`}><PlusIcon size={11} /> {e.name}</PillButton>)}
          </div>
          <h2 className="pg-h">Panel</h2>
          <div className="pg-fields">
            <TextField label="Title" labelStyle="control" value={state.title} onChange={(v) => patch({ title: v })} />
            <Segmented label="Frame" showLabel wide value={state.frame} options={[{ value: 'dock', label: 'Dock card' }, { value: 'card', label: 'Glass card' }, { value: 'float', label: 'Float' }] as { value: Frame; label: string }[]} onChange={(f) => patch({ frame: f })} />
            <Toggle label="Device frame" description="Phone, tablet and desktop in an iPhone, iPad or Mac frame, at its real width, scaled to fit" checked={state.device} onChange={(on) => patch({ device: on })} />
            <Segmented label="Columns" showLabel wide value={state.columns} options={[{ value: '1', label: 'One' }, { value: '2', label: 'Two' }, { value: 'auto', label: 'Fit' }] as { value: Columns; label: string }[]} onChange={(c) => patch({ columns: c })} />
          </div>
        </aside>

        <main className="pg-stage" aria-label="Preview">
          <p className="pg-ruler">{device ? 'In a device frame' : widthPx ? `${widthPx} px` : 'Full width'} · {WIDTHS[state.width].label.toLowerCase()} · {brand.name}</p>
          {device ? (
            <div className="pg-device"><DeviceFrame device={device} title={state.title}><div className="pg-screen">{panel}</div></DeviceFrame></div>
          ) : (
            <div className="pg-frame" style={frameStyle} data-width={state.width}>
              {panel}
              {state.width === 'free' ? <ResizeGrip label="Resize the preview" edge="right" value={state.free} min={280} max={1600} defaultValue={560} onChange={(px) => patch({ free: Math.round(px) })} /> : null}
            </div>
          )}
        </main>

        <aside className="pg-side pg-inspect" aria-label="Inspector">
          <Tabs label="Inspector" id="pg-inspect" wide value={tab} onChange={setTab}
            tabs={[{ value: 'item', label: item ? entry(item.kind).name : 'Component' }, { value: 'tokens', label: 'Tokens' }, { value: 'code', label: 'Code' }]} />
          <div className="tab-panel pg-tab" role="tabpanel" id="pg-inspect-panel" aria-labelledby={`pg-inspect-tab-${tab}`}>
            {tab === 'item' ? (item ? (
              <>
                <PropFields fields={entry(item.kind).fields} values={item.props} onChange={(id, v) => setItem(item.uid, { [id]: v })} />
                <h3 className="pg-h">Its tokens</h3>
                <Note>Set on this {entry(item.kind).name.toLowerCase()} alone, over the brand's.</Note>
                <PropFields fields={KIND_TOKENS[item.kind]} values={Object.fromEntries(KIND_TOKENS[item.kind].map((t) => [t.id, tokenValue(t, item.tokens ?? {}, merged)]))}
                  onChange={(id, v) => setItemToken(item.uid, id, tokenText(KIND_TOKENS[item.kind].find((t) => t.id === id)!, v))}
                  trailing={(f) => (item.tokens && f.id in item.tokens
                    ? <IconButton size="sm" aria-label={`Put ${f.label} back to the brand's`} title="Back to the brand's" onClick={() => setItemToken(item.uid, f.id, null)}><RestoreIcon size={12} /></IconButton> : null)} />
                <CodeBlock label="This one">{itemCode(item)}</CodeBlock>
              </>
            ) : <Note>Press any component in the panel to change it here.</Note>) : null}
            {tab === 'tokens' ? (
              <>
                <Note>{brand.note} Your changes go over it; Remix leaves locked ones alone.</Note>
                {(['Colour', 'Shape', 'Motion'] as const).map((g) => (
                  <div key={g} className="pg-token-group">
                    <h3 className="pg-h">{g}</h3>
                    <PropFields fields={TOKENS.filter((t) => t.group === g)} values={Object.fromEntries(TOKENS.map((t) => [t.id, tokenValue(t, merged)]))}
                      onChange={(id, v) => setToken(id, tokenText(TOKENS.find((t) => t.id === id)!, v))}
                      trailing={(f) => (
                        <span className="pg-token-tools">
                          {f.id in state.tokens ? <IconButton size="sm" aria-label={`Put ${f.label} back to the brand's`} title="Back to the brand's" onClick={() => resetToken(f.id)}><RestoreIcon size={12} /></IconButton> : null}
                          <LockToggle label={f.label} locked={locks.has(f.id)} onChange={(on) => setLocks((l) => { const s = new Set(l); if (on) s.add(f.id); else s.delete(f.id); return s; })} />
                        </span>
                      )} />
                  </div>
                ))}
              </>
            ) : null}
            {tab === 'code' ? (
              <>
                <div className="pg-code-head"><h3 className="pg-h">Panel</h3><CopyButton text={() => panelCode(state)} label="Copy JSX" /></div>
                <CodeBlock>{panelCode(state)}</CodeBlock>
                <div className="pg-code-head"><h3 className="pg-h">Tokens</h3><CopyButton text={() => tokensCode(state)} label="Copy CSS" /></div>
                <CodeBlock>{tokensCode(state)}</CodeBlock>
              </>
            ) : null}
          </div>
        </aside>
      </div>
    </div>
  );
}
