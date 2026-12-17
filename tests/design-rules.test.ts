// maia-ui design rules, checked across every stylesheet in src/styles (owner's rules, 15 Dec 2026):
// (a) no side-stripe accents: a coloured border-left / border-right / border-inline-start (or an inset side box-shadow)
//     never marks a selected, active, current or callout row. Use a soft fill, brighter ink and weight, or a dot.
//     Plain hairline dividers between panes, cells and columns are structure, not accents, and stay.
// (b) no browser focus outline: every :focus-visible rule that draws focus uses the shared ring (tokens.css: the
//     gradient band on a pseudo-element, the dark gap in var(--focus-ring), or its inset twin), with a transparent
//     outline so forced colours still show one.
import { describe, expect, test } from 'bun:test';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const styles = join(import.meta.dir, '..', 'src/styles');
const files = readdirSync(styles).filter((f) => f.endsWith('.css')).sort();
// A stylesheet moved into its control's folder leaves a forwarder here (docs/PARADIGM.md): read what it imports.
const followMoved = (dir: string, f: string): string => {
  const text = readFileSync(join(dir, f), 'utf8');
  const moved = /^\/\* Moved to [^*]*\*\/\s*@import "([^"]+)";\s*$/.exec(text);
  return moved ? readFileSync(join(dir, moved[1]), 'utf8') : text;
};
const read = (f: string) => followMoved(styles, f);

type Rule = { file: string; line: number; selector: string; body: string; atRules: string[] };

/** Every style rule, with its selector, body and enclosing at-rules. Comments are blanked so line numbers hold. */
function rulesOf(file: string): Rule[] {
  const src = read(file).replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  const out: Rule[] = [];
  const stack: string[] = [];
  let buf = '';
  let start = 0;
  for (let i = 0; i < src.length; i++) {
    const c = src[i];
    if (c === '{') { stack.push(buf.trim()); buf = ''; start = i + 1; }
    else if (c === '}') {
      const selector = stack.pop() ?? '';
      if (selector && !selector.startsWith('@')) {
        out.push({ file, line: src.slice(0, start).split('\n').length, selector: selector.replace(/\s+/g, ' '), body: buf.trim(), atRules: stack.filter((s) => s.startsWith('@')) });
      }
      buf = '';
    } else if (c === ';' && stack.length === 0) buf = '';
    else buf += c;
  }
  return out;
}

const all = files.flatMap(rulesOf);
const decls = (body: string) =>
  body.split(';').map((d) => d.trim()).filter(Boolean).map((d) => {
    const i = d.indexOf(':');
    return { prop: d.slice(0, i).trim().toLowerCase(), value: d.slice(i + 1).trim() };
  });
const where = (r: Rule) => `${r.file}:${r.line} ${r.selector}`;
const inForcedColors = (r: Rule) => r.atRules.some((a) => /forced-colors/.test(a));

/* ---- (a) side stripes ---------------------------------------------------------------------------------------- */

