// maia-ui tests for the pieces built here after Merope (forms, overlays, the size scale, Param). Markup contracts:
// roles, names and states a screen reader or a keyboard depends on.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};
const root = join(import.meta.dir, '..');

/** A stylesheet with its relative @imports inlined, so rules split into a control's folder (docs/PARADIGM.md) still count. */
const inlined = (path: string): string => readFileSync(path, 'utf8')
  .replace(/@import "(\.{1,2}\/[^"]+)";/g, (_, rel: string) => inlined(join(dirname(path), rel)));

describe('forms', () => {
  test('Tabs is a tablist with one selected, roving tabindex and a linked panel', () => {
    const out = html(
      <>
        <ui.Tabs id="v" label="View" value="b" onChange={noop} tabs={[{ value: 'a', label: 'A' }, { value: 'b', label: 'B', meta: 3 }, { value: 'c', label: 'C', disabled: true }]} />
        <ui.TabPanel id="v" value="b"><p>body</p></ui.TabPanel>
      </>,
    );
    expect(out).toContain('role="tablist"');
    expect(out.match(/aria-selected="true"/g)?.length).toBe(1);
    expect(out.match(/tabindex="0"/g)?.length).toBe(1);
    expect(out).toContain('aria-controls="v-panel"');
    expect(out).toContain('aria-labelledby="v-tab-b"');
    expect(out).toMatch(/disabled=""[^>]*>C/);
  });

  test('Checkbox is a native checkbox; RadioGroup is a fieldset of native radios', () => {
    const c = html(<ui.Checkbox label="Sevenths" checked onChange={noop} description="Add the seventh" />);
    expect(c).toContain('type="checkbox"');
    expect(c).toContain('checked=""');
    expect(c).toContain('Add the seventh');
    const r = html(<ui.RadioGroup label="Feel" value="b" onChange={noop} options={[{ value: 'a', label: 'Straight' }, { value: 'b', label: 'Swing' }]} />);
    expect(r).toContain('<fieldset');
    expect(r).toContain('<legend');
    expect(r.match(/type="radio"/g)?.length).toBe(2);
    expect(r.match(/checked=""/g)?.length).toBe(1);
  });

  test('RangeSlider has two named sliders that bound each other', () => {
    const out = html(<ui.RangeSlider label="BPM" min={60} max={180} value={[90, 120]} onChange={noop} format={(n) => `${n} bpm`} />);
    expect(out.match(/role="slider"/g)?.length).toBe(2);
    expect(out).toContain('aria-label="BPM, low"');
    expect(out).toMatch(/aria-label="BPM, low" aria-valuemin="60" aria-valuemax="120" aria-valuenow="90"/);
    expect(out).toMatch(/aria-label="BPM, high" aria-valuemin="90" aria-valuemax="180" aria-valuenow="120"/);
    expect(out).toContain('90 bpm – 120 bpm');
  });

  test('Stepper is a labelled spinbutton with less and more buttons', () => {
    const out = html(<ui.Stepper label="Seed" value={37} min={0} max={99} unit="s" onChange={noop} />);
    expect(out).toContain('role="spinbutton"');
    expect(out).toContain('aria-valuenow="37"');
    expect(out).toContain('aria-label="Less Seed"');
    expect(out).toContain('aria-label="More Seed"');
  });

  test('Progress reports a percentage, or nothing while indeterminate', () => {
    expect(html(<ui.Progress label="Render" value={0.42} />)).toContain('aria-valuenow="42"');
    const busy = html(<ui.Progress label="Render" />);
    expect(busy).toContain('data-indeterminate="true"');
    expect(busy).not.toContain('aria-valuenow');
    expect(html(<ui.ProgressRing label="Run" value={2} />)).toContain('aria-valuenow="100"');
  });

  test('Progress glows at its head with motes, unless glow is off', () => {
    const on = html(<ui.Progress label="Render" value={0.5} tone="ours" />);
    expect(on).toContain('data-tone="ours"');
    expect(on).toContain('class="progress-head" style="left:50%"');
    expect(on.match(/progress-mote/g)?.length).toBeGreaterThanOrEqual(2);
    expect(on).toMatch(/class="progress-lane" aria-hidden="true"/);
    expect(html(<ui.Progress label="Render" value={0.5} glow={false} />)).not.toContain('progress-head');
    expect(html(<ui.Progress label="Scan" />)).toContain('progress-head');
    expect(html(<ui.ProgressRing label="Run" />)).toContain('progress-ring-mote');
    expect(html(<ui.ProgressRing label="Run" glow={false} />)).not.toContain('progress-ring-mote');
    const css = readFileSync(join(root, 'src/styles/forms.css'), 'utf8');
    expect(css).toMatch(/prefers-reduced-motion: reduce\)[^]*\.progress-mote[^}]*display: none/);
  });

  test('BrandMark is a labelled image masked in the text colour', () => {
    const out = html(<ui.BrandMark src="/mark.svg" label="Original, viviv" />);
    expect(out).toContain('role="img"');
    expect(out).toContain('aria-label="Original, viviv"');
    expect(out).toContain('--mark:url(&quot;/mark.svg&quot;)');
    expect(html(<ui.BrandMark src="/mark.svg" label="Wordmark" size="10px" aspect={2.7} />)).toContain('width:calc(10px * 2.7)');
  });

  test('GlassCard takes an extra class', () => {
    expect(html(<ui.GlassCard variant="panel" className="extra">x</ui.GlassCard>)).toContain('class="glass-card panel extra"');
  });

  test('Badge takes an outline variant and any colour', () => {
    const out = html(<ui.Badge variant="outline" color="var(--brand)">ours</ui.Badge>);
    expect(out).toContain('data-variant="outline"');
    expect(out).toContain('--badge:var(--brand)');
  });

  test('Badge carries its tone; EmptyState has a compact form', () => {
    expect(html(<ui.Badge tone="ours" dot>Mine</ui.Badge>)).toContain('data-tone="ours"');
    expect(html(<ui.EmptyState title="No songs" action={<button type="button">Make one</button>}>Nothing yet.</ui.EmptyState>)).toContain('Make one');
    expect(html(<ui.EmptyState compact>Loading…</ui.EmptyState>)).toBe('<p class="empty-state compact">Loading…</p>');
  });

  test('Dropzone wraps a real file input and filters by accept', () => {
    const out = html(<ui.Dropzone label="Drop audio" accept="audio/*,.wav" onFiles={noop} />);
    expect(out).toContain('type="file"');
    expect(out).toContain('accept="audio/*,.wav"');
    const f = (name: string, type: string) => new File(['x'], name, { type });
    expect(ui.fileMatches(f('a.mp3', 'audio/mpeg'), 'audio/*')).toBe(true);
    expect(ui.fileMatches(f('a.wav', ''), 'audio/*,.wav')).toBe(true);
    expect(ui.fileMatches(f('a.png', 'image/png'), 'audio/*')).toBe(false);
  });

  test('Table has a caption, column headers and an empty row', () => {
    const out = html(<ui.Table label="Sounds" rowKey={(r: { n: string }) => r.n} rows={[]} empty="None"
      columns={[{ key: 'n', label: 'Name' }, { key: 'k', label: 'Key', numeric: true }]} />);
    expect(out).toContain('<caption class="visually-hidden">Sounds</caption>');
    expect(out.match(/scope="col"/g)?.length).toBe(2);
    expect(out).toContain('None');
  });
});

