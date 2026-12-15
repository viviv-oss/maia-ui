// SiteFooter: the © line, quiet links, the one support link (new tab, no referrer games), and nothing made up.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import { SiteFooter, isExternal } from '../src/components/SiteFooter';

describe('SiteFooter', () => {
  test('the © line names the owner and year', () => {
    expect(renderToStaticMarkup(<SiteFooter owner="viviv" year={2026} />)).toContain('© 2026 viviv');
  });
  test('no links, no nav: nothing is made up', () => {
    const h = renderToStaticMarkup(<SiteFooter owner="viviv" year={2026} />);
    expect(h).not.toContain('<nav'); expect(h).not.toContain('<a ');
  });
  test('the support link is a quiet text link that opens in a new tab', () => {
    const h = renderToStaticMarkup(<SiteFooter owner="viviv" year={2026} support={{ href: 'https://example.org/support', label: 'Buy me a coffee' }} />);
    expect(h).toContain('class="site-footer-link site-footer-support" href="https://example.org/support" target="_blank" rel="noopener"');
    expect(h).toContain('>Buy me a coffee</a>');
  });
  test('site paths use the site link component; outside links stay plain anchors', () => {
    const L = ({ href, children, className }: { href: string; children: React.ReactNode; className?: string }) => <a data-site="1" className={className} href={href}>{children}</a>;
    const h = renderToStaticMarkup(<SiteFooter owner="viviv" year={2026} linkAs={L} links={[{ href: '/credits/', label: 'Credits' }, { href: 'https://github.com/viviv-io', label: 'Source' }]} />);
    expect(h).toContain('data-site="1" class="site-footer-link" href="/credits/"');
    expect(h).toContain('<a class="site-footer-link" href="https://github.com/viviv-io" rel="noopener">Source</a>');
    expect(isExternal('/x')).toBe(false); expect(isExternal('https://a.b')).toBe(true);
  });
  test('the mark is decorative', () => {
    expect(renderToStaticMarkup(<SiteFooter owner="viviv" year={2026} mark={<svg />} />)).toContain('class="site-footer-mark" aria-hidden="true"');
  });
});
