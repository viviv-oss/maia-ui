export type QrLevel = 'L' | 'M' | 'Q' | 'H';
/** The QR matrix for `text` (UTF-8, byte mode, versions 1 to 10; level M unless `ecl` says): rows of booleans, true is dark. */
export function qrMatrix(text: string, opts?: { ecl?: QrLevel }): boolean[][];
/** The QR code as an SVG string with a four-module quiet zone. */
export function qrSvg(text: string, opts?: { size?: number; dark?: string; light?: string; title?: string }): string;
/** The QR code as half-block text for a dark terminal. */
export function qrText(text: string): string;

/** The neutral pearl sheen and ground used when no colours are given. */
export const QR_NEUTRAL: Readonly<{ ground: string; sheen: readonly string[]; core: string }>;
/** WCAG contrast ratio of two [r, g, b] colours. */
export function qrContrast(a: number[], b: number[]): number;

export interface QrHoloModel {
  matrix: boolean[][];
  /** Modules per side, without the quiet zone. */
  n: number;
  quiet: number;
  ecl: QrLevel;
  /** The cleared centre for a mark, in modules (null without a mark). */
  markBox: { x: number; y: number; size: number } | null;
  /** A data module that is drawn lit (not part of a finder eye or the cleared centre). */
  on(x: number, y: number): boolean;
  eye(x: number, y: number): boolean;
  cleared(x: number, y: number): boolean;
}
/** The geometry of a holographic code. A mark switches it to level H (or drops the mark when the text is too long for H). */
export function qrHoloModel(text: string, opts?: { mark?: boolean; markSize?: number; ecl?: QrLevel }): QrHoloModel;

export interface HoloColourOptions {
  /** Sheen colours (any CSS colours; lifted toward white if they would fall under 7:1 against the ground). */
  colors?: string[];
  ground?: string;
  /** The finder eyes' lit core. */
  core?: string;
}
/** Draws one frame of a holographic code into a 2D context, `px` by `px`. */
export function drawHoloQr(ctx: CanvasRenderingContext2D, model: QrHoloModel, opts: HoloColourOptions & {
  px: number; phase?: number; tilt?: { x: number; y: number }; scan?: number | null; mark?: CanvasImageSource | null;
  glow?: boolean; host?: Element;
}): void;

export interface HoloQrOptions extends HoloColourOptions {
  /** CSS px (default 168). */
  size?: number;
  /** Accessible name; null makes the canvas decorative (when a wrapper carries the name). */
  label?: string | null;
  /** An image URL or image drawn in a cleared centre, or true for an empty slot the app covers itself (the code switches
   *  to error correction H). */
  mark?: string | CanvasImageSource | true;
  /** The cleared centre's width as a share of the code (0.12 to 0.3, default 0.22). */
  markSize?: number;
  /** One still frame, whatever the motion settings. */
  still?: boolean;
  /** The drifting shimmer band (default on; off under No flashing). */
  scan?: boolean;
  glow?: boolean;
}
export interface HoloQrHandle { canvas: HTMLCanvasElement; model: QrHoloModel; redraw(): void; destroy(): void }
/** Puts a living holographic code into `host`. Throws when the text is too long for a version 10 code. */
export function mountHoloQr(host: HTMLElement, text: string, opts?: HoloQrOptions): HoloQrHandle;