describe('overlays', () => {
  test('Dialog renders nothing closed; open it is a labelled modal', () => {
    expect(html(<ui.Dialog open={false} title="T" onClose={noop}>x</ui.Dialog>)).toBe('');
    const out = html(<ui.ConfirmDialog open title="Ban it?" body="It goes everywhere." danger confirmLabel="Ban" onConfirm={noop} onCancel={noop} />);
    expect(out).toContain('role="alertdialog"');
    expect(out).toContain('aria-modal="true"');
    expect(out).toMatch(/aria-labelledby="([^"]+)"[^]*id="\1"[^>]*>Ban it\?/);
    expect(out).toContain('solid-pill danger');
  });

  test('Dropdown starts closed with a menu popup', () => {
    const out = html(<ui.Dropdown label="Sort" items={[{ id: 'a', label: 'Name', onSelect: noop }]} />);
    expect(out).toContain('aria-haspopup="menu"');
    expect(out).toContain('aria-expanded="false"');
  });

  test('Dropdown with an icon trigger is still named by its label', () => {
    const out = html(<ui.Dropdown label="Helpers" trigger={<span>*</span>} items={[{ id: 'a', label: 'Name', onSelect: noop }]} />);
    expect(out).toContain('aria-label="Helpers"');
    expect(html(<ui.Dropdown label="Sort" items={[]} />)).not.toContain('aria-label=');
  });

  test('Menu marks checkable items and skips separators and headings', () => {
    const out = html(
      <ui.Menu label="Status" onClose={noop} items={[
        { heading: 'Status' },
        { id: 'a', label: 'Idea', checked: true, onSelect: noop },
        { separator: true },
        { id: 'b', label: 'Delete', danger: true, onSelect: noop },
      ]} />,
    );
    expect(out).toContain('role="menu"');
    expect(out).toContain('role="menuitemcheckbox"');
    expect(out).toContain('aria-checked="true"');
    expect(out.match(/role="menuitem/g)?.length).toBe(2);
    expect(out).toContain('data-danger="true"');
  });

  test('Tooltip describes its child', () => {
    const out = html(<ui.Tooltip content="Plays it"><button type="button">Play</button></ui.Tooltip>);
    expect(out).toMatch(/aria-describedby="([^"]+)"[^]*role="tooltip"|id="([^"]+)" role="tooltip"/);
    expect(out).toContain('role="tooltip"');
  });

  test('placeTooltip flips and shifts to stay in the viewport', () => {
    const a = { left: 10, right: 40, top: 10, bottom: 30, width: 30, height: 20 };
    // prefer top near the top edge → flips below
    const flip = ui.placeTooltip(a, 120, 40, 'top', 400, 300);
    expect(flip.side).toBe('bottom');
    expect(flip.top).toBeGreaterThanOrEqual(8);
    expect(flip.left).toBeGreaterThanOrEqual(8);
    expect(flip.left + 120).toBeLessThanOrEqual(400 - 8);
    // prefer left near the left edge → flips right, still inside
    const side = ui.placeTooltip(a, 100, 30, 'left', 400, 300);
    expect(side.side).toBe('right');
    expect(side.left).toBeGreaterThanOrEqual(8);
    // shift when centered tip would overflow the right edge
    const edge = { left: 350, right: 380, top: 100, bottom: 120, width: 30, height: 20 };
    const shift = ui.placeTooltip(edge, 120, 28, 'top', 400, 300);
    expect(shift.left + 120).toBeLessThanOrEqual(400 - 8);
    expect(shift.side).toBe('top');
  });

  test('ToastStack puts errors in an assertive region', () => {
    const out = html(<ui.ToastStack onDismiss={noop} toasts={[{ id: 1, text: 'Saved' }, { id: 2, text: 'Failed', tone: 'error' }]} />);
    expect(out).toMatch(/aria-live="polite"[^]*Saved/);
    expect(out).toMatch(/aria-live="assertive"[^]*Failed/);
  });

  test('Combobox is a collapsed combobox showing the chosen label', () => {
    const out = html(<ui.Combobox label="Sound" value="b" onChange={noop} options={[{ value: 'a', label: 'Kick' }, { value: 'b', label: 'Snare' }]} />);
    expect(out).toContain('role="combobox"');
    expect(out).toContain('aria-expanded="false"');
    expect(out).toContain('value="Snare"');
  });
});

describe('controls and scale', () => {
  test('Slider carries its value text, orientation and the vertical class', () => {
    const out = html(<ui.Slider label="Level" value={0.5} min={0} max={1} display="-6 dB" orientation="vertical" onChange={noop} />);
    expect(out).toContain('aria-valuetext="-6 dB"');
    expect(out).toContain('aria-orientation="vertical"');
    expect(out).toContain('slider-row vertical');
  });

  test('keyStep: arrows step, Shift and PageUp a tenth, Home/End the ends, clamped', () => {
    expect(ui.keyStep('ArrowRight', false, 5, 0, 100, 1)).toBe(6);
    expect(ui.keyStep('ArrowRight', true, 5, 0, 100, 1)).toBe(15);
    expect(ui.keyStep('PageDown', false, 5, 0, 100, 1)).toBe(0);
    expect(ui.keyStep('End', false, 5, 0, 100, 1)).toBe(100);
    expect(ui.keyStep('a', false, 5, 0, 100, 1)).toBeNull();
  });

  test('Select can stack its label or hide it', () => {
    expect(html(<ui.Select label="Key" value="c" layout="bare" onChange={noop} options={[{ value: 'c', label: 'C' }]} />)).toContain('class="visually-hidden"');
    expect(html(<ui.Select label="Key" value="c" layout="stack" onChange={noop} options={[{ value: 'c', label: 'C' }]} />)).toContain('select-row stack');
  });

  test('Param draws a slider or a dial with the same name and value text', () => {
    const slider = html(<ui.Param label="Glow" value={0.25} min={0} max={1} step={0.01} unit="%" onChange={noop} />);
    const dial = html(<ui.Param variant="dial" label="Glow" value={0.25} min={0} max={1} step={0.01} unit="%" onChange={noop} />);
    for (const out of [slider, dial]) {
      expect(out).toContain('aria-label="Glow"');
      expect(out).toContain('aria-valuetext="0.25 %"');
    }
    expect(slider).toContain('type="range"');
    expect(dial).toContain('knob-dial');
  });

  test('ControlGrid shows the Sliders/Dials switch and hands its mode to Params', () => {
    const out = html(
      <ui.ControlGrid title="Engine" display="dial" onDisplay={noop}>
        <ui.Param label="Glow" value={0.5} min={0} max={1} onChange={noop} />
      </ui.ControlGrid>,
    );
    expect(out).toContain('aria-label="Engine: control style"');
    expect(out).toMatch(/aria-checked="true"[^>]*>Dials/);
    expect(out).toContain('data-display="dial"');
    expect(out).toContain('knob-dial');
    const auto = html(<ui.ControlGrid columns="auto" minColumn={180}><span /></ui.ControlGrid>);
    expect(auto).toContain('minmax(min(180px, 100%), 1fr)');
    expect(auto).not.toContain('control-grid-head');
  });

  test('buttons share one size scale', () => {
    expect(html(<ui.PrimaryButton>Go</ui.PrimaryButton>)).toContain('class="hero-cta btn-md"');
    expect(html(<ui.PillButton size="sm" pressed>On</ui.PillButton>)).toContain('class="outline-pill btn-sm" aria-pressed="true"');
    expect(html(<ui.IconButton aria-label="Star" pressed><ui.StarIcon filled /></ui.IconButton>)).toContain('aria-pressed="true"');
    expect(html(<ui.TextButton size="lg">Reset</ui.TextButton>)).toContain('text-button btn-lg');
    const scale = readFileSync(join(root, 'src/styles/scale.css'), 'utf8');
    expect(scale).toContain('padding: var(--card-pad)');
    for (const s of ['.btn-sm', '.btn-md', '.btn-lg', 'height: var(--btn-h)', 'margin: 0']) expect(scale).toContain(s);
  });

  test('Knob takes both axes by default, or one', () => {
    expect(html(<ui.Knob label="Q" value={0.5} min={0} max={1} display="0.5" onChange={noop} />)).toContain('data-axis="both"');
    expect(html(<ui.Param variant="dial" axis="vertical" label="Q" value={0.5} min={0} max={1} onChange={noop} />)).toContain('data-axis="vertical"');
    expect(html(<ui.Fader label="F" value={0.5} min={0} max={1} display="0.5" onChange={noop} />)).toContain('data-axis="vertical"');
  });

  test('GlassCard has a padded panel form', () => {
    expect(html(<ui.GlassCard variant="panel">x</ui.GlassCard>)).toContain('class="glass-card panel"');
    expect(html(<ui.GlassCard>x</ui.GlassCard>)).toContain('class="glass-card"');
  });

  test('tokens define the type and spacing scale', () => {
    const tokens = readFileSync(join(root, 'src/styles/tokens.css'), 'utf8');
    for (const t of ['--text-xs', '--text-sm', '--text-md', '--text-lg', '--text-xl', '--space-1', '--space-6', '--control-label', '--control-value', '--control-text', '--control-height', '--info', '--warn', '--error', '--space-7', '--card-pad', '--form-gap', '--group-gap', '--label-gap', '--panel-gap']) {
      expect(tokens).toContain(`${t}:`);
    }
  });
});

describe('effects', () => {
  const engine: ui.EffectsEngine = { name: 'test', attach: () => ({ update() {}, detach() {} }) };
  test('controls use an engine only when one is provided, the level allows it, and effects is not false', () => {
    expect(html(<ui.Progress label="R" value={0.5} />)).not.toContain('data-engine');
    expect(html(<ui.EffectsProvider engine={engine}><ui.Progress label="R" value={0.5} /></ui.EffectsProvider>)).toContain('data-engine="true"');
    expect(html(<ui.EffectsProvider engine={engine}><ui.Progress label="R" value={0.5} effects={false} /></ui.EffectsProvider>)).not.toContain('data-engine');
    expect(html(<ui.EffectsProvider engine={engine} level="off"><ui.Progress label="R" value={0.5} /></ui.EffectsProvider>)).not.toContain('data-engine');
  });
  test('the toggle offers off, subtle and full', () => {
    const out = html(<ui.EffectsToggle />);
    for (const l of ['Off', 'Subtle', 'Full']) expect(out).toContain(`>${l}</button>`);
    expect(out).toMatch(/aria-checked="true"[^>]*>Subtle/);
  });
  test('colours take a new alpha for the canvas', () => {
    expect(ui.colorWithAlpha('#8affc1', 0.5)).toBe('rgba(138, 255, 193, 0.5)');
    expect(ui.colorWithAlpha('rgb(1, 2, 3)', 0.2)).toBe('rgba(1, 2, 3, 0.2)');
  });
  test('the effects stylesheet keeps canvases out of the way of the pointer', () => {
    const css = readFileSync(join(root, 'src/styles/effects.css'), 'utf8');
    expect(css).toMatch(/\.effect-canvas \{[^}]*pointer-events: none/);
  });
});

describe('scrolling and lists', () => {
  test('ScrollArea is a labelled, focusable region that hides the native bar', () => {
    const out = html(<ui.ScrollArea label="Looks" maxHeight={200}><p>a</p></ui.ScrollArea>);
    expect(out).toContain('role="region"');
    expect(out).toContain('aria-label="Looks"');
    expect(out).toContain('tabindex="0"');
    expect(out).toContain('max-height:200px');
    const css = readFileSync(join(root, 'src/styles/lists.css'), 'utf8');
    expect(css).toMatch(/\.scroll-view \{[^}]*scrollbar-width: none/);
    expect(css).toMatch(/\.scroll-view::-webkit-scrollbar \{\s*display: none/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)[^]*\.scroll-rail/);
  });
  test('PickList is a listbox with the current row selected', () => {
    const out = html(<ui.PickList label="Looks" value="b" onPick={noop} items={[{ id: 'a', label: 'Aurora' }, { id: 'b', label: 'Bloom', icon: '★' }]} />);
    expect(out).toContain('role="listbox"');
    expect(out.match(/role="option"/g)?.length).toBe(2);
    expect(out).toMatch(/aria-selected="true"[^>]*>.*Bloom/);
    expect(html(<ui.PickList label="L" items={[]} onPick={noop} empty="No looks" />)).toContain('No looks');
  });
});

describe('copy', () => {
  test('CopyButton keeps its short label and takes a per-row accessible name, with a polite live region', () => {
    const plain = html(<ui.CopyButton text="x" />);
    expect(plain).not.toContain('aria-label');
    expect(plain).toContain('aria-live="polite"');
    const named = html(<ui.CopyButton text="mail.example.net" ariaLabel="Copy MX @ 10" />);
    expect(named).toContain('aria-label="Copy MX @ 10"');
    expect(named).toContain('>Copy</button>');
    expect(named).toContain('type="button"');
  });
});

describe('output log', () => {
  test('OutputLog is a focusable log named by its title; only the status is announced', () => {
    const out = html(<ui.OutputLog label="Output of list" lines={['one', 'two']} status="running" />);
    expect(out).toContain('role="log"');
    expect(out).toContain('aria-live="off"');
    expect(out).toContain('tabindex="0"');
    expect(out).toMatch(/aria-labelledby="([^"]+)-t"/);
    expect(out).toMatch(/id="[^"]+-t"[^>]*>Output of list</);
    expect(out).toContain('role="status"');
    expect(out).toMatch(/aria-live="polite"[^>]*>running</);
    expect(out).toContain('one\ntwo');
    expect(out).toContain('data-status="running"');
  });

  test('OutputLog keeps the last max lines, shows its empty text and takes status words', () => {
    const lines = Array.from({ length: 12 }, (_, i) => `line ${i}`);
    const out = html(<ui.OutputLog label="L" lines={lines} max={3} status="failed" statusText="exit 1" />);
    expect(out).not.toContain('line 8');
    expect(out).toContain('line 9\nline 10\nline 11');
    expect(out).toContain('>exit 1<');
    expect(html(<ui.OutputLog label="L" lines={[]} empty="Press Run" />)).toContain('Press Run');
    expect(html(<ui.OutputLog label="L" lines={[]} />)).toContain('not run yet');
  });

  test('the running dot stops under Reduce Motion', () => {
    const css = readFileSync(join(root, 'src', 'styles', 'extras.css'), 'utf8');
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.output-log\[data-status="running"\] \.output-log-dot \{ animation: none; \}/);
  });
});

