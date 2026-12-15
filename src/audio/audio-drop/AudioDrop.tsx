// AudioDrop is new in maia-ui (not in merope), on the .dropzone, hairline and glass tokens of merope
// src/styles/base.css @ snapshot/flow-engine (df1621e). Design pass ozo-audio-drop, look C "Slots" (14 Dec 2026).
// Numbered slots for your own songs. An empty slot is a drop target (or a click, Enter or Space to choose); a filled one
// shows the song's name, length and waveform. The host keeps the songs and decides what a drop does (upload it, or keep
// it in the browser).
import { useId, useLayoutEffect, useRef, useState, type DragEvent, type KeyboardEvent, type ReactNode } from 'react';
import { AUDIO_ACCEPT, isAudioFile, songLength } from '../../audioPeaks';
import { IconButton } from '../../components/Buttons';
import { CloseIcon, PlusIcon } from '../../components/Icons';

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

/** Why files were left out of a drop: not songs, or more than the free slots. */
export type AudioDropRejection = 'type' | 'full';

export interface AudioDropProps {
  /** Names the group for screen readers, e.g. "Sounds" or "Deck A, your song". */
  label: string;
  /** How many slots to show (4 for a meld, 1 for a deck). */
  slots: number;
  /** The filled slots, in order. */
  items: readonly AudioDropItem[];
  /** Songs dropped or chosen on slot `at` (0-based). A drop on a filled slot is meant to replace that one song; the rest
   *  go into the free slots after the last song. Never more songs than fit, and only songs. */
  onFiles: (files: File[], at: number) => void;
  onRemove: (id: string) => void;
  /** Reorder: drag a filled slot onto another, or Alt with an arrow key. Left out, songs stay where they are. */
  onMove?: (from: number, to: number) => void;
  /** Files left out of a drop: `type` for files that aren't songs, `full` for songs that didn't fit. */
  onRejected?: (files: File[], why: AudioDropRejection) => void;
  disabled?: boolean;
  /** Under each empty slot. */
  hint?: ReactNode;
  /** Words in an empty slot. */
  emptyLabel?: string;
  /** Extra buttons on a filled slot, before Remove (a Play button, say). */
  actions?: (item: AudioDropItem, index: number) => ReactNode;
}

/** How many of `songs` dropped on slot `at` fit: a filled slot is replaced, and the free slots take the rest. */
export function audioDropRoom(slots: number, filled: number, at: number): number {
  const count = Math.max(1, slots), used = Math.min(filled, count);
  return count - used + (at < used ? 1 : 0);
}

const hasFiles = (e: DragEvent) => [...e.dataTransfer.types].includes('Files');

