/*!
 * ============================================================================
 *  worldfx.js  ·  v1.0.0
 *  طبقة الحركة والحياة — a cinematic layer for a country-ruler browser game.
 *  Vanilla JS + CSS. No libraries, no CDN, no fonts, no images, no network.
 * ============================================================================
 *
 *  WHAT IT IS
 *  ----------
 *  One file that adds five things to a static game page:
 *    1. a living world map  (highlight + neighbours + relationship borders + camera)
 *    2. scene transitions   (power / term end / election / game end)
 *    3. live numbers        (counting treasury and stats, green-red delta flash)
 *    4. small touches       (decision shake, danger pulse, animated project bar)
 *    5. a world ticker      (scrolling events + neighbours' indicators)
 *
 *  It is additive and removable: everything lives under window.WorldFX and the
 *  `wf-` CSS namespace, nothing is patched on the game, and WorldFX.destroy()
 *  removes every node, listener and frame it ever created.
 *
 *  ---------------------------------------------------------------------------
 *  QUICK START
 *  ---------------------------------------------------------------------------
 *    <link rel="stylesheet" href="worldfx.css">
 *    <script src="worldfx.js" defer></script>
 *
 *    WorldFX.init();                       // optional; sensible defaults
 *
 *    // 1) map
 *    WorldFX.map.init({
 *      mount: '#worldmap',
 *      svgUrl: 'art/maps/world.svg',       // any SVG whose country paths carry
 *                                          // data-country / data-code / data-iso
 *                                          // or an id like map-egypt
 *      code: function (raw) { return ISO[raw] || raw; },   // optional
 *      player: 'EG',
 *      relations: { SA: 55, TR: -20, GR: 12, NG: 30, PK: -45, BR: 5, KR: 18 }
 *    });
 *    WorldFX.map.setPlayer('TR');          // animates the camera, never cuts
 *    WorldFX.map.setRelations({ SA: -60 }); // border colours re-tint
 *
 *    // 2) scenes — play() covers, runs your work under the cover, then uncovers
 *    WorldFX.scene.play('power', { country: 'مصر', code: 'EG', sub: 'الفترة الأولى' });
 *    await WorldFX.scene.play('election', { won: true, pct: 63, seats: 33 },
 *      function () { renderResultScreen(); });   // 3rd arg = work under the cover
 *    // kinds: 'power' | 'term' | 'election' | 'game'
 *
 *    // 3) numbers — bind once, then just write text as you always did
 *    WorldFX.numbers.bind(document.querySelector('.treasury .amt'));
 *    el.textContent = '139.8';             // it counts, flashes the delta
 *    WorldFX.numbers.set(el, 92);          // or drive it explicitly
 *
 *    // 4) touches
 *    WorldFX.fx.shake();                            // big decision
 *    WorldFX.fx.danger(statEl, true);               // pulsing warning
 *    WorldFX.bars.track(document.querySelector('.pbar'), { value: 68, active: true });
 *
 *    // 5) ticker
 *    WorldFX.ticker.init({
 *      mount: '#ticker',
 *      items: [{ text: 'صندوق النقد يخفض توقعات النمو', tone: 'bad' }],
 *      indicators: [{ code: 'SA', name: 'التضخم', value: 3.4, unit: '%' }]
 *    });
 *
 *    // declarative shorthand (optional): <b data-wf-number>72</b>
 *    WorldFX.scan(root);
 *
 *  ---------------------------------------------------------------------------
 *  API
 *  ---------------------------------------------------------------------------
 *  WorldFX.init(opts?)            opts: {quality, locale, dir, reducedMotion}
 *  WorldFX.quality('auto'|'low'|'mid'|'high')   force a render tier
 *  WorldFX.reduced()              -> bool, live
 *  WorldFX.pause() / .resume()    freeze every frame + CSS animation it owns
 *  WorldFX.scan(root?)            bind [data-wf-number] [data-wf-bar] [data-wf-danger]
 *  WorldFX.destroy()              remove everything, restore the page
 *  WorldFX.debug()                -> {version, level, reduced, loop, map}
 *
 *  WorldFX.map.init({mount, svgUrl|svg|nations, viewBox, code, codeMap, names,
 *                    player, relations, neighbours, labels, links, night,
 *                    maxScale, tolerance, arrive, onSelect})
 *      arrive:true   open on the whole world, then glide to the player (default)
 *      bias:0.18     how far the frame may tighten on the player (0..1)
 *      labels:false  hide the country label the map draws
 *  WorldFX.map.setPlayer(code, {animate=true})
 *  WorldFX.map.setRelations(obj)
 *  WorldFX.map.focus(code, {animate})
 *  WorldFX.map.el / .destroy()
 *
 *  WorldFX.scene.play(kind, data?, work?) -> Promise
 *  WorldFX.scene.skip()
 *  data: power    {country, code, sub, kicker}
 *        term     {country, term, sub, title}
 *        election {won, pct, seats, total, title}
 *        dismiss  {name, role, reason, stamp, kicker}
 *        vote     {title, ayes, nays, total, passed, kicker}
 *        resign   {name, role, reason, stamp, kicker}
 *        dissolve {title, total, stamp, kicker}
 *        emergency{title, sub, days, stamp, kicker}
 *        game     {win, title, sub, score}
 *
 *  WorldFX.numbers.bind(el, {flash=true, good='up'|'down', dur})
 *  WorldFX.numbers.set(el, value)
 *  WorldFX.numbers.unbind(el) / .refresh(el)
 *
 *  WorldFX.bars.track(el, {value, max=100, active, ghost=true}) -> handle
 *  WorldFX.bars.set(el, value, {animate=true})
 *
 *  WorldFX.fx.shake({el, strength=5, dur=360, vignette=false, haptic=true})
 *  WorldFX.fx.danger(el, on)      WorldFX.fx.pulse(el)     WorldFX.fx.stamp(el)
 *  WorldFX.fx.flash(color?, ms?)  a one-shot screen tint
 *
 *  WorldFX.ticker.init({mount, items, indicators, speed=42, label})
 *  WorldFX.ticker.setItems(items) / .push(item) / .setIndicators(list)
 *  WorldFX.ticker.nudge(code, delta) / .destroy()
 *
 *  ---------------------------------------------------------------------------
 *  DISABLE
 *  ---------------------------------------------------------------------------
 *  Remove the two <script>/<link> tags and the calls; nothing else is left
 *  behind. At runtime: WorldFX.destroy(). For a single feature: WorldFX.map
 *  .destroy(), WorldFX.ticker.destroy(), WorldFX.scene.skip().
 *  Honours prefers-reduced-motion live, and auto-degrades on weak devices
 *  (fewer particles, no filters, no blur, shorter durations).
 * ============================================================================
 */