describe('step pads and meters', () => {
  const lanes = [
    { id: 'k', label: 'Kick', steps: [1, 0, 0, 0, 0.5, 0, 0, 0] },
    { id: 'h', label: 'Hat', steps: [0, 0, 1, 0], muted: true, color: '#8fb3ff' },
  ];

  test('StepPads is a named grid of pressed or unpressed pads with one tab stop', () => {
    const out = html(<ui.StepPads label="Pattern 00" lanes={lanes} onToggle={noop} playhead={4} />);
    expect(out).toContain('role="grid"');
    expect(out).toContain('aria-label="Pattern 00"');
    expect(out.match(/role="row"/g)?.length).toBe(2);
    expect(out).toMatch(/role="rowheader"[^>]*>Kick</);
    expect(out.match(/class="step-pad"/g)?.length).toBe(16);
    expect(out.match(/aria-pressed="true"/g)?.length).toBe(3);
    expect(out.match(/tabindex="0"/g)?.length).toBe(1);
    expect(out).toContain('aria-label="Kick, step 1"');
    expect(out.match(/data-now="true"/g)?.length).toBe(2);
    expect(out.match(/data-beat="true"/g)?.length).toBe(4);
    expect(out).toContain('data-muted="true"');
    expect(out).toContain('--pad-on:#8fb3ff');
    expect(out).not.toContain('aria-readonly');
  });

  test('StepPads without onToggle is read-only', () => {
    const out = html(<ui.StepPads label="View" lanes={lanes} />);
    expect(out).toContain('aria-readonly="true"');
    expect(out).toContain('aria-disabled="true"');
  });

  test('Meter stands up for a channel VU and can hold a peak', () => {
    const out = html(<ui.Meter value={1.4} label="Pulse 1" orientation="vertical" peak={0.8} length={60} />);
    expect(out).toContain('aria-orientation="vertical"');
    expect(out).toContain('data-orientation="vertical"');
    expect(out).toContain('aria-valuenow="1"');
    expect(out).toContain('scaleY(1)');
    expect(out).toContain('bottom:80%');
    expect(out).toContain('height:60px');
    const flat = html(<ui.Meter value={0.5} label="L" />);
    expect(flat).toContain('scaleX(0.5)');
    expect(flat).not.toContain('aria-orientation');
  });

  test('pads and meters hold still under Reduce Motion', () => {
    const css = readFileSync(join(root, 'src', 'styles', 'extras.css'), 'utf8');
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.meter-fill \{ transition: none; \}/);
    expect(css).toMatch(/prefers-reduced-motion: reduce\)\s*\{\s*\.step-pad \{ transition: none; \}/);
  });
});

