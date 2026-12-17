// maia-ui theme controls, new in maia-ui in the style of merope src/styles/prefs.css (the choice row, quiet hairlines)
// @ snapshot/flow-engine (df1621e): ThemeScope (re-themes a subtree), ThemePicker (a listbox of schemes with live
// preview swatches, an "inherit" row for per-engine pickers, light schemes in a closed marked group, and credits),
// ThemeCredits, ThemeImporter, WirePreview and WirePrefsPanel (cable tunables and packs).

import { useCallback, useEffect, useId, useMemo, useRef, useState, type CSSProperties, type KeyboardEvent, type ReactNode } from 'react';
import { creditFor, CREDITS, type Credit } from '../theme/schemes';
import { themeVars, type Theme, type ThemeSpec } from '../theme/tokens';
import { applyWirePack, clampTunables, SIGNALS, wirePacks, wirePath, wireStyle, type SignalKind, type WirePrefs } from '../theme/wires';
import type { ThemeStore, ThemePrefs } from '../theme/prefs';
import { Segmented, Slider, Toggle, Select } from './Controls';
import { Collapsible } from './Extras';
import { Dropzone } from './Forms';
import { importTheme } from '../theme/import';

/* ThemeScope -------------------------------------------------------------- */

/** Re-themes everything inside it (an engine page, a Playground module) by setting the token variables on a wrapper. */
export function ThemeScope({ theme, children, className, style, as: Tag = 'div' }: {
  theme: Theme | undefined; children: ReactNode; className?: string; style?: CSSProperties; as?: 'div' | 'section';
}) {
  let vars: CSSProperties | undefined;
  if (theme) { const { 'color-scheme': colorScheme, ...rest } = themeVars(theme); vars = { ...rest, colorScheme } as CSSProperties; }
  return (
    <Tag className={className ? `theme-scope ${className}` : 'theme-scope'} data-theme={theme?.id} style={{ ...vars, ...style }}>
      {children}
    </Tag>
  );
}

/** Subscribe to a theme store (see createThemeStore). */
export function useThemePrefs(store: ThemeStore): [ThemePrefs, (p: ThemePrefs) => void] {
  const [prefs, setPrefs] = useState(store.get());
  useEffect(() => store.subscribe(setPrefs), [store]);
  return [prefs, store.set];
}

/* Swatches ---------------------------------------------------------------- */

/** A strip of a theme's colours: ground, ink, accent and the first clip colours. Decorative (the row names the theme). */
export function ThemeSwatch({ theme, tracks = 8 }: { theme: Theme; tracks?: number }) {
  const c = theme.colors;
  return (
    <span className="theme-swatch" aria-hidden="true" style={{ background: c['surface.field'], borderColor: c['border.hairline'] }}>
      <span className="theme-swatch-ink" style={{ color: c['text.primary'] }}>Aa</span>
      <span className="theme-swatch-accent" style={{ background: c['accent.primary'] }} />
      <span className="theme-swatch-tracks">
        {Array.from({ length: tracks }, (_, i) => (
          <span key={i} style={{ background: c[`track.${i}` as keyof Theme['colors']] }} />
        ))}
      </span>
    </span>
  );
}

const monogram = (name: string) => name.replace(/[^A-Za-z0-9 ]/g, '').split(/\s+/).map((w) => w[0]).join('').slice(0, 2).toUpperCase();

/* ThemePicker ------------------------------------------------------------- */

export interface ThemePickerProps {
  label: string;
  themes: readonly Theme[];
  /** Selected theme id; '' means inherit (only with `inherit`). */
  value: string;
  onChange: (id: string) => void;
  /** Hovering or focusing a row previews it; null when the preview ends. */
  onPreview?: (id: string | null) => void;
  /** Show an "inherit" row first, e.g. "Use global (Nord)". */
  inherit?: { label: string; theme?: Theme };
  /** Light schemes in a closed, marked group. Default true; false hides them. */
  includeLight?: boolean;
  /** Show the credits under the list. Default true. */
  credits?: boolean;
  /** A tighter list for an engine page's header. */
  compact?: boolean;
}

