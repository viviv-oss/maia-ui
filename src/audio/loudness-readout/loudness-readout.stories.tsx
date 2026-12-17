// maia-ui gallery card for LoudnessReadout (17 Dec 2026, for ozo's Limil): made-up loudness that drifts like a
// master playing, against a -14 LUFS target, with a ceiling of -1 dBTP. Reset clears the integrated and the peak.
// Nothing makes sound.
import { useEffect, useRef, useState, type CSSProperties } from 'react';
import { GlassCard, SectionHeading, VIVIV_HUES } from '../../index';
import { LoudnessReadout } from './LoudnessReadout';

const CARD: CSSProperties = { marginBottom: 'var(--space-5)' };

export function LoudnessReadoutSection() {
  const [m, setM] = useState({ mo: -Infinity, st: -Infinity, int: -Infinity, tp: -Infinity });
  const acc = useRef({ e: 0, n: 0, tp: -Infinity });
  useEffect(() => {
    const id = setInterval(() => {
      const t = Date.now() / 1000;
      const mo = -14 + 3 * Math.sin(t * 1.7) + 1.5 * Math.sin(t * 5.3);
      const st = -14 + 1.5 * Math.sin(t * 0.4);
      const a = acc.current;
      a.e += 10 ** (mo / 10);
      a.n += 1;
      a.tp = Math.max(a.tp, -1.6 + 0.9 * Math.max(0, Math.sin(t * 0.9)));
      setM({ mo, st, int: 10 * Math.log10(a.e / a.n), tp: a.tp });
    }, 100);
    return () => clearInterval(id);
  }, []);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="LoudnessReadout" meta="Momentary, short-term, integrated and true peak, against a target" />
      <div style={{ maxWidth: 520, ['--accent' as string]: VIVIV_HUES[3] } as CSSProperties}>
        <LoudnessReadout momentary={m.mo} shortTerm={m.st} integrated={m.int} truePeak={m.tp} ceiling={-1} target={-14}
          onReset={() => { acc.current = { e: 0, n: 0, tp: -Infinity }; }} />
      </div>
    </GlassCard>
  );
}