describe('performance', () => {
  test('HoldPad is a button that reports held as aria-pressed, with its hotkey and learn state', () => {
    const idle = html(<ui.HoldPad label="Wash" hint="CC 21" hotkey="w" onHold={noop} />);
    expect(idle).toContain('<button type="button" class="hold-pad" aria-pressed="false" aria-keyshortcuts="w"');
    expect(idle).toContain('Wash'); expect(idle).toContain('CC 21'); expect(idle).toContain('>W</kbd>');
    const held = html(<ui.HoldPad label="Crush" held learning onHold={noop} />);
    expect(held).toContain('class="hold-pad is-held is-learning" aria-pressed="true"');
    expect(html(<ui.HoldPad label="X" disabled onHold={noop} />)).toContain('disabled=""');
  });
  test('XYPad with onHold: held shows as data-held and Space holds it; without onHold the markup is unchanged', () => {
    const plain = html(<ui.XYPad label="Place" x={0.5} y={0.5} display="50 · 50" onChange={noop} effects={false} />);
    expect(plain).not.toContain('data-held'); expect(plain).not.toContain('aria-keyshortcuts');
    const idle = html(<ui.XYPad label="Mess" x={0.2} y={0.8} display="x" onChange={noop} onHold={noop} effects={false} />);
    expect(idle).toContain('aria-keyshortcuts="Space"'); expect(idle).not.toContain('data-held');
    const held = html(<ui.XYPad label="Mess" x={0.2} y={0.8} display="x" onChange={noop} onHold={noop} held effects={false} />);
    expect(held).toContain('data-held="true"');
    expect(readFileSync(join(root, 'src/styles/perform.css'), 'utf8')).toContain('.xy-field[data-held]');
  });
  test('PadGrid is a labelled group with the given columns', () => {
    const g = html(<ui.PadGrid label="Pads" columns={2}><span /></ui.PadGrid>);
    expect(g).toContain('role="group" aria-label="Pads"');
    expect(g).toContain('repeat(2, minmax(0, 1fr))');
  });
});