/** A listbox of themes with live preview. Arrows, Home/End move; Enter or Space picks; Escape ends the preview. */
export function ThemePicker({ label, themes, value, onChange, onPreview, inherit, includeLight = true, credits = true, compact = false }: ThemePickerProps) {
  const id = useId();
  const dark = themes.filter((t) => t.type === 'dark');
  const light = includeLight ? themes.filter((t) => t.type === 'light') : [];
  const [lightOpen, setLightOpen] = useState(() => light.some((t) => t.id === value));
  const rows = useMemo(() => [
    ...(inherit ? [''] : []), ...dark.map((t) => t.id), ...(lightOpen ? light.map((t) => t.id) : []),
  ], [inherit, dark, light, lightOpen]);
  const [active, setActive] = useState(Math.max(0, rows.indexOf(value)));
  const list = useRef<HTMLDivElement>(null);
  const preview = useCallback((rid: string | null) => onPreview?.(rid === '' ? null : rid), [onPreview]);

  useEffect(() => {
    const el = list.current?.querySelector<HTMLElement>(`[data-row="${CSS.escape(rows[active] ?? '')}"]`);
    el?.scrollIntoView?.({ block: 'nearest' });
  }, [active, rows]);

  const onKey = (e: KeyboardEvent) => {
    let n = active;
    if (e.key === 'ArrowDown') n = Math.min(rows.length - 1, active + 1);
    else if (e.key === 'ArrowUp') n = Math.max(0, active - 1);
    else if (e.key === 'Home') n = 0;
    else if (e.key === 'End') n = rows.length - 1;
    else if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); onChange(rows[active]); preview(null); return; }
    else if (e.key === 'Escape') { preview(null); return; }
    else return;
    e.preventDefault();
    setActive(n);
    preview(rows[n]);
  };

  const row = (t: Theme | null, i: number) => {
    const rid = t ? t.id : '';
    const credit = t ? creditFor(t) : undefined;
    const shown = t ?? inherit?.theme;
    return (
      <div key={rid || 'inherit'} id={`${id}-${i}`} data-row={rid} role="option" aria-selected={value === rid}
        className={`theme-row${i === active ? ' active' : ''}${compact ? ' compact' : ''}`}
        onMouseEnter={() => preview(rid)} onMouseLeave={() => preview(null)}
        onClick={() => { setActive(i); onChange(rid); preview(null); }}>
        {shown ? <ThemeSwatch theme={shown} tracks={compact ? 6 : 8} /> : <span className="theme-swatch" aria-hidden="true" />}
        <span className="theme-row-copy">
          <span className="theme-row-name">
            {t ? t.name : inherit!.label}
            {t?.type === 'light' ? <span className="theme-tag">Light</span> : null}
          </span>
          {!compact && credit ? <span className="theme-row-meta">{credit.project} · {credit.licence}</span> : null}
          {!compact && !t ? <span className="theme-row-meta">Follows the next level up</span> : null}
        </span>
      </div>
    );
  };

  let i = 0;
  return (
    <div className={`theme-picker${compact ? ' compact' : ''}`}>
      <div className="focus-ring-box theme-list-box">
      <div ref={list} className="theme-list" role="listbox" tabIndex={0} aria-label={label}
        aria-activedescendant={`${id}-${active}`} onKeyDown={onKey} onBlur={() => preview(null)}>
        {inherit ? row(null, i++) : null}
        {dark.map((t) => row(t, i++))}
        {light.length ? (
          <div role="presentation" className="theme-light-group">
            <button type="button" className="theme-light-toggle" aria-expanded={lightOpen} onClick={() => setLightOpen(!lightOpen)}>
              Light schemes ({light.length}), never the default
            </button>
            {lightOpen ? light.map((t) => row(t, i++)) : null}
          </div>
        ) : null}
      </div>
      </div>
      {credits ? <ThemeCredits themes={themes} /> : null}
    </div>
  );
}

/* Credits ----------------------------------------------------------------- */

/** Who made each scheme, under what licence, with links. Only credits for themes in the list are shown. */
export function ThemeCredits({ themes, credits = CREDITS, defaultOpen = false }: { themes?: readonly Theme[]; credits?: readonly Credit[]; defaultOpen?: boolean }) {
  const used = themes ? credits.filter((c) => themes.some((t) => t.credit === c.id)) : credits;
  if (!used.length) return null;
  return (
    <Collapsible title="Scheme credits" meta={`${used.length} open-source projects`} defaultOpen={defaultOpen}>
      <ul className="theme-credits">
        {used.map((c) => (
          <li key={c.id}>
            {c.logo ? <img className="theme-credit-logo" src={c.logo} alt="" /> : <span className="theme-credit-mono" aria-hidden="true">{monogram(c.project)}</span>}
            <span className="theme-credit-copy">
              <a href={c.url} target="_blank" rel="noreferrer">{c.project}</a>
              <span className="theme-row-meta">by {c.author} · <a href={c.licenceUrl} target="_blank" rel="noreferrer">{c.licence} licence</a></span>
              {c.note ? <span className="theme-row-meta">{c.note}</span> : null}
            </span>
          </li>
        ))}
      </ul>
    </Collapsible>
  );
}

/* Wires ------------------------------------------------------------------- */

const SIGNAL_LABEL: Record<SignalKind, string> = { audio: 'Audio', note: 'Note', mod: 'Mod', gate: 'Gate' };

