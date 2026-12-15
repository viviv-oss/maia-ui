// FitText is new in maia-ui (15 Dec 2026).
// Gallery card for FitText: long strings in a narrow box. Pick a mode and a width, then hover or Tab through the rows to
// watch each one reveal in place.
import { useState, type CSSProperties } from 'react';
import { Badge, FitText, GlassCard, SectionHeading, Segmented, type FitTextMode } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const ROWS = [
  { verb: 'GET', text: 'GET {{baseUrl}}/v1/orders/{{orderId}}/items?includeArchived=true&limit=200', code: '200' },
  { verb: 'PUT', text: 'src/features/orders/components/OrderItemsTable.test.tsx', code: '204' },
  { verb: 'GET', text: 'https://example.com/a/really/deep/path/to/someVeryLongCamelCasedResourceName.json', code: '304' },
  { verb: 'DEL', text: 'feature/a-really-long-branch-name-without-slashes-v2', code: '410' },
];
const WIDTHS = { Narrow: 260, Medium: 420, Wide: 640 } as const;
type Width = keyof typeof WIDTHS;
const ROW: CSSProperties = { display: 'flex', alignItems: 'flex-start', gap: 8, padding: '8px 10px', borderBottom: '1px solid var(--hairline-soft)' };

export function FitTextSection() {
  const [mode, setMode] = useState<FitTextMode>('wrap'), [width, setWidth] = useState<Width>('Narrow');
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="FitText" meta="long strings that fit a box and reveal in place on hover or focus" />
      <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap', alignItems: 'center', marginBottom: 12 }}>
        <Segmented label="Mode" value={mode} options={[{ value: 'wrap', label: 'Wrap' }, { value: 'middle', label: 'Middle' }, { value: 'ellipsis', label: 'Ellipsis' }]} onChange={(v) => setMode(v as FitTextMode)} />
        <Segmented label="Width" value={width} options={(Object.keys(WIDTHS) as Width[]).map((v) => ({ value: v, label: v }))} onChange={(v) => setWidth(v as Width)} />
      </div>
      <div style={{ width: WIDTHS[width], maxWidth: '100%', border: '1px solid var(--hairline)', borderRadius: 'var(--radius-card)' }}>
        {ROWS.map((r) => (
          <div key={r.text} className="fit-text-host" style={ROW}>
            <Badge variant="outline">{r.verb}</Badge>
            <FitText className="fit-text-grow" mode={mode} text={r.text} focusable tip style={{ fontFamily: 'var(--mono)', fontSize: 12 }} />
            <Badge variant="outline">{r.code}</Badge>
          </div>
        ))}
      </div>
    </GlassCard>
  );
}
