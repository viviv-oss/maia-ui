// Gallery card for FindBar (new in maia-ui): find-in-page with a live engine over a few collapsible cards.
import { useEffect, useMemo, useState } from 'react';
import { Collapsible, FindBar, GlassCard, PillButton, SectionHeading, createFindInPage, setFinding, stepIndex } from '../src/index';

export function FindBarSection() {
  const [open, setOpen] = useState(false);
  const [q, setQ] = useState('');
  const [total, setTotal] = useState(0);
  const [i, setI] = useState(0);
  const engine = useMemo(() => createFindInPage({ root: () => document.getElementById('find-demo') ?? document.body }), []);
  useEffect(() => { setFinding(open); if (!open) engine.clear(); return () => setFinding(false); }, [open, engine]);
  useEffect(() => {
    if (!open) return;
    const t = setTimeout(() => { const n = engine.search(q); setTotal(n); setI(0); if (n) engine.go(0); }, 60);
    return () => clearTimeout(t);
  }, [q, open, engine]);
  const go = (d: 1 | -1) => { const n = stepIndex(i, total, d); setI(n); engine.go(n); };
  return (
    <GlassCard variant="panel" style={{ width: '100%', maxWidth: 880 }}>
      <SectionHeading title="FindBar" meta="find in page: counts, Enter / Shift+Enter, opens collapsed cards" />
      <PillButton size="sm" onClick={() => setOpen(true)}>Open find</PillButton>
      <div id="find-demo" style={{ display: 'grid', gap: 8, marginTop: 8 }}>
        <p>Sites need an approval before they go live. Try "approve".</p>
        <Collapsible title="Deploys"><p>Approve a preview, then deploy it.</p></Collapsible>
        <Collapsible title="Cloudflare"><p>Pages, domains and approvals for DNS changes.</p></Collapsible>
      </div>
      <FindBar open={open} query={q} onQuery={setQ} total={total} index={i} onNext={() => go(1)} onPrev={() => go(-1)} onClose={() => setOpen(false)}
        emptyAction={<PillButton size="sm" onClick={() => setOpen(false)}>Search everywhere</PillButton>} />
    </GlassCard>
  );
}