/** Four sample cables (one per signal kind) drawn with the prefs, for the prefs panel and the gallery. */
export function WirePreview({ prefs, theme, reducedMotion = false, height = 120 }: { prefs: WirePrefs; theme: Theme; reducedMotion?: boolean; height?: number }) {
  const w = 320;
  return (
    <svg className="wire-preview" viewBox={`0 0 ${w} ${height}`} role="img"
      aria-label={`Cable preview: ${prefs.pack}, ${prefs.thickness}px, sag ${Math.round(prefs.sag * 100)}%`}>
      {SIGNALS.map((s, i) => {
        const st = wireStyle(prefs, s, theme, { reducedMotion });
        const y = 18 + i * ((height - 36) / 3);
        const d = wirePath(24, y, w - 24, y, st.sag * 0.6);
        return (
          <g key={s} className={st.animate && st.pulse > 0 ? 'wire wire-pulse' : 'wire'} style={{ '--wire-pulse': st.pulse } as CSSProperties}>
            {st.glow > 0 ? <path d={d} fill="none" stroke={st.glowColor} strokeWidth={st.width + st.glow} strokeLinecap={st.cap} opacity={st.opacity * 0.5} style={{ filter: `blur(${st.glow / 2}px)` }} /> : null}
            {st.outline > 0 ? <path d={d} fill="none" stroke={st.outlineColor} strokeWidth={st.width + st.outline * 2} strokeLinecap={st.cap} opacity={st.opacity} /> : null}
            <path d={d} fill="none" stroke={st.stroke} strokeWidth={st.width} strokeLinecap={st.cap} strokeDasharray={st.dash || undefined} opacity={st.opacity} />
            <circle cx={24} cy={y} r={3.5} fill={st.stroke} />
            <circle cx={w - 24} cy={y} r={3.5} fill={st.stroke} />
            <text x={30} y={y - 6} className="wire-label">{SIGNAL_LABEL[s]}</text>
          </g>
        );
      })}
    </svg>
  );
}

/** The cable prefs: a pack, then the tunables. Changing a tunable keeps the pack name (it is the starting point). */
export function WirePrefsPanel({ prefs, onChange, theme, reducedMotion }: { prefs: WirePrefs; onChange: (p: WirePrefs) => void; theme: Theme; reducedMotion?: boolean }) {
  const set = (patch: Partial<WirePrefs>) => onChange({ pack: prefs.pack, ...clampTunables({ ...prefs, ...patch }) });
  const pct = (n: number) => `${Math.round(n * 100)}%`;
  return (
    <div className="wire-prefs">
      <WirePreview prefs={prefs} theme={theme} reducedMotion={reducedMotion} />
      <Select label="Wire pack" value={prefs.pack} onChange={(id) => onChange(applyWirePack(id))}
        options={wirePacks().map((p) => ({ value: p.id, label: p.name }))} />
      <p className="theme-row-meta">{wirePacks().find((p) => p.id === prefs.pack)?.note}</p>
      <Slider label="Thickness" value={prefs.thickness} min={0.5} max={8} step={0.25} display={`${prefs.thickness} px`} onChange={(v) => set({ thickness: v })} />
      <Slider label="Sag" value={prefs.sag} min={0} max={1} step={0.05} display={pct(prefs.sag)} onChange={(v) => set({ sag: v })} />
      <Slider label="Glow" value={prefs.glow} min={0} max={1} step={0.05} display={pct(prefs.glow)} onChange={(v) => set({ glow: v })} />
      <Slider label="Pulse" value={prefs.pulse} min={0} max={1} step={0.05} display={pct(prefs.pulse)} onChange={(v) => set({ pulse: v })} />
      <Slider label="Opacity" value={prefs.opacity} min={0.1} max={1} step={0.05} display={pct(prefs.opacity)} onChange={(v) => set({ opacity: v })} />
      <Toggle label="Motion" description={reducedMotion ? 'Reduce Motion is on, so cables stay still.' : 'Sway and pulse with the signal.'}
        checked={prefs.motion} onChange={(v) => set({ motion: v })} />
      <Segmented label="Cable colour" value={prefs.colorBy} onChange={(v) => set({ colorBy: v })}
        options={[{ value: 'signal', label: 'By signal' }, { value: 'theme', label: 'Theme accent' }, { value: 'mono', label: 'One colour' }]} />
    </div>
  );
}

/* Import ------------------------------------------------------------------ */

/** Drop or pick a VS Code theme (.json), a base16 scheme (.yaml) or a terminal scheme; hands back the spec to keep. */
export function ThemeImporter({ onImport }: { onImport: (spec: ThemeSpec, notes: string[]) => void }) {
  const [msg, setMsg] = useState<string | null>(null);
  const take = async (files: File[]) => {
    for (const f of files) {
      try {
        const { spec, notes } = importTheme(await f.text());
        onImport(spec, notes);
        setMsg(`Imported ${spec.name} (${spec.type})${notes.length ? `: ${notes.join('; ')}` : ''}`);
      } catch (e) {
        setMsg(`${f.name}: ${(e as Error).message}`);
      }
    }
  };
  return (
    <div className="theme-import">
      <Dropzone label="Import a theme" hint="VS Code theme (.json), base16 scheme (.yaml) or terminal scheme" accept=".json,.jsonc,.yaml,.yml"
        multiple onFiles={(fs) => void take(fs)} />
      {msg ? <p className="theme-row-meta" role="status">{msg}</p> : null}
    </div>
  );
}
