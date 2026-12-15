// AudioDrop is new in maia-ui (not in merope), on the .dropzone, hairline and glass tokens of merope
// src/styles/base.css @ snapshot/flow-engine (df1621e). Design pass ozo-audio-drop, look C "Slots" (14 Dec 2026).
// Numbered slots for your own songs. An empty slot is a drop target (or a click, Enter or Space to choose); a filled one shows the song's name, length and
// waveform. The host keeps the songs and decides what a drop does (upload it, or keep it in the browser).
import { useEffect, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { AUDIO_ACCEPT, isAudioFile, songLength } from '../audioPeaks';
import { IconButton } from './Buttons';
import { CloseIcon, PlusIcon } from './Icons';

export interface AudioDropItem {
  /** Stable key: a path, or an id the host made. */
  id: string;
  name: string;
  /** Seconds, once known. */
  duration?: number;
  /** 0 to 1 (decodeAudioFile, or peaksFromMinMax from a server). Without them the slot says it is reading. */
  peaks?: readonly number[];
  /** reading: still decoding or uploading; error: show `note` in place of the length. */
  status?: 'reading' | 'ready' | 'error';
  note?: string;
}

export interface AudioDropProps {
  /** Names the group for screen readers, e.g. "Sounds" or "Deck A, your song". */
  label: string;
  /** How many slots to show (4 for a meld, 1 for a deck). */
  slots: number;
  /** The filled slots, in order. */
  items: readonly AudioDropItem[];
  /** Songs dropped or chosen on slot `at` (0-based). A drop on a filled slot is meant to replace it. Only songs pass. */
  onFiles: (files: File[], at: number) => void;
  onRemove: (id: string) => void;
  /** Reorder: drag a filled slot onto another, or Alt with an arrow key. Left out, songs stay where they are. */
  onMove?: (from: number, to: number) => void;
  /** Files that aren't songs were left out of a drop. */
  onRejected?: (files: File[]) => void;
  disabled?: boolean;
  /** Under each empty slot. */
  hint?: ReactNode;
  /** Words in an empty slot. */
  emptyLabel?: string;
  /** Extra buttons on a filled slot, before Remove (a Play button, say). */
  actions?: (item: AudioDropItem, index: number) => ReactNode;
}

const MOVE_TYPE = 'application/x-maia-audio-slot';

/** The waveform: mirrored bars in currentColor, redrawn at the slot's width. */
export function AudioWave({ peaks, height = 40 }: { peaks: readonly number[]; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current;
    if (!c) return;
    const draw = () => {
      const w = c.clientWidth, dpr = window.devicePixelRatio || 1;
      if (!w || !peaks.length) return;
      c.width = Math.round(w * dpr);
      c.height = Math.round(height * dpr);
      const g = c.getContext('2d');
      if (!g) return;
      g.setTransform(dpr, 0, 0, dpr, 0, 0);
      g.clearRect(0, 0, w, height);
      g.fillStyle = getComputedStyle(c).color;
      const bars = Math.max(8, Math.min(peaks.length, Math.floor(w / 3))), bw = w / bars, mid = height / 2, per = peaks.length / bars;
      for (let i = 0; i < bars; i++) {
        let v = 0;
        for (let j = Math.floor(i * per), end = Math.max(j + 1, Math.floor((i + 1) * per)); j < end && j < peaks.length; j++) v = Math.max(v, peaks[j]);
        const h = Math.max(0.75, (v * (height - 2)) / 2);
        g.fillRect(i * bw, mid - h, Math.max(1, bw - 1), h * 2);
      }
    };
    draw();
    if (typeof ResizeObserver === 'undefined') return;
    const ro = new ResizeObserver(draw);
    ro.observe(c);
    return () => ro.disconnect();
  }, [peaks, height]);
  return <canvas ref={ref} className="audio-drop-wave" style={{ height }} aria-hidden="true" />;
}