/** The waveform: mirrored bars in currentColor, redrawn at the slot's width. */
export function AudioWave({ peaks, height = 40 }: { peaks: readonly number[]; height?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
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
export function AudioDrop({ label, slots, items, onFiles, onRemove, onMove, onRejected, disabled, hint = 'WAV, MP3, M4A, FLAC (AIFF in Safari)', emptyLabel = 'Drop a song here', actions }: AudioDropProps) {
  const [over, setOver] = useState<number | null>(null);
  const [said, setSaid] = useState('');
  const uid = useId();
  // A reorder drag names this AudioDrop, so a slot dragged into another one is ignored there.
  const moveType = `application/x-maia-audio-slot-${uid.replace(/[^a-z0-9]/gi, '')}`;
  const root = useRef<HTMLDivElement>(null);
  /** Where focus goes once the host has the new list: a moved song, or the slot a removed one was in. */
  const focusNext = useRef<{ id: string } | { index: number } | null>(null);
  const count = Math.max(1, slots), shown = items.slice(0, count);
  const canMove = Boolean(onMove) && shown.length > 1 && !disabled;
  const keysHint = `${uid}-keys`;

  useLayoutEffect(() => {
    const want = focusNext.current, box = root.current;
    if (!want || !box) return;
    focusNext.current = null;
    const all = [...box.querySelectorAll<HTMLElement>('.audio-drop-slot')];
    let el: HTMLElement | null | undefined;
    if ('id' in want) el = all.find((x) => x.dataset.id === want.id);
    else {
      const slot = all[Math.min(want.index, all.length - 1)];
      el = slot?.dataset.id !== undefined ? slot : slot?.querySelector<HTMLElement>('.audio-drop-input');
    }
    (el ?? box).focus({ preventScroll: true });
  }, [items]);

  const take = (list: FileList | File[] | null | undefined, at: number) => {
    const all = [...(list ?? [])], songs = all.filter(isAudioFile), rest = all.filter((f) => !isAudioFile(f));
    if (rest.length) onRejected?.(rest, 'type');
    const room = audioDropRoom(count, shown.length, at), fit = songs.slice(0, Math.max(0, room));
    if (songs.length > fit.length) onRejected?.(songs.slice(fit.length), 'full');
    if (fit.length) onFiles(fit, at);
  };
  const remove = (i: number, it: AudioDropItem) => {
    focusNext.current = { index: i };
    setSaid(`Removed ${it.name}`);
    onRemove(it.id);
  };
  const move = (from: number, to: number) => {
    if (!onMove || from === to || to < 0 || to >= shown.length || from < 0 || from >= shown.length) return;
    const it = shown[from];
    focusNext.current = { id: it.id };
    setSaid(`Moved ${it.name} to slot ${to + 1}`);
    onMove(from, to);
  };
  // File drags are always taken here, even when turned down, so a miss never opens the file in the browser.
  const dragOver = (e: DragEvent, i: number | null) => {
    const files = hasFiles(e), moving = canMove && [...e.dataTransfer.types].includes(moveType);
    if (!files && !moving) return;
    e.preventDefault();
    e.stopPropagation();
    e.dataTransfer.dropEffect = disabled || i === null ? 'none' : moving ? 'move' : 'copy';
    if (i !== null && !disabled) setOver(i);
  };
  const drop = (e: DragEvent, i: number | null) => {
    setOver(null);
    const files = hasFiles(e), moved = canMove ? e.dataTransfer.getData(moveType) : '';
    if (!files && moved === '') return;
    e.preventDefault();
    e.stopPropagation();
    if (disabled || i === null) return;
    if (moved !== '') { move(Number(moved), Math.min(i, shown.length - 1)); return; }
    take(e.dataTransfer.files, Math.min(i, shown.length));
  };
  const keys = (e: KeyboardEvent, i: number, it: AudioDropItem) => {
    if (e.target !== e.currentTarget || disabled) return;
    if (e.key === 'Delete' || e.key === 'Backspace') { e.preventDefault(); remove(i, it); return; }
    if (!canMove || !e.altKey) return;
    const to = e.key === 'ArrowUp' || e.key === 'ArrowLeft' ? i - 1 : e.key === 'ArrowDown' || e.key === 'ArrowRight' ? i + 1 : null;
    if (to == null) return;
    e.preventDefault();
    move(i, to);
  };
  const free = count - shown.length;
  return (
    <div
      ref={root}
      className="audio-drop"
      role="group"
      aria-label={label}
      tabIndex={-1}
      data-single={count === 1 || undefined}
      data-disabled={disabled || undefined}
      onDragOver={(e) => dragOver(e, null)}
      onDrop={(e) => drop(e, null)}
    >
      <span id={keysHint} className="visually-hidden">
        {disabled ? '' : `${canMove ? 'Alt and an arrow key move it. ' : ''}Delete removes it.`}
      </span>
      <span className="visually-hidden" role="status" aria-live="polite">{said}</span>
      <div className="audio-drop-list" role="list">
      {Array.from({ length: count }, (_, i) => {
        const it = shown[i];
        const drag = { onDragOver: (e: DragEvent) => dragOver(e, i), onDragLeave: () => setOver((o) => (o === i ? null : o)), onDrop: (e: DragEvent) => drop(e, i) };
        if (it) {
          const reading = it.status === 'reading' || (!it.peaks && it.status !== 'error');
          const sub = it.status === 'error' ? it.note ?? 'Could not read it' : reading ? 'Reading…' : songLength(it.duration);
          return (
            <div
              key={it.id}
              role="listitem"
              className="audio-drop-slot"
              data-full=""
              data-id={it.id}
              data-over={over === i || undefined}
              data-state={it.status === 'error' ? 'error' : reading ? 'reading' : 'ready'}
              tabIndex={disabled ? -1 : 0}
              aria-label={`${count > 1 ? `Slot ${i + 1}: ` : ''}${it.name}, ${sub}`}
              aria-describedby={disabled ? undefined : keysHint}
              draggable={canMove}
              onDragStart={(e) => { e.dataTransfer.setData(moveType, String(i)); e.dataTransfer.effectAllowed = 'move'; }}
              onKeyDown={(e) => keys(e, i, it)}
              {...drag}
            >
              <div className="audio-drop-top">
                {count > 1 ? <span className="audio-drop-num" aria-hidden="true">{i + 1}</span> : null}
                <span className="audio-drop-name" aria-hidden="true">
                  <span title={it.name}>{it.name}</span>
                  <small>{sub}</small>
                </span>
                {actions ? actions(it, i) : null}
                <IconButton size="sm" aria-label={`Remove ${it.name}`} disabled={disabled} onClick={() => remove(i, it)}>
                  <CloseIcon />
                </IconButton>
              </div>
              {reading || !it.peaks?.length ? <span className="audio-drop-flat" aria-hidden="true" /> : <AudioWave peaks={it.peaks} />}
            </div>
          );
        }
        return (
          <div key={`empty-${i}`} role="listitem" className="audio-drop-cell">
            <label className="audio-drop-slot" data-over={over === i || undefined} {...drag}>
              <input
                type="file"
                className="audio-drop-input"
                accept={AUDIO_ACCEPT}
                multiple={free > 1}
                disabled={disabled}
                aria-label={`${emptyLabel}${count > 1 ? `, slot ${i + 1}` : ''}, or choose`}
                onChange={(e) => { take(e.target.files, shown.length); e.target.value = ''; }}
              />
              <div className="audio-drop-top">
                {count > 1 ? <span className="audio-drop-num" aria-hidden="true">{i + 1}</span> : null}
                <span className="audio-drop-empty"><PlusIcon size={13} /> {emptyLabel}</span>
              </div>
              {hint ? <small className="audio-drop-hint">{hint}</small> : null}
            </label>
          </div>
        );
      })}
      </div>
    </div>
  );
}
