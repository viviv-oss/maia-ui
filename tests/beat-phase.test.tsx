// maia-ui tests for BeatPhase: the words, which beat is lit, the needle, and the master tag.
import { describe, expect, test } from 'bun:test';
import { renderToStaticMarkup } from 'react-dom/server';
import * as ui from '../src/index';

describe('BeatPhase helpers', () => {
  test('BPM in words', () => {
    expect(ui.bpmLabel(124.24)).toBe('124.2 BPM');
    expect(ui.bpmLabel(null)).toBe('No tempo');
    expect(ui.bpmLabel(0)).toBe('No tempo');
  });
  test('the needle in words: in time within 2%, behind is positive', () => {
    expect(ui.beatOffsetLabel(0.01)).toBe('In time');
    expect(ui.beatOffsetLabel(0.12)).toBe('12% of a beat behind');
    expect(ui.beatOffsetLabel(-0.05)).toBe('5% of a beat ahead');
    expect(ui.beatOffsetLabel(0.9)).toBe('50% of a beat behind');
    expect(ui.beatOffsetLabel(null)).toBe('Not compared');
  });
  test('which beat of the bar', () => {
    expect(ui.beatOf(0)).toBe(0);
    expect(ui.beatOf(0.26)).toBe(1);
    expect(ui.beatOf(0.999)).toBe(3);
    expect(ui.beatOf(1.1)).toBe(0);
    expect(ui.beatOf(0.5, 3)).toBe(1);
    expect(ui.beatOf(null)).toBeNull();
  });
});

describe('BeatPhase', () => {
  test('one cell per beat, the sounding one lit, the downbeat marked', () => {
    const html = renderToStaticMarkup(<ui.BeatPhase label="Deck A beat" bpm={120} phase={0.6} />);
    expect(html.match(/<i class="[^"]*"/g)!.length).toBe(4);
    expect(html).toContain('<i class="is-down"></i>');
    expect(html.match(/is-on/g)!.length).toBe(1);
    expect(html).toContain('aria-label="Deck A beat: 120 BPM, beat 3 of 4"');
  });
  test('the needle sits right of centre when behind, and the image says so', () => {
    const html = renderToStaticMarkup(<ui.BeatPhase label="Deck B beat" bpm={124} phase={0} offset={0.25} />);
    expect(html).toContain('left:75%');
    expect(html).toContain('is-off');
    expect(html).toContain('25% of a beat behind');
  });
  test('no grid: no beat lit, an empty needle track, the note shown', () => {
    const html = renderToStaticMarkup(<ui.BeatPhase label="Deck C beat" phase={null} note="Finding the tempo" />);
    expect(html).not.toContain('is-on');
    expect(html).toContain('is-empty');
    expect(html).toContain('No tempo');
    expect(html).toContain('Finding the tempo');
  });
  test('master is tagged and named', () => {
    const html = renderToStaticMarkup(<ui.BeatPhase label="Deck A beat" bpm={128} phase={0.1} master />);
    expect(html).toContain('beat-phase-master');
    expect(html).toContain('128 BPM, master, beat 1 of 4');
  });
  test('it never speaks on its own', () => {
    const html = renderToStaticMarkup(<ui.BeatPhase label="x" bpm={128} phase={0.1} offset={0.1} />);
    expect(html).not.toMatch(/aria-live|role="status"/);
  });
});
