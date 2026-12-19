// maia-ui tests: markup contracts, CSS coverage and source headers. New in maia-ui (Merope has no UI tests).
import { describe, expect, test } from 'bun:test';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';
import { hexToHsv, hsvToHex } from '../src/color';

const root = join(import.meta.dir, '..');
// A stylesheet moved into its control's folder leaves a forwarder here (docs/PARADIGM.md): read what it imports.
const followMoved = (dir: string, f: string): string => {
  const text = readFileSync(join(dir, f), 'utf8');
  const moved = /^\/\* Moved to [^*]*\*\/\s*@import "([^"]+)";\s*$/.exec(text);
  return moved ? readFileSync(join(dir, moved[1]), 'utf8') : text;
};
const css = readdirSync(join(root, 'src/styles'))
  .filter((f) => f.endsWith('.css'))
  .map((f) => followMoved(join(root, 'src/styles'), f))
  .join('\n');
const html = (el: React.ReactElement) => renderToStaticMarkup(el);
const noop = () => {};


describe('components', () => {
  test('ColorPicker exposes its label, current hex, and collapsed state', () => {
    const out = html(<ui.ColorPicker label="Accent" value="#86c068" onChange={noop} />);
    expect(out).toContain('Accent');
    expect(out).toContain('#86C068');
    expect(out).toContain('aria-expanded="false"');
  });
  test('SettingsShell is a dialog with a vertical tab rail grouped by type', () => {
    const out = html(
      <ui.SettingsShell title="Settings" active="b" onActive={noop} onClose={noop}
        categories={[{ id: 'a', label: 'Mood', group: 'Listen' }, { id: 'b', label: 'Harmony', group: 'Music', hint: 'Keys' }]}>
        <p>pane</p>
      </ui.SettingsShell>,
    );
    expect(out).toContain('role="dialog"');
    expect(out).toContain('aria-orientation="vertical"');
    expect(out).toContain('Listen');
    expect(out).toMatch(/aria-selected="true"[^>]*>Harmony/);
    expect(out).toContain('Keys');
  });

  test('a large SettingsShell says how it opens, holds focus as a modal and keeps its close button out of the tabs', () => {
    const out = html(<ui.SettingsShell title="More" size="large" entrance="sprout" seeThrough closeLabel="Close More" id="more" active="a" onActive={noop} onClose={noop} categories={[{ id: 'a', label: 'One' }]}>x</ui.SettingsShell>);
    for (const x of ['data-size="large"', 'data-entrance="sprout"', 'data-see-through="true"', 'aria-modal="true"', 'id="more"', 'aria-label="Close More"']) expect(out).toContain(x);
    expect(out.indexOf('settings-pane-head')).toBeLessThan(out.lastIndexOf('Close More'));
  });

  test('the backdrop closes on a whole tap, not on the press, so the tap never falls through to the opener', () => {
    const src = require('node:fs').readFileSync(require('node:path').join(import.meta.dir, '../src/components/Studio.tsx'), 'utf8') as string;
    expect(src).toContain('onPointerDown={(e) => { downOnBackdrop.current = e.target === e.currentTarget; }}');
    expect(src).toContain('onClick={(e) => { if (downOnBackdrop.current && e.target === e.currentTarget) onClose();');
    expect(src).not.toContain('onPointerDown={(e) => { if (e.target === e.currentTarget) onClose(); }}');
  });

  test('on phones close sits in the panel corner, outside the tab rail, before the pane (studio.css swaps which shows)', () => {
    const out = html(<ui.SettingsShell title="More" closeLabel="Close More" active="a" onActive={noop} onClose={noop} categories={[{ id: 'a', label: 'One' }]}>x</ui.SettingsShell>);
    expect(out.indexOf('settings-corner-close')).toBeGreaterThan(-1);
    expect(out.indexOf('settings-corner-close')).toBeLessThan(out.indexOf('settings-rail'));
    expect(out.match(/aria-label="Close More"/g)?.length).toBe(2);
    const css = require('node:fs').readFileSync(require('node:path').join(import.meta.dir, '../src/styles/studio.css'), 'utf8') as string;
    expect(css).toContain('.settings-corner-close { display: none; }');
    expect(css).toContain('.settings-pane-head .settings-close { display: none; }');
  });

  test('Dial is a slider with its value in words; DialField shows them', () => {
    const out = html(<ui.DialField label="Contrast" value={90} show="90%" onChange={noop} />);
    for (const x of ['role="slider"', 'aria-valuetext="90%"', 'aria-valuemax="100"', '<b>Contrast</b><small>90%</small>']) expect(out).toContain(x);
    const off = html(<ui.Dial label="Drive" value={5} min={0} max={5} onChange={noop} disabled />);
    expect(off).toContain('--dial-t:1'); expect(off).toContain('tabindex="-1"');
    expect(html(<ui.Dial label="Drive" value={9} max={5} onChange={noop} />)).toContain('aria-valuenow="5"');
  });

  test('Knob takes the Dial\'s press, reset and layouts, and says so to screen readers', () => {
    const k = html(<ui.Knob label="Zoom" value={1.05} min={0.5} max={3} display="1.05 ×" defaultValue={1} onClick={noop} layout="beside" look="hardware" size={44} onChange={noop} />);
    for (const x of ['data-layout="beside"', 'data-look="hardware"', 'aria-valuetext="1.05 ×"', 'aria-valuenow="1.05"', 'class="dial-face"', 'width:44px'])
      expect(k).toContain(x);
    expect(k).toContain('aria-description="Press Return for the next option. Delete resets it."');
    const plain = html(<ui.Knob label="Zoom" value={1} min={0} max={2} display="1" onChange={noop} />);
    expect(plain).toContain('data-layout="stacked"');
    expect(plain).not.toContain('aria-description');
    expect(ui.knobHint(undefined, 0)).toBe('Delete resets it.');
  });

  test('Param passes the Dial props to its knob, and a slider ignores them', () => {
    const d = html(<ui.Param label="Turn" value={0} min={-180} max={180} step={1} unit="°" variant="dial" layout="beside" look="hardware" onChange={noop} />);
    expect(d).toContain('data-look="hardware"');
    expect(d).toContain('aria-valuetext="0 °"');
    const s = html(<ui.Param label="Turn" value={0} min={-180} max={180} step={1} variant="slider" layout="beside" look="hardware" onChange={noop} />);
    expect(s).not.toContain('data-look');
  });

  test('Undo and Redo icons are hidden from screen readers and mirror each other', () => {
    const u = html(<ui.UndoIcon />), r = html(<ui.RedoIcon size={20} />);
    expect(u).toContain('aria-hidden="true"'); expect(r).toContain('width="20"'); expect(u).not.toBe(r);
  });

  test('Heart (outline and filled) and Tuck icons are hidden from screen readers and differ', () => {
    const h = html(<ui.HeartIcon />), f = html(<ui.HeartIcon filled size={18} />), t = html(<ui.TuckIcon />);
    for (const x of [h, f, t]) expect(x).toContain('aria-hidden="true"');
    expect(h).toContain('fill="none"'); expect(f).toContain('fill="currentColor"'); expect(f).toContain('width="18"');
    expect(t).not.toBe(html(<ui.ChevronDownIcon />)); expect(h).not.toBe(t);
  });

  test('Radio and Queue icons are hidden from screen readers and differ', () => {
    const r = html(<ui.RadioIcon />), q = html(<ui.QueueIcon size={18} />);
    for (const x of [r, q]) expect(x).toContain('aria-hidden="true"');
    expect(q).toContain('width="18"'); expect(r).not.toBe(q);
  });

  test('the Mixer icon is hidden from screen readers and differs from Queue', () => {
    const m = html(<ui.MixerIcon size={18} />);
    expect(m).toContain('aria-hidden="true"'); expect(m).toContain('width="18"'); expect(m).not.toBe(html(<ui.QueueIcon size={18} />));
  });

  test('project part and action icons are hidden from screen readers and differ from each other', () => {
    const icons = [
      ui.BinIcon, ui.PlateIcon, ui.DrawerIcon, ui.WallIcon, ui.CutoutIcon, ui.CableIcon, ui.ConnectorIcon,
      ui.StorageIcon, ui.FilamentIcon, ui.MaterialsIcon, ui.WedgeIcon, ui.ClampIcon, ui.AutofillIcon,
      ui.ManifestIcon, ui.SaveIcon, ui.FrameIcon, ui.SearchIcon,
    ];
    const drawn = icons.map((Icon) => html(<Icon size={18} />));
    for (const x of drawn) {
      expect(x).toContain('aria-hidden="true"');
      expect(x).toContain('width="18"');
      expect(x).toContain('viewBox="0 0 24 24"');
    }
    expect(new Set(drawn).size).toBe(icons.length);
    expect(html(<ui.FrameIcon />)).not.toBe(html(<ui.FramesIcon />));
    expect(html(<ui.FrameIcon />)).not.toBe(html(<ui.ExpandIcon />));
    expect(html(<ui.ManifestIcon />)).not.toBe(html(<ui.DocumentIcon />));
  });

  test('column option and extra part icons are hidden from screen readers and differ', () => {
    const icons = [
      ui.MagnetIcon, ui.ScrewIcon, ui.LipIcon, ui.ScoopIcon, ui.ThicknessIcon, ui.GridSizeIcon, ui.UnitsIcon,
      ui.SelectionIcon, ui.RangeIcon, ui.HoleIcon, ui.XlrIcon, ui.MidiIcon, ui.UsbIcon, ui.M2Icon, ui.PatchCableIcon,
      ui.OrientationIcon, ui.BaselineIcon, ui.BarcodeIcon, ui.PhotoIcon, ui.PrinterIcon, ui.SliceIcon, ui.WeightIcon,
      ui.ClampSizeIcon, ui.WallIcon, ui.ClampIcon, ui.LockIcon,
    ];
    const drawn = icons.map((Icon) => html(<Icon size={18} />));
    for (const x of drawn) {
      expect(x).toContain('aria-hidden="true"');
      expect(x).toContain('width="18"');
    }
    expect(new Set(drawn).size).toBe(icons.length);
    expect(html(<ui.ClampSizeIcon />)).not.toBe(html(<ui.ClampIcon />));
    expect(html(<ui.HoleIcon />)).not.toBe(html(<ui.CutoutIcon />));
  });

  test('Move and Rotate icons are hidden from screen readers and differ from nearby marks', () => {
    const m = html(<ui.MoveIcon size={18} />), r = html(<ui.RotateIcon size={18} />);
    for (const x of [m, r]) {
      expect(x).toContain('aria-hidden="true"');
      expect(x).toContain('width="18"');
      expect(x).toContain('viewBox="0 0 24 24"');
    }
    expect(m).not.toBe(r);
    expect(r).not.toBe(html(<ui.UndoIcon size={18} />));
    expect(r).not.toBe(html(<ui.RedoIcon size={18} />));
    expect(r).not.toBe(html(<ui.OrientationIcon size={18} />));
  });

  test('Menu, Mail and Document icons are hidden from screen readers and differ', () => {
    const m = html(<ui.MenuIcon />), e = html(<ui.MailIcon size={18} />), d = html(<ui.DocumentIcon />);
    for (const x of [m, e, d]) expect(x).toContain('aria-hidden="true"');
    expect(e).toContain('width="18"'); expect(new Set([m, e, d]).size).toBe(3);
  });

  test('the GitHub mark is filled, hidden from screen readers and credited', () => {
    const g = html(<ui.GitHubMarkIcon size={14} />);
    expect(g).toContain('aria-hidden="true"'); expect(g).toContain('fill="currentColor"'); expect(g).toContain('width="14"');
    expect(readFileSync(join(root, 'THIRD_PARTY.md'), 'utf8')).toContain('Simple Icons');
  });

  test('LinkButton is a real link with an href, and a disabled one with a tooltip without', () => {
    const on = html(<ui.LinkButton href="https://example.com/x" external>Go</ui.LinkButton>);
    expect(on).toContain('<a class="link-button hero-cta btn-md"');
    expect(on).toContain('rel="noopener noreferrer"');
    const off = html(<ui.LinkButton href="" variant="pill" disabledReason="coming soon">Go</ui.LinkButton>);
    expect(off).not.toContain('<a');
    expect(off).not.toContain('href');
    expect(off).toContain('aria-disabled="true"');
    expect(off).toContain('role="tooltip"');
    expect(off).toContain('coming soon');
    expect(off).toMatch(/aria-describedby="([^"]+)"[^]*id="\1"/);
  });

  describe('colour conversion', () => {
    test('round-trips saturated, grey, and dark colours', () => {
      for (const colour of ['#ff0000', '#00ff00', '#0000ff', '#808080', '#000000', '#293f21']) {
        expect(hsvToHex(hexToHsv(colour))).toBe(colour);
      }
    });

    test('wraps hue and rejects invalid hex values', () => {
      expect(hsvToHex({ h: 360, s: 1, v: 1 })).toBe('#ff0000');
      expect(() => hexToHsv('#oops')).toThrow('six-digit');
    });
  });

  test('Knob and Fader are sliders carrying their value', () => {
    const k = html(<ui.Knob label="Space" value={0.5} min={0} max={1} display="50%" onChange={noop} />);
    expect(k).toContain('role="slider"');
    expect(k).toContain('aria-valuetext="50%"');
    const f = html(<ui.Fader label="Pad" value={0.25} min={0} max={1} display="25%" onChange={noop} />);
    expect(f).toContain('aria-orientation="vertical"');
    expect(f).toContain('bottom:25%');
    const off = html(<ui.Fader label="Pad" value={0.25} min={0} max={1} display="25%" onChange={noop} disabled />);
    expect(off).toContain('tabindex="-1"');
    expect(off).toContain('aria-disabled="true"');
  });

  test('Table rows with onRowClick are tab stops (Enter and Space click them); plain rows are not', () => {
    const cols = [{ key: 'n', label: 'Name' }];
    const rows = [{ n: 'Kick' }, { n: 'Snare' }];
    const on = html(<ui.Table label="Sounds" columns={cols} rows={rows} rowKey={(r: { n: string }) => r.n} onRowClick={noop} />);
    expect(on.match(/<tr[^>]*tabindex="0"/g)?.length).toBe(2);
    const plain = html(<ui.Table label="Sounds" columns={cols} rows={rows} rowKey={(r: { n: string }) => r.n} />);
    expect(plain).not.toContain('tabindex');
  });

  test('BlockQueue sizes blocks by minutes and fills the active one', () => {
    const out = html(<ui.BlockQueue onMove={noop} onRemove={noop}
      blocks={[{ id: '1', label: 'Focus', minutes: 25, active: true, progress: 0.5 }, { id: '2', label: 'Rest', minutes: 5 }]} />);
    expect(out).toContain('flex-grow:25');
    expect(out).toContain('width:50%');
    expect(out).toContain('aria-label="Remove Rest"');
  });

  test('ColumnList marks the selected row', () => {
    const out = html(<ui.ColumnList label="Genres" value="b" onChange={noop} items={[{ id: 'a', label: 'A' }, { id: 'b', label: 'B', meta: '40%' }]} />);
    expect(out).toMatch(/aria-selected="true"[^>]*><span>B/);
  });

  test('XYPad is a labelled slider with marks and a thumb placed from the bottom-left', () => {
    const out = html(
      <ui.XYPad label="Place" x={0.25} y={0.75} display="E 25 · W 75" onChange={noop}
        marks={[{ id: 'a', label: 'Ambient', x: 0.1, y: 0.3 }]} xAxis={['calm', 'driving']} />,
    );
    expect(out).toContain('role="slider"');
    expect(out).toContain('aria-valuetext="E 25 · W 75"');
    expect(out).toContain('left:25%;bottom:75%');
    expect(out).toContain('Ambient');
  });

  test('Toggle is a switch carrying its state', () => {
    const out = html(<ui.Toggle label="Meld" checked onChange={noop} />);
    expect(out).toContain('role="switch"');
    expect(out).toContain('aria-checked="true"');
  });

  test('PlayButton names the action it will take', () => {
    expect(html(<ui.PlayButton playing={false} onClick={noop} />)).toContain('aria-label="Play"');
    expect(html(<ui.PlayButton playing onClick={noop} stopKind="stop" />)).toContain('aria-label="Stop"');
  });

  test('ChoiceList marks only the chosen item pressed and shows keycaps', () => {
    const out = html(
      <ui.ChoiceList
        label="Mood"
        value="b"
        onChange={noop}
        choices={[
          { id: 'a', name: 'A', key: '1' },
          { id: 'b', name: 'B', key: '2' },
        ]}
      />,
    );
    expect(out.match(/aria-pressed="true"/g)?.length).toBe(1);
    expect(out).toContain('<kbd class="keycap">2</kbd>');
  });

  test('Segmented is a radiogroup', () => {
    const out = html(
      <ui.Segmented label="Speed" value="x" onChange={noop} options={[{ value: 'x', label: 'X' }, { value: 'y', label: 'Y' }]} />,
    );
    expect(out).toContain('role="radiogroup"');
    expect(out.match(/aria-checked="true"/g)?.length).toBe(1);
  });

  test('Collapsible starts closed and lazy', () => {
    const out = html(<ui.Collapsible title="Tune"><p>inside</p></ui.Collapsible>);
    expect(out).toContain('aria-expanded="false"');
    expect(out).not.toContain('inside');
  });

  test('Collapsible meta sits in the header as a description, the title stays the name', () => {
    const out = html(<ui.Collapsible title="Network" meta={<ui.Badge tone="warn">2 flagged</ui.Badge>}><p>inside</p></ui.Collapsible>);
    const id = /aria-labelledby="([^"]+)-title"/.exec(out)?.[1];
    expect(id).toBeTruthy();
    expect(out).toContain(`<span class="collapsible-title" id="${id}-title">Network</span>`);
    // The heading wraps the button (a heading inside a button is invalid).
    expect(out).toMatch(/<h3 class="collapsible-heading"><button[^>]*class="collapsible-head"/);
    expect(out).not.toMatch(/<button[^>]*>(?:(?!<\/button>).)*<h3/);
    expect(out).toContain(`aria-describedby="${id}-meta"`);
    expect(out).toContain('class="collapsible-meta"');
    expect(out).toContain('2 flagged');
  });

  test('LevelMeter reads in dBFS with a peak, and says silent at the floor', () => {
    expect(ui.levelDb(1)).toBe(0);
    expect(Math.round(ui.levelDb(0.1))).toBe(-20);
    expect(ui.levelDb(0)).toBe(-60);
    expect(ui.levelDb(0.0001, -48)).toBe(-48);
    expect(ui.levelPosition(-30)).toBeCloseTo(0.5);
    const out = html(<ui.LevelMeter label="Output level" level={0.1} peak={0.5} />);
    expect(out).toContain('role="meter"');
    expect(out).toContain('aria-label="Output level"');
    expect(out).toContain('aria-valuenow="-20"');
    expect(out).toContain('aria-valuetext="-20 dB, peak -6 dB"');
    expect(out).toContain('level-meter-peak');
    expect(out).not.toContain('data-hot');
    expect(html(<ui.LevelMeter label="L" level={0.9} />)).toContain('data-hot');
    expect(html(<ui.LevelMeter label="L" level={0} />)).toContain('aria-valuetext="silent"');
  });

  test('Meter clamps to 0..1', () => {
    expect(html(<ui.Meter label="Level" value={3} />)).toContain('aria-valuenow="1"');
  });
});

