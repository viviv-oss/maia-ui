// Row and Field are new in maia-ui (15 Dec 2026). Tests: what each draws, the label, group and hint wiring, unique ids, and
// the stylesheet's tokens, rhythm, holo edge and reduced-motion path.
import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';
import { renderToStaticMarkup } from 'react-dom/server';
import { Field, Row } from '../src/components/FormRow';

const css = readFileSync(`${import.meta.dir}/../src/styles/form-row.css`, 'utf8');
const attr = (h: string, re: RegExp) => h.match(re)?.[1];

describe('Row', () => {
  test('shows the title, hint and controls, the controls in the actions box', () => {
    const h = renderToStaticMarkup(<Row title="Notifications" hint="Email me when a task changes"><button type="button">Edit</button></Row>);
    expect(h).toMatch(/<span class="form-row-title" id="[^"]+">Notifications<\/span>/);
    expect(h).toMatch(/<small class="form-row-hint" id="[^"]+">Email me when a task changes<\/small>/);
    expect(h).toContain('<div class="form-row-actions"><button type="button">Edit</button></div>');
  });
  test('with controls, the row is a group named by its title and described by its hint', () => {
    const h = renderToStaticMarkup(<Row title="Theme" hint="Follows the system"><button type="button">Dark</button></Row>);
    expect(h).toContain('role="group"');
    expect(attr(h, /aria-labelledby="([^"]+)"/)).toBe(attr(h, /class="form-row-title" id="([^"]+)"/));
    expect(attr(h, /aria-describedby="([^"]+)"/)).toBe(attr(h, /class="form-row-hint" id="([^"]+)"/));
    expect(renderToStaticMarkup(<Row title="Theme"><button type="button">Dark</button></Row>)).not.toContain('aria-describedby');
  });
  test('without controls it is plain text, not a group', () => {
    expect(renderToStaticMarkup(<Row title="Version" hint="0.1.0" />)).not.toMatch(/role=|aria-labelledby/);
  });
  test('no hint, no controls: only the title renders', () => {
    const h = renderToStaticMarkup(<Row title="Version" />);
    expect(h).not.toContain('<small');
    expect(h).not.toContain('form-row-actions');
    expect(renderToStaticMarkup(<Row title="V" hint={false}>{false}</Row>)).not.toMatch(/<small|form-row-actions/);
  });
  test('keeps a custom class and style', () => {
    const h = renderToStaticMarkup(<Row title="A" className="danger" style={{ maxWidth: 400 }} />);
    expect(h).toContain('class="form-row danger"');
    expect(h).toContain('style="max-width:400px"');
  });
});

describe('Field', () => {
  test('the label names the control through the id it passes', () => {
    const h = renderToStaticMarkup(<Field label="Service name">{(id) => <input id={id} />}</Field>);
    const forId = attr(h, /<label class="form-field-label" for="([^"]+)">Service name<\/label>/);
    expect(forId).toBeTruthy();
    expect(attr(h, /<input id="([^"]+)"/)).toBe(forId);
  });
  test('the hint id describes the control', () => {
    const h = renderToStaticMarkup(<Field label="Email" hint="We never share it">{(id, hintId) => <input id={id} aria-describedby={hintId} />}</Field>);
    const hintId = attr(h, /aria-describedby="([^"]+)"/);
    expect(hintId).toBeTruthy();
    expect(h).toContain(`<small class="form-field-hint" id="${hintId}">We never share it</small>`);
    expect(hintId).not.toBe(attr(h, /<input id="([^"]+)"/));
  });
  test('no hint: hintId is undefined and no hint is drawn', () => {
    let seen: string | undefined = 'unset';
    const h = renderToStaticMarkup(<Field label="Email">{(id, hintId) => { seen = hintId; return <input id={id} />; }}</Field>);
    expect(seen).toBeUndefined();
    expect(h).not.toContain('<small');
  });
  test('two fields get different ids', () => {
    const h = renderToStaticMarkup(<><Field label="First">{(id) => <input id={id} />}</Field><Field label="Last">{(id) => <input id={id} />}</Field></>);
    const ids = [...h.matchAll(/<input id="([^"]+)"/g)].map((m) => m[1]);
    expect(ids).toHaveLength(2);
    expect(ids[0]).not.toBe(ids[1]);
  });
  test('keeps a custom class', () => {
    expect(renderToStaticMarkup(<Field label="A" className="wide">{(id) => <input id={id} />}</Field>)).toContain('class="form-field wide"');
  });
});

describe('form-row.css', () => {
  test('on the form rhythm and maia tokens', () => {
    expect(css).toMatch(/\.form-field \{[^}]*gap: var\(--label-gap/);
    expect(css).toContain('margin-top: var(--form-gap');
    expect(css).toMatch(/\.form-row \+ \.form-row \{ border-top: 1px solid var\(--hairline-soft/);
    expect(css).not.toMatch(/--fg\b|--border\b/);
    expect(css).not.toMatch(/#[0-9a-f]{3,8}\b|rgba?\(/i);
  });
  test('a focused control lights the holo edge; reduced motion, Calm and Performance drop the fade', () => {
    expect(css).toContain('.form-row:focus-within::before, .form-field:focus-within::before { opacity: 1; }');
    expect(css).toMatch(/@media \(prefers-reduced-motion: reduce\) \{ [^}]*transition: none; \}/);
    for (const q of ['[data-motion="reduce"]', '[data-calm="on"]', '[data-performance="on"]', '@media (forced-colors: active)']) expect(css).toContain(q);
  });
});
