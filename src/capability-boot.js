/* maia-ui capability boot: a site's first script. Plain ES5 on purpose (no let, no arrows, no ?.), so a browser far too
   old for the site's own module still runs it. Copy it into the site's public folder (a same-origin file, so a strict
   CSP allows it) and load it in <head> before anything else:

     <script src="/maia-boot.js" data-title="Site name" data-root="root"></script>

   It does three things:
   1. Small fills for library calls older browsers lack (String replaceAll, at() on arrays, strings and typed arrays,
      Object.hasOwn, structuredClone for plain data, canvas roundRect). Syntax is the build's job, not this file's.
   2. Detects what the browser can do, picks the tier (full, lite, basic; the same rules as src/theme/capability.ts,
      tested against each other) and writes it on <html> before the first paint: data-tier, data-tier-source,
      data-still, class tier-<tier> and no-<feature>. The result is window.__maiaCaps, which the module reads.
      ?lite=1, ?lite=0 and ?tier=<auto|full|lite|basic> save a choice under localStorage maia:capability.
   3. A watchdog. The site's module calls markBooted() (window.__maiaBooted = true) first thing. If it never does (its
      syntax is too new here, it failed to load) within data-timeout ms (default 12000), or a SyntaxError is reported
      before it does, or the page started but the root is still empty 10 s later, the page drops to basic:
        - a root that already holds words (a prerendered page) is kept, with a short dark note on top;
        - an empty root is hidden and a dark, readable page says the browser is too old (the element named by
          data-fallback if the page has one, else one made here from data-title).
      The site can call window.__maiaBootFail(why) itself (for example when a feature it cannot do without is missing).
   Never white: the fallback sets the dark field on <html> and <body>. */
(function () {
  function def(o, k, v) { if (o && !o[k]) try { Object.defineProperty(o, k, { value: v, writable: true, configurable: true }); } catch (e) { /* frozen */ } }
  def(String.prototype, 'replaceAll', function (a, b) {
    if (a instanceof RegExp) return this.replace(a, b);
    return String(this).split(String(a)).join(typeof b === 'function' ? b(String(a)) : String(b));
  });
  function at(n) { n = Math.trunc ? Math.trunc(n) || 0 : (n | 0); if (n < 0) n += this.length; return n < 0 || n >= this.length ? undefined : this[n]; }
  def(Array.prototype, 'at', at);
  def(String.prototype, 'at', at);
  if (typeof Int8Array !== 'undefined' && Object.getPrototypeOf) def(Object.getPrototypeOf(Int8Array.prototype), 'at', at);
  def(Object, 'hasOwn', function (o, k) { return Object.prototype.hasOwnProperty.call(o, k); });
  if (typeof window.structuredClone !== 'function') window.structuredClone = function (v) { return v === undefined ? v : JSON.parse(JSON.stringify(v)); };
  var C = window.CanvasRenderingContext2D;
  if (C) def(C.prototype, 'roundRect', function (x, y, w, h, r) {
    var q = typeof r === 'number' ? r : r && r.length ? (typeof r[0] === 'number' ? r[0] : (r[0] && r[0].x) || 0) : 0;
    q = Math.max(0, Math.min(q, Math.abs(w) / 2, Math.abs(h) / 2));
    this.moveTo(x + q, y); this.arcTo(x + w, y, x + w, y + h, q); this.arcTo(x + w, y + h, x, y + h, q);
    this.arcTo(x, y + h, x, y, q); this.arcTo(x, y, x + w, y, q); this.closePath();
  });
})();