describe('DiffView', () => {
  test('diffRows pairs a rewritten line with its original and keeps line numbers on both sides', () => {
    const rows = ui.diffRows('a\nmail me at x\nc\nold only', 'a\nmail me at [email]\nc\nnew one\nnew two');
    expect(rows.map((r) => r.kind)).toEqual(['same', 'changed', 'same', 'changed', 'added']);
    expect(rows[1]).toEqual({ kind: 'changed', left: { n: 2, text: 'mail me at x' }, right: { n: 2, text: 'mail me at [email]' } });
    expect(rows[4]!.left).toBeNull();
    expect(ui.diffCounts(rows)).toEqual({ same: 2, changed: 2, removed: 0, added: 1 });
  });
  test('diffRows marks lines only on the left as removed', () => {
    const rows = ui.diffRows('a\nsecret\nb', 'a\nb');
    expect(rows.map((r) => r.kind)).toEqual(['same', 'removed', 'same']);
    expect(rows[1]!.right).toBeNull();
  });
  test('DiffView is a labelled table with a row per line and the kind on each row', () => {
    const out = html(<ui.DiffView label="Private and public" leftLabel="Private" rightLabel="Public" rows={ui.diffRows('a\nb', 'a\nc')} />);
    expect(out).toContain('role="table"');
    expect(out).toContain('aria-label="Private and public"');
    expect(out).toContain('Private</span>');
    expect(out).toContain('data-kind="changed"');
    expect(out).toContain('data-side="left"');
    expect(out).toMatch(/class="diff-text">c</);
  });
  test('context folds long unchanged runs into a count', () => {
    const a = Array.from({ length: 20 }, (_, i) => `l${i}`).join('\n');
    const out = html(<ui.DiffView label="x" context={2} rows={ui.diffRows(a, a.replace('l10', 'L10'))} />);
    expect(out).toContain('8 unchanged lines');
    expect(out).toContain('7 unchanged lines');
    expect(ui.foldRows(ui.diffRows('a', 'a'), 0)).toHaveLength(1);
  });
});

