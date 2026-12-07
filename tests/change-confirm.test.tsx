// ChangeConfirm (new in maia-ui): names every change, says "can't be undone" for a permanent one, never says OK.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { ChangeConfirm, PERMANENT_TEXT, changeText } from '../src/components/ChangeConfirm';

const noop = () => {};

describe('ChangeConfirm', () => {
  test('closed renders nothing', () => {
    expect(renderToStaticMarkup(<ChangeConfirm open={false} title="t" changes={[]} confirmLabel="Go" onConfirm={noop} onCancel={noop} />)).toBe('');
  });
  test('each change shows from and to, and the confirm names the action', () => {
    const h = renderToStaticMarkup(<ChangeConfirm open title="Roll back" summary="Switch the live site." confirmLabel="Roll back site-a"
      changes={[{ label: 'Live deployment', from: 'aaa111', to: 'bbb222' }, { label: 'Domain', to: 'x.example' }]} onConfirm={noop} onCancel={noop} />);
    expect(h).toContain('role="alertdialog"');
    expect(h).toContain('Switch the live site.');
    expect(h).toContain('aaa111');
    expect(h).toContain('bbb222');
    expect(h).toContain('>new<');
    expect(h).toContain('Roll back site-a');
    expect(h).not.toContain('>OK<');
    expect(h).not.toContain(PERMANENT_TEXT.replace("'", '&#x27;'));
    expect(h).not.toContain('solid-pill danger');
  });
  test('permanent says so and marks the button destructive', () => {
    const h = renderToStaticMarkup(<ChangeConfirm open permanent title="Delete" confirmLabel="Delete deployment" changes={[{ label: 'Deployment', from: 'abc', to: 'deleted' }]} onConfirm={noop} onCancel={noop} />);
    expect(h).toContain('can&#x27;t be undone');
    expect(h).toContain('solid-pill danger');
    expect(h).toContain('data-permanent="true"');
  });
  test('busy disables both buttons and shows the busy words; errors stay in the dialog', () => {
    const h = renderToStaticMarkup(<ChangeConfirm open busy title="t" confirmLabel="Go" busyLabel="Rolling back…" error="Cloudflare said no" changes={[{ label: 'a', to: 'b' }]} onConfirm={noop} onCancel={noop} />);
    expect(h.match(/disabled=""/g)?.length).toBe(2);
    expect(h).toContain('Rolling back…');
    expect(h).toContain('role="alert"');
    expect(h).toContain('Cloudflare said no');
  });
  test('changeText reads a row in words', () => {
    expect(changeText({ label: 'Live', from: 'a', to: 'b' })).toBe('Live: a to b');
    expect(changeText({ label: 'Domain', to: 'x' })).toBe('Domain: x');
  });
});