/** Numbered slots for songs: drop or choose into an empty one; a filled one shows name, length and waveform. */
export function AudioDrop({ label, slots, items, onFiles, onRemove, onMove, onRejected, disabled, hint = 'WAV, AIFF, MP3, M4A, FLAC', emptyLabel = 'Drop a song here', actions }: AudioDropProps) {
  const [over, setOver] = useState<number | null>(null);
  const count = Math.max(1, slots);
  const take = (list: FileList | null | undefined, at: number) => {
    const all = [...(list ?? [])], songs = all.filter(isAudioFile), rest = all.filter((f) => !isAudioFile(f));
    if (rest.length) onRejected?.(rest);
    if (songs.length) onFiles(songs, at);
  };
  const dragOver = (e: DragEvent, i: number) => {
    if (disabled) return;
    const types = [...e.dataTransfer.types];
    if (!types.includes('Files') && !(onMove && types.includes(MOVE_TYPE))) return;
    e.preventDefault();
    e.stopPropagation();
    setOver(i);
  };
  const drop = (e: DragEvent, i: number) => {
    setOver(null);
    if (disabled) return;
    const moved = e.dataTransfer.getData(MOVE_TYPE);
    if (moved !== '' && onMove) {
      e.preventDefault();
      e.stopPropagation();
      const from = Number(moved), to = Math.min(i, items.length - 1);
      if (from !== to) onMove(from, to);
      return;
    }
    if (!e.dataTransfer.files.length) return;
    e.preventDefault();
    e.stopPropagation();
    take(e.dataTransfer.files, Math.min(i, items.length));
  };
  const keys = (e: KeyboardEvent, i: number, it: AudioDropItem) => {
    if (e.target !== e.currentTarget || disabled) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); onRemove(it.id); return; }
    if (!onMove || !e.altKey) return;
    const to = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? i - 1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? i + 1 : null;
    if (to == null) return;
    e.preventDefault();
    if (to >= 0 && to < items.length) onMove(i, to);
  };
  return (
    <div className="audio-drop" role="group" aria-label={label} data-single={count === 1 || undefined} data-disabled={disabled || undefined}>
      {Array.from({ length: count }, (_, i) => {
        const it = items[i];
        const drag = { onDragOver: (e: DragEvent) => dragOver(e, i), onDragLeave: () => setOver((o) => (o === i ? null : o)), onDrop: (e: DragEvent) => drop(e, i) };
        if (it) {
          const reading = it.status === 'reading' || (!it.peaks && it.status !== 'error');
          const sub = it.status === 'error' ? it.note ?? 'Could not read it' : reading ? 'Reading…' : songLength(it.duration);
          return (
            <div
              key={it.id}
              className="audio-drop-slot"
              data-full=""
              data-over={over === i || undefined}
              data-state={it.status === 'error' ? 'error' : reading ? 'reading' : 'ready'}
              tabIndex={disabled ? -1 : 0}
              aria-label={`${count > 1 ? `Slot ${i + 1}: ` : ''}${it.name}, ${sub}.${onMove && items.length > 1 ? ' Alt and an arrow key move it.' : ''} Delete removes it.`}
              draggable={Boolean(onMove) && items.length > 1 && !disabled}
              onDragStart={(e) => { e.dataTransfer.setData(MOVE_TYPE, String(i)); e.dataTransfer.effectAllowed = 'move'; }}
              onKeyDown={(e) => keys(e, i, it)}
              {...drag}
            >
              <div className="audio-drop-top">
                {count > 1 ? <span className="audio-drop-num" aria-hidden="true">{i + 1}</span> : null}
                <span className="audio-drop-name">
                  <span title={it.name}>{it.name}</span>
                  <small>{sub}</small>
                </span>
                {actions ? actions(it, i) : null}
                <IconButton size="sm" aria-label={`Remove ${it.name}`} disabled={disabled} onClick={() => onRemove(it.id)}>
                  <CloseIcon />
                </IconButton>
              </div>
              {reading || !it.peaks?.length ? <span className="audio-drop-flat" aria-hidden="true" /> : <AudioWave peaks={it.peaks} />}
            </div>
          );
        }
        const room = count - items.length;
        return (
          <label key={`empty-${i}`} className="audio-drop-slot" data-over={over === i || undefined} {...drag}>
            <input
              type="file"
              className="audio-drop-input"
              accept={AUDIO_ACCEPT}
              multiple={room > 1}
              disabled={disabled}
              aria-label={`${emptyLabel}${count > 1 ? `, slot ${i + 1}` : ''}, or choose`}
              onChange={(e) => { take(e.target.files, items.length); e.target.value = ''; }}
            />
            <div className="audio-drop-top">
              {count > 1 ? <span className="audio-drop-num" aria-hidden="true">{i + 1}</span> : null}
              <span className="audio-drop-empty"><PlusIcon size={13} /> {emptyLabel}</span>
            </div>
            {hint ? <small className="audio-drop-hint">{hint}</small> : null}
          </label>
        );
      })}
    </div>
  );
}