;(function (W, D) {
  'use strict';

  if (W.WorldFX && W.WorldFX.version) return;   // never double-install

  var VERSION = '1.8.0';
  var NS = 'http://www.w3.org/2000/svg';
  var uidN = 0;

  /* ==========================================================================
     0.  environment
     ========================================================================== */

  var mqReduce = (W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : null);

  var state = {
    reduced: !!(mqReduce && mqReduce.matches),
    level: 2,              // 0 low · 1 mid · 2 high
    qualityMode: 'auto',
    paused: false,
    locale: 'ar-EG',
    dir: (D.documentElement.getAttribute('dir') || 'rtl').toLowerCase() === 'ltr' ? 'ltr' : 'rtl',
    booted: false
  };

  if (mqReduce) {
    var onReduce = function (e) { state.reduced = !!e.matches; syncRoot(); };
    if (mqReduce.addEventListener) mqReduce.addEventListener('change', onReduce);
    else if (mqReduce.addListener) mqReduce.addListener(onReduce);
  }

  function rootEl() { return D.documentElement; }

  function syncRoot() {
    var r = rootEl();
    if (!r) return;
    r.classList.toggle('wf-reduced', state.reduced);
    r.classList.toggle('wf-q-low', state.level === 0);
    r.classList.toggle('wf-q-mid', state.level === 1);
    r.classList.toggle('wf-q-high', state.level === 2);
    r.classList.toggle('wf-paused', state.paused);
    r.classList.toggle('wf-rtl', state.dir === 'rtl');
  }

  /* ==========================================================================
     1.  micro helpers
     ========================================================================== */

  function el(tag, cls, attrs) {
    var n = D.createElement(tag);
    if (cls) n.className = cls;
    if (attrs) for (var k in attrs) {
      if (!Object.prototype.hasOwnProperty.call(attrs, k)) continue;
      if (k === 'text') n.textContent = attrs[k];
      else if (k === 'html') n.innerHTML = attrs[k];
      else n.setAttribute(k, attrs[k]);
    }
    return n;
  }

  function sv(tag, attrs) {
    var n = D.createElementNS(NS, tag);
    if (attrs) for (var k in attrs) if (Object.prototype.hasOwnProperty.call(attrs, k)) n.setAttribute(k, attrs[k]);
    return n;
  }

  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function now() { return (W.performance && W.performance.now) ? W.performance.now() : Date.now(); }
  function uid(p) { return (p || 'wf') + '-' + (++uidN); }
  function nextFrame() { return new Promise(function (r) { requestAnimationFrame(function () { requestAnimationFrame(r); }); }); }
  function once(el2, ev, fn, opt) {
    var h = function (e) { el2.removeEventListener(ev, h, opt); fn(e); };
    el2.addEventListener(ev, h, opt);
    return function () { el2.removeEventListener(ev, h, opt); };
  }
  function px(n) { return Math.round(n * 100) / 100; }

  /* --- okLab colour mixing: relationship ramps stay clean, never muddy ----- */

  function hex2rgb(h) {
    h = String(h).replace('#', '');
    if (h.length === 3) h = h[0] + h[0] + h[1] + h[1] + h[2] + h[2];
    var n = parseInt(h, 16);
    return [(n >> 16 & 255) / 255, (n >> 8 & 255) / 255, (n & 255) / 255];
  }
  function s2l(c) { return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); }
  function l2s(c) { return c <= 0.0031308 ? c * 12.92 : 1.055 * Math.pow(c, 1 / 2.4) - 0.055; }

  function rgb2oklab(rgb) {
    var r = s2l(rgb[0]), g = s2l(rgb[1]), b = s2l(rgb[2]);
    var l = Math.cbrt(0.4122214708 * r + 0.5363325363 * g + 0.0514459929 * b);
    var m = Math.cbrt(0.2119034982 * r + 0.6806995451 * g + 0.1073969566 * b);
    var s = Math.cbrt(0.0883024619 * r + 0.2817188376 * g + 0.6299787005 * b);
    return [
      0.2104542553 * l + 0.7936177850 * m - 0.0040720468 * s,
      1.9779984951 * l - 2.4285922050 * m + 0.4505937099 * s,
      0.0259040371 * l + 0.7827717662 * m - 0.8086757660 * s
    ];
  }
  function oklab2rgb(lab) {
    var l_ = lab[0] + 0.3963377774 * lab[1] + 0.2158037573 * lab[2];
    var m_ = lab[0] - 0.1055613458 * lab[1] - 0.0638541728 * lab[2];
    var s_ = lab[0] - 0.0894841775 * lab[1] - 1.2914855480 * lab[2];
    var l = l_ * l_ * l_, m = m_ * m_ * m_, s = s_ * s_ * s_;
    return [
      l2s(+4.0767416621 * l - 3.3077115913 * m + 0.2309699292 * s),
      l2s(-1.2684380046 * l + 2.6097574011 * m - 0.3413193965 * s),
      l2s(-0.0041960863 * l - 0.7034186147 * m + 1.7076147010 * s)
    ];
  }
  function mix(hexA, hexB, t) {
    var a = rgb2oklab(hex2rgb(hexA)), b = rgb2oklab(hex2rgb(hexB));
    var c = oklab2rgb([lerp(a[0], b[0], t), lerp(a[1], b[1], t), lerp(a[2], b[2], t)]);
    var out = '#';
    for (var i = 0; i < 3; i++) {
      var v = clamp(Math.round(c[i] * 255), 0, 255).toString(16);
      out += v.length === 1 ? '0' + v : v;
    }
    return out;
  }

  /* ==========================================================================
     2.  one motion loop for the whole layer (idles to zero when nothing moves)
     ========================================================================== */

  var Loop = (function () {
    var subs = [], raf = 0, last = 0, frames = 0, longFrames = 0, watched = false;

    function frame(t) {
      raf = 0;
      var dt = last ? Math.min(64, t - last) : 16.7;
      last = t;
      frames++;
      if (dt > 34) longFrames++; else longFrames = Math.max(0, longFrames - 1);
      for (var i = subs.length - 1; i >= 0; i--) {
        var f = subs[i];
        if (!f) continue;
        try { f(dt, t); } catch (err) { subs.splice(i, 1); setTimeout(function () { throw err; }, 0); }
      }
      if (longFrames > 6 && state.qualityMode === 'auto' && state.level > 0) {
        longFrames = 0;
        setLevel(state.level - 1);
      }
      if (subs.length && !state.paused && !D.hidden) { last = t; raf = requestAnimationFrame(frame); }
      else { last = 0; }
    }

    function kick() {
      if (raf || state.paused || D.hidden) return;
      last = 0;
      raf = requestAnimationFrame(frame);
    }

    D.addEventListener('visibilitychange', function () {
      if (D.hidden) {
        if (raf) { cancelAnimationFrame(raf); raf = 0; last = 0; }
      } else kick();
    });

    return {
      add: function (fn) { subs.push(fn); kick(); return fn; },
      remove: function (fn) {
        var i = subs.indexOf(fn);
        if (i >= 0) subs.splice(i, 1);
      },
      clear: function () { subs.length = 0; },
      active: function () { return subs.length > 0; },
      count: function () { return subs.length; },
      kick: kick,
      stats: function () { return { subs: subs.length, running: !!raf, frames: frames }; }
    };
  })();

  /* ==========================================================================
     3.  numbers: read, format, keep the page's own formatting
     ========================================================================== */

  var AR_DIGITS = /[\u0660-\u0669]/;
  var EAST_DIGITS = /[\u06F0-\u06F9]/;
  var NUMRE = /[-+\u2212]?\s*[0-9\u0660-\u0669\u06F0-\u06F9](?:[0-9\u0660-\u0669\u06F0-\u06F9\u066B\u066C.,\u00A0\u202F\u2009 ]*[0-9\u0660-\u0669\u06F0-\u06F9])?/;

  function toLatin(s) {
    return s.replace(/[\u0660-\u0669]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x0660 + 48); })
            .replace(/[\u06F0-\u06F9]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 0x06F0 + 48); });
  }
  function toArabic(s) {
    return s.replace(/[0-9]/g, function (c) { return String.fromCharCode(c.charCodeAt(0) - 48 + 0x0660); });
  }

  function readNumber(str) {
    if (typeof str !== 'string' || !str) return null;
    var m = NUMRE.exec(str);
    if (!m) return null;
    var raw = m[0];
    var start = m.index, end = m.index + raw.length;
    var s = raw.replace(/\s+/g, '');
    var neg = /^[-\u2212]/.test(s);
    s = s.replace(/^[-+\u2212]/, '');
    var arabic = AR_DIGITS.test(s) || EAST_DIGITS.test(s);
    s = toLatin(s).replace(/\u066C/g, '').replace(/,/g, '');
    var cut = s.indexOf('\u066B');
    var decSep = cut >= 0 ? '\u066B' : '.';
    var parts = s.split(decSep);
    var intPart = parts[0] || '0';
    var frac = parts.length > 1 ? parts.slice(1).join('') : '';
    var val = parseFloat(intPart + (frac ? '.' + frac : ''));
    if (!isFinite(val)) return null;
    return {
      value: neg ? -val : val, start: start, end: end,
      decimals: frac.length, arabic: arabic, grouped: /[,\u066C]/.test(raw)
    };
  }

  function formatNumber(v, decimals, arabic, grouped) {
    if (!isFinite(v)) v = 0;
    var neg = v < 0;
    var s = Math.abs(v).toFixed(decimals);
    var parts = s.split('.');
    if (grouped !== false) {
      parts[0] = parts[0].replace(/\B(?=(\d{3})+(?!\d))/g, arabic ? '\u066C' : ',');
    }
    s = parts.join(arabic ? '\u066B' : '.');
    if (arabic) s = toArabic(s);
    return (neg ? '\u2212' : '') + s;
  }

  /* ==========================================================================
     4.  live numbers
     ========================================================================== */

  var Num = (function () {
    var bound = [];   // [{el, st}]
    var land = null;  // fixed overlay that owns the floating delta chips

    function chipLand() {
      if (land && land.parentNode) return land;
      land = el('div', 'wf-chipland');
      D.body.appendChild(land);
      return land;
    }

    function find(el) {
      for (var i = 0; i < bound.length; i++) if (bound[i].el === el) return bound[i];
      return null;
    }

    function adopt(st, text) {
      var r = readNumber(text);
      if (!r) {
        st.prefix = text || '';
        st.suffix = '';
        st.decimals = 0;
        st.painted = text || '';
        return false;
      }
      st.prefix = text.slice(0, r.start);
      st.suffix = text.slice(r.end);
      st.decimals = r.decimals;
      st.arabic = r.arabic;
      st.grouped = r.grouped;
      st.painted = text;
      return true;
    }

    function nodeWithNumber(el2) {
      if (!el2 || !D.createTreeWalker) return null;
      var w = D.createTreeWalker(el2, 4 /* SHOW_TEXT */, null);
      var n;
      while ((n = w.nextNode())) if (readNumber(n.data)) return n;
      return null;
    }

    function readText(st) {
      if (st.node && st.node.parentNode && st.el.contains(st.node)) return st.node.data;
      var n = nodeWithNumber(st.el);
      if (n) { st.node = n; return n.data; }
      return st.el.textContent || '';
    }

    function paint(st, v) {
      st.display = v;
      var txt = st.prefix + formatNumber(v, st.decimals, st.arabic, st.grouped) + st.suffix;
      st.painted = txt;
      var tn = (st.node && st.node.parentNode && st.el.contains(st.node)) ? st.node : nodeWithNumber(st.el);
      if (tn) { st.node = tn; tn.data = txt; }
      else { st.node = null; st.el.textContent = txt; }
      st.paintedFull = st.el.textContent;
    }

    function duration(from, to) {
      if (state.reduced) return 140;
      var span = Math.abs(to - from);
      var rel = span / Math.max(1, Math.abs(from), Math.abs(to));
      return Math.round(clamp(240 + 760 * Math.pow(rel, 0.42), 240, 900));
    }

    function flash(st, delta) {
      if (st.opt.flash === false || !delta) return;
      var up = delta > 0;
      var good = st.opt.good === 'down' ? !up : up;
      var r = st.el.getBoundingClientRect();
      if (!r.width && !r.height) return;
      var chip = el('i', 'wf-delta ' + (good ? 'is-good' : 'is-bad'));
      chip.appendChild(el('span', 'wf-delta-ar', { text: good ? '\u25B2' : '\u25BC' }));
      chip.appendChild(el('b', null, { text: formatNumber(Math.abs(delta), st.decimals, st.arabic, st.grouped) }));
      chip.style.left = px(r.left + r.width / 2) + 'px';
      chip.style.top = px(r.top - 11) + 'px';
      chipLand().appendChild(chip);
      st.el.classList.remove('wf-flash-good', 'wf-flash-bad');
      void st.el.offsetWidth;
      st.el.classList.add(good ? 'wf-flash-good' : 'wf-flash-bad');
      setTimeout(function () {
        if (chip.parentNode) chip.parentNode.removeChild(chip);
        st.el.classList.remove('wf-flash-good', 'wf-flash-bad');
      }, state.reduced ? 1000 : 1600);
    }

    function animate(st, to) {
      if (st.raf) { Loop.remove(st.raf); st.raf = null; }
      var from = st.display;
      st.target = to;
      if (from == null || !isFinite(to) || Math.abs(to - from) < 1e-9) { paint(st, to); return; }
      var dur = st.opt.dur || duration(from, to);
      var t0 = now();
      st.raf = Loop.add(function () {
        var t = clamp((now() - t0) / dur, 0, 1);
        var e = 1 - Math.pow(1 - t, 4);
        paint(st, from + (to - from) * e);
        if (t >= 1) { Loop.remove(st.raf); st.raf = null; paint(st, to); }
      });
    }

    function bind(el2, opt) {
      if (!el2) return null;
      var found = find(el2);
      if (found) return found.st;
      var st = {
        el: el2, opt: opt || {}, display: null, target: null,
        prefix: '', suffix: '', decimals: 0, arabic: false, grouped: true, painted: '', raf: null
      };
      el2.classList.add('wf-num');
      st.node = nodeWithNumber(el2);
      var txt = (st.node ? st.node.data : el2.textContent) || '';
      var r = readNumber(txt);
      if (r) { adopt(st, txt); st.display = r.value; st.target = r.value; }
      else { st.prefix = txt; st.painted = txt; }
      st.paintedFull = el2.textContent;

      var mo = new MutationObserver(function () {
        if (st.paintedFull === el2.textContent) return;
        var t = readText(st);
        var rr = readNumber(t);
        if (!rr) { adopt(st, t); st.display = null; st.target = null; return; }
        if (st.target != null && Math.abs(rr.value - st.target) < 1e-9) { adopt(st, t); return; }
        var prev = st.display;
        adopt(st, t);
        animate(st, rr.value);
        if (prev != null && Math.abs(rr.value - prev) > 1e-9) flash(st, rr.value - prev);
      });
      mo.observe(el2, { childList: true, characterData: true, subtree: true });
      st.mo = mo;
      bound.push({ el: el2, st: st });
      return st;
    }

    function unbind(el2) {
      var rec = find(el2);
      if (!rec) return;
      if (rec.st.mo) rec.st.mo.disconnect();
      if (rec.st.raf) Loop.remove(rec.st.raf);
      el2.classList.remove('wf-num', 'wf-flash-good', 'wf-flash-bad');
      bound.splice(bound.indexOf(rec), 1);
    }

    function set(el2, v, opt) {
      var rec = find(el2);
      if (!rec) { bind(el2, opt); rec = find(el2); }
      if (!rec) return;
      var st = rec.st;
      var prev = st.display;
      animate(st, v);
      if (prev != null && Math.abs(v - prev) > 1e-9) flash(st, v - prev);
    }

    function refresh(el2) {
      var rec = find(el2);
      if (!rec) return;
      var t = readText(rec.st);
      var r = readNumber(t);
      if (r) { adopt(rec.st, t); rec.st.display = r.value; rec.st.target = r.value; }
    }

    function destroyAll() {
      bound.slice().forEach(function (r) { unbind(r.el); });
      if (land && land.parentNode) land.parentNode.removeChild(land);
      land = null;
    }

    return { bind: bind, unbind: unbind, set: set, refresh: refresh, destroyAll: destroyAll, _list: bound };
  })();

  /* ==========================================================================
     5.  bars (project / stat bars that never jump)
     ========================================================================== */

  var Bars = (function () {
    var tracked = [];

    function find(el2) {
      for (var i = 0; i < tracked.length; i++) if (tracked[i].el === el2) return tracked[i];
      return null;
    }

    function paint(rec, v) {
      var pct = clamp(v / rec.max, 0, 1);
      rec.fill.style.transform = 'scaleX(' + px(pct) + ')';
      rec.root.setAttribute('data-value', Math.round(pct * 100));
      rec.root.setAttribute('aria-valuenow', Math.round(v));
      rec.cap.style.opacity = pct > 0.02 ? '1' : '0';
    }

    function run(rec, to) {
      if (rec.raf) { Loop.remove(rec.raf); rec.raf = null; }
      var from = rec.value;
      var dur = state.reduced ? 120 : clamp(280 + Math.abs(to - from) * 4, 260, 780);
      var t0 = now();
      rec.value = to;
      if (rec.ghost && Math.abs(to - from) > 0.5) {
        rec.ghost.style.transform = 'scaleX(' + px(clamp(from / rec.max, 0, 1)) + ')';
        rec.ghost.style.opacity = '.55';
        clearTimeout(rec.ghostT);
        rec.ghostT = setTimeout(function () { rec.ghost.style.opacity = '0'; }, 700);
      }
      rec.raf = Loop.add(function () {
        var t = clamp((now() - t0) / dur, 0, 1);
        var e = 1 - Math.pow(1 - t, 3);
        paint(rec, from + (to - from) * e);
        if (t >= 1) { Loop.remove(rec.raf); rec.raf = null; paint(rec, to); }
      });
    }

    function adoptBar(host, fill, opt) {
      host.classList.add('wf-bar-host');
      fill.classList.add('wf-fill');
      var ghost = el('span', 'wf-bar-ghost');
      if (fill.parentNode === host) host.insertBefore(ghost, fill);
      else host.appendChild(ghost);
      var rec = { el: host, root: host, fill: fill, ghost: ghost, cap: null, max: opt.max || 100, value: 0, mode: 'adopt', raf: null };
      tracked.push(rec);
      var pctOf = function () {
        var fw = fill.getBoundingClientRect().width, hw = host.getBoundingClientRect().width;
        return hw ? clamp(fw / hw, 0, 1) : 0;
      };
      rec.value = pctOf() * rec.max;
      var last = pctOf();
      var t = null;
      var watch = function () {
        var now2 = pctOf();
        if (Math.abs(now2 - last) < 0.004) return;
        ghost.style.transform = 'scaleX(' + px(last) + ')';
        ghost.style.opacity = '.5';
        clearTimeout(t);
        t = setTimeout(function () { ghost.style.opacity = '0'; }, 800);
        last = now2;
        rec.value = now2 * rec.max;
      };
      if (W.MutationObserver) {
        rec.mo = new MutationObserver(watch);
        rec.mo.observe(fill, { attributes: true, attributeFilter: ['style', 'class'] });
      }
      if (W.ResizeObserver) { rec.ro = new ResizeObserver(watch); rec.ro.observe(fill); }
      if (opt.value != null) set(host, opt.value);
      return rec;
    }

    function track(el2, opt) {
      if (!el2) return null;
      var rec = find(el2);
      if (rec) { set(el2, opt && opt.value != null ? opt.value : rec.value); return rec; }
      opt = opt || {};
      var fillEl = opt.fill
        ? (typeof opt.fill === 'string' ? el2.querySelector(opt.fill) : opt.fill)
        : el2.querySelector('[data-k], [data-value], [data-bar-fill]');
      if (fillEl && fillEl !== el2) return adoptBar(el2, fillEl, opt);
      el2.classList.add('wf-bar');
      el2.textContent = '';
      var root = el2;
      var ghost = el('span', 'wf-bar-ghost');
      var fill = el('span', 'wf-bar-fill');
      var shine = el('i', 'wf-bar-shine');
      var cap = el('b', 'wf-bar-cap');
      fill.appendChild(shine);
      fill.appendChild(cap);
      root.appendChild(ghost);
      root.appendChild(fill);
      root.appendChild(el('span', 'wf-bar-ticks'));
      if (opt.active) root.classList.add('is-active');
      rec = {
        el: el2, root: root, fill: fill, ghost: opt.ghost === false ? null : ghost,
        cap: cap, max: opt.max || 100, value: 0, raf: null
      };
      tracked.push(rec);
      var v = opt.value != null ? opt.value : (readNumber(el2.getAttribute('data-value') || '') || { value: 0 }).value;
      rec.value = 0;
      paint(rec, 0);
      run(rec, v);
      return rec;
    }

    function set(el2, v, opt) {
      var rec = find(el2);
      if (!rec) { track(el2, { value: v }); return; }
      if (rec.mode === 'adopt') {
        var pct = clamp(v / rec.max, 0, 1);
        if (rec.ghost) { rec.ghost.style.transform = 'scaleX(' + px(rec.value / rec.max) + ')'; rec.ghost.style.opacity = '.5'; setTimeout(function () { rec.ghost.style.opacity = '0'; }, 800); }
        rec.fill.style.width = px(pct * 100) + '%';
        rec.value = v;
        rec.root.setAttribute('data-value', Math.round(pct * 100));
        return;
      }
      if ((opt && opt.animate === false) || state.reduced) {
        rec.value = v; paint(rec, v); return;
      }
      run(rec, v);
    }

    function active(el2, on) {
      var rec = find(el2);
      if (rec) rec.root.classList.toggle('is-active', !!on);
    }

    function untrack(el2) {
      var rec = find(el2);
      if (!rec) return;
      if (rec.raf) Loop.remove(rec.raf);
      if (rec.mo) rec.mo.disconnect();
      if (rec.ro) rec.ro.disconnect();
      rec.el.classList.remove('wf-bar', 'wf-bar-host');
      if (rec.mode === 'adopt' && rec.fill) rec.fill.classList.remove('wf-fill');
      tracked.splice(tracked.indexOf(rec), 1);
    }

    function destroyAll() {
      tracked.forEach(function (r) {
        if (r.raf) Loop.remove(r.raf);
        if (r.mo) r.mo.disconnect();
        if (r.ro) r.ro.disconnect();
        r.el.classList.remove('wf-bar', 'wf-bar-host');
        if (r.mode === 'adopt' && r.fill) r.fill.classList.remove('wf-fill');
      });
      tracked.length = 0;
    }

    return { track: track, set: set, active: active, untrack: untrack, destroyAll: destroyAll, _list: tracked };
  })();

  /* ==========================================================================
     6.  small touches
     ========================================================================== */

  var Fx = (function () {
    var shaking = null;

    function shake(opt) {
      opt = opt || {};
      var target = opt.el || D.getElementById('app') || D.body;
      if (!target) return;
      if (opt.haptic !== false && W.navigator && navigator.vibrate) {
        try { navigator.vibrate(opt.vibe || [12, 34, 16]); } catch (e) {}
      }
      if (opt.vignette) flash('rgba(176,84,66,.20)', 420);
      if (state.reduced) return;
      var amp = opt.strength != null ? opt.strength : 5;
      var dur = opt.dur || 380;
      if (shaking) { shaking.kill(); }
      var prevTransform = target.style.transform;
      var prevWill = target.style.willChange;
      target.style.willChange = 'transform';
      var t0 = now();
      var kill = function () {
        target.style.transform = prevTransform;
        target.style.willChange = prevWill;
        Loop.remove(step);
        if (shaking && shaking.kill === kill) shaking = null;
      };
      var step = Loop.add(function () {
        var t = (now() - t0) / dur;
        if (t >= 1) { kill(); return; }
        var k = Math.pow(1 - t, 2.1);
        var x = Math.sin(t * 21.3) * amp * k;
        var y = Math.sin(t * 15.7 + 1.2) * amp * 0.5 * k;
        var r = Math.sin(t * 18.1 + 0.4) * 0.22 * k;
        target.style.transform = 'translate3d(' + px(x) + 'px,' + px(y) + 'px,0) rotate(' + px(r) + 'deg)';
      });
      shaking = { kill: kill };
      return kill;
    }

    function flash(color, ms) {
      var layer = el('div', 'wf-flash');
      layer.style.background = color || 'rgba(198,161,91,.14)';
      layer.style.setProperty('--wf-flash-ms', (ms || 380) + 'ms');
      D.body.appendChild(layer);
      setTimeout(function () { if (layer.parentNode) layer.parentNode.removeChild(layer); }, (ms || 380) + 120);
    }

    function danger(el2, on) {
      if (!el2) return;
      el2.classList.toggle('wf-danger', on !== false);
    }

    function pulse(el2) {
      if (!el2 || state.reduced) return;
      el2.classList.remove('wf-pulse');
      void el2.offsetWidth;
      el2.classList.add('wf-pulse');
      setTimeout(function () { el2.classList.remove('wf-pulse'); }, 900);
    }

    function stamp(el2) {
      if (!el2 || state.reduced) return;
      el2.classList.remove('wf-stamp');
      void el2.offsetWidth;
      el2.classList.add('wf-stamp');
      setTimeout(function () { el2.classList.remove('wf-stamp'); }, 800);
    }

    return { shake: shake, flash: flash, danger: danger, pulse: pulse, stamp: stamp };
  })();

  /* ==========================================================================
     7.  scene transitions
     ========================================================================== */

  var Scenes = (function () {
    var host = null, current = null, gate = null, skipped = false, plays = 0;

    function stage() {
      if (host && host.parentNode) return host;
      host = el('div', 'wf-stage');
      host.setAttribute('aria-hidden', 'true');
      D.body.appendChild(host);
      return host;
    }

    function makeGate() {
      var pending = [];
      return {
        wait: function (ms) {
          return new Promise(function (res) {
            var done = false;
            var fin = function () { if (!done) { done = true; res(); } };
            var t = setTimeout(fin, ms);
            pending.push(function () { clearTimeout(t); fin(); });
          });
        },
        flush: function () { pending.splice(0).forEach(function (f) { f(); }); }
      };
    }

    function dust(n) {
      var wrap = el('div', 'wf-dust');
      for (var i = 0; i < n; i++) {
        var p = el('i');
        p.style.setProperty('--wf-x', (Math.random() * 100).toFixed(2) + '%');
        p.style.setProperty('--wf-pd', (Math.random() * 2.4).toFixed(2) + 's');
        p.style.setProperty('--wf-ps', (0.6 + Math.random() * 1.8).toFixed(2));
        p.style.setProperty('--wf-po', (0.12 + Math.random() * 0.34).toFixed(2));
        wrap.appendChild(p);
      }
      return wrap;
    }

    function rays(count, cls) {
      var g = sv('g', { 'class': 'wf-rays-g' });
      for (var i = 0; i < count; i++) {
        var a = (i * (360 / count)) * Math.PI / 180;
        g.appendChild(sv('line', {
          x1: px(100 + Math.cos(a) * 24), y1: px(100 + Math.sin(a) * 24),
          x2: px(100 + Math.cos(a) * (i % 2 ? 74 : 96)), y2: px(100 + Math.sin(a) * (i % 2 ? 74 : 96))
        }));
      }
      var s = sv('svg', { 'class': 'wf-rays ' + (cls || ''), viewBox: '0 0 200 200', preserveAspectRatio: 'xMidYMid slice' });
      s.appendChild(g);
      return s;
    }

    function laurel(flip) {
      var s = sv('svg', { 'class': 'wf-laurel' + (flip ? ' is-flip' : ''), viewBox: '0 0 100 160' });
      var p = sv('path', {
        d: 'M78 6 C 34 34, 24 86, 52 150',
        fill: 'none', 'stroke-width': '1.4', 'stroke-linecap': 'round'
      });
      p.setAttribute('class', 'wf-laurel-stem');
      s.appendChild(p);
      for (var i = 0; i < 9; i++) {
        var t = 0.12 + i * 0.088;
        var x = (1 - t) * (1 - t) * 78 + 2 * (1 - t) * t * 34 + t * t * 52;
        var y = (1 - t) * (1 - t) * 6 + 2 * (1 - t) * t * 86 + t * t * 150;
        var leaf = sv('ellipse', {
          cx: px(x - 5), cy: px(y), rx: '7.5', ry: '3.1',
          transform: 'rotate(' + px(-38 - i * 3.4) + ' ' + px(x) + ' ' + px(y) + ')',
          'class': 'wf-laurel-leaf'
        });
        leaf.style.animationDelay = (140 + i * 46) + 'ms';
        s.appendChild(leaf);
      }
      return s;
    }

    var BUILDERS = {

      /* ---------- taking power ------------------------------------------- */
      power: function (o) {
        var root = el('div', 'wf-scene wf-scene--power');
        root.appendChild(el('div', 'wf-veil'));
        root.appendChild(rays(28));
        var body = el('div', 'wf-scene-body');
        body.appendChild(el('div', 'wf-rule'));
        body.appendChild(el('div', 'wf-kicker', { text: o.kicker || 'الجمهورية' }));
        body.appendChild(el('h2', 'wf-title', { text: o.country || '' }));
        body.appendChild(el('div', 'wf-sub', { text: o.sub || 'تولّيت الحكم' }));
        root.appendChild(body);
        var seal = el('div', 'wf-seal');
        seal.appendChild(el('span', 'wf-seal-t', { text: o.code || '' }));
        root.appendChild(seal);
        if (state.level > 0) root.appendChild(dust(state.level > 1 ? 16 : 9));
        return { el: root, inMs: 660, holdMs: 540, outMs: 580 };
      },

      /* ---------- term end ------------------------------------------------ */
      term: function (o) {
        var root = el('div', 'wf-scene wf-scene--term');
        root.appendChild(el('div', 'wf-veil is-cold'));
        var bands = el('div', 'wf-bands');
        for (var i = 0; i < 7; i++) {
          var b = el('i');
          b.style.animationDelay = (i * 52) + 'ms';
          bands.appendChild(b);
        }
        root.appendChild(bands);
        if (o.term) root.appendChild(el('div', 'wf-term-num', { text: String(o.term) }));
        if (state.level > 0) root.appendChild(dust(state.level > 1 ? 12 : 7));
        var body = el('div', 'wf-scene-body');
        body.appendChild(el('div', 'wf-kicker', { text: o.kicker || 'نهاية الفترة' }));
        body.appendChild(el('h2', 'wf-title', { text: o.title || 'انتهت الفترة' }));
        body.appendChild(el('div', 'wf-sub', { text: o.sub || '' }));
        body.appendChild(el('div', 'wf-drain'));
        root.appendChild(body);
        root.appendChild(el('div', 'wf-slit'));
        return { el: root, inMs: 720, holdMs: 420, outMs: 760 };
      },

      /* ---------- election ------------------------------------------------ */
      election: function (o) {
        var pct = clamp(o.pct != null ? o.pct : 58, 0, 100);
        var total = o.total || 40;
        var seats = clamp(o.seats != null ? o.seats : Math.round(total * pct / 100), 0, total);
        var root = el('div', 'wf-scene wf-scene--election' + (o.won ? ' is-win' : ' is-loss'));
        root.appendChild(el('div', 'wf-veil is-ink'));
        var panel = el('div', 'wf-panel');
        panel.appendChild(el('div', 'wf-kicker', { text: o.kicker || 'الانتخابات' }));

        var row = el('div', 'wf-count');
        var num = el('b', 'wf-count-n', { text: '0' });
        row.appendChild(num);
        row.appendChild(el('small', 'wf-count-u', { text: '%' }));
        panel.appendChild(row);
        panel.appendChild(el('div', 'wf-count-lbl', { text: o.label || 'نسبة الأصوات' }));

        var bar = el('div', 'wf-el-bar');
        bar.appendChild(el('i'));
        panel.appendChild(bar);

        var seatRow = el('div', 'wf-seats');
        for (var i = 0; i < total; i++) {
          var s = el('i');
          s.style.animationDelay = (260 + i * 22) + 'ms';
          if (i < seats) s.className = 'on';
          seatRow.appendChild(s);
        }
        panel.appendChild(seatRow);
        panel.appendChild(el('div', 'wf-seats-lbl', { text: 'مقعد ' + seats + ' من ' + total }));

        var res = el('div', 'wf-res', { text: o.won ? 'فوز' : 'خسارة' });
        panel.appendChild(res);
        root.appendChild(panel);
        root.appendChild(el('div', 'wf-shut is-top'));
        root.appendChild(el('div', 'wf-shut is-bot'));

        var killCount = null;
        return {
          el: root, inMs: 620, holdMs: 1080, outMs: 660,
          onIn: function () {
            var t0 = now(), dur = state.reduced ? 1 : 900;
            var fill = bar.firstChild;
            killCount = Loop.add(function () {
              var t = clamp((now() - t0) / dur, 0, 1);
              var e = 1 - Math.pow(1 - t, 3);
              var v = pct * e;
              num.textContent = String(Math.round(v));
              fill.style.transform = 'scaleX(' + px(v / 100) + ')';
              if (t >= 1) { Loop.remove(killCount); killCount = null; }
            });
          },
          onOut: function () { if (killCount) { Loop.remove(killCount); killCount = null; } },
          kill: function () { if (killCount) { Loop.remove(killCount); killCount = null; } }
        };
      },

      /* ---------- a minister is dismissed -------------------------------- */
      dismiss: function (o) {
        var root = el('div', 'wf-scene wf-scene--dismiss');
        root.appendChild(el('div', 'wf-veil is-ink'));
        var card = el('div', 'wf-dm-card');
        card.appendChild(el('div', 'wf-kicker', { text: o.kicker || 'قرار رئاسي' }));
        var wrap = el('div', 'wf-dm-wrap');
        wrap.appendChild(el('span', 'wf-dm-name', { text: o.name || '' }));
        var strike = sv('svg', { 'class': 'wf-dm-strike', viewBox: '0 0 100 10', preserveAspectRatio: 'none' });
        strike.appendChild(sv('line', { x1: '2', y1: '5.6', x2: '98', y2: '4.4', 'class': 'wf-dm-line' }));
        wrap.appendChild(strike);
        card.appendChild(wrap);
        if (o.role) card.appendChild(el('div', 'wf-dm-role', { text: o.role }));
        if (o.reason) card.appendChild(el('div', 'wf-dm-reason', { text: o.reason }));
        card.appendChild(el('div', 'wf-res wf-dm-stamp', { text: o.stamp || 'إقالة' }));
        root.appendChild(card);
        if (state.level > 0) root.appendChild(dust(state.level > 1 ? 10 : 6));
        return { el: root, inMs: 640, holdMs: 760, outMs: 560 };
      },

      /* ---------- a parliament vote -------------------------------------- */
      vote: function (o) {
        var total = o.total || 40;
        var ayes = clamp(o.ayes != null ? o.ayes : Math.round(total * 0.62), 0, total);
        var nays = clamp(o.nays != null ? o.nays : total - ayes, 0, total);
        var passed = o.passed != null ? !!o.passed : ayes > total / 2;
        var root = el('div', 'wf-scene wf-scene--vote');
        root.appendChild(el('div', 'wf-veil is-ink'));
        var card = el('div', 'wf-dm-card');
        card.appendChild(el('div', 'wf-kicker', { text: o.kicker || 'تصويت البرلمان' }));
        if (o.title) card.appendChild(el('h2', 'wf-vt-title', { text: o.title }));
        var tally = el('div', 'wf-vt-tally');
        var yes = el('b', null, { text: '0' });
        var no = el('i', null, { text: '0' });
        tally.appendChild(yes);
        tally.appendChild(el('span', 'wf-vt-slash', { text: '/' }));
        tally.appendChild(no);
        card.appendChild(tally);
        var grid = el('div', 'wf-vt-grid');
        for (var i = 0; i < total; i++) {
          var cell = el('i', i < ayes ? 'ay' : (i < ayes + nays ? 'no' : ''));
          cell.style.animationDelay = (140 + i * 20) + 'ms';
          grid.appendChild(cell);
        }
        card.appendChild(grid);
        card.appendChild(el('div', 'wf-vt-lbl', { text: (o.ayesLabel || 'مع') + ' · ' + (o.naysLabel || 'ضد') }));
        card.appendChild(el('div', 'wf-res wf-vt-verdict', { text: passed ? (o.passText || 'أُقرّ') : (o.failText || 'رُفض') }));
        if (!passed) card.classList.add('is-fail');
        root.appendChild(card);

        var raf = null;
        return {
          el: root, inMs: 620, holdMs: 900, outMs: 620,
          onIn: function () {
            var t0 = now(), dur = state.reduced ? 1 : 140 + total * 20 + 240;
            raf = Loop.add(function () {
              var t = clamp((now() - t0) / dur, 0, 1);
              var e = 1 - Math.pow(1 - t, 2.2);
              yes.textContent = String(Math.round(ayes * e));
              no.textContent = String(Math.round(nays * e));
              if (t >= 1) { Loop.remove(raf); raf = null; }
            });
          },
          onOut: function () { if (raf) { Loop.remove(raf); raf = null; } },
          kill: function () { if (raf) { Loop.remove(raf); raf = null; } }
        };
      },

      /* ---------- the president resigns ---------------------------------- */
      resign: function (o) {
        var root = el('div', 'wf-scene wf-scene--resign');
        root.appendChild(el('div', 'wf-veil is-ink'));
        var card = el('div', 'wf-dm-card wf-rs-card');
        card.appendChild(el('div', 'wf-kicker', { text: o.kicker || 'خطاب استقالة' }));
        card.appendChild(el('h2', 'wf-rs-name', { text: o.name || '' }));
        if (o.role) card.appendChild(el('div', 'wf-dm-role', { text: o.role }));
        var sign = sv('svg', { 'class': 'wf-rs-sign', viewBox: '0 0 200 54', preserveAspectRatio: 'none' });
        sign.appendChild(sv('path', {
          'class': 'wf-rs-ink', fill: 'none',
          d: 'M194 18 C 180 30, 168 12, 158 24 C 140 46, 134 22, 122 32 C 108 44, 104 20, 92 30 C 80 40, 70 4, 62 26 S 54 52, 40 34 C 34 8, 22 8, 6 40'
        }));
        card.appendChild(sign);
        card.appendChild(el('div', 'wf-rs-rule'));
        if (o.reason) card.appendChild(el('div', 'wf-dm-reason', { text: o.reason }));
        card.appendChild(el('div', 'wf-res wf-rs-stamp', { text: o.stamp || 'استقالة' }));
        root.appendChild(card);
        return { el: root, inMs: 640, holdMs: 1200, outMs: 620 };
      },

      /* ---------- parliament dissolved ------------------------------------ */
      dissolve: function (o) {
        var total = o.total || 40;
        var root = el('div', 'wf-scene wf-scene--dissolve');
        root.appendChild(el('div', 'wf-veil is-ink'));
        var card = el('div', 'wf-dm-card wf-ds-card');
        card.appendChild(el('div', 'wf-kicker', { text: o.kicker || 'قرار جمهوري' }));
        card.appendChild(el('h2', 'wf-vt-title', { text: o.title || 'حل مجلس النواب' }));
        var grid = el('div', 'wf-vt-grid wf-ds-grid');
        for (var i = 0; i < total; i++) {
          var c = el('i', 'ay');
          var d = Math.abs(i - (total - 1) / 2);
          c.style.animationDelay = (140 + d * 30) + 'ms';
          grid.appendChild(c);
        }
        card.appendChild(grid);
        var tear = sv('svg', { 'class': 'wf-ds-tear', viewBox: '0 0 100 10', preserveAspectRatio: 'none' });
        tear.appendChild(sv('path', {
          'class': 'wf-ds-tearline', fill: 'none',
          d: 'M0 5 L8 3.6 L16 6 L24 4 L32 6.2 L40 4.4 L48 6 L56 4.2 L64 6.2 L72 4.2 L80 6 L88 4 L96 5.8 L100 5'
        }));
        card.appendChild(tear);
        card.appendChild(el('div', 'wf-ds-lbl', { text: total + ' مقعدًا · المجلس مُنحلّ' }));
        card.appendChild(el('div', 'wf-res wf-ds-stamp', { text: o.stamp || 'حل المجلس' }));
        root.appendChild(card);
        return { el: root, inMs: 620, holdMs: 1200, outMs: 620 };
      },

      /* ---------- state of emergency -------------------------------------- */
      emergency: function (o) {
        var root = el('div', 'wf-scene wf-scene--emergency');
        root.appendChild(el('div', 'wf-veil is-ink'));
        root.appendChild(el('div', 'wf-em-band'));
        root.appendChild(el('div', 'wf-em-rings'));
        var card = el('div', 'wf-dm-card wf-em-card');
        card.appendChild(el('div', 'wf-kicker wf-em-kicker', { text: o.kicker || 'قرار جمهوري' }));
        card.appendChild(el('h2', 'wf-em-title', { text: o.title || 'حالة طوارئ' }));
        if (o.sub) card.appendChild(el('div', 'wf-em-sub', { text: o.sub }));
        if (o.days != null) {
          var d = el('div', 'wf-em-days');
          d.appendChild(el('b', null, { text: String(o.days) }));
          d.appendChild(el('small', null, { text: 'يومًا' }));
          card.appendChild(d);
        }
        card.appendChild(el('div', 'wf-res wf-em-stamp', { text: o.stamp || 'طوارئ' }));
        root.appendChild(card);
        return { el: root, inMs: 620, holdMs: 1400, outMs: 600 };
      },

      /* ---------- game end ------------------------------------------------ */
      game: function (o) {
        var win = o.win !== false;
        var root = el('div', 'wf-scene wf-scene--game' + (win ? ' is-win' : ' is-loss'));
        root.appendChild(el('div', 'wf-veil'));
        if (win) {
          root.appendChild(rays(36, 'is-slow'));
          var crest = el('div', 'wf-crest');
          crest.appendChild(laurel(false));
          crest.appendChild(laurel(true));
          crest.appendChild(el('div', 'wf-crest-dot'));
          root.appendChild(crest);
        } else {
          var cracks = sv('svg', { 'class': 'wf-cracks', viewBox: '0 0 100 100', preserveAspectRatio: 'none' });
          for (var i = 0; i < 9; i++) {
            var x = 8 + i * 11, pts = 'M' + x + ' 0';
            for (var k = 1; k <= 5; k++) pts += ' L' + px(x + (Math.sin(i * 2.1 + k * 1.7) * 9)) + ' ' + (k * 20);
            var p = sv('path', { d: pts, fill: 'none', 'stroke-width': '.35' });
            p.style.animationDelay = (60 + i * 40) + 'ms';
            cracks.appendChild(p);
          }
          root.appendChild(cracks);
        }
        var body = el('div', 'wf-scene-body');
        body.appendChild(el('div', 'wf-kicker', { text: o.kicker || (win ? 'انتهت اللعبة' : 'انتهت اللعبة') }));
        body.appendChild(el('h2', 'wf-title', { text: o.title || (win ? 'فوز' : 'خسارة') }));
        if (o.sub) body.appendChild(el('div', 'wf-sub', { text: o.sub }));
        if (o.score != null) {
          var sc = el('div', 'wf-score');
          sc.appendChild(el('small', null, { text: 'التقييم' }));
          sc.appendChild(el('b', null, { text: String(o.score) }));
          body.appendChild(sc);
        }
        root.appendChild(body);
        if (win && state.level > 0) root.appendChild(dust(state.level > 1 ? 22 : 12));
        return { el: root, inMs: 900, holdMs: 900, outMs: 900 };
      }
    };

    function calm(kind, data, work) {
      var root = el('div', 'wf-scene wf-scene--calm');
      var body = el('div', 'wf-scene-body');
      var b = BUILDERS[kind] ? BUILDERS[kind](data || {}) : null;
      if (b) {
        var t = b.el.querySelector('.wf-title');
        var k = b.el.querySelector('.wf-kicker');
        if (k) body.appendChild(el('div', 'wf-kicker', { text: k.textContent }));
        if (t) body.appendChild(el('h2', 'wf-title', { text: t.textContent }));
      }
      root.appendChild(body);
      stage().appendChild(root);
      return nextFrame().then(function () {
        root.classList.add('is-in');
        return new Promise(function (r) { setTimeout(r, 200); });
      }).then(function () {
        if (work) return work();
      }).then(function () {
        root.classList.add('is-out');
        return new Promise(function (r) { setTimeout(r, 220); });
      }).then(function () { if (root.parentNode) root.parentNode.removeChild(root); });
    }

    function play(kind, data, work) {
      if (typeof data === 'function') { work = data; data = {}; }
      data = data || {};
      if (!BUILDERS[kind]) return Promise.reject(new Error('worldfx: unknown scene "' + kind + '"'));
      plays++;
      if (state.reduced) return calm(kind, data, work);
      if (current) current.cancel();
      skipped = false;
      gate = makeGate();
      var b = BUILDERS[kind](data);
      var root = b.el;
      var st = stage();
      st.appendChild(root);
      current = {
        root: root, cancel: function () {
          if (root.parentNode) root.parentNode.removeChild(root);
          if (b.kill) b.kill();
        }
      };

      return nextFrame().then(function () {
        root.classList.add('is-in');
        if (b.onIn) b.onIn();
        return gate.wait(b.inMs);
      }).then(function () {
        if (skipped) return null;
        return work ? work() : null;
      }).then(function () {
        return gate.wait(skipped ? 0 : b.holdMs);
      }).then(function () {
        root.classList.add('is-out');
        if (b.onOut) b.onOut();
        return gate.wait(skipped ? 140 : b.outMs);
      }).then(function () {
        if (b.kill) b.kill();
        if (root.parentNode) root.parentNode.removeChild(root);
        current = null;
        if (!host.children.length) { host.parentNode && host.parentNode.removeChild(host); host = null; }
      });
    }

    function skip() {
      if (!current) return;
      skipped = true;
      if (gate) gate.flush();
    }

    function destroy() {
      if (current) current.cancel();
      current = null;
      if (host && host.parentNode) host.parentNode.removeChild(host);
      host = null;
    }

    return { play: play, skip: skip, destroy: destroy, busy: function () { return !!current; }, plays: function () { return plays; } };
  })();

  /* ==========================================================================
     8.  the living map
     ========================================================================== */

  var MapView = (function () {
    var instance = null;

    /* ---- path geometry (M L H V C S Q T A Z, absolute + relative) ------- */

    var NUMTOK = /[-+]?(?:\d*\.\d+|\d+\.?)(?:[eE][-+]?\d+)?/g;

    function parseRings(d) {
      var segs = String(d || '').match(/[a-zA-Z][^a-zA-Z]*/g);
      if (!segs) return [];
      var rings = [], ring = null;
      var x = 0, y = 0, sx = 0, sy = 0;
      for (var s = 0; s < segs.length; s++) {
        var seg = segs[s];
        var cmd = seg.charAt(0);
        var rel = cmd === cmd.toLowerCase();
        var nums = seg.slice(1).match(NUMTOK);
        if (!nums) nums = [];
        var c = cmd.toUpperCase();
        var i = 0;
        if (c === 'M') {
          ring = [];
          rings.push(ring);
          x = rel ? x + +nums[0] : +nums[0];
          y = rel ? y + +nums[1] : +nums[1];
          sx = x; sy = y;
          ring.push([x, y]);
          i = 2;
          c = 'L';
        }
        while (i < nums.length) {
          if (!ring) { ring = []; rings.push(ring); }
          if (c === 'H') { x = rel ? x + +nums[i] : +nums[i]; i += 1; }
          else if (c === 'V') { y = rel ? y + +nums[i] : +nums[i]; i += 1; }
          else if (c === 'C') { var ex = +nums[i + 4], ey = +nums[i + 5]; x = rel ? x + ex : ex; y = rel ? y + ey : ey; i += 6; }
          else if (c === 'S' || c === 'Q') { var sx2 = +nums[i + 2], sy2 = +nums[i + 3]; x = rel ? x + sx2 : sx2; y = rel ? y + sy2 : sy2; i += 4; }
          else if (c === 'T') { var tx2 = +nums[i], ty2 = +nums[i + 1]; x = rel ? x + tx2 : tx2; y = rel ? y + ty2 : ty2; i += 2; }
          else if (c === 'A') { var ax = +nums[i + 5], ay = +nums[i + 6]; x = rel ? x + ax : ax; y = rel ? y + ay : ay; i += 7; }
          else { var lx = +nums[i], ly = +nums[i + 1]; x = rel ? x + lx : lx; y = rel ? y + ly : ly; i += 2; }
          if (!isFinite(x) || !isFinite(y)) break;
          ring.push([x, y]);
        }
        if (c === 'Z' || cmd === 'Z' || cmd === 'z') { x = sx; y = sy; }
      }
      return rings.filter(function (r) { return r.length > 1; });
    }

    function bboxOf(rings) {
      var b = { x0: Infinity, y0: Infinity, x1: -Infinity, y1: -Infinity };
      for (var i = 0; i < rings.length; i++) for (var j = 0; j < rings[i].length; j++) {
        var p = rings[i][j];
        if (p[0] < b.x0) b.x0 = p[0];
        if (p[0] > b.x1) b.x1 = p[0];
        if (p[1] < b.y0) b.y0 = p[1];
        if (p[1] > b.y1) b.y1 = p[1];
      }
      if (!isFinite(b.x0)) return { x0: 0, y0: 0, x1: 0, y1: 0, w: 0, h: 0, cx: 0, cy: 0 };
      b.w = b.x1 - b.x0; b.h = b.y1 - b.y0; b.cx = (b.x0 + b.x1) / 2; b.cy = (b.y0 + b.y1) / 2;
      return b;
    }

    function centroidOf(rings) {
      var best = null, bestArea = 0;
      for (var r = 0; r < rings.length; r++) {
        var ring = rings[r], a = 0, cx = 0, cy = 0;
        for (var i = 0, j = ring.length - 1; i < ring.length; j = i++) {
          var f = ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
          a += f; cx += (ring[j][0] + ring[i][0]) * f; cy += (ring[j][1] + ring[i][1]) * f;
        }
        a *= 0.5;
        if (Math.abs(a) > Math.abs(bestArea)) { bestArea = a; best = [cx / (6 * a), cy / (6 * a)]; }
      }
      if (!best || !isFinite(best[0])) { var b = bboxOf(rings); return [b.cx, b.cy]; }
      return best;
    }

    function decimate(rings, max) {
      var all = [];
      for (var r = 0; r < rings.length; r++) for (var i = 0; i < rings[r].length; i++) all.push(rings[r][i]);
      var stride = Math.max(1, Math.ceil(all.length / max));
      var out = [];
      for (var k = 0; k < all.length; k += stride) out.push(all[k]);
      return out;
    }

    function gap(a, b) {
      var best = Infinity;
      for (var i = 0; i < a.length; i++) {
        var ax = a[i][0], ay = a[i][1];
        for (var j = 0; j < b.length; j++) {
          var dx = ax - b[j][0], dy = ay - b[j][1];
          var d = dx * dx + dy * dy;
          if (d < best) best = d;
        }
      }
      return Math.sqrt(best);
    }

    /* ---- relationship colour ------------------------------------------- */

    var C_BAD = '#C0796A', C_MID = '#5E6B7B', C_GOOD = '#58A57E';

    function relColor(v) {
      var t = clamp((v + 100) / 200, 0, 1);
      return t < 0.5 ? mix(C_BAD, C_MID, t * 2) : mix(C_MID, C_GOOD, (t - 0.5) * 2);
    }

    /* ---- the view ------------------------------------------------------ */

    function View(opt) {
      this.opt = opt;
      this.nations = [];
      this.byCode = {};
      this.relations = opt.relations || {};
      this.nbSet = null;
      this.player = opt.player || null;
      this.cam = { s: 1, x: 0, y: 0, vs: 0, vx: 0, vy: 0, ts: 1, tx: 0, ty: 0, moving: false };
      this.box = null;
      this.eff = null;
      this.raf = null;
      this.dust = null;
    }

    View.prototype.mount = function (host) {
      var self = this;
      this.host = host;
      host.classList.add('wf-map');
      host.textContent = '';

      var svg = sv('svg', { 'class': 'wf-map-svg', preserveAspectRatio: 'none', 'aria-hidden': 'true' });
      var defs = sv('defs');
      var gid = 'wf-gold';
      var gold = sv('linearGradient', { id: gid, x1: '0', y1: '0', x2: '0', y2: '1' });
      gold.appendChild(sv('stop', { offset: '0', 'stop-color': '#E3C88E' }));
      gold.appendChild(sv('stop', { offset: '1', 'stop-color': '#A8853F' }));
      defs.appendChild(gold);

      var sea = sv('radialGradient', { id: 'wf-sea', cx: '50%', cy: '42%', r: '72%' });
      sea.appendChild(sv('stop', { offset: '0', 'stop-color': '#0D1219' }));
      sea.appendChild(sv('stop', { offset: '1', 'stop-color': '#070A0E' }));
      defs.appendChild(sea);

      var night = sv('linearGradient', { id: 'wf-night-grad', gradientUnits: 'userSpaceOnUse', x1: '0', y1: '0', x2: '1', y2: '0' });
      night.appendChild(sv('stop', { offset: '0', 'stop-color': '#03060A', 'stop-opacity': '0' }));
      night.appendChild(sv('stop', { offset: '0.35', 'stop-color': '#03060A', 'stop-opacity': '0.16' }));
      night.appendChild(sv('stop', { offset: '0.62', 'stop-color': '#02050A', 'stop-opacity': '0.42' }));
      night.appendChild(sv('stop', { offset: '1', 'stop-color': '#02050A', 'stop-opacity': '0.5' }));
      defs.appendChild(night);
      this._nightGrad = night;

      var glow = sv('filter', { id: 'wf-glow', x: '-40%', y: '-40%', width: '180%', height: '180%' });
      var blur = sv('feGaussianBlur', { stdDeviation: '2.2', result: 'b' });
      var mg = sv('feMerge');
      mg.appendChild(sv('feMergeNode', { in: 'b' }));
      mg.appendChild(sv('feMergeNode', { in: 'SourceGraphic' }));
      glow.appendChild(blur); glow.appendChild(mg);
      defs.appendChild(glow);
      this._glow = glow;

      svg.appendChild(defs);

      var cam = sv('g', { 'class': 'wf-cam' });
      var grat = sv('g', { 'class': 'wf-grat' });
      var land = sv('g', { 'class': 'wf-land' });
      var nat = sv('g', { 'class': 'wf-nations' });
      var link = sv('g', { 'class': 'wf-links' });
      var pin = sv('g', { 'class': 'wf-pins' });
      cam.appendChild(grat); cam.appendChild(land); cam.appendChild(nat); cam.appendChild(link); cam.appendChild(pin);
      svg.appendChild(cam);
      this._night = sv('rect', { 'class': 'wf-night', fill: 'url(#' + night.getAttribute('id') + ')', x: 0, y: 0, width: 10, height: 10 });
      svg.appendChild(this._night);

      host.appendChild(svg);
      this.svg = svg; this.camG = cam; this.gratG = grat; this.landG = land; this.natG = nat; this.linkG = link; this.pinG = pin;
      this._goldId = gid;

      this.canvas = null;
      if (state.level > 0) {
        this.canvas = el('canvas', 'wf-map-canvas');
        host.appendChild(this.canvas);
      }
      this.tip = el('div', 'wf-tip');
      host.appendChild(this.tip);
      this.label = el('div', 'wf-label');
      if (this.opt.labels === false) this.label.style.display = 'none';
      host.appendChild(this.label);

      host.addEventListener('pointermove', function (e) { self.onMove(e); });
      host.addEventListener('pointerleave', function () { self.hover(null); });
      host.addEventListener('click', function (e) { self.onClick(e); });

      if (W.ResizeObserver) {
        this._ro = new ResizeObserver(function () { self.layout(); });
        this._ro.observe(host);
      } else {
        this._onResize = function () { self.layout(); };
        W.addEventListener('resize', this._onResize);
      }
      if (W.IntersectionObserver) {
        this._io = new IntersectionObserver(function (es) {
          self.visible = es[0].isIntersecting;
          if (self.visible) { self.wakeDust(); Loop.kick(); }
          else self.sleepDust();
        }, { threshold: 0.05 });
        this._io.observe(host);
      } else this.visible = true;

      this._nightTimer = setInterval(function () { self.drawNight(); }, 60000);
      return this;
    };

    View.prototype.build = function () {
      var self = this;
      var opt = this.opt;
      var box = opt.viewBox || this.dataBox;
      this.box = box;

      /* graticule ------------------------------------------------------- */
      this.gratG.textContent = '';
      var gx = sv('g');
      for (var i = 1; i < 12; i++) {
        var x = box.x + box.w * i / 12;
        gx.appendChild(sv('line', { x1: px(x), y1: box.y, x2: px(x), y2: box.y + box.h }));
      }
      for (var j = 1; j < 6; j++) {
        var y = box.y + box.h * j / 6;
        gx.appendChild(sv('line', { x1: box.x, y1: px(y), x2: box.x + box.w, y2: px(y) }));
      }
      this.gratG.appendChild(gx);

      /* land ------------------------------------------------------------ */
      this.landG.textContent = '';
      var land = opt.land || this.landD || [];
      for (var k = 0; k < land.length; k++) {
        this.landG.appendChild(sv('path', { d: land[k], 'fill-rule': 'evenodd' }));
      }

      /* nations --------------------------------------------------------- */
      this.natG.textContent = '';
      this.pinG.textContent = '';
      var t = clamp(Math.max(box.w, box.h) * (opt.tolerance || 0.014), 0, Infinity);
      for (var n = 0; n < this.nations.length; n++) {
        var it = this.nations[n];
        it.rings = parseRings(it.d);
        it.bbox = bboxOf(it.rings);
        it.cent = centroidOf(it.rings);
        it.pts = decimate(it.rings, 64);
        var p = sv('path', { d: it.d, 'class': 'wf-nation', 'vector-effect': 'non-scaling-stroke', 'fill-rule': 'evenodd' });
        p.setAttribute('data-code', it.code);
        if (it.name) p.setAttribute('data-name', it.name);
        it.el = p;
        this.natG.appendChild(p);
        this.byCode[it.code] = it;
      }

      /* adjacency ------------------------------------------------------- */
      if (!this.nbSet) {
        this.nbOf = {};
        for (var a = 0; a < this.nations.length; a++) {
          for (var b = a + 1; b < this.nations.length; b++) {
            var A = this.nations[a], B = this.nations[b];
            if (A.bbox.x0 - t > B.bbox.x1 || B.bbox.x0 - t > A.bbox.x1) continue;
            if (A.bbox.y0 - t > B.bbox.y1 || B.bbox.y0 - t > A.bbox.y1) continue;
            if (gap(A.pts, B.pts) <= t) {
              (this.nbOf[A.code] = this.nbOf[A.code] || []).push(B.code);
              (this.nbOf[B.code] = this.nbOf[B.code] || []).push(A.code);
            }
          }
        }
        if (opt.neighbours && opt.neighbours.length) this.nbList = opt.neighbours.slice();
        this.nbSet = {};
        var pl = this.nbFor(this.player);
        for (var q = 0; q < pl.length; q++) this.nbSet[pl[q]] = 1;
      }

      this.retint();
      this.layout();
      this.drawNight();
      if (this.player && this.opt.arrive !== false) {
        this.fit(true);
        var self = this;
        requestAnimationFrame(function () { self.focus(self.player, { animate: true }); });
      } else if (this.player) {
        this.focus(this.player, { animate: false });
      } else {
        this.fit(true);
      }
      return this;
    };

    View.prototype.layout = function () {
      var r = this.host.getBoundingClientRect();
      if (!r.width || !r.height) return;
      this.w = r.width; this.h = r.height;
      var box = this.box, A = r.width / r.height, w = box.w, h = box.h;
      if (w / h < A) w = h * A; else h = w / A;
      this.eff = { x: box.x + box.w / 2 - w / 2, y: box.y + box.h / 2 - h / 2, w: w, h: h };
      this.svg.setAttribute('viewBox', [px(this.eff.x), px(this.eff.y), px(this.eff.w), px(this.eff.h)].join(' '));
      this._night.setAttribute('x', box.x); this._night.setAttribute('y', box.y);
      this._night.setAttribute('width', box.w); this._night.setAttribute('height', box.h);
      if (this.canvas) {
        var dpr = clamp(W.devicePixelRatio || 1, 1, state.level > 1 ? 2 : 1.4);
        this.canvas.width = Math.round(r.width * dpr);
        this.canvas.height = Math.round(r.height * dpr);
        this.canvas.style.width = r.width + 'px';
        this.canvas.style.height = r.height + 'px';
        this._ctx = this.canvas.getContext('2d');
        this._ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
        if (!this.dust) this.seedDust();
      }
      if (this.player && !this.cam.moving) this.focus(this.player, { animate: false });
      this.applyCam();
    };

    /* camera ------------------------------------------------------------ */

    View.prototype.focus = function (code, o) {
      o = o || {};
      this._act = now();
      var it = this.byCode[code] || (this.player && this.byCode[this.player]);
      if (!it || !this.eff) return;
      var b = { x0: it.bbox.x0, y0: it.bbox.y0, x1: it.bbox.x1, y1: it.bbox.y1 };
      if (o.union !== false) {
        var list = this.nbFor(code);
        for (var i = 0; i < list.length; i++) {
          var o2 = this.byCode[list[i]];
          if (!o2 || list[i] === code) continue;
          if (o2.bbox.x0 < b.x0) b.x0 = o2.bbox.x0;
          if (o2.bbox.y0 < b.y0) b.y0 = o2.bbox.y0;
          if (o2.bbox.x1 > b.x1) b.x1 = o2.bbox.x1;
          if (o2.bbox.y1 > b.y1) b.y1 = o2.bbox.y1;
        }
      }
      var bias = o.bias != null ? o.bias : 0.18;
      if (bias > 0 && o.union !== false) {
        b.x0 = lerp(b.x0, it.bbox.x0, bias); b.y0 = lerp(b.y0, it.bbox.y0, bias);
        b.x1 = lerp(b.x1, it.bbox.x1, bias); b.y1 = lerp(b.y1, it.bbox.y1, bias);
      }
      b.w = b.x1 - b.x0; b.h = b.y1 - b.y0;
      b.cx = (b.x0 + b.x1) / 2; b.cy = (b.y0 + b.y1) / 2;
      var eff = this.eff;
      var pad = o.pad != null ? o.pad : 0.14;
      var bw = Math.max(b.w, eff.w * 0.02), bh = Math.max(b.h, eff.h * 0.02);
      var s = Math.min(eff.w / (bw * (1 + pad)), eff.h / (bh * (1 + pad)));
      s = clamp(s, 1, this.opt.maxScale || 26);
      var cx = eff.x + eff.w / 2, cy = eff.y + eff.h / 2 - eff.h * 0.02;
      this.cam.ts = s;
      this.cam.tx = cx - s * b.cx;
      this.cam.ty = cy - s * b.cy;
      if (o.animate === false) {
        this.cam.s = this.cam.ts; this.cam.x = this.cam.tx; this.cam.y = this.cam.ty;
        this.cam.vs = this.cam.vx = this.cam.vy = 0;
        this.applyCam();
      } else {
        this.cam.moving = true;
        this.startCam();
      }
    };

    View.prototype.fit = function (instant) {
      if (!this.eff) return;
      this.cam.ts = 1;
      this.cam.tx = this.eff.x + this.eff.w / 2 - this.box.x - this.box.w / 2;
      this.cam.ty = this.eff.y + this.eff.h / 2 - this.box.y - this.box.h / 2;
      if (instant) {
        this.cam.s = 1; this.cam.x = this.cam.tx; this.cam.y = this.cam.ty;
        this.cam.vs = this.cam.vx = this.cam.vy = 0;
        this.applyCam();
      }
    };

    View.prototype.startCam = function () {
      var self = this;
      if (this.raf) return;
      this.raf = Loop.add(function (dt) { self.stepCam(dt); });
    };

    View.prototype.stepCam = function (dt) {
      var c = this.cam;
      var K = 150, C = 21;
      var sec = Math.min(0.05, dt / 1000);
      var steps = Math.max(1, Math.ceil(sec / 0.01));
      var h = sec / steps;
      for (var i = 0; i < steps; i++) {
        var ls = Math.log(c.s), lT = Math.log(c.ts);
        c.vs += ((lT - ls) * K - c.vs * C) * h; ls += c.vs * h;
        c.vx += ((c.tx - c.x) * K - c.vx * C) * h; c.x += c.vx * h;
        c.vy += ((c.ty - c.y) * K - c.vy * C) * h; c.y += c.vy * h;
        c.s = Math.exp(ls);
      }
      var done = Math.abs(Math.log(c.ts / c.s)) < 0.0015 && Math.abs(c.vs) < 0.02 &&
                 Math.abs(c.tx - c.x) < Math.abs(c.tx) * 0.0015 + 0.05 &&
                 Math.abs(c.ty - c.y) < Math.abs(c.ty) * 0.0015 + 0.05;
      if (done) {
        c.s = c.ts; c.x = c.tx; c.y = c.ty; c.vs = c.vx = c.vy = 0;
        c.moving = false;
        Loop.remove(this.raf); this.raf = null;
      }
      this.applyCam();
    };

    View.prototype.applyCam = function () {
      var c = this.cam;
      if (this.linkG) {
        this.linkG.style.setProperty('--wf-dash', px(1.5 / c.s) + ' ' + px(4.5 / c.s));
        this.linkG.style.setProperty('--wf-dashoff', px(-6 / c.s));
      }
      this.camG.setAttribute('transform', 'translate(' + px(c.x) + ' ' + px(c.y) + ') scale(' + (Math.round(c.s * 1000) / 1000) + ')');
      var s2 = 1 + (c.s - 1) * 0.9;
      var eff = this.eff;
      if (eff) {
        var cx = eff.x + eff.w / 2, cy = eff.y + eff.h / 2;
        this.gratG.setAttribute('transform',
          'translate(' + px(cx - s2 * (cx - c.x) / c.s) + ' ' + px(cy - s2 * (cy - c.y) / c.s) + ') scale(' + (Math.round(s2 * 1000) / 1000) + ')');
      }
      this.placeLabel();
    };

    View.prototype.project = function (x, y) {
      var c = this.cam, eff = this.eff;
      return [((x * c.s + c.x) - eff.x) / eff.w * this.w, ((y * c.s + c.y) - eff.y) / eff.h * this.h];
    };

    View.prototype.placeLabel = function () {
      if (!this.player || !this.label) return;
      var it = this.byCode[this.player];
      if (!it) return;
      var p = this.project(it.cent[0], it.cent[1]);
      this.label.style.transform = 'translate(' + px(p[0]) + 'px,' + px(p[1]) + 'px) translate(-50%,-135%)';
    };

    /* colour ------------------------------------------------------------ */

    View.prototype.nbFor = function (code) {
      if (!code) return [];
      if (this.nbList && this.nbList.length && code === this.opt.player) return this.nbList;
      return this.nbOf[code] || [];
    };

    View.prototype.retint = function () {
      var nbs = this.nbFor(this.player);
      for (var i = 0; i < this.nations.length; i++) {
        var it = this.nations[i];
        var rel = this.relations[it.code];
        var known = rel != null;
        it.el.classList.toggle('is-player', it.code === this.player);
        it.el.classList.toggle('is-nb', nbs.indexOf(it.code) >= 0 && it.code !== this.player);
        it.el.classList.toggle('is-known', known);
        if (it.code === this.player) {
          it.el.style.stroke = '';
          it.el.style.fill = 'url(#' + this._goldId + ')';
        } else if (known) {
          var col = relColor(rel);
          it.el.style.stroke = col;
          it.el.style.fill = '';
          it.el.style.setProperty('--wf-rel', col);
        } else {
          it.el.style.stroke = '';
          it.el.style.fill = '';
          it.el.style.removeProperty('--wf-rel');
        }
      }
      this.retintLinks();
      if (this.label) {
        var p = this.byCode[this.player];
        this.label.textContent = p && p.name ? p.name : (p ? p.code : '');
      }
    };

    View.prototype.retintLinks = function () {
      if (!this.linkG) return;
      this.linkG.textContent = '';
      if (this.opt.links === false || !this.player) return;
      var p = this.byCode[this.player];
      if (!p) return;
      var list = this.nbFor(this.player);
      var max = state.level > 0 ? 12 : 5;
      for (var i = 0; i < list.length && i < max; i++) {
        var code = list[i];
        if (code === this.player) continue;
        var o = this.byCode[code];
        if (!o) continue;
        var rel = this.relations[code] != null ? this.relations[code] : 0;
        var strength = Math.abs(rel) / 100;
        var x1 = p.cent[0], y1 = p.cent[1], x2 = o.cent[0], y2 = o.cent[1];
        var mx = (x1 + x2) / 2, my = (y1 + y2) / 2;
        var dx = x2 - x1, dy = y2 - y1;
        var len = Math.sqrt(dx * dx + dy * dy) || 1;
        var bow = len * 0.16;
        var cx = mx - dy / len * bow, cy = my + dx / len * bow;
        var path = sv('path', {
          d: 'M' + px(x1) + ' ' + px(y1) + ' Q' + px(cx) + ' ' + px(cy) + ' ' + px(x2) + ' ' + px(y2),
          'class': 'wf-link ' + (rel >= 0 ? 'is-good' : 'is-bad'),
          'vector-effect': 'non-scaling-stroke'
        });
        path.style.opacity = String(px(0.12 + strength * 0.55));
        path.style.animationDelay = (-i * 0.37).toFixed(2) + 's';
        path.style.stroke = relColor(rel);
        this.linkG.appendChild(path);
      }
    };

    /* player ------------------------------------------------------------ */

    View.prototype.setPlayer = function (code, o) {
      o = o || {};
      this.wakeDust();
      if (!this.byCode[code]) return this;
      this.player = code;
      this.nbSet = {};
      var pl = this.nbFor(code);
      for (var i = 0; i < pl.length; i++) this.nbSet[pl[i]] = 1;
      this.retint();
      this.focus(code, { animate: o.animate !== false });
      this.sweep(code);
      return this;
    };

    View.prototype.sweep = function (code) {
      var it = this.byCode[code];
      if (!it || !this.pinG || state.reduced) return;
      var r = Math.max(it.bbox.w, it.bbox.h) * 0.85;
      var c = sv('circle', {
        cx: px(it.cent[0]), cy: px(it.cent[1]), r: px(r),
        'class': 'wf-sweep', 'vector-effect': 'non-scaling-stroke'
      });
      this.pinG.appendChild(c);
      setTimeout(function () { if (c.parentNode) c.parentNode.removeChild(c); }, 1400);
    };

    View.prototype.setRelations = function (obj) {
      var k;
      for (k in obj) if (Object.prototype.hasOwnProperty.call(obj, k)) this.relations[k] = obj[k];
      this.retint();
      return this;
    };

    /* interaction -------------------------------------------------------- */

    View.prototype.hit = function (e) {
      var t = e.target;
      if (!t || !t.getAttribute) return null;
      var code = t.getAttribute('data-code');
      return code ? this.byCode[code] : null;
    };

    View.prototype.onMove = function (e) {
      this.wakeDust();
      var it = this.hit(e);
      this.hover(it);
      if (!it) { this.tip.style.opacity = '0'; return; }
      var r = this.host.getBoundingClientRect();
      var x = e.clientX - r.left, y = e.clientY - r.top;
      var rel = this.relations[it.code];
      this.tip.textContent = (it.name || it.code) + (rel != null ? '  ' + (rel > 0 ? '+' : '') + Math.round(rel) : '');
      this.tip.className = 'wf-tip is-on ' + (rel == null ? 'is-mid' : rel >= 0 ? 'is-good' : 'is-bad');
      this.tip.style.transform = 'translate(' + clamp(x, 40, r.width - 40) + 'px,' + clamp(y - 14, 14, r.height - 10) + 'px) translate(-50%,-100%)';
    };

    View.prototype.hover = function (it) {
      if (this._hover === it) return;
      if (this._hover && this._hover.el) this._hover.el.classList.remove('is-hover');
      this._hover = it;
      if (it && it.el) it.el.classList.add('is-hover');
      this.host.style.cursor = it ? 'pointer' : '';
    };

    View.prototype.onClick = function (e) {
      var it = this.hit(e);
      if (!it) return;
      if (this.opt.onSelect) this.opt.onSelect(it.code, it);
    };

    /* ambient ------------------------------------------------------------ */

    View.prototype.seedDust = function () {
      if (!this.canvas || !this.w) return;
      var n = state.level > 1 ? 34 : 16;
      this.dust = [];
      for (var i = 0; i < n; i++) {
        this.dust.push({
          x: Math.random() * this.w, y: Math.random() * this.h,
          r: 0.5 + Math.random() * 1.3, a: 0.05 + Math.random() * 0.16,
          v: 3 + Math.random() * 9, p: Math.random() * 6.28
        });
      }
      this.wakeDust();
    };

    View.prototype.wakeDust = function () {
      this._act = now();
      if (this._dustRaf || !this.canvas || state.level === 0) return;
      var self = this;
      this._dustRaf = Loop.add(function (dt) { self.stepDust(dt); });
    };

    View.prototype.sleepDust = function () {
      if (!this._dustRaf) return;
      Loop.remove(this._dustRaf);
      this._dustRaf = null;
      if (this._ctx && this.w) this._ctx.clearRect(0, 0, this.w, this.h);
    };

    View.prototype.stepDust = function (dt) {
      if (!this._ctx || !this.visible || state.paused) return;
      if (now() - (this._act || 0) > (this.opt.idleSleep || 20000)) { this.sleepDust(); return; }
      var ctx = this._ctx, t = now() / 1000;
      ctx.clearRect(0, 0, this.w, this.h);
      for (var i = 0; i < this.dust.length; i++) {
        var d = this.dust[i];
        d.y -= d.v * dt / 1000;
        if (d.y < -4) { d.y = this.h + 4; d.x = Math.random() * this.w; }
        var x = d.x + Math.sin(t * 0.5 + d.p) * 5;
        ctx.beginPath();
        ctx.fillStyle = 'rgba(232,211,160,' + d.a.toFixed(3) + ')';
        ctx.arc(x, d.y, d.r, 0, 6.2832);
        ctx.fill();
      }
    };

    View.prototype.drawNight = function () {
      if (!this._nightGrad || !this.box || this.opt.night === false) {
        if (this._night) this._night.setAttribute('opacity', '0');
        return;
      }
      var nowD = new Date();
      var utcH = nowD.getUTCHours() + nowD.getUTCMinutes() / 60;
      var subLon = -15 * (utcH - 12);
      var nightLon = subLon + 180;
      var f = (((nightLon + 180) % 360) + 360) % 360 / 360;
      var b = this.box;
      var edge = b.x + b.w * f;
      var g = this._nightGrad;
      g.setAttribute('x1', px(edge - b.w * 0.09));
      g.setAttribute('x2', px(edge + b.w * 0.30));
      g.setAttribute('gradientTransform', 'rotate(-12 ' + px(b.x + b.w / 2) + ' ' + px(b.y + b.h / 2) + ')');
    };

    View.prototype.destroy = function () {
      if (this.raf) { Loop.remove(this.raf); this.raf = null; }
      if (this._dustRaf) { Loop.remove(this._dustRaf); this._dustRaf = null; }
      if (this._ro) this._ro.disconnect();
      if (this._io) this._io.disconnect();
      if (this._onResize) W.removeEventListener('resize', this._onResize);
      if (this._nightTimer) clearInterval(this._nightTimer);
      if (this.host) {
        this.host.textContent = '';
        this.host.classList.remove('wf-map');
      }
      this.nations.length = 0;
      this.byCode = {};
    };

    /* ---- data adapters ------------------------------------------------- */

    function codeOf(raw) {
      if (!raw) return null;
      return String(raw).trim().toUpperCase();
    }

    function readSVG(text, opt) {
      var doc = new DOMParser().parseFromString(text, 'image/svg+xml');
      if (doc.querySelector('parsererror')) throw new Error('worldfx: the SVG could not be parsed');
      var svg = doc.documentElement;
      var vb = svg.getAttribute('viewBox');
      var box = null;
      if (vb) {
        var p = vb.trim().split(/[\s,]+/).map(Number);
        box = { x: p[0], y: p[1], w: p[2], h: p[3] };
      } else {
        box = { x: 0, y: 0, w: +(svg.getAttribute('width') || 1000), h: +(svg.getAttribute('height') || 500) };
      }
      var nations = [], land = [];
      var paths = svg.querySelectorAll('path');
      var map = opt.codeMap || {};
      for (var i = 0; i < paths.length; i++) {
        var p2 = paths[i];
        var d = p2.getAttribute('d');
        if (!d) continue;
        var raw = p2.getAttribute('data-country') || p2.getAttribute('data-code') ||
                  p2.getAttribute('data-iso') || p2.getAttribute('data-id') || p2.getAttribute('id') || '';
        raw = String(raw).replace(/^(map|country|c|m)[-_]/i, '');
        var code = null;
        if (raw) code = codeOf(map[raw] || map[raw.toLowerCase()] || (opt.code ? opt.code(raw, p2) : raw));
        if (code && !/^\s*$/.test(code)) {
          nations.push({
            code: code,
            name: p2.getAttribute('data-name') || p2.getAttribute('aria-label') || p2.getAttribute('title') ||
                  (opt.names && opt.names[code]) || null,
            d: d
          });
        } else {
          land.push(d);
        }
      }
      return { box: box, nations: nations, land: land };
    }

    /* a stylised fallback atlas, so the map is never an empty grey box */
    function procedural(codes, box) {
      var nations = [], land = [];
      var n = codes.length, cols = Math.ceil(Math.sqrt(n * 1.6)), rows = Math.ceil(n / cols);
      var cw = box.w / cols, ch = box.h / rows;
      for (var i = 0; i < n; i++) {
        var cx = box.x + cw * ((i % cols) + 0.5) + Math.sin(i * 2.7) * cw * 0.12;
        var cy = box.y + ch * (Math.floor(i / cols) + 0.5) + Math.cos(i * 1.9) * ch * 0.12;
        var rx = cw * 0.36, ry = ch * 0.36;
        var pts = [];
        var steps = 16;
        for (var k = 0; k < steps; k++) {
          var a = k / steps * Math.PI * 2;
          var wob = 1 + 0.22 * Math.sin(a * 3 + i * 1.7) + 0.12 * Math.sin(a * 5 + i * 2.3);
          pts.push([cx + Math.cos(a) * rx * wob, cy + Math.sin(a) * ry * wob]);
        }
        var d = 'M' + pts.map(function (p) { return px(p[0]) + ' ' + px(p[1]); }).join(' L') + ' Z';
        nations.push({ code: codes[i], name: codes[i], d: d });
      }
      return { box: box, nations: nations, land: land };
    }

    /* ---- init ---------------------------------------------------------- */

    function init(opt) {
      opt = opt || {};
      var mount = typeof opt.mount === 'string' ? D.querySelector(opt.mount) : opt.mount;
      if (!mount) return Promise.reject(new Error('worldfx: map mount not found'));

      if (instance) instance.destroy();
      var view = new View(opt);
      instance = view;

      var ready;
      if (opt.nations && opt.nations.length) {
        view.nations = opt.nations.map(function (n) {
          return { code: codeOf(n.code), name: n.name || null, d: n.d };
        });
        view.landD = opt.land || [];
        view.dataBox = opt.viewBox || { x: 0, y: 0, w: 100, h: 100 };
        ready = Promise.resolve();
      } else if (opt.svg) {
        var parts = Array.isArray(opt.svg) ? opt.svg : [opt.svg];
        ready = Promise.resolve().then(function () {
          var nations = [], land = [], box = null;
          for (var i = 0; i < parts.length; i++) {
            var r = readSVG(parts[i], opt);
            nations = nations.concat(r.nations);
            land = land.concat(r.land);
            if (!box) box = r.box;
          }
          view.nations = nations; view.landD = land; view.dataBox = box;
        });
      } else if (opt.svgUrl) {
        ready = fetch(opt.svgUrl, { credentials: 'same-origin' }).then(function (r) {
          if (!r.ok) throw new Error('worldfx: ' + opt.svgUrl + ' -> ' + r.status);
          return r.text();
        }).then(function (t) {
          var r = readSVG(t, opt);
          view.nations = r.nations; view.landD = r.land; view.dataBox = r.box;
        });
      } else {
        var codes = opt.codes || Object.keys(opt.relations || {});
        var pr = procedural(codes.length ? codes : ['A', 'B', 'C', 'D'], { x: 0, y: 0, w: 1000, h: 620 });
        if (opt.names) pr.nations.forEach(function (n) { if (opt.names[n.code]) n.name = opt.names[n.code]; });
        view.nations = pr.nations; view.landD = pr.land; view.dataBox = pr.box;
        ready = Promise.resolve();
      }

      view.ready = ready.then(function () {
        if (!view.nations.length) throw new Error('worldfx: no country paths found (add data-country to the SVG paths)');
        view.mount(mount);
        view.build();
        view.host.classList.add('is-ready');
        return view;
      });
      return view.ready;
    }

    return {
      init: init,
      get instance() { return instance; },
      destroy: function () { if (instance) { instance.destroy(); instance = null; } },
      _parse: parseRings, _bbox: bboxOf, _relColor: relColor
    };
  })();

  /* ==========================================================================
     9.  the world ticker
     ========================================================================== */

  var Ticker = (function () {
    var inst = null;

    function build(opt) {
      var root = el('div', 'wf-ticker' + (state.reduced ? ' is-calm' : ''));
      var tag = el('div', 'wf-ticker-tag');
      tag.appendChild(el('i', 'wf-live'));
      tag.appendChild(el('span', null, { text: opt.label || 'العالم' }));
      var view = el('div', 'wf-ticker-view');
      var track = el('div', 'wf-ticker-track');
      track.setAttribute('dir', 'ltr');
      var runA = el('div', 'wf-run'), runB = el('div', 'wf-run');
      runB.setAttribute('aria-hidden', 'true');
      track.appendChild(runA); track.appendChild(runB);
      view.appendChild(track);
      root.appendChild(tag);
      root.appendChild(view);
      root.appendChild(el('div', 'wf-ticker-fade'));

      var inds = el('div', 'wf-inds');
      var wrap = el('div', 'wf-ticker-wrap');
      wrap.appendChild(root);
      wrap.appendChild(inds);

      var host = typeof opt.mount === 'string' ? D.querySelector(opt.mount) : opt.mount;
      if (!host) return null;
      host.textContent = '';
      host.appendChild(wrap);

      var rec = {
        host: host, root: root, track: track, runA: runA, runB: runB, inds: inds,
        items: [], speed: opt.speed || 42, calmTimer: null, calmIdx: 0
      };
      return rec;
    }

    function itemEl(it) {
      var s = el('span', 'wf-item');
      s.setAttribute('dir', 'rtl');
      if (it.tone) s.classList.add('is-' + it.tone);
      if (it.code) s.appendChild(el('b', 'wf-item-c', { text: it.code }));
      s.appendChild(el('span', 'wf-item-t', { text: it.text || '' }));
      return s;
    }

    function setItems(rec, items) {
      rec.items = items || [];
      rec.runA.textContent = '';
      rec.runB.textContent = '';
      if (!rec.items.length) return;
      if (state.reduced) {
        rec.runB.style.display = 'none';
        rec.runA.appendChild(itemEl(rec.items[0]));
        startCalm(rec);
        return;
      }
      for (var i = 0; i < rec.items.length; i++) {
        rec.runA.appendChild(itemEl(rec.items[i]));
        rec.runB.appendChild(itemEl(rec.items[i]));
      }
      measure(rec);
    }

    function measure(rec) {
      if (state.reduced) return;
      rec.runA.style.transform = 'none';
      var w = rec.runA.getBoundingClientRect().width;
      if (!w) return;
      var dur = Math.max(18, w / rec.speed);
      rec.track.style.setProperty('--wf-dur', dur.toFixed(1) + 's');
      rec.track.classList.remove('is-running');
      void rec.track.offsetWidth;
      rec.track.classList.add('is-running');
    }

    function startCalm(rec) {
      if (rec.calmTimer) clearInterval(rec.calmTimer);
      if (!state.reduced || !rec.items.length) return;
      rec.calmTimer = setInterval(function () {
        if (state.paused) return;
        rec.calmIdx = (rec.calmIdx + 1) % rec.items.length;
        rec.runA.classList.remove('is-fade');
        void rec.runA.offsetWidth;
        rec.runA.textContent = '';
        rec.runA.appendChild(itemEl(rec.items[rec.calmIdx]));
        rec.runA.classList.add('is-fade');
      }, 7000);
    }

    function setIndicators(rec, list) {
      rec.inds.textContent = '';
      rec.indList = list || [];
      for (var i = 0; i < rec.indList.length; i++) {
        var it = rec.indList[i];
        var chip = el('div', 'wf-ind');
        chip.setAttribute('data-code', it.code || '');
        chip.appendChild(el('b', 'wf-ind-c', { text: it.code || '' }));
        chip.appendChild(el('span', 'wf-ind-n', { text: it.name || '' }));
        var v = el('i', 'wf-ind-v');
        v.textContent = (it.value != null ? String(it.value) : '—') + (it.unit || '');
        chip.appendChild(v);
        chip.appendChild(el('em', 'wf-ind-a', { text: '' }));
        rec.inds.appendChild(chip);
        it._chip = chip; it._val = v;
        if (it.value != null) Num.bind(v, { flash: false });
        setArrow(it, it.trend);
      }
    }

    function setArrow(it, trend) {
      var a = it._chip && it._chip.querySelector('.wf-ind-a');
      if (!a) return;
      a.textContent = trend > 0 ? '\u25B2' : trend < 0 ? '\u25BC' : '\u2013';
      a.className = 'wf-ind-a ' + (trend > 0 ? 'is-up' : trend < 0 ? 'is-down' : 'is-flat');
    }

    function nudge(code, delta) {
      if (!inst) return;
      var list = inst.indList || [];
      for (var i = 0; i < list.length; i++) {
        if (list[i].code !== code) continue;
        var it = list[i];
        var unit = it.unit || '';
        var next = (it.value || 0) + delta;
        it.value = next;
        it._val.textContent = next.toFixed(1) + unit;
        setArrow(it, delta);
        it._chip.classList.remove('wf-up', 'wf-down');
        void it._chip.offsetWidth;
        it._chip.classList.add(delta >= 0 ? 'wf-up' : 'wf-down');
        return;
      }
    }

    function init(opt) {
      opt = opt || {};
      if (inst) destroy();
      var rec = build(opt);
      if (!rec) return null;
      inst = rec;
      setItems(rec, opt.items || []);
      setIndicators(rec, opt.indicators || []);
      rec._onResize = function () { measure(rec); };
      W.addEventListener('resize', rec._onResize);
      return rec;
    }

    function destroy() {
      if (!inst) return;
      if (inst.calmTimer) clearInterval(inst.calmTimer);
      if (inst._onResize) W.removeEventListener('resize', inst._onResize);
      (inst.indList || []).forEach(function (it) { if (it._val) Num.unbind(it._val); });
      if (inst.host) inst.host.textContent = '';
      inst = null;
    }

    return {
      init: init, destroy: destroy,
      setItems: function (items) { if (inst) setItems(inst, items); },
      setIndicators: function (list) { if (inst) setIndicators(inst, list); },
      nudge: nudge,
      push: function (it) { if (inst) setItems(inst, inst.items.concat([it])); }
    };
  })();


  /* ==========================================================================
     9b. the run card — a shareable end-of-game image, drawn on canvas
     ========================================================================== */

  var Card = (function () {
    var W_ = 1080, H_ = 1350;
    var fontP = null, fontReady = false;

    /* the card's Arabic face is embedded (OFL subset), so the image is identical
       on every phone. It is fetched once, the first time a card is opened. */
    function loadFont(url) {
      if (fontP) return fontP;
      fontP = new Promise(function (res) {
        var use = function () {
          if (!W.WFX_FONT_AR) { res(false); return; }
          if (!D.getElementById('wf-ar-face')) {
            var st = D.createElement('style');
            st.id = 'wf-ar-face';
            st.textContent = '@font-face{font-family:"wf-ar";src:url(' + W.WFX_FONT_AR + ') format("woff");' +
              'font-weight:100 900;font-style:normal;font-display:block}';
            D.head.appendChild(st);
          }
          if (D.fonts && D.fonts.load) {
            D.fonts.load('700 92px "wf-ar"').then(function () {
              fontReady = D.fonts.check('700 92px "wf-ar"');
              res(fontReady);
            }).catch(function () { res(false); });
          } else { fontReady = true; res(true); }
        };
        if (W.WFX_FONT_AR) { use(); return; }
        if (!url) { res(false); return; }
        var sc = D.createElement('script');
        sc.src = url;
        sc.onload = use;
        sc.onerror = function () { res(false); };
        D.head.appendChild(sc);
      });
      return fontP;
    }

    function css(name, fallback) {
      var v = W.getComputedStyle(D.documentElement).getPropertyValue(name);
      v = (v || '').trim();
      return v || fallback;
    }

    function rr(ctx, x, y, w, h, r) {
      ctx.beginPath();
      ctx.moveTo(x + r, y);
      ctx.arcTo(x + w, y, x + w, y + h, r);
      ctx.arcTo(x + w, y + h, x, y + h, r);
      ctx.arcTo(x, y + h, x, y, r);
      ctx.arcTo(x, y, x + w, y, r);
      ctx.closePath();
    }

    function grain(ctx) {
      var n = D.createElement('canvas');
      n.width = 120; n.height = 150;
      var g = n.getContext('2d');
      var img = g.createImageData(120, 150);
      var seed = 1337;
      for (var i = 0; i < img.data.length; i += 4) {
        seed = (seed * 1103515245 + 12345) & 0x7fffffff;
        var v = (seed >> 16) & 255;
        img.data[i] = img.data[i + 1] = img.data[i + 2] = v;
        img.data[i + 3] = 7;
      }
      g.putImageData(img, 0, 0);
      ctx.save();
      ctx.globalAlpha = .35;
      ctx.drawImage(n, 0, 0, W_, H_);
      ctx.restore();
    }

    function text(ctx, str, x, y, font, color, align) {
      ctx.font = font;
      ctx.fillStyle = color;
      ctx.textAlign = align || 'right';
      ctx.fillText(String(str == null ? '' : str), x, y);
    }

    function bar(ctx, x, y, w, h, pct, color, bg) {
      ctx.fillStyle = bg || 'rgba(255,255,255,.07)';
      rr(ctx, x, y, w, h, h / 2); ctx.fill();
      var ww = Math.max(0, Math.min(1, pct)) * w;
      if (ww > 0.5) {
        ctx.fillStyle = color;
        rr(ctx, x + w - ww, y, ww, h, h / 2); ctx.fill();
      }
    }

    function build(data, opt) {
      data = data || {};
      opt = opt || {};
      if (!fontP && (W.WFX_FONT_AR || opt.fontUrl)) return loadFont(opt.fontUrl).then(function () { return build(data, opt); });
      return new Promise(function (resolve, reject) {
        try {
          var c = D.createElement('canvas');
          c.width = W_; c.height = H_;
          var ctx = c.getContext('2d');
          var gold = css('--gold', '#C6A15B');
          var gold2 = css('--gold2', '#DEC18A');
          var bad = css('--bad', '#C0796A');
          var text1 = css('--text', '#F2EFE8');
          var text2 = css('--text2', '#B7BEC9');
          var muted = css('--muted', '#79828F');
          var faint = css('--faint', '#59616C');
          var display = (fontReady ? '"wf-ar", ' : '') + css('--f-display', "'Noto Naskh Arabic','Amiri',serif");
          var ui = (fontReady ? '"wf-ar", ' : '') + css('--f-ui', "'Noto Kufi Arabic',system-ui,sans-serif");
          var won = data.won === true;
          var accent = won ? gold2 : bad;

          ctx.direction = 'rtl';
          ctx.textBaseline = 'alphabetic';

          /* ground */
          ctx.fillStyle = '#080B10';
          ctx.fillRect(0, 0, W_, H_);
          var g1 = ctx.createRadialGradient(540, 1240, 40, 540, 1240, 900);
          g1.addColorStop(0, 'rgba(198,161,91,.20)');
          g1.addColorStop(1, 'rgba(198,161,91,0)');
          ctx.fillStyle = g1;
          ctx.fillRect(0, 0, W_, H_);
          var g2 = ctx.createRadialGradient(540, -160, 40, 540, -160, 700);
          g2.addColorStop(0, 'rgba(222,193,138,.07)');
          g2.addColorStop(1, 'rgba(222,193,138,0)');
          ctx.fillStyle = g2;
          ctx.fillRect(0, 0, W_, H_);

          var vg = ctx.createRadialGradient(540, 620, 320, 540, 620, 900);
          vg.addColorStop(0, 'rgba(0,0,0,0)');
          vg.addColorStop(1, 'rgba(0,0,0,.55)');
          ctx.fillStyle = vg;
          ctx.fillRect(0, 0, W_, H_);

          /* frame */
          ctx.strokeStyle = 'rgba(198,161,91,.20)';
          ctx.lineWidth = 2;
          rr(ctx, 40, 40, W_ - 80, H_ - 80, 26);
          ctx.stroke();

          /* header */
          text(ctx, 'حكم البلدان', 1000, 116, '600 26px ' + ui, gold, 'right');
          ctx.fillStyle = gold;
          ctx.save(); ctx.translate(1000 - 168, 106); ctx.rotate(Math.PI / 4);
          ctx.fillRect(-4, -4, 8, 8); ctx.restore();
          text(ctx, data.date || '', 80, 116, '400 24px ' + ui, faint, 'left');
          var hg = ctx.createLinearGradient(80, 0, 1000, 0);
          hg.addColorStop(0, 'rgba(198,161,91,0)');
          hg.addColorStop(.5, 'rgba(198,161,91,.55)');
          hg.addColorStop(1, 'rgba(198,161,91,0)');
          ctx.fillStyle = hg;
          ctx.fillRect(80, 148, 920, 1.5);

          /* country */
          text(ctx, data.country || '', 1000, 268, '700 92px ' + display, text1, 'right');
          if (data.code) {
            var cw = 108;
            ctx.fillStyle = 'rgba(198,161,91,.10)';
            rr(ctx, 80, 210, cw, 62, 12); ctx.fill();
            ctx.strokeStyle = 'rgba(198,161,91,.35)'; ctx.lineWidth = 1.5;
            rr(ctx, 80, 210, cw, 62, 12); ctx.stroke();
            text(ctx, data.code, 80 + cw / 2, 254, '600 30px ' + ui, gold2, 'center');
          }
          text(ctx, data.verdict || (won ? 'ثلاث فترات من الحكم' : 'انتهت الرئاسة'), 1000, 330, '400 30px ' + ui, accent, 'right');

          /* stats */
          var stats = data.stats || [];
          var y = 430;
          for (var i = 0; i < stats.length && i < 5; i++) {
            var st = stats[i];
            text(ctx, st.label || '', 1000, y, '400 28px ' + ui, text2, 'right');
            text(ctx, (st.value != null ? st.value : '') + (st.unit || ''), 80, y, '600 30px ' + ui, text1, 'left');
            bar(ctx, 80 + 92, y - 14, 1000 - 80 - 92 - 170, 7, (st.value || 0) / (st.max || 100),
                st.color || gold, 'rgba(255,255,255,.06)');
            y += 62;
          }

          /* terms */
          var terms = data.terms || [];
          if (terms.length) {
            var ty = 760;
            text(ctx, 'الفترات', 1000, ty - 34, '600 24px ' + ui, gold, 'right');
            for (var j = 0; j < terms.length && j < 4; j++) {
              var t = terms[j];
              text(ctx, t.label || ('الفترة ' + (j + 1)), 1000, ty + 30, '400 26px ' + ui, text2, 'right');
              text(ctx, t.score != null ? String(t.score) : '', 80, ty + 30, '600 30px ' + ui, gold2, 'left');
              bar(ctx, 80 + 80, ty + 16, 1000 - 80 - 80 - 160, 6, (t.score || 0) / 100, gold2, 'rgba(255,255,255,.06)');
              ty += 66;
            }
          }

          /* score */
          var sy = 1160;
          var sg = ctx.createLinearGradient(0, sy - 90, 0, sy);
          sg.addColorStop(0, gold2); sg.addColorStop(1, gold);
          ctx.font = '700 132px ' + display;
          ctx.fillStyle = sg;
          ctx.textAlign = 'right';
          ctx.fillText(String(data.score != null ? data.score : '—'), 1000, sy);
          text(ctx, 'التقييم', 1000, sy + 46, '400 26px ' + ui, muted, 'right');

          /* stamp */
          ctx.save();
          ctx.translate(200, 1120);
          ctx.rotate(-7 * Math.PI / 180);
          ctx.strokeStyle = accent;
          ctx.lineWidth = 4;
          rr(ctx, -105, -62, 210, 124, 8); ctx.stroke();
          ctx.strokeStyle = 'rgba(198,161,91,.35)';
          ctx.lineWidth = 1.5;
          rr(ctx, -95, -52, 190, 104, 5); ctx.stroke();
          ctx.direction = 'rtl';
          text(ctx, won ? 'فوز' : 'خسارة', 0, 20, '700 52px ' + display, accent, 'center');
          ctx.restore();

          /* footer */
          ctx.fillStyle = 'rgba(198,161,91,.16)';
          ctx.fillRect(80, 1246, 920, 1);
          text(ctx, 'galalahmedacc-create.github.io/nile-president-2', 1000, 1292, '400 22px ' + ui, faint, 'right');
          if (data.days) text(ctx, data.days + ' يوم', 80, 1292, '400 22px ' + ui, faint, 'left');


          c.toBlob(function (blob) {
            if (!blob) { reject(new Error('worldfx: the card could not be rendered')); return; }
            resolve({ blob: blob, canvas: c, url: URL.createObjectURL(blob), data: data, type: opt.type || 'image/png' });
          }, opt.type || 'image/png', opt.quality || 0.92);
        } catch (e) { reject(e); }
      });
    }

    function show(data) {
      return build(data).then(function (res) {
        var layer = el('div', 'wf-cardshow');
        var img = el('img', 'wf-cardimg');
        img.src = res.url;
        img.alt = '';
        var bar2 = el('div', 'wf-cardbar');
        var save = el('a', 'wf-cardsave', { text: 'حفظ الصورة', href: res.url, download: 'hekm-' + (data.code || 'run') + '.png' });
        var close = el('button', 'wf-cardclose', { text: 'إغلاق' });
        bar2.appendChild(save);
        bar2.appendChild(close);
        layer.appendChild(img);
        layer.appendChild(bar2);
        layer.addEventListener('click', function (e) {
          if (e.target === layer || e.target === close) {
            if (layer.parentNode) layer.parentNode.removeChild(layer);
            URL.revokeObjectURL(res.url);
          }
        });
        D.body.appendChild(layer);
        return res;
      });
    }

    return { build: build, show: show, loadFont: loadFont, fontReady: function () { return fontReady; }, width: W_, height: H_ };
  })();


  /* ==========================================================================
     9c. the year report — one screen at the end of every year
     ========================================================================== */

  var Year = (function () {
    var openLayer = null, closer = null;

    function spark(series, color, w, h) {
      var s = sv('svg', { 'class': 'wf-year-spark', viewBox: '0 0 ' + w + ' ' + h, preserveAspectRatio: 'none' });
      if (!series || series.length < 2) return s;
      var min = Math.min.apply(null, series), max = Math.max.apply(null, series);
      if (max - min < 1) { max = min + 1; }
      var pts = series.map(function (v, i) {
        return [i / (series.length - 1) * w, h - 2 - (v - min) / (max - min) * (h - 6)];
      });
      var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + px(p[0]) + ' ' + px(p[1]); }).join(' ');
      var area = sv('path', { d: line + ' L' + w + ' ' + h + ' L0 ' + h + ' Z', 'class': 'wf-year-area' });
      area.style.fill = color;
      var path = sv('path', { d: line, 'class': 'wf-year-line' });
      path.style.stroke = color;
      s.appendChild(area);
      s.appendChild(path);
      return s;
    }

    function open(data) {
      data = data || {};
      if (openLayer) close();
      var layer = el('div', 'wf-year');
      var panel = el('div', 'wf-year-panel');
      var head = el('div', 'wf-year-head');
      head.appendChild(el('div', 'wf-year-kicker', { text: data.kicker || 'تقرير السنة' }));
      head.appendChild(el('div', 'wf-year-y', { text: String(data.year != null ? data.year : '') }));
      panel.appendChild(head);
      if (data.country) panel.appendChild(el('div', 'wf-year-country', { text: data.country }));

      var rows = el('div', 'wf-year-rows');
      var stats = data.stats || [];
      for (var i = 0; i < stats.length; i++) {
        var st = stats[i];
        var row = el('div', 'wf-year-row');
        row.appendChild(el('span', 'wf-year-l', { text: st.label || '' }));
        var v = el('b', 'wf-year-v');
        var from = (st.value || 0) - (st.delta || 0);
        v.textContent = String(state.reduced ? (st.value || 0) : from);
        row.appendChild(v);
        var d = el('i', 'wf-year-d');
        var delta = st.delta || 0;
        var good = st.good === 'down' ? delta < 0 : delta > 0;
        d.className = 'wf-year-d ' + (delta === 0 ? 'is-flat' : good ? 'is-good' : 'is-bad');
        d.textContent = (delta > 0 ? '+' : delta < 0 ? '\u2212' : '') + Math.abs(delta);
        row.appendChild(d);
        var barHost = el('div', 'wf-year-bar');
        row.appendChild(barHost);
        rows.appendChild(row);
        (function (host, value, max) {
          Bars.track(host, { value: state.reduced ? value : Math.max(0, value - (delta || 0)), max: max || 100 });
          setTimeout(function () { Bars.set(host, value); }, state.reduced ? 0 : 260);
        })(barHost, st.value || 0, st.max);
        (function (node, to) {
          Num.bind(node, { flash: false });
          setTimeout(function () { Num.set(node, to); }, state.reduced ? 0 : 260);
        })(v, st.value || 0);
      }
      panel.appendChild(rows);

      if (data.series && data.series.length > 1) {
        var chart = el('div', 'wf-year-chart');
        chart.appendChild(spark(data.series, data.seriesColor || 'var(--wf-gold2)', 300, 64));
        var axis = el('div', 'wf-year-axis');
        axis.appendChild(el('span', null, { text: data.seriesFrom || 'بداية السنة' }));
        axis.appendChild(el('span', null, { text: data.seriesTo || 'آخر السنة' }));
        chart.appendChild(axis);
        panel.appendChild(chart);
      }

      var dec = data.decision;
      if (dec) {
        var box = el('div', 'wf-year-dec');
        box.appendChild(el('b', null, { text: dec.label || 'أهم قرار' }));
        box.appendChild(el('span', null, { text: dec.text || '' }));
        if (dec.choice) box.appendChild(el('em', null, { text: dec.choice }));
        panel.appendChild(box);
      }

      if (data.verdict) panel.appendChild(el('div', 'wf-year-verdict', { text: data.verdict }));

      var btn = el('button', 'wf-year-close', { text: data.closeLabel || 'تم' });
      panel.appendChild(btn);
      layer.appendChild(panel);
      D.body.appendChild(layer);
      openLayer = layer;

      requestAnimationFrame(function () { layer.classList.add('is-in'); });

      var done = false;
      var finish = function () {
        if (done) return;
        done = true;
        layer.classList.remove('is-in');
        layer.classList.add('is-out');
        setTimeout(function () {
          if (layer.parentNode) layer.parentNode.removeChild(layer);
          if (openLayer === layer) openLayer = null;
          if (closer) { closer(); closer = null; }
        }, state.reduced ? 60 : 320);
      };
      btn.addEventListener('click', finish);
      layer.addEventListener('click', function (e) { if (e.target === layer) finish(); });
      var onKey = function (e) { if (e.key === 'Escape') finish(); };
      D.addEventListener('keydown', onKey);
      var prevCloser = closer;
      return new Promise(function (res) {
        closer = function () { D.removeEventListener('keydown', onKey); if (prevCloser) prevCloser(); res(); };
      });
    }

    function close() { if (closer) closer(); }

    return { open: open, close: close };
  })();


  /* ==========================================================================
     9d. auto-bind — the effects survive the game re-rendering its screens
     ========================================================================== */

  var AutoBind = (function () {
    var obs = null, root = null, queued = [], raf = 0, live = false;

    var NUM_SEL = '[data-wf-number], .num, .amt, .treasury .amt';
    var BAR_SEL = '[data-wf-bar], .bar, [data-stat-bar]';
    var DAN_SEL = '[data-wf-danger]';
    var OWN = '.wf-map, .wf-scene, .wf-stage, .wf-year, .wf-ticker, .wf-cardshow, .wf-chipland, .wf-bar, .wf-bar-host';

    function isOwn(node) {
      if (!node || !node.closest) return false;
      try { return !!node.closest(OWN); } catch (e) { return false; }
    }

    function optsOf(el2) {
      return {
        flash: el2.getAttribute('data-wf-flash') !== 'off',
        good: el2.getAttribute('data-wf-good') || 'up'
      };
    }

    function bindNode(el2) {
      if (!el2 || el2.nodeType !== 1 || isOwn(el2)) return;
      if (el2.matches(NUM_SEL)) Num.bind(el2, optsOf(el2));
      if (el2.matches(BAR_SEL)) Bars.track(el2, {});
      if (el2.matches(DAN_SEL)) Fx.danger(el2, true);
      var i, list;
      list = el2.querySelectorAll(NUM_SEL);
      for (i = 0; i < list.length; i++) if (!isOwn(list[i])) Num.bind(list[i], optsOf(list[i]));
      list = el2.querySelectorAll(BAR_SEL);
      for (i = 0; i < list.length; i++) if (!isOwn(list[i])) Bars.track(list[i], {});
      list = el2.querySelectorAll(DAN_SEL);
      for (i = 0; i < list.length; i++) if (!isOwn(list[i])) Fx.danger(list[i], true);
    }

    function unbindNode(el2) {
      if (!el2 || el2.nodeType !== 1) return;
      var i, list;
      list = el2.matches(NUM_SEL) ? [el2] : [];
      list = list.concat(Array.prototype.slice.call(el2.querySelectorAll(NUM_SEL)));
      for (i = 0; i < list.length; i++) Num.unbind(list[i]);
      list = el2.matches(BAR_SEL) ? [el2] : [];
      list = list.concat(Array.prototype.slice.call(el2.querySelectorAll(BAR_SEL)));
      for (i = 0; i < list.length; i++) Bars.untrack(list[i]);
    }

    function flush() {
      raf = 0;
      var batch = queued.splice(0);
      for (var i = 0; i < batch.length; i++) bindNode(batch[i]);
    }

    function queue(node) {
      queued.push(node);
      if (!raf) raf = requestAnimationFrame(flush);
    }

    function start(target) {
      stop();
      root = typeof target === 'string' ? D.querySelector(target) : (target || D.body);
      if (!root || !W.MutationObserver) return null;
      obs = new MutationObserver(function (records) {
        for (var i = 0; i < records.length; i++) {
          var r = records[i];
          for (var a = 0; a < r.addedNodes.length; a++) if (r.addedNodes[a].nodeType === 1) queue(r.addedNodes[a]);
          for (var b = 0; b < r.removedNodes.length; b++) if (r.removedNodes[b].nodeType === 1) unbindNode(r.removedNodes[b]);
        }
      });
      obs.observe(root, { childList: true, subtree: true });
      live = true;
      bindNode(root);
      return stop;
    }

    function stop() {
      if (obs) obs.disconnect();
      obs = null; live = false;
      if (raf) { cancelAnimationFrame(raf); raf = 0; }
      queued.length = 0;
    }

    return { start: start, stop: stop, live: function () { return live; }, flush: flush };
  })();


  /* ==========================================================================
     9e. wire — fire the scenes from the game's own state, no hand-wiring
     ========================================================================== */

  var Wire = (function () {
    var obs = null, opts = null, seen = {}, armed = false, runs = 0, queued = 0;

    function text(v) { return v == null ? '' : String(v); }

    function check() {
      if (!opts || !opts.state) return;
      runs++;
      var s = opts.state();
      if (!s) return;
      var phase = text(s.phase);
      var day = +s.day || 0;

      /* power: the first time the game leaves the picking screen */
      if (!seen.power && opts.power !== false && phase && phase !== 'start' && phase !== 'pick' && phase !== 'over') {
        seen.power = true;
        if (opts.onPower) opts.onPower(s);
        else Scenes.play('power', {
          country: opts.country ? opts.country(s) : (s.country || s.name || ''),
          code: opts.code ? opts.code(s) : (s.code || ''),
          sub: opts.powerSub || 'الفترة الأولى',
          kicker: opts.kicker || 'الجمهورية'
        });
      }

      /* a new term */
      var term = +s.term || 1;
      if (seen.term != null && term > seen.term && phase !== 'over') {
        Scenes.play('term', {
          title: opts.termTitle || 'انتهت الفترة',
          sub: opts.termSub ? opts.termSub(s) : '',
          kicker: opts.termKicker ? opts.termKicker(s) : '',
          term: seen.term
        });
      }
      seen.term = term;

      /* election result */
      var el2 = s.election;
      if (el2 && !el2.seen && el2.done !== false && (el2.passed === true || el2.passed === false)) {
        el2.seen = true;
        Scenes.play('election', {
          won: el2.passed === true,
          pct: el2.pct != null ? el2.pct : (el2.percent != null ? el2.percent : null),
          seats: el2.seats,
          total: el2.total || 40,
          label: opts.electionLabel || 'نسبة الأصوات'
        });
      }

      /* the end */
      if (phase === 'over' && !seen.over) {
        seen.over = true;
        var win = !!(s.over && s.over.reason === 'win');
        Scenes.play('game', {
          win: win,
          title: opts.endTitle ? opts.endTitle(s) : (win ? 'ثلاث فترات' : 'سقطت'),
          sub: opts.endSub ? opts.endSub(s) : '',
          score: opts.score ? opts.score(s) : (s.score != null ? s.score : null)
        });
      }

      /* a year just ended: the report opens by itself, the round waits for "تم" */
      if (opts.year && !seen['y' + day] && (day === 12 || day === 24 || day === 36)) {
        seen['y' + day] = true;
        Year.open(opts.year(s, day));
      }

      /* one line of news per day */
      if (opts.event && +s.day !== seen.eventDay) {
        seen.eventDay = +s.day;
        var ev = opts.event(s);
        if (ev && ev.text) Ticker.push({ text: ev.text, code: ev.code || '', tone: ev.tone || '' });
      }
    }

    function start(o) {
      stop();
      opts = o || {};
      seen = {};
      var root = opts.root ? (typeof opts.root === 'string' ? D.querySelector(opts.root) : opts.root) : (D.getElementById('app') || D.body);
      if (root && W.MutationObserver) {
        obs = new MutationObserver(function () {
          if (queued) return;                       // a burst of renders = one check
          queued = requestAnimationFrame(function () { queued = 0; check(); });
        });
        obs.observe(root, { childList: true, subtree: true });
      }
      armed = true;
      check();
      return stop;
    }

    function stop() {
      if (obs) obs.disconnect();
      if (queued) { cancelAnimationFrame(queued); queued = 0; }
      obs = null; opts = null; armed = false;
    }

    return {
      start: start, stop: stop, live: function () { return armed; },
      stats: function () { return { observers: obs ? 1 : 0, runs: runs, armed: armed }; }
    };
  })();

  /* ==========================================================================
     10.  public API
     ========================================================================== */

  function setLevel(n) {
    state.level = clamp(Math.round(n), 0, 2);
    syncRoot();
    var map = MapView.instance;
    if (map && map.host) {
      map.layout();
      if (state.level === 0 && map.canvas && map.canvas.parentNode) {
        map.canvas.parentNode.removeChild(map.canvas);
        map.canvas = null; map._ctx = null;
      } else if (state.level > 0 && !map.canvas && map.host) {
        map.canvas = el('canvas', 'wf-map-canvas');
        map.host.appendChild(map.canvas);
        map.layout();
      }
    }
  }

  function quality(mode) {
    if (mode === 'low') return setLevel(0), 0;
    if (mode === 'mid') return setLevel(1), 1;
    if (mode === 'high') return setLevel(2), 2;
    state.qualityMode = 'auto';
    setLevel(detectLevel());
    return state.level;
  }

  function detectLevel() {
    var nav = W.navigator || {};
    if (nav.connection && nav.connection.saveData) return 0;
    var c = nav.hardwareConcurrency || 4;
    var m = nav.deviceMemory || 4;
    var score = 0;
    if (c >= 6) score++;
    if (c >= 8) score++;
    if (m >= 4) score++;
    if (m >= 8) score++;
    return clamp(score - 1, 0, 2);
  }

  function init(opt) {
    opt = opt || {};
    if (opt.locale) state.locale = opt.locale;
    if (opt.dir) state.dir = opt.dir === 'ltr' ? 'ltr' : 'rtl';
    if (opt.reducedMotion === true) state.reduced = true;
    if (opt.reducedMotion === false) state.reduced = false;
    if (opt.quality) { state.qualityMode = opt.quality === 'auto' ? 'auto' : 'fixed'; quality(opt.quality); }
    else quality('auto');
    state.booted = true;
    syncRoot();
    return api;
  }

  function pause() {
    state.paused = true;
    syncRoot();
  }

  function resume() {
    state.paused = false;
    syncRoot();
    Loop.kick();
  }

  function scan(root) {
    root = root || D;
    var nums = root.querySelectorAll('[data-wf-number]');
    for (var i = 0; i < nums.length; i++) {
      var n = nums[i];
      Num.bind(n, {
        flash: n.getAttribute('data-wf-flash') !== 'off',
        good: n.getAttribute('data-wf-good') || 'up'
      });
    }
    var bars = root.querySelectorAll('[data-wf-bar]');
    for (var j = 0; j < bars.length; j++) {
      Bars.track(bars[j], { value: parseFloat(bars[j].getAttribute('data-wf-value') || '0') || 0 });
    }
    var dang = root.querySelectorAll('[data-wf-danger]');
    for (var k = 0; k < dang.length; k++) Fx.danger(dang[k], true);
    return root;
  }

  function destroy() {
    AutoBind.stop();
    Wire.stop();
    Scenes.destroy();
    MapView.destroy();
    Ticker.destroy();
    Num.destroyAll();
    Bars.destroyAll();
    Loop.clear();
    var r = rootEl();
    if (r) r.classList.remove('wf-reduced', 'wf-q-low', 'wf-q-mid', 'wf-q-high', 'wf-paused', 'wf-rtl');
    var st = D.querySelector('.wf-stage');
    if (st && st.parentNode) st.parentNode.removeChild(st);
    var yr = D.querySelector('.wf-year');
    if (yr && yr.parentNode) yr.parentNode.removeChild(yr);
    state.booted = false;
  }

  var api = {
    version: VERSION,
    init: init,
    quality: quality,
    reduced: function () { return state.reduced; },
    pause: pause,
    resume: resume,
    scan: scan,
    autoBind: function (root, opt) { return AutoBind.start(root, opt); },
    wire: function (o) { return Wire.start(o); },
    wireStats: function () { return Wire.stats(); },
    wireStop: function () { Wire.stop(); },
    autoBindStop: function () { AutoBind.stop(); },
    destroy: destroy,
    debug: function () {
      var m = MapView.instance;
      return {
        version: VERSION,
        level: state.level,
        qualityMode: state.qualityMode,
        reduced: state.reduced,
        paused: state.paused,
        dir: state.dir,
        loop: Loop.stats(),
        bound: { numbers: Num._list.length, bars: Bars._list.length },
        wire: Wire.stats(),
        scenes: Scenes.plays(),
        map: m ? {
          player: m.player,
          nations: m.nations.length,
          neighbours: m.nbFor(m.player),
          cam: { s: px(m.cam.s), x: px(m.cam.x), y: px(m.cam.y), moving: !!m.cam.moving }
        } : null
      };
    },
    map: {
      init: function (opt) { return MapView.init(opt); },
      destroy: function () { MapView.destroy(); },
      setPlayer: function (c, o) { var m = MapView.instance; return m ? m.setPlayer(c, o) : null; },
      setRelations: function (o) { var m = MapView.instance; return m ? m.setRelations(o) : null; },
      focus: function (c, o) { var m = MapView.instance; return m ? m.focus(c, o) : null; },
      get el() { var m = MapView.instance; return m ? m.host : null; },
      get view() { return MapView.instance; }
    },
    scene: {
      play: function (kind, data, work) { return Scenes.play(kind, data, work); },
      skip: function () { Scenes.skip(); },
      busy: function () { return Scenes.busy(); }
    },
    numbers: {
      bind: function (el2, o) { return Num.bind(el2, o); },
      set: function (el2, v, o) { Num.set(el2, v, o); },
      unbind: function (el2) { Num.unbind(el2); },
      refresh: function (el2) { Num.refresh(el2); }
    },
    bars: {
      track: function (el2, o) { return Bars.track(el2, o); },
      set: function (el2, v, o) { Bars.set(el2, v, o); },
      active: function (el2, on) { Bars.active(el2, on); }
    },
    fx: {
      shake: function (o) { return Fx.shake(o); },
      danger: function (el2, on) { Fx.danger(el2, on); },
      pulse: function (el2) { Fx.pulse(el2); },
      stamp: function (el2) { Fx.stamp(el2); },
      flash: function (c, ms) { Fx.flash(c, ms); }
    },
    year: {
      open: function (d) { return Year.open(d); },
      close: function () { Year.close(); }
    },
    card: {
      build: function (d, o) { return Card.build(d, o); },
      loadFont: function (u) { return Card.loadFont(u); },
      fontReady: function () { return Card.fontReady(); },
      show: function (d) { return Card.show(d); },
      get size() { return { width: Card.width, height: Card.height }; }
    },
    ticker: {
      init: function (o) { return Ticker.init(o); },
      setItems: function (i) { Ticker.setItems(i); },
      push: function (i) { Ticker.push(i); },
      setIndicators: function (l) { Ticker.setIndicators(l); },
      nudge: function (c, d) { Ticker.nudge(c, d); },
      destroy: function () { Ticker.destroy(); }
    }
  };

  W.WorldFX = api;
  syncRoot();

  if (D.readyState === 'loading') {
    D.addEventListener('DOMContentLoaded', function () { if (!state.booted) init(); });
  } else if (!state.booted) {
    init();
  }

})(window, document);
