/** The QR matrix for `text` (UTF-8, byte mode, level M, versions 1 to 10): rows of booleans, true is dark. */
export function qrMatrix(text: string): boolean[][];
/** The QR code as an SVG string with a four-module quiet zone. */
export function qrSvg(text: string, opts?: { size?: number; dark?: string; light?: string; title?: string }): string;
/** The QR code as half-block text for a dark terminal. */
export function qrText(text: string): string;
