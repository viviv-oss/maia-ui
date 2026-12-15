// Gallery card for LinkTile (new in maia-ui, 15 Dec 2026): a few tiles, one with a glyph, as a link-in-bio grid.
import { GitHubMarkIcon, GlassCard, LinkTile, SectionHeading } from '../src/index';
import '../src/styles/link-tile.css';

export function LinkTileSection() {
  return (
    <GlassCard>
      <SectionHeading title="LinkTile" meta="a whole-card link: still, glyph or silent loop, a name, one line and the address" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(180px, 1fr))', gap: 12 }}>
        <LinkTile href="https://example.org" title="A site" line="One plain line on what it is." note="PIN while in preview" glyph={<span style={{ fontSize: 28 }}>✦</span>} />
        <LinkTile href="https://github.com" title="GitHub" line="Code and open tools." glyph={<GitHubMarkIcon size={34} />} />
      </div>
    </GlassCard>
  );
}