/** Neutral, structural colours a divider may use: hairlines, quiet ink, plain white/black alpha, system colours. */
const NEUTRAL = /^(0|none|transparent|currentcolor|inherit|initial|unset)$|var\(--(hairline|line|ink-faint|ink-dim|sk-black|field)|rgba?\(\s*(255,\s*255,\s*255|0,\s*0,\s*0)|rgb\(\s*(255 255 255|0 0 0)|\bblack\b|\bwhite\b|CanvasText|GrayText|ButtonBorder/i;
/** Selectors about a picked / current / active state. */
const SELECTION = /\[aria-(selected|current|pressed|checked)|:checked|\.active\b|\.is-active|\.selected\b|\.current\b|\[data-(active|selected|current|play|on|picked)\b/;
const SIDE_BORDER = /^border-(left|right|inline-start|inline-end|inline)(-color|-width|-style)?$/;

/** True exceptions to (a), one line each. Keyed by file and selector. */
const SIDE_EXCEPTIONS: Record<string, string> = {
  'tracker.css .cl-loop': 'the loop region in a clip lane: its two edges are the loop-in and loop-out points, data, not a selection marker',
  'tracker.css .cl-seam': 'a dashed vertical rule where a looped clip repeats, in the clip\'s own colour: data inside the clip, not a marker',
};

/** Colour-carrying words in a value, stripped of lengths and keywords, to judge whether it is neutral. */
function sideColour(value: string): string | null {
  const v = value.replace(/!important/, '').trim();
  if (/^(0|none)$/.test(v)) return null;
  const colour = v.replace(/(^|\s)-?[\d.]+(px|rem|em)?(?=\s|$)/g, ' ').replace(/\b(solid|dashed|dotted|double|inset|thin|medium|thick)\b/g, ' ').trim();
  return colour || null;
}

/** Inset box-shadow layers that light one side only: inset Xpx 0 ... with X not zero. */
function sideShadows(value: string): string[] {
  const layers: string[] = [];
  let depth = 0, cur = '';
  for (const ch of value) {
    if (ch === '(') depth++;
    if (ch === ')') depth--;
    if (ch === ',' && depth === 0) { layers.push(cur.trim()); cur = ''; } else cur += ch;
  }
  layers.push(cur.trim());
  return layers.filter((l) => /^inset\s+-?[\d.]+px\s+0(px)?\s/.test(l) && !/^inset\s+0(px)?\s/.test(l));
}

describe('design rule (a): no side-stripe accents', () => {
  test('the parser sees the stylesheets', () => {
    expect(files.length).toBeGreaterThan(50);
    expect(all.length).toBeGreaterThan(1000);
  });

  test('no coloured side border marks a selection, state or callout', () => {
    const bad: string[] = [];
    for (const r of all) {
      if (SIDE_EXCEPTIONS[`${r.file} ${r.selector}`]) continue;
      for (const d of decls(r.body)) {
        if (!SIDE_BORDER.test(d.prop)) continue;
        const colour = sideColour(d.value);
        if (colour === null) continue;
        const coloured = !NEUTRAL.test(colour);
        if (coloured || SELECTION.test(r.selector)) bad.push(`${where(r)} { ${d.prop}: ${d.value} }`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('no inset side box-shadow is used as a stripe', () => {
    const bad: string[] = [];
    for (const r of all) {
      if (SIDE_EXCEPTIONS[`${r.file} ${r.selector}`]) continue;
      for (const d of decls(r.body)) {
        if (d.prop !== 'box-shadow') continue;
        for (const layer of sideShadows(d.value)) {
          const colour = layer.replace(/^inset\s+(-?[\d.]+px\s+){2,4}/, '').trim();
          const neutral = NEUTRAL.test(colour) || /color-mix\([^,]+,\s*(black|white)\b/.test(colour);
          if (!neutral || SELECTION.test(r.selector)) bad.push(`${where(r)} { box-shadow: ${layer} }`);
        }
      }
    }
    expect(bad).toEqual([]);
  });

  test('a structural hairline divider is still allowed (the rule does not over-reach)', () => {
    const dividers = all.filter((r) => decls(r.body).some((d) => SIDE_BORDER.test(d.prop) && /var\(--hairline/.test(d.value)));
    expect(dividers.length).toBeGreaterThan(3);
  });

  test('TreeNav marks the picked row with a soft fill and weight, not an edge', () => {
    const picked = all.find((r) => r.file === 'tree-nav.css' && r.selector === '.tree-nav-item[aria-selected="true"] > .tree-nav-row' && !inForcedColors(r));
    expect(picked).toBeDefined();
    expect(picked!.body).toContain('color-mix(in srgb, var(--tree-pick) 8%, transparent)');
    expect(picked!.body).toContain('font-weight: 600');
    expect(picked!.body).not.toMatch(/box-shadow|border-(left|inline-start)/);
  });
});

/* ---- (b) focus rings ------------------------------------------------------------------------------------------ */

/** True exceptions to (b), one line each: rules that draw focus another, designed way, or hand it to a proxy. */
const FOCUS_EXCEPTIONS: Record<string, string> = {
  'tokens.css .focus-ring-box > :focus-visible': 'the child of a .focus-ring-box shows nothing; the box round it wears the shared ring',
  'calendar.css .calendar-day:focus-visible': 'the day wears the calendar\'s holo spectrum edge (::after) instead; the shared ring is switched off so it is not doubled',
  'calendar.css .calendar-day:focus-visible::after': 'the soft glow behind that holo edge, part of the same designed ring',
  'calendar.css .calendar-month:focus-visible': 'the month wears the calendar\'s holo spectrum edge (::after) instead, as the day does',
  'sync-status.css .sync-status:focus-visible': 'the pill wears its own holo spectrum ring (::after, a masked gradient), so the shared ring is switched off',
  'hscroll.css .hscroll .scroll-view:focus-visible': 'the strip shows focus as a spectrum edge under the row (.hscroll::after), not a box round a whole scroller',
  'bottom-sheet.css .bsheet-handle:focus-visible': 'the shared ring is drawn on the grip (.bsheet-grip) inside the invisible 64 px hit target',
  'resize-grip.css .resize-grip:focus-visible': 'focus is drawn on the grip\'s bar, never on its invisible hit strip',
  'step-slider.css .step-slider:focus-visible .step-slider-dot[data-state="current"]': 'the thumb trades its halo for a plain drop while its holo spectrum ring (::after) shows focus',
};

/** A rule about keyboard focus: :focus-visible outside a :not(...), so `:focus:not(:focus-visible)` is not one. */
const focusVisible = (r: Rule) => r.selector.replace(/:not\(:focus-visible\)/g, '').includes(':focus-visible');
const DRAWS = /^(outline|outline-color|outline-style|outline-width|box-shadow)$/;
const QUIET = /^(none|0|transparent|0 solid transparent|2px solid var\(--focus-ring-outline\))$/;

describe('design rule (b): one designed focus ring, no browser outline', () => {
  const tokens = read('tokens.css');
  const reset = read('reset.css');

  test('tokens.css defines the shared ring, an inset twin and the forced-colours outline', () => {
    expect(tokens).toMatch(/--focus-ring:\s*0 0 0 2px var\(--focus-ring-gap\)/);
    expect(tokens).toContain('--focus-ring-inset:');
    expect(tokens).toContain('--focus-ring-outline: transparent;');
    expect(tokens).toMatch(/:root, \.theme-scope \{[^}]*--focus-ring-a: var\(--focus\)/);
  });

  test('the ring is one gradient band drawn once, by a shared pseudo-element rule, and off in forced colours', () => {
    const shared = rulesOf('tokens.css').find((r) => r.selector === ':where(:not(q))::after');
    expect(shared).toBeDefined();
    expect(shared!.body).toContain('background: var(--focus-ring-on) var(--focus-ring-band)');
    expect(shared!.body).toContain('padding: var(--focus-ring-on) 1.5px');
    expect(shared!.body).toMatch(/mask: var\(--focus-ring-on\) linear-gradient\(#000 0 0\) content-box exclude/);
    expect(tokens).toContain('--focus-ring-band: linear-gradient(135deg, var(--focus-ring-a), var(--focus-ring-b))');
    // the gap is the only shadow left: no stacked colour bands
    expect(tokens).toMatch(/--focus-ring:\s*0 0 0 2px var\(--focus-ring-gap\);/);
    const forced = rulesOf('tokens.css').find((r) => inForcedColors(r) && r.selector === ':where(*)');
    expect(forced?.body).toContain('--focus-ring-on: initial !important');
  });

  test('every inset ring is the band drawn inside (spread 0), and a ring on another box switches itself on', () => {
    const bad: string[] = [];
    for (const r of all) {
      if (!focusVisible(r) || inForcedColors(r)) continue;
      if (r.body.includes('var(--focus-ring-inset)') && !r.body.includes('--focus-ring-spread: 0px')) bad.push(`${where(r)} (inset, no spread 0)`);
      if (!/var\(--focus-ring(-inset)?\)/.test(r.body)) continue;
      // the host is not the focused element itself: :focus-visible inside :has(), or a box after it in the selector
      const elsewhere = r.selector.split(',').some((s) => /:has\([^)]*:focus-visible/.test(s) || /:focus-visible[^,]*[\s>+~]\S/.test(s.replace(/:focus-visible\)/g, '')));
      if (elsewhere && !/--focus-ring-(on|before): ;/.test(r.body)) bad.push(`${where(r)} (ring on another box, switch not set)`);
    }
    expect(bad).toEqual([]);
  });

  test('the base focus style is the shared ring, and a mouse focus stays quiet', () => {
    const base = rulesOf('reset.css').find((r) => r.selector === ':focus-visible');
    expect(base?.body).toContain('box-shadow: var(--focus-ring)');
    expect(base?.body).toContain('outline: 2px solid var(--focus-ring-outline)');
    expect(base?.body).toContain('--focus-ring-on: ;');
    expect(reset).toMatch(/:focus:not\(:focus-visible\) \{\s*outline: none;/);
  });

  test('every :focus-visible rule that draws focus uses var(--focus-ring)', () => {
    const bad: string[] = [];
    for (const r of all) {
      if (!focusVisible(r) || inForcedColors(r)) continue;
      if (FOCUS_EXCEPTIONS[`${r.file} ${r.selector}`]) continue;
      const drawing = decls(r.body).filter((d) => DRAWS.test(d.prop));
      if (!drawing.length) continue; // colour, opacity or background only: the base ring still applies
      if (r.body.includes('var(--focus-ring')) continue;
      bad.push(`${where(r)} { ${drawing.map((d) => `${d.prop}: ${d.value}`).join('; ')} }`);
    }
    expect(bad).toEqual([]);
  });

  test('no focus rule paints a visible outline; the outline stays the transparent forced-colours fallback', () => {
    const bad: string[] = [];
    for (const r of all) {
      if (!focusVisible(r) || inForcedColors(r)) continue;
      for (const d of decls(r.body)) {
        if (d.prop === 'outline' && !QUIET.test(d.value)) bad.push(`${where(r)} { outline: ${d.value} }`);
        if (d.prop === 'outline-color' && !/^(transparent|var\(--focus-ring-outline\))$/.test(d.value)) bad.push(`${where(r)} { outline-color: ${d.value} }`);
      }
    }
    expect(bad).toEqual([]);
  });

  test('nothing uses outline: auto (the browser default ring)', () => {
    const bad = all.filter((r) => decls(r.body).some((d) => d.prop === 'outline' && /\bauto\b/.test(d.value))).map(where);
    expect(bad).toEqual([]);
  });

  test('every exception still exists (a stale entry would hide nothing and should go)', () => {
    for (const key of [...Object.keys(FOCUS_EXCEPTIONS), ...Object.keys(SIDE_EXCEPTIONS)]) {
      const [file, ...sel] = key.split(' ');
      expect(all.some((r) => r.file === file && r.selector === sel.join(' '))).toBe(true);
    }
  });
});

/* ---- SectionHeading ------------------------------------------------------------------------------------------- */

describe('SectionHeading in a narrow card', () => {
  const rule = (sel: string) => rulesOf('glass.css').find((r) => r.selector === sel)?.body ?? '';
  test('title and meta wrap as plain text: the meta drops below, the title never stacks word by word', () => {
    expect(rule('.section-heading')).toContain('flex-wrap: wrap');
    expect(rule('.section-heading h3')).toContain('min-width: 0');
    expect(rule('.section-heading h3')).toContain('flex: 0 1 auto');
  });
});

/* ---- (c) no text selection while dragging ----------------------------------------------------------------------- */
// 16 Dec 2026, the owner: "while I'm moving the dial, I shouldn't be able to select text and a label ... unless they're
// like actual input controls", then: "its just on certain controls we need it". Every drag goes through the shared lock
// (src/lib/dragLock.ts), which refuses selection only while a drag is live; a drag control's own label and readout never
// select; the rest of the page, and typed values, keep normal selection.

const srcDir = join(import.meta.dir, '..', 'src');
const walk = (dir: string): string[] => readdirSync(dir, { withFileTypes: true }).flatMap((d) =>
  d.isDirectory() ? walk(join(dir, d.name)) : [join(dir, d.name)]);
const sources = walk(srcDir).filter((f) => /\.tsx?$/.test(f) && !/\.test\.tsx?$/.test(f));
const rel = (f: string) => f.slice(srcDir.length + 1);

/** Files that listen to the pointer only to follow it (hover light, menus that track the pointer), never to drag. */
const HOVER_ONLY: Record<string, string> = {
  'components/Tilt.tsx': 'tilts toward the pointer; nothing is dragged',
  'components/HoloFoil.tsx': 'the foil follows the pointer; nothing is dragged',
  'components/Overlays.tsx': 'menus highlight the row under the pointer',
  'components/SearchDeck.tsx': 'the list highlights the row under the pointer',
  'components/IconSelect.tsx': 'the list highlights the option under the pointer',
  'components/Dock.tsx': 'reveals edges when the pointer comes near',
};

describe('design rule (c): no text selection while dragging', () => {
  test('no control takes pointer capture itself: captureDrag (or useDrag) does it, with the selection lock', () => {
    const bad = sources.filter((f) => !f.endsWith('lib/dragLock.ts') && /\.setPointerCapture\b/.test(readFileSync(f, 'utf8'))).map(rel);
    expect(bad).toEqual([]);
  });

  test('every control that follows a pressed pointer uses the drag lock', () => {
    const bad = sources.filter((f) => {
      if (HOVER_ONLY[rel(f)] || f.endsWith('lib/dragLock.ts')) return false;
      const s = readFileSync(f, 'utf8');
      const presses = /onPointerDown|'pointerdown'/.test(s);
      const follows = /onPointerMove|'pointermove'/.test(s);
      return presses && follows && !/\bcaptureDrag\(|\buseDrag\(/.test(s);
    }).map(rel);
    expect(bad).toEqual([]);
  });

  test('every hover-only exception still exists and still follows the pointer', () => {
    for (const f of Object.keys(HOVER_ONLY)) expect(/onPointerMove|'pointermove'/.test(readFileSync(join(srcDir, f), 'utf8'))).toBe(true);
  });

  const touch = read('touch.css');
  test('no stylesheet turns selection off page-wide (only drag controls and their own label and readout do)', () => {
    const bad = all.filter((r) => /user-select:\s*none/.test(r.body)
      && r.selector.split(',').some((p) => /^\s*(:root|html|body|\*|:where\(\*\))(\[[^\]]*\])?(\s+\*)?\s*$/.test(p))).map(where);
    expect(bad).toEqual([]);
  });

  test('labels in general stay selectable: no wildcard on -label, -value or -readout classes, no bare legend', () => {
    expect(touch).not.toMatch(/\[class\*="-(label|value|readout|unit|tick|legend)"\]/);
    expect(touch).not.toMatch(/(^|[\s,(])legend[\s,)]/);
  });

  test("a drag control's own label and readout never select: inside a slider, the Dial's field", () => {
    for (const s of ['[role="slider"] *', '.dial-field', '[role="slider"]', '.knob', '.fader']) expect(touch).toContain(s);
  });

  test('typed values stay selectable, and that rule comes after the control rules so it wins', () => {
    const rules = rulesOf('touch.css');
    const inputs = rules.findIndex((r) => r.selector.includes('input[type="number"]') && /user-select:\s*text/.test(r.body));
    expect(inputs).toBeGreaterThan(-1);
    for (const s of ['textarea', 'input[type="text"]', '[contenteditable="true"]', '.selectable']) expect(rules[inputs]!.selector).toContain(s);
    const own = rules.findIndex((r) => r.selector.includes('.dial-field'));
    expect(own).toBeGreaterThan(-1);
    expect(own).toBeLessThan(inputs);
  });

  test("no stylesheet turns selection back on for a drag control's own label or readout", () => {
    const CHROME = /\[role="slider"\]|\.dial(-field|-label|-value|-face)?\b|\.knob\b|\.knob-|\.fader\b|\.fader-|\.hw-slider/;
    const css = walk(srcDir).filter((f) => f.endsWith('.css'));
    const bad: string[] = [];
    for (const f of css) {
      const text = readFileSync(f, 'utf8').replace(/\/\*[\s\S]*?\*\//g, '');
      for (const m of text.matchAll(/([^{}]+)\{([^{}]*)\}/g)) {
        const sel = m[1]!.trim();
        if (!/user-select:\s*(text|auto|all)/.test(m[2]!)) continue;
        if (sel.split(',').some((part) => CHROME.test(part) && !/\b(input|textarea)\b|contenteditable|\.selectable/.test(part))) bad.push(`${rel(f)}: ${sel.slice(0, 80)}`);
      }
    }
    expect(bad).toEqual([]);
  });
});