describe('Segmented and Toggle rows (6 Dec 2026 padding fix)', () => {
  test('Segmented can show its label above as a form row; the group keeps its name', () => {
    const h = html(<ui.Segmented label="Look-back" showLabel value="60" options={[{ value: '30', label: '30 s' }, { value: '60', label: '60 s' }]} onChange={noop} />);
    expect(h).toContain('class="segmented-row"');
    expect(h).toContain('<span class="segmented-label" aria-hidden="true">Look-back</span>');
    expect(h).toContain('role="radiogroup" aria-label="Look-back"');
  });
  test('the toggle row has even room on both sides and a capped width (switch near its words), a panel may shrink, segments scroll inside', () => {
    const css = ['glass.css', 'scale.css', 'extras.css'].map((f) => readFileSync(join(root, 'src/styles', f), 'utf8')).join('\n');
    expect(css).toMatch(/\.toggle-row \{[^}]*max-width: var\(--toggle-row-max, 480px\)[^}]*padding: 10px var\(--space-3, 12px\);[^}]*border: 1px solid transparent;[^}]*background: transparent;/);
    expect(css).toMatch(/\.glass-card\.panel \{[^}]*min-width: 0/);
    expect(css).toMatch(/\.segmented \{[^}]*max-width: 100%[^}]*overflow-x: auto/);
  });
});

