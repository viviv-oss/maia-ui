// DrumVisuals: the pure numbers (ranges, swing, weights, the hit envelope) and the markup each view draws.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import {
  DRUM_RANGES, DrumStage, HitAnatomy, TailSpark, WeightRuler, formatDrum, fromUnit, heaviestSteps, hitEnvelope, nudgeValue,
  stepWeights, swingShare, toUnit, type DrumVoiceSound,
} from './DrumVisuals';

const SOUND: DrumVoiceSound = { tune: 3, decay: 0.38, tone: 0.6, level: 0.8, pan: -0.2, drive: 0.3, punch: 0.5, extra: 0.4 };

describe('the numbers', () => {
  test('unit positions round-trip, decay on a log curve', () => {
    const d = DRUM_RANGES.decay;
    expect(toUnit(d, d.min)).toBe(0);
    expect(toUnit(d, d.max)).toBeCloseTo(1);
    expect(fromUnit(d, toUnit(d, 0.38))).toBeCloseTo(0.38, 3);
    expect(toUnit(DRUM_RANGES.pan, 0)).toBe(0.5);
    expect(fromUnit(DRUM_RANGES.level, 2)).toBe(1);
  });
  test('a nudge is a twentieth, Shift a hundredth, kept in range', () => {
    expect(nudgeValue(DRUM_RANGES.level, 0.5, 1)).toBeCloseTo(0.55);
    expect(nudgeValue(DRUM_RANGES.level, 0.5, -1, true)).toBeCloseTo(0.49);
    expect(nudgeValue(DRUM_RANGES.level, 1, 1)).toBe(1);
  });
  test('values read as they are spoken', () => {
    expect(formatDrum(DRUM_RANGES.tune, 3)).toBe('+3.0 st');
    expect(formatDrum(DRUM_RANGES.decay, 0.38)).toBe('380 ms');
    expect(formatDrum(DRUM_RANGES.decay, 1.5)).toBe('1.50 s');
    expect(formatDrum(DRUM_RANGES.pan, -0.2)).toBe('20L');
    expect(formatDrum(DRUM_RANGES.pan, 0)).toBe('C');
    expect(formatDrum(DRUM_RANGES.tone, 0.7)).toBe('70 %');
  });
  test('swing pushes only every second step, at most half a step', () => {
    expect(swingShare(0, 0.66)).toBe(0);
    expect(swingShare(1, 0.5)).toBe(0);
    expect(swingShare(1, 0.6)).toBeCloseTo(0.2);
    expect(swingShare(3, 0.9)).toBe(0.5);
  });
  test('step weights sum level weight, voice level and chance; ratchets take the most', () => {
    const rows = stepWeights([
      { level: 1, steps: [{ level: 4 }, { level: 0 }, { level: 2, ratchet: 3 }] },
      { level: 0.5, steps: [{ level: 3, chance: 0.5 }, { level: 0 }, { level: 1 }] },
    ], 3);
    expect(rows[0]!.weight).toBeCloseTo(1 + 0.75 * 0.5 * 0.5);
    expect(rows[1]).toEqual({ weight: 0, ratchet: 1 });
    expect(rows[2]!.ratchet).toBe(3);
    expect(heaviestSteps(rows)).toEqual([1, 3]);
  });
  test('the hit envelope bins the samples and knows how long they are', () => {
    const s = new Float32Array(1000);
    s[0] = 0.9; s[10] = -0.7; s[999] = 0.1;
    const e = hitEnvelope(s, 1000, 10);
    expect(e.seconds).toBe(1);
    expect(e.max[0]).toBeCloseTo(0.9);
    expect(e.min[0]).toBeCloseTo(-0.7);
    expect(e.peaks[9]).toBeCloseTo(0.1);
  });
});

describe('the markup', () => {
  test('a tail is a picture with its numbers, and a decay slider when it can change', () => {
    const still = renderToStaticMarkup(<TailSpark label="Kick" decay={0.38} tone={0.6} drive={0.3} tune={3} />);
    expect(still).toContain('dv-tail');
    expect(still).toContain('Kick tail: decay 380 ms');
    expect(still).not.toContain('role="slider"');
    const live = renderToStaticMarkup(<TailSpark label="Kick" decay={0.38} tone={0.6} drive={0.3} tune={3} onDecayChange={() => {}} />);
    expect(live).toContain('role="slider"');
    expect(live).toContain('aria-valuetext="380 ms"');
  });
  test('the stage draws a focusable voice per voice, with its words and colour', () => {
    const html = renderToStaticMarkup(
      <DrumStage selected="k" reduced hits={{ k: 4 }} voices={[
        { id: 'k', label: 'Kick', short: 'BD', pan: 0, level: 0.9, decay: 0.4, colour: 'orange' },
        { id: 's', label: 'Snare', pan: 0.3, level: 0.6, decay: 0.2 },
      ]} />,
    );
    expect(html).toContain('dv-stage');
    expect((html.match(/aria-roledescription="stage voice"/g) ?? []).length).toBe(2);
    expect(html).toContain('Kick, pan C, level 90 %');
    expect(html).toContain('--dv-voice:orange');
    expect(html).toContain('data-on="true"');
    expect(html).toContain('>4</text>'); // Reduce Motion counts hits
  });
  test('a lit voice flashes only when motion is allowed', () => {
    const v = [{ id: 'k', label: 'Kick', pan: 0, level: 0.9, decay: 0.4 }];
    expect(renderToStaticMarkup(<DrumStage voices={v} lit={['k']} reduced={false} />)).toContain('data-lit');
    expect(renderToStaticMarkup(<DrumStage voices={v} lit={['k']} reduced />)).not.toContain('data-lit');
  });
  test('hit anatomy has a named slider for every control it is given', () => {
    const samples = Float32Array.from({ length: 4000 }, (_, i) => Math.sin(i / 8) * Math.exp(-i / 800));
    const html = renderToStaticMarkup(<HitAnatomy label="Kick" samples={samples} sampleRate={8000} values={SOUND} extraLabel="Click" onChange={() => {}} />);
    const sliders = html.match(/role="slider"/g) ?? [];
    expect(sliders.length).toBe(8);
    for (const name of ['Tune, +3.0 st', 'Punch, 50 %', 'Click, 40 %', 'Tone, 60 %', 'Drive, 30 %', 'Decay, 380 ms', 'Pan, 20L', 'Level, 80 %']) expect(html).toContain(name);
    expect(html).toContain('0.50 s shown');
    expect(html).not.toContain('aria-readonly');
  });
  test('without punch, extra or onChange: six read-only sliders', () => {
    const { punch: _p, extra: _e, ...plain } = SOUND;
    const html = renderToStaticMarkup(<HitAnatomy label="Hat" samples={new Float32Array(100)} sampleRate={1000} values={plain} />);
    expect((html.match(/role="slider"/g) ?? []).length).toBe(6);
    expect((html.match(/aria-readonly="true"/g) ?? []).length).toBe(6);
  });
  test('the ruler draws a row per step and says the swing and the heaviest steps', () => {
    const html = renderToStaticMarkup(<WeightRuler swing={0.6} steps={[{ weight: 2 }, { weight: 0 }, { weight: 1, ratchet: 3 }, { weight: 0.5 }]} />);
    expect(html).toContain('Swing 60 percent plays every second step 20 percent of a step late. Heaviest steps: 1 and 3.');
    expect((html.match(/class="dv-weight"/g) ?? []).length).toBe(4);
    expect((html.match(/class="dv-split"/g) ?? []).length).toBe(2);
  });
});
