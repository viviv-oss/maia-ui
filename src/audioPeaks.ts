// Audio files in the browser, for AudioDrop: which files are songs, their waveform peaks and their length.
// Decoding runs in an OfflineAudioContext, which has no output, so reading a song never makes a sound.

/** The song types AudioDrop takes: WAV, AIFF, MP3, M4A and FLAC, by name or by type. Not every `audio/*` (MIDI, say).
 *  Browsers decode WAV, MP3, M4A and FLAC; only Safari decodes AIFF, so elsewhere an AIFF shows as one it can't read
 *  unless the host reads it on a server. */
const AUDIO_TYPES = ['audio/wav', 'audio/x-wav', 'audio/wave', 'audio/vnd.wave', 'audio/aiff', 'audio/x-aiff', 'audio/mpeg', 'audio/mp3', 'audio/mp4', 'audio/x-m4a', 'audio/aac', 'audio/flac', 'audio/x-flac'];
/** As an input's accept list. */
export const AUDIO_ACCEPT = ['.wav', '.aif', '.aiff', '.mp3', '.m4a', '.flac', ...AUDIO_TYPES].join(',');
const AUDIO_NAME = /\.(wav|aif|aiff|mp3|m4a|flac)$/i;

/** Is this file a song AudioDrop can take (by its name or its type)? */
export const isAudioFile = (f: { name: string; type?: string }): boolean => AUDIO_NAME.test(f.name) || AUDIO_TYPES.includes((f.type ?? '').toLowerCase());

/** A song's length as a clock, "3:41" or "1:02:05". */
export function songLength(seconds: number | null | undefined): string {
  if (seconds == null || !Number.isFinite(seconds) || seconds < 0) return '–:––';
  const s = Math.round(seconds), h = Math.floor(s / 3600), m = Math.floor((s % 3600) / 60), r = String(s % 60).padStart(2, '0');
  return h ? `${h}:${String(m).padStart(2, '0')}:${r}` : `${m}:${r}`;
}

/** Peaks, 0 to 1: the loudest sample of every channel in each of `points` equal slices. */
export function peaksOf(channels: readonly ArrayLike<number>[], points = 200): number[] {
  const len = channels[0]?.length ?? 0, n = Math.max(1, Math.floor(points));
  if (!len) return [];
  const out = new Array<number>(Math.min(n, len)).fill(0), step = len / out.length;
  for (const ch of channels) {
    for (let i = 0; i < out.length; i++) {
      let top = out[i];
      for (let j = Math.floor(i * step), end = Math.min(len, Math.floor((i + 1) * step)); j < end; j++) {
        const v = Math.abs(ch[j]);
        if (v > top) top = v;
      }
      out[i] = Math.min(1, top);
    }
  }
  return out;
}

/** Peaks from a server's separate min and max lists, 0 to 1. */
export const peaksFromMinMax = (min: readonly number[], max: readonly number[]): number[] =>
  max.map((hi, i) => Math.min(1, Math.max(Math.abs(hi), Math.abs(min[i] ?? 0))));

/** Peaks from one list of low, high pairs (ozo's /api/peaks: `[lo, hi, lo, hi, …]`), 0 to 1. */
export const peaksFromPairs = (pairs: readonly number[]): number[] =>
  Array.from({ length: Math.floor(pairs.length / 2) }, (_, i) => Math.min(1, Math.max(Math.abs(pairs[2 * i]), Math.abs(pairs[2 * i + 1]))));

export interface DecodedSong {
  buffer: AudioBuffer;
  duration: number;
  peaks: number[];
}

/** Decode a song in the browser: its samples, length and peaks. Nothing is sent anywhere and nothing plays.
 *  Pass `context` to decode at that context's sample rate (a deck's AudioContext, so the buffer plays as is). */
export async function decodeAudioFile(file: Blob, { context, points = 200 }: { context?: BaseAudioContext; points?: number } = {}): Promise<DecodedSong> {
  const bytes = await file.arrayBuffer();
  const ctx = context ?? new OfflineAudioContext(1, 1, 44100);
  const buffer = await ctx.decodeAudioData(bytes);
  const channels = Array.from({ length: buffer.numberOfChannels }, (_, i) => buffer.getChannelData(i));
  return { buffer, duration: buffer.duration, peaks: peaksOf(channels, points) };
}
