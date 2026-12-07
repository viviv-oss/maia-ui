// New in maia-ui (not in merope @ snapshot/flow-engine), 7 Dec 2026.
// HoloFoil plain code: what the foil does for a pointer, which mode it is in, and the one shared shader. No React.
export type FoilMode = 'off' | 'still' | 'live';
export interface FoilPoint { x: number; y: number; on: number; rx: number; ry: number }

/** off: nothing drawn. still: one fixed foil (Reduce Motion or Performance mode). live: follows the pointer. */
export function foilMode(o: { enabled: boolean; reduced: boolean; performance: boolean }): FoilMode {
  if (!o.enabled) return 'off';
  return o.reduced || o.performance ? 'still' : 'live';
}

/** Where a point sits on a rect (0..1, clamped) and the lean toward it, in degrees (max at the edge). */
export function foilFromPoint(rect: { left: number; top: number; width: number; height: number }, px: number, py: number, max = 6): FoilPoint {
  const x = Math.min(1, Math.max(0, (px - rect.left) / (rect.width || 1)));
  const y = Math.min(1, Math.max(0, (py - rect.top) / (rect.height || 1)));
  return { x, y, on: 1, rx: +((0.5 - y) * 2 * max).toFixed(3), ry: +((x - 0.5) * 2 * max).toFixed(3) };
}

/** One eased step from `cur` toward `aim`; settled once every part is within a hair (the loop then stops). */
export function foilTarget(cur: FoilPoint, aim: FoilPoint, k = 0.18): { p: FoilPoint; settled: boolean } {
  const e = (a: number, b: number) => (Math.abs(b - a) < 0.002 ? b : a + (b - a) * k);
  const p = { x: e(cur.x, aim.x), y: e(cur.y, aim.y), on: e(cur.on, aim.on), rx: e(cur.rx, aim.rx), ry: e(cur.ry, aim.ry) };
  const settled = p.x === aim.x && p.y === aim.y && p.on === aim.on && p.rx === aim.rx && p.ry === aim.ry;
  return { p, settled };
}

/** The easing rate for a shimmer speed (0.25..2, 1 is the default): slow foil trails the pointer, fast foil snaps to it. */
export const foilRate = (speed: number) => Math.min(0.6, Math.max(0.03, 0.18 * (Number.isFinite(speed) ? speed : 1)));

export const FOIL_VERT = 'attribute vec2 a;varying vec2 v;void main(){v=a*.5+.5;gl_Position=vec4(a,0.,1.);}';
/** A holo foil pattern: diagonal iridescent bands that slide with the pointer, a fine sparkle grid, a soft edge falloff.
 *  Premultiplied output, so it layers with the CSS foil. Soft by design: no flicker, nothing above 0.9 alpha. */
export const FOIL_FRAG = `precision mediump float;varying vec2 v;uniform vec2 p;uniform float on;uniform float ar;
float h(vec2 q){return fract(sin(dot(q,vec2(127.1,311.7)))*43758.5453);}
void main(){
  vec2 u=vec2(v.x*ar,v.y);
  float d=dot(u,vec2(.82,.57))*3.2+(p.x*1.6-p.y*1.1)*(.6+on);
  float w=sin(d*6.2831)*.5+.5;
  vec3 c=.5+.5*cos(6.2831*(d*.5+vec3(0.,.33,.67)));
  vec2 g=floor(u*46.);float s=h(g);
  float tw=smoothstep(.93,1.,s)*(.5+.5*sin(d*9.+s*20.));
  float edge=smoothstep(0.,.18,v.x)*smoothstep(0.,.18,1.-v.x)*smoothstep(0.,.18,v.y)*smoothstep(0.,.18,1.-v.y);
  float a=(.28+.5*w)*edge*(.55+.45*on)+tw*.5;
  a=min(a,.9);
  gl_FragColor=vec4(c*a,a);
}`;

export interface FoilRenderer { draw(target: HTMLCanvasElement, p: FoilPoint): boolean }
let shared: FoilRenderer | null | undefined;

/** The one shared WebGL context for every card's shader: draws a frame, copies it into the card's 2D canvas. Null when WebGL is missing. */
export function getFoilRenderer(): FoilRenderer | null {
  if (shared !== undefined) return shared;
  shared = null;
  if (typeof document === 'undefined') return shared;
  try {
    const cv = document.createElement('canvas');
    const gl = cv.getContext('webgl', { alpha: true, premultipliedAlpha: true, antialias: false, powerPreference: 'low-power' });
    if (!gl) return shared;
    const sh = (t: number, src: string) => { const s = gl.createShader(t)!; gl.shaderSource(s, src); gl.compileShader(s); return gl.getShaderParameter(s, gl.COMPILE_STATUS) ? s : null; };
    const vs = sh(gl.VERTEX_SHADER, FOIL_VERT), fs = sh(gl.FRAGMENT_SHADER, FOIL_FRAG);
    if (!vs || !fs) return shared;
    const pr = gl.createProgram()!; gl.attachShader(pr, vs); gl.attachShader(pr, fs); gl.linkProgram(pr);
    if (!gl.getProgramParameter(pr, gl.LINK_STATUS)) return shared;
    gl.useProgram(pr);
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(pr, 'a'); gl.enableVertexAttribArray(loc); gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);
    const up = gl.getUniformLocation(pr, 'p'), uo = gl.getUniformLocation(pr, 'on'), ua = gl.getUniformLocation(pr, 'ar');
    shared = {
      draw(target, p) {
        const ctx = target.getContext('2d');
        if (!ctx || gl.isContextLost()) return false;
        if (cv.width !== target.width) cv.width = target.width;
        if (cv.height !== target.height) cv.height = target.height;
        gl.viewport(0, 0, cv.width, cv.height);
        gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.uniform2f(up, p.x, p.y); gl.uniform1f(uo, p.on); gl.uniform1f(ua, cv.width / Math.max(1, cv.height));
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        ctx.clearRect(0, 0, target.width, target.height);
        ctx.drawImage(cv, 0, 0);
        return true;
      },
    };
  } catch { shared = null; }
  return shared;
}