describe('a brand dial, through tokens only', () => {
  const css = inlined(join(import.meta.dir, '../src/styles/studio.css'));
  test('the value arc is painted by a gradient of --dial-arc-1..3, each falling back to the accent', () => {
    const out = renderToStaticMarkup(<ui.Dial label="Drive" value={40} onChange={() => {}} />);
    const id = out.match(/<linearGradient id="([^"]+)"/)?.[1];
    expect(id).toBeTruthy();
    expect(out).toContain(`stroke:url(#${id})`);
    expect(out).toContain('var(--dial-arc-3, var(--dial-arc-2, var(--dial-arc-1, var(--dial-accent, var(--accent)))))');
    const knob = renderToStaticMarkup(<ui.Knob label="Zoom" value={0.5} min={0} max={1} step={0.01} display="0.5" onChange={() => {}} look="hardware" />);
    expect(knob).toContain('<linearGradient');
  });
  test('the tip and the ring are tokens that are off by default, and the ring shows on hover, focus or drag', () => {
    expect(css).toContain('background: var(--dial-tip, var(--ink)); box-shadow: var(--dial-tip-glow, none)');
    expect(css).toContain('background: var(--dial-ring, none)');
    expect(css).toContain('.dial:is(:hover, :focus-visible, [data-dragging])::before { opacity: 1; }');
  });
});
