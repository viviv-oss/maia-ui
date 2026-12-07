// Gallery card for ChangeConfirm (new in maia-ui): a confirm that names exactly what will change.
import { useState, type CSSProperties } from 'react';
import { ChangeConfirm, GlassCard, PillButton, SectionHeading } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };

export function ChangeConfirmSection() {
  const [open, setOpen] = useState<'swap' | 'delete' | null>(null);
  const [busy, setBusy] = useState(false);
  const run = () => { setBusy(true); setTimeout(() => { setBusy(false); setOpen(null); }, 900); };
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="ChangeConfirm" meta="names every change before it happens; Cancel has focus" />
      <div style={{ display: 'flex', gap: 8 }}>
        <PillButton size="sm" onClick={() => setOpen('swap')}>Switch live version…</PillButton>
        <PillButton size="sm" danger onClick={() => setOpen('delete')}>Delete a version…</PillButton>
      </div>
      <ChangeConfirm open={open === 'swap'} title="Switch the live version" summary="The site starts serving the older version at once."
        changes={[{ label: 'Live version', from: 'v12 · 4f2a9c1', to: 'v11 · 9b03e7d' }]} confirmLabel="Switch to v11"
        busy={busy} busyLabel="Switching…" onConfirm={run} onCancel={() => setOpen(null)} />
      <ChangeConfirm open={open === 'delete'} permanent title="Delete version v9" summary="The preview address stops working."
        changes={[{ label: 'Version', from: 'v9 · 77ac310 (preview)', to: 'deleted' }]} confirmLabel="Delete v9"
        busy={busy} busyLabel="Deleting…" onConfirm={run} onCancel={() => setOpen(null)} />
    </GlassCard>
  );
}
