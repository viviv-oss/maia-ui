// FitText is new in maia-ui, styled with merope tokens @ snapshot/flow-engine (df1621e).
// FitText is new in maia-ui (15 Dec 2026).
// Long strings (paths, urls, ids, file and branch names) that must fit a box without being cut off for good. Three modes:
// wrap breaks where a reader would and clamps to a few lines, middle keeps one line and the informative tail, ellipsis
// truncates the end. Whatever is hidden is revealed in place, the box growing calmly, while the text or its row is hovered
// or focused. The full string is always in the page, so it reads, selects and copies exactly. All clamping is CSS; the
// only DOM read is the optional `tip` check, done on hover or focus, never while laying out.
import { Fragment, useRef, type CSSProperties, type ElementType, type FocusEvent, type HTMLAttributes, type PointerEvent, type ReactNode } from 'react';

export type FitTextMode = 'wrap' | 'middle' | 'ellipsis';

/* Pure helpers ------------------------------------------------------------- */

const SEP = '/?&=.\\-_:,;|\\\\#@%+';
/** A run of characters after which a break is welcome (a run stays together, so `//` and `?&` are not split). */
const RUN = new RegExp(`([${SEP}]+)`);
const IS_RUN = new RegExp(`^[${SEP}]+$`);
/** `{{variable}}` (or an unclosed `{{name` at the end of the string). */
const VAR = /(\{\{[^}]*\}\}|\{\{[^{]*$)/;

/**
 * Cuts `text` into pieces; a line may break between two neighbouring pieces, and joining them gives `text` back.
 * Breaks go after `/ ? & = . - _ :` (and a few friends), around `{{variables}}`, and between camelCase words inside long pieces.
 */
export function fitTextPieces(text: string): string[] {
  const out: string[] = [];
  for (const chunk of text.split(VAR)) {
    if (!chunk) continue;
    if (chunk.startsWith('{{')) { out.push(chunk); continue; }
    let cur = '';
    for (const part of chunk.split(RUN)) {
      if (!part) continue;
      if (IS_RUN.test(part)) { out.push(cur + part); cur = ''; } else cur += part;
    }
    if (cur) out.push(cur);
  }
  const res: string[] = [];
  for (const p of out) {
    if (p.length < 18 || p.startsWith('{{')) { res.push(p); continue; }
    let last = 0;
    for (let i = 1; i < p.length; i++) {
      if (/[a-z0-9]/.test(p[i - 1]!) && /[A-Z]/.test(p[i]!) && i - last >= 6) { res.push(p.slice(last, i)); last = i; }
    }
    res.push(p.slice(last));
  }
  return res;
}

/** How many characters middle mode keeps at the end: the last path segment or file name (capped), else a few characters. */
export function fitTextTail(text: string, cap = 26): number {
  const body = text.replace(/[/\\]+$/, '');
  const sep = Math.max(body.lastIndexOf('/'), body.lastIndexOf('\\'));
  const seg = body.length - sep;
  if (sep >= 0 && seg > 1) return Math.min(seg + (text.length - body.length), cap);
  return Math.min(Math.max(6, Math.round(text.length * 0.2)), 12, cap);
}

/** Splits for middle mode: `[head, tail]` with `head + tail === text`. `tail` is a character count (default: automatic).
 *  Strings too short to be worth cutting come back whole as `[text, '']`. */
export function fitTextMiddle(text: string, tail?: number): [string, string] {
  if (text.length <= 14) return [text, ''];
  const n = Math.max(0, Math.min(tail ?? fitTextTail(text), text.length - 4));
  if (!n) return [text, ''];
  return [text.slice(0, text.length - n), text.slice(text.length - n)];
}

/** The sizes FitText reads to decide whether the text really is cut. */
export interface FitTextBox { scrollWidth: number; clientWidth: number; scrollHeight: number; clientHeight: number }
/** Is anything hidden? The box overflows either way, or (middle mode) its head is cut. */
export const fitTextCut = (box: FitTextBox, head?: Pick<FitTextBox, 'scrollWidth' | 'clientWidth'> | null) =>
  box.scrollHeight > box.clientHeight + 1 || box.scrollWidth > box.clientWidth + 1 || (!!head && head.scrollWidth > head.clientWidth + 1);

/** The element side of `tip`: sets a native title with the full text only while it really is cut. */
export function fitTextTitle(el: FitTextBox & Pick<HTMLElement, 'setAttribute' | 'removeAttribute' | 'querySelector'>, text: string) {
  if (fitTextCut(el, el.querySelector<HTMLElement>('.fit-text-head'))) el.setAttribute('title', text); else el.removeAttribute('title');
}

/* The component ------------------------------------------------------------ */

/** Pieces with a `<wbr>` between them: break chances that add no characters, so copy and paste stays exact. */
function Breakable({ text }: { text: string }) {
  return <>{fitTextPieces(text).map((p, i) => <Fragment key={i}>{i > 0 && <wbr />}{p}</Fragment>)}</>;
}

export interface FitTextProps extends Omit<HTMLAttributes<HTMLElement>, 'children'> {
  /** The full string (and the title when `tip` is on). */
  text: string;
  /** 'wrap' (default): breaks at meaningful points, clamped to `lines`. 'middle': one line, the tail stays visible.
   *  'ellipsis': one line, the end truncated. */
  mode?: FitTextMode;
  /** wrap: lines shown before the rest hides (default 2). */
  lines?: number;
  /** How far the in-place reveal may grow, in lines (default 12, never below `lines`). */
  maxLines?: number;
  /** middle: characters kept at the end (default: the last path segment or file name). */
  tail?: number;
  /** The element to render (default span); `href`, `target` and `rel` pass through for links. */
  as?: ElementType;
  /** Reachable with Tab (tabIndex 0), so keyboard users can reveal the rest. Leave off inside a focusable row. */
  focusable?: boolean;
  /** Also set a native title with the full text, only while it really is cut (checked on hover or focus). */
  tip?: boolean;
  /** Custom content (highlighted matches, say) drawn instead of the plain text; `text` stays the title. */
  children?: ReactNode;
  style?: CSSProperties;
  href?: string; target?: string; rel?: string;
}

/**
 * Put `fit-text-host` on a row to reveal every FitText inside it while the row is hovered or holds focus, and
 * `fit-text-grow` on a FitText in a flex row so it takes the room and shrinks (keep pills beside it at flex: none).
 */
export function FitText({ text, mode = 'wrap', lines = 2, maxLines = 12, tail, as: Tag = 'span', className, focusable = false, tip = false, children, style, onPointerEnter, onFocus, ...rest }: FitTextProps) {
  const ref = useRef<HTMLElement>(null);
  const check = () => { if (tip && ref.current) fitTextTitle(ref.current, text); };
  const [head, end] = mode === 'middle' ? fitTextMiddle(text, tail) : [text, ''];
  const vars = { '--fit-text-lines': mode === 'wrap' ? Math.max(1, lines) : 1, '--fit-text-max': Math.max(lines, maxLines), ...style } as CSSProperties;
  return (
    <Tag
      ref={ref} className={['fit-text', className].filter(Boolean).join(' ')} data-mode={mode} style={vars}
      tabIndex={focusable ? 0 : undefined}
      onPointerEnter={(e: PointerEvent<HTMLElement>) => { check(); onPointerEnter?.(e); }}
      onFocus={(e: FocusEvent<HTMLElement>) => { check(); onFocus?.(e); }}
      {...rest}
    >
      {children ?? (mode === 'middle'
        ? <><span className="fit-text-head"><Breakable text={head} /></span>{end && <span className="fit-text-tail">{end}</span>}</>
        : <Breakable text={text} />)}
    </Tag>
  );
}
