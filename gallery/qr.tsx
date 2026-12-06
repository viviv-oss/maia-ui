// Gallery card for HoloQr (new in maia-ui): the neutral pearl and an app spectrum, with and without a centre mark, at
// three sizes, a still frame, and ShareLink with its QR open. The spectrum here is a sample an app would pass.
import { useState, type CSSProperties } from 'react';
import { GlassCard, HoloQr, PillButton, SectionHeading, ShareLink } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };
const URL = 'https://box.tail0000.ts.net:5847/';
const SPECTRUM: CSSProperties = { ['--qr-ground' as string]: '#05050a', ['--qr-sheen-1' as string]: '#7cf3ff', ['--qr-sheen-2' as string]: '#a99bff', ['--qr-sheen-3' as string]: '#ff8fd6', ['--qr-sheen-4' as string]: '#ffd59a' };
const MARK = 'data:image/svg+xml,' + encodeURIComponent('<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 48 48"><path d="M24 6 L29 19 L42 24 L29 29 L24 42 L19 29 L6 24 L19 19 Z" fill="#ffffff"/></svg>');
const caption: CSSProperties = { display: 'block', marginTop: 6, fontFamily: 'var(--mono)', fontSize: 10, color: 'var(--ink-faint)', lineHeight: 1.4 };

export function QrSection() {
  const [still, setStill] = useState(false);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="HoloQr" meta="holographic QR: liquid modules, lit eyes, a sheen that leans with the pointer" />
      <div style={{ display: 'grid', gap: 16 }}>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'end' }}>
          <figure style={{ margin: 0 }}><HoloQr value={URL} still={still} label="Neutral QR code" /><small style={caption}>neutral pearl</small></figure>
          <figure style={{ margin: 0 }}><HoloQr value={URL} still={still} mark={MARK} label="Neutral QR code with a mark" /><small style={caption}>mark (level H)</small></figure>
          <figure style={{ margin: 0, ...SPECTRUM }}><HoloQr value={URL} still={still} label="Spectrum QR code" /><small style={caption}>app spectrum via --qr-*</small></figure>
          <figure style={{ margin: 0, ...SPECTRUM }}><HoloQr value={URL} still={still} mark={MARK} label="Spectrum QR code with a mark" /><small style={caption}>spectrum + mark</small></figure>
        </div>
        <div style={{ display: 'flex', gap: 20, flexWrap: 'wrap', alignItems: 'end', ...SPECTRUM }}>
          {[96, 132, 220].map((z) => <figure key={z} style={{ margin: 0 }}><HoloQr value={URL} size={z} still={still} label={`QR code at ${z} px`} /><small style={caption}>{z} px</small></figure>)}
        </div>
        <div style={{ display: 'flex', gap: 12, alignItems: 'center' }}>
          <PillButton size="sm" pressed={still} onClick={() => setStill(!still)}>Still (as under Reduce Motion)</PillButton>
        </div>
        <ShareLink url={URL} label="gallery" defaultOpen qrSize={148} />
      </div>
    </GlassCard>
  );
}
