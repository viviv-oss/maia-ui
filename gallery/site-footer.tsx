// Gallery card for SiteFooter (new in maia-ui): the small line at the bottom of every page, with and without a support link.
import type { CSSProperties } from 'react';
import { GlassCard, SectionHeading, SiteFooter } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const DOT = <svg viewBox="0 0 20 20" width="20" height="20"><circle cx="10" cy="10" r="8" fill="currentColor" /></svg>;
const LINKS = [{ href: '#credits', label: 'Credits' }, { href: 'https://github.com/viviv-io', label: 'Open source' }];

export function SiteFooterSection() {
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="SiteFooter" meta="the small line at the bottom of every page: mark, ©, quiet links, one support link" />
      <SiteFooter mark={DOT} owner="example" year={2026} note="In development" links={LINKS} support={{ href: 'https://example.org/support', label: 'Buy me a coffee' }} />
      <SiteFooter owner="example" year="2025–2026" links={LINKS} />
    </GlassCard>
  );
}
