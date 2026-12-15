// Gallery card for BeatPhase (new in maia-ui): two decks' tempo and beat, one following the other. A made-up clock moves
// the phase; nothing sounds.
import { useEffect, useState, type CSSProperties } from 'react';
import { BeatPhase, GlassCard, SectionHeading, useReducedMotion } from '../src/index';

const CARD: CSSProperties = { width: '100%', maxWidth: 880 };

export function BeatPhaseSection() {
  const still = useReducedMotion();
  const [t, setT] = useState(0);
  useEffect(() => {
    const id = setInterval(() => setT(performance.now() / 1000), still ? 500 : 50);
    return () => clearInterval(id);
  }, [still]);
  const bar = 240 / 124, phase = (t / bar) % 1, drift = 0.18 * Math.sin(t / 3);
  return (
    <GlassCard variant="panel" style={CARD}>
      <SectionHeading title="BeatPhase" meta="a deck's BPM, which beat of the bar, and how far behind or ahead of the deck it follows" />
      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(200px, 1fr))', gap: 16 }}>
        <BeatPhase label="Deck A beat" bpm={124} phase={phase} master />
        <BeatPhase label="Deck B beat" bpm={124} phase={(phase + drift / 4 + 1) % 1} offset={drift} />
        <BeatPhase label="Deck C beat" bpm={98.6} phase={null} note="Finding the tempo" />
        <BeatPhase label="Deck D beat" bpm={null} phase={null} />
      </div>
    </GlassCard>
  );
}