describe('styles', () => {
  test('every class the components render has a rule', () => {
    const src = readdirSync(join(root, 'src/components'))
      .map((f) => readFileSync(join(root, 'src/components', f), 'utf8'))
      .join('\n');
    const classes = new Set<string>();
    // Every quoted string inside className="..." or className={...} or cx(...), ternaries included.
    for (const m of src.matchAll(/className=("[^"]+"|\{[^}]*\})|cx\(([^)]*)\)/g)) {
      for (const q of (m[1] ?? m[2]).matchAll(/['"]([a-z][a-z0-9- ]*)['"]/g)) q[1].split(/\s+/).forEach((c) => classes.add(c));
    }
    const missing = [...classes].filter((c) => c && !css.includes(`.${c}`));
    expect(missing).toEqual([]);
  });

  test('tokens define the Merope core', () => {
    for (const t of ['--field', '--ink', '--ink-dim', '--ink-faint', '--hairline', '--hairline-soft', '--glass', '--glass-strong', '--radius-card', '--radius-panel', '--ease', '--font', '--mono']) {
      expect(css).toContain(`${t}:`);
    }
  });
});

describe('provenance', () => {
  test('every source file names its Merope source and tag', () => {
    // Control folders (docs/PARADIGM.md) count too (src/lib holds helpers that were never covered); a forwarding file left at an old path ("Moved to …") doesn't.
    const groups = ['audio', 'inputs', 'buttons', 'icons', 'layout', 'overlays', 'display', 'prefs', 'looks'];
    const inGroups = groups.flatMap((g) => existsSync(join(root, 'src', g))
      ? (readdirSync(join(root, 'src', g), { recursive: true }) as string[]).map((f) => `src/${g}/${f}`) : [])
      .filter((f) => /\.(tsx?|css)$/.test(f) && !/\.(test|stories)\.tsx?$/.test(f));
    const files = [
      ...readdirSync(join(root, 'src/components')).map((f) => `src/components/${f}`),
      ...readdirSync(join(root, 'src/styles')).map((f) => `src/styles/${f}`),
      ...inGroups,
      'src/index.ts',
    ];
    for (const f of files) {
      const head = readFileSync(join(root, f), 'utf8').split('\n').slice(0, 3).join('\n');
      if (/^(\/\/|\/\*) Moved to /.test(head)) continue;
      expect(head, f).toContain('merope');
      expect(head, f).toContain('snapshot/flow-engine');
    }
  });
});