(function () {
  var w = window, d = document, nav = w.navigator || {};
  var KEY = 'maia:capability';
  var MISSING = {
    cssVars: 'no-css-vars', intersectionObserver: 'no-intersection-observer', resizeObserver: 'no-resize-observer',
    webAudio: 'no-web-audio', audioWorklet: 'no-audio-worklet', webgl: 'no-webgl', webgl2: 'no-webgl2',
    offscreenCanvas: 'no-offscreen-canvas', mse: 'no-mse', wasm: 'no-wasm', cssHas: 'no-css-has', cssContainer: 'no-container-queries',
    cssColorMix: 'no-color-mix', cssBackdrop: 'no-backdrop-filter', cssDvh: 'no-dvh', scrollTimeline: 'no-scroll-timeline'
  };
  var OVERRIDES = { auto: 1, full: 1, lite: 1, basic: 1 };

  function supports(q) { try { return !!(w.CSS && typeof w.CSS.supports === 'function' && w.CSS.supports(q)); } catch (e) { return false; } }
  function gl(kind) { try { return !!d.createElement('canvas').getContext(kind); } catch (e) { return false; } }

  function detect() {
    var AC = w.AudioContext || w.webkitAudioContext;
    var mem = typeof nav.deviceMemory === 'number' ? nav.deviceMemory : null;
    var cores = typeof nav.hardwareConcurrency === 'number' && nav.hardwareConcurrency > 0 ? nav.hardwareConcurrency : null;
    var rm = false;
    try { rm = typeof w.matchMedia === 'function' && w.matchMedia('(prefers-reduced-motion: reduce)').matches; } catch (e) { /* none */ }
    return {
      cssVars: supports('--a: 0'),
      intersectionObserver: typeof w.IntersectionObserver === 'function',
      resizeObserver: typeof w.ResizeObserver === 'function',
      webAudio: !!AC,
      audioWorklet: typeof w.AudioWorkletNode === 'function' && !!AC && !!AC.prototype && 'audioWorklet' in AC.prototype,
      webgl: gl('webgl'),
      webgl2: gl('webgl2'),
      offscreenCanvas: typeof w.OffscreenCanvas === 'function',
      mse: typeof w.MediaSource === 'function' || typeof w.ManagedMediaSource === 'function',
      wasm: typeof w.WebAssembly === 'object' && typeof w.WebAssembly.validate === 'function',
      cssHas: supports('selector(:has(a))'),
      cssContainer: supports('container-type: inline-size'),
      cssColorMix: supports('color: color-mix(in srgb, red, blue)'),
      cssBackdrop: supports('backdrop-filter: blur(1px)') || supports('-webkit-backdrop-filter: blur(1px)'),
      cssDvh: supports('height: 1dvh'),
      scrollTimeline: supports('animation-timeline: scroll()'),
      cores: cores,
      memory: mem,
      saveData: !!(nav.connection && nav.connection.saveData === true),
      reducedMotion: rm
    };
  }

  /* The same rules as pickCapability in src/theme/capability.ts (tests/capability.test.ts runs both). */
  function pick(f, override) {
    var basic = [], lite = [];
    if (!f.cssVars) basic.push('no CSS custom properties');
    if (!f.intersectionObserver) basic.push('no IntersectionObserver');
    if (f.memory !== null && f.memory <= 1) basic.push(f.memory + ' GB memory');
    if (!f.webgl2) lite.push(f.webgl ? 'WebGL 1 only' : 'no WebGL');
    if (!f.cssHas || !f.cssColorMix) lite.push('an older browser engine');
    if (f.cores !== null && f.cores < 4) lite.push(f.cores + ' cores');
    if (f.memory !== null && f.memory > 1 && f.memory <= 2) lite.push(f.memory + ' GB memory');
    if (f.saveData) lite.push('Data Saver on');
    var auto = basic.length ? 'basic' : lite.length ? 'lite' : 'full';
    var tier = override === 'auto' ? auto : override;
    return { tier: tier, auto: auto, source: override === 'auto' ? 'auto' : 'chosen', why: basic.length ? basic : lite, still: tier !== 'full' || f.reducedMotion, features: f };
  }

  function fromSearch(search) {
    var m = /[?&]tier=([^&#]*)/.exec(search);
    if (m && OVERRIDES[m[1]] === 1) return m[1];
    m = /[?&]lite=([^&#]*)/.exec(search);
    if (!m) return null;
    return m[1] === '0' || m[1] === 'false' || m[1] === 'off' ? 'auto' : 'lite';
  }

  function store() { try { return w.localStorage || null; } catch (e) { return null; } }
  var saved = 'auto';
  try { var s = store(); var v = s && s.getItem(KEY); if (v && OVERRIDES[v] === 1) saved = v; } catch (e) { /* none */ }
  var linked = fromSearch((w.location && w.location.search) || '');
  if (linked) { saved = linked; try { var st = store(); if (st) st.setItem(KEY, linked); } catch (e) { /* private mode */ } }

  var root = d.documentElement;
  function hasClass(c) { return (' ' + root.className + ' ').indexOf(' ' + c + ' ') >= 0; }
  function setClass(c, on) {
    if (root.classList) { if (on) root.classList.add(c); else root.classList.remove(c); return; }
    if (on && !hasClass(c)) root.className += ' ' + c;
    if (!on && hasClass(c)) root.className = (' ' + root.className + ' ').replace(' ' + c + ' ', ' ').replace(/^\s+|\s+$/g, '');
  }
  function write(p) {
    root.setAttribute('data-tier', p.tier);
    root.setAttribute('data-tier-source', p.source);
    root.setAttribute('data-still', p.still ? 'on' : 'off');
    setClass('tier-full', p.tier === 'full'); setClass('tier-lite', p.tier === 'lite'); setClass('tier-basic', p.tier === 'basic');
    for (var k in MISSING) if (Object.prototype.hasOwnProperty.call(MISSING, k)) setClass(MISSING[k], !p.features[k]);
  }

  var features = detect();
  var caps = pick(features, saved);
  caps.failed = false;
  w.__maiaCaps = caps;
  w.__maiaPick = pick; /* for tests and the overlay; the module has its own copy */
  write(caps);

  /* The watchdog ------------------------------------------------------------ */
  var me = d.currentScript;
  function opt(name, dflt) { var v = me && me.getAttribute('data-' + name); return v || dflt; }
  var rootId = opt('root', 'root');
  var title = opt('title', 'This site');
  var timeout = parseInt(opt('timeout', '12000'), 10) || 12000;
  var shown = false;

  function hasWords(el) { return !!el && (el.textContent || '').replace(/\s+/g, '').length > 40; }

  function fail(why) {
    if (shown || !d.body) return;
    shown = true;
    caps = pick(features, 'basic');
    caps.source = 'auto';
    caps.failed = true;
    caps.why = [why || 'this browser could not start the page'];
    w.__maiaCaps = caps;
    write(caps);
    root.style.background = '#05050a';
    if (d.body) { d.body.style.background = '#05050a'; d.body.style.color = '#f6f6f3'; }
    var app = d.getElementById(rootId);
    var box = d.createElement('div');
    box.setAttribute('role', 'status');
    box.className = 'maia-boot-note';
    if (hasWords(app)) {
      /* A prerendered page: keep every word, say why it is the simple version. */
      box.style.cssText = 'margin:0;padding:10px 16px;background:#05050a;color:rgba(246,246,243,0.82);border-bottom:1px solid rgba(246,246,243,0.14);font:14px/1.45 -apple-system,system-ui,sans-serif;text-align:center';
      box.appendChild(d.createTextNode(title + ' is showing its simple version: this browser is older than the rest of the page needs. Everything here still reads and every link works.'));
      d.body.insertBefore(box, d.body.firstChild);
      return;
    }
    if (app) app.style.display = 'none';
    var own = me && me.getAttribute('data-fallback');
    var el = own ? d.getElementById(own) : null;
    if (el) { el.hidden = false; el.removeAttribute('hidden'); el.style.display = ''; return; }
    box.style.cssText = 'min-height:100vh;display:flex;align-items:center;justify-content:center;padding:24px;box-sizing:border-box;background:#05050a;color:#f6f6f3;font:16px/1.5 -apple-system,system-ui,sans-serif';
    var inner = d.createElement('div');
    inner.style.maxWidth = '30em';
    var h = d.createElement('h1');
    h.style.cssText = 'font-size:22px;font-weight:600;margin:0 0 12px';
    h.appendChild(d.createTextNode(title + ' needs a newer browser'));
    var p = d.createElement('p');
    p.style.cssText = 'margin:0 0 12px;color:rgba(246,246,243,0.78)';
    p.appendChild(d.createTextNode('This browser is older than the page needs. Nothing is wrong with your device: updating the browser, or the phone\'s software, is usually enough.'));
    var q = d.createElement('p');
    q.style.cssText = 'margin:0;color:rgba(246,246,243,0.6);font-size:14px';
    q.appendChild(d.createTextNode('What stopped it: ' + caps.why[0] + '.'));
    inner.appendChild(h); inner.appendChild(p); inner.appendChild(q); box.appendChild(inner);
    d.body.appendChild(box);
  }
  w.__maiaBootFail = fail;

  w.addEventListener('error', function (e) {
    if (w.__maiaBooted) return;
    var m = String((e && e.message) || '');
    if (/SyntaxError|Unexpected token|Unexpected identifier|Unexpected keyword|expected/i.test(m)) fail('this browser could not read the page\'s script');
  });
  function ready() {
    setTimeout(function () { if (!w.__maiaBooted) fail('the page\'s script did not start'); }, timeout);
    setTimeout(function () {
      var app = d.getElementById(rootId);
      if (w.__maiaBooted && app && !app.firstChild && !shown) fail('the page could not start here');
    }, Math.max(timeout - 2000, 1000));
  }
  if (d.readyState === 'loading') d.addEventListener('DOMContentLoaded', ready); else ready();
})();
