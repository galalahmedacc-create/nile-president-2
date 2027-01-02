/* حكم البلدان — الواجهة */
(function () {
  'use strict';
  var N = window.NILE;
  var SAVE = 'nile.president.v2';
  var SOUND_KEY = 'nile.sound.v1';
  var app = document.getElementById('app');
  var sheet = document.getElementById('sheet');
  var sheetBody = document.getElementById('sheet-body');
  var toastEl = document.getElementById('toast');
  var S = null;
  var prevStats = null;
  var soundOn = false;
  try { soundOn = localStorage.getItem(SOUND_KEY) === '1'; } catch (e) {}

  /* ---------- icons ---------- */
  var ICONS = {
    "people": "<circle cx=\"8.6\" cy=\"7.6\" r=\"3.3\"/><path d=\"M2.6 19.8v-1.2a4.7 4.7 0 0 1 4.7-4.7h2.6a4.7 4.7 0 0 1 4.7 4.7v1.2\"/><path d=\"M16.4 5.2a3.3 3.3 0 0 1 0 6.4\"/><path d=\"M17.7 14.1a4.7 4.7 0 0 1 3.7 4.6v1.1\"/>",
    "economy": "<path d=\"M3 20.6h18\"/><path d=\"M6.6 20.6v-7.4\"/><path d=\"M12 20.6v-11\"/><path d=\"M17.4 20.6v-16\"/>",
    "army": "<path d=\"M19 5 8.7 15.3\"/><path d=\"M6.9 13.5 10.5 17.1\"/><path d=\"M8.7 15.3 5.6 18.4\"/><path d=\"M5 5 15.3 15.3\"/><path d=\"M17.1 13.5 13.5 17.1\"/><path d=\"M15.3 15.3 18.4 18.4\"/>",
    "security": "<path d=\"M12 2.9 19 5.6v6.2c0 4.4-2.9 7.6-7 9.5-4.1-1.9-7-5.1-7-9.5V5.6L12 2.9Z\"/><path d=\"M8.7 11.7 11 14l4.4-4.6\"/>",
    "treasury": "<path d=\"M3.2 10.4 12 4.3l8.8 6.1\"/><path d=\"M4.6 10.4h14.8\"/><path d=\"M7.2 12.6v5.6\"/><path d=\"M12 12.6v5.6\"/><path d=\"M16.8 12.6v5.6\"/><path d=\"M4.3 20.3h15.4\"/>",
    "reputation": "<path d=\"M12 3.2l2.72 5.86 6.28.79-4.63 4.3 1.2 6.24L12 17.35l-5.57 3.04 1.2-6.24-4.63-4.3 6.28-.79L12 3.2Z\"/>",
    "decision": "<path d=\"M5.4 20.6V12\"/><path d=\"M5.4 12c0-3.3 2.4-5.7 5.7-5.7h5.6\"/><path d=\"M14.2 3.6 17.9 6.3 14.2 9\"/><path d=\"M5.4 12c0 3.3 2.4 5.7 5.7 5.7h5.6\"/><path d=\"M14.2 15 17.9 17.7 14.2 20.4\"/>",
    "event": "<rect x=\"3.4\" y=\"5.4\" width=\"17.2\" height=\"15.2\" rx=\"2.2\"/><path d=\"M8 3.1v4.3\"/><path d=\"M16 3.1v4.3\"/><path d=\"M3.4 10.4h17.2\"/><circle cx=\"12\" cy=\"15.6\" r=\"1.35\" fill=\"currentColor\" stroke=\"none\"/>",
    "elections": "<rect x=\"3.4\" y=\"12\" width=\"17.2\" height=\"8.6\" rx=\"2\"/><path d=\"M9 3.4h6v9.2H9z\"/><path d=\"M10.6 7.5 11.9 8.8l2.3-2.5\"/>",
    "record": "<path d=\"M6.3 3.2h7.3l4.4 4.4v13.2H6.3Z\"/><path d=\"M13.4 3.2v4.5h4.4\"/><path d=\"M9.2 12.2h5.6\"/><path d=\"M9.2 15.8h5.6\"/>",
    "settings": "<path d=\"M10.85,2.57 13.15,2.57 13.93,4.96 15.62,5.66 17.85,4.52 19.48,6.15 18.34,8.38 19.04,10.07 21.43,10.85 21.43,13.15 19.04,13.93 18.34,15.62 19.48,17.85 17.85,19.48 15.62,18.34 13.93,19.04 13.15,21.43 10.85,21.43 10.07,19.04 8.38,18.34 6.15,19.48 4.52,17.85 5.66,15.62 4.96,13.93 2.57,13.15 2.57,10.85 4.96,10.07 5.66,8.38 4.52,6.15 6.15,4.52 8.38,5.66 10.07,4.96ZM14.85,12a2.85,2.85 0 1 0 -5.7,0a2.85,2.85 0 1 0 5.7,0Z\"/>",
    "chevron": "<path d=\"M9.5 5.5 4.5 12l5 6.5\"/>",
    "arrow": "<path d=\"M19 12H5\"/><path d=\"M11 6l-6 6 6 6\"/>",
    "clock": "<circle cx=\"12\" cy=\"12\" r=\"8.4\"/><path d=\"M12 7.4V12l3.2 2\"/>",
    "check": "<path d=\"M4.5 12.5 9.5 17.5 19.5 6.5\"/>",
    "book": "<path d=\"M6.3 3.2h7.3l4.4 4.4v13.2H6.3Z\"/><path d=\"M13.4 3.2v4.5h4.4\"/><path d=\"M9.2 12.2h5.6\"/><path d=\"M9.2 15.8h5.6\"/>",
    "ballot": "<rect x=\"3.4\" y=\"12\" width=\"17.2\" height=\"8.6\" rx=\"2\"/><path d=\"M9 3.4h6v9.2H9z\"/><path d=\"M10.6 7.5 11.9 8.8l2.3-2.5\"/>",
    "alert": "<path d=\"M12 3.5 21 19.5H3Z\"/><path d=\"M12 9.4v4.2\"/><circle cx=\"12\" cy=\"16.4\" r=\"1\" fill=\"currentColor\" stroke=\"none\"/>",
    "trend": "<path d=\"M3.5 16.5 9 10.5l3.6 3.2L20 6\"/><path d=\"M15.4 6H20v4.6\"/>",
    "volume": "<path d=\"M4 9.6h3.4L12 5.6v12.8L7.4 14.4H4Z\"/><path d=\"M15.6 9.2a4 4 0 0 1 0 5.6\"/><path d=\"M18 6.6a7.4 7.4 0 0 1 0 10.8\"/>",
    "mute": "<path d=\"M4 9.6h3.4L12 5.6v12.8L7.4 14.4H4Z\"/><path d=\"M16 10l4 4\"/><path d=\"M20 10l-4 4\"/>",
    "flag": "<path d=\"M6 21V3.6\"/><path d=\"M6 4.4h11.4l-1.8 4 1.8 4H6\"/>",
    "crest": "<path d=\"M3.2 10.4 12 4.3l8.8 6.1\"/><path d=\"M4.6 10.4h14.8\"/><path d=\"M7.2 12.6v5.6\"/><path d=\"M12 12.6v5.6\"/><path d=\"M16.8 12.6v5.6\"/><path d=\"M4.3 20.3h15.4\"/>",
    "project": "<path d=\"M4 20.4V9.2l8-4.6 8 4.6v11.2\"/><path d=\"M9.4 20.4v-6.2h5.2v6.2\"/><path d=\"M4 20.4h16\"/>",
    "advice": "<circle cx=\"12\" cy=\"8\" r=\"3.4\"/><path d=\"M5.2 20.4c0-3.7 3-6.4 6.8-6.4s6.8 2.7 6.8 6.4\"/>"
  };
  function ic(name, style) {
    return '<svg viewBox="0 0 24 24"' + (style ? ' style="' + style + '"' : '') + '>' + (ICONS[name] || ICONS.decision) + '</svg>';
  }

  /* ---------- persistence ---------- */
  function save() { try { if (S) S.savedAt = Date.now(); localStorage.setItem(SAVE, JSON.stringify({ st: S, at: Date.now() })); } catch (e) {} }
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE); if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.st || o.st.phase === 'over') return null;
      var st = o.st;
      if (st.v !== 4) {
        st.v = 4;
        if (!st.termSeen) st.termSeen = [];
        if (!st.later) st.later = [];
        if (!st.adv) st.adv = {};
        if (typeof st.m0 !== 'number') st.m0 = Math.max(12, Math.round((st.m || 100) / 1.05));
        if (!st.series) {
          st.series = [{ d: 1, p: Math.round(st.p), e: Math.round(st.e), m: Math.round(st.m) }];
          st.seriesBackfilled = true;   /* النقطة دي مش يوم 1 حقيقي — متتعرضش كمقارنة */
        }
        st.migrated = true;
      }
      return st;
    } catch (e) { return null; }
  }
  var ARCHIVE = 'nile.archive.v1';
  function archAdd() {
    if (!S || !S.over) return;
    try {
      var list = JSON.parse(localStorage.getItem(ARCHIVE) || '[]');
      list.unshift({ c: S.country, r: S.over.reason, d: S.day, t: S.term, mode: S.mode || 'normal', at: Date.now() });
      localStorage.setItem(ARCHIVE, JSON.stringify(list.slice(0, 40)));
    } catch (e) {}
  }
  function archList() { try { return JSON.parse(localStorage.getItem(ARCHIVE) || '[]'); } catch (e) { return []; } }
  function clearSave() { try { localStorage.removeItem(SAVE); } catch (e) {} }

  function toast(msg) {
    toastEl.textContent = msg; toastEl.classList.add('on');
    clearTimeout(toast._t); toast._t = setTimeout(function () { toastEl.classList.remove('on'); }, 1700);
  }

  /* ---------- sound ---------- */
  var actx = null;
  function tone(freq, dur, type, gain, delay) {
    if (!soundOn) return;
    try {
      actx = actx || new (window.AudioContext || window.webkitAudioContext)();
      var t0 = actx.currentTime + (delay || 0);
      var o = actx.createOscillator(), g = actx.createGain();
      o.type = type || 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0, t0);
      g.gain.linearRampToValueAtTime(gain || 0.05, t0 + 0.012);
      g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      o.connect(g); g.connect(actx.destination); o.start(t0); o.stop(t0 + dur + 0.02);
    } catch (e) {}
  }
  function sfx(kind) {
    if (kind === 'tap') tone(520, 0.07, 'sine', 0.035);
    else if (kind === 'good') { tone(523, 0.1, 'sine', 0.04); tone(784, 0.16, 'sine', 0.035, 0.09); }
    else if (kind === 'bad') { tone(196, 0.18, 'sine', 0.05); tone(147, 0.26, 'sine', 0.04, 0.1); }
    else if (kind === 'win') { tone(523, 0.12, 'sine', 0.04); tone(659, 0.12, 'sine', 0.04, 0.1); tone(880, 0.22, 'sine', 0.04, 0.2); }
  }

  /* ---------- helpers ---------- */
  function r(v) { return Math.round(v); }
  function C() { return N.country(S && S.country); }
  function fmtN(n) {
    function trim(x) { return String(Number(x)); }
    if (n >= 1e12) return trim((n / 1e12).toFixed(2)) + ' تريليون';
    if (n >= 1e9) return trim((n / 1e9).toFixed(n >= 1e11 ? 0 : 1)) + ' مليار';
    if (n >= 1e6) return trim((n / 1e6).toFixed(1)) + ' مليون';
    if (n >= 1e3) return trim((n / 1e3).toFixed(1)) + ' ألف';
    return String(Math.round(n));
  }
  function statColor(k) { return { p: 'var(--p)', e: 'var(--e)', a: 'var(--a)', s: 'var(--s)', r: 'var(--r)' }[k]; }
  function statName(k) { return N.NAMES[k]; }
  var MONTHS = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];
  function monthOf(day) { var d = Math.max(1, Math.min(45, day)); return { y: Math.floor((d - 1) / 12) + 1, m: ((d - 1) % 12) + 1 }; }
  function stamp(day) {
    var x = monthOf(day);
    var years = ['الأولى', 'التانية', 'التالتة', 'الرابعة'];
    return 'السنة ' + years[Math.min(3, x.y - 1)] + ' · ' + MONTHS[x.m - 1];
  }
  function months(n) {
    n = Math.abs(Math.round(n));
    if (n === 0) return '0 شهر';
    if (n === 1) return 'شهر';
    if (n === 2) return 'شهرين';
    if (n <= 10) return n + ' شهور';
    return n + ' شهر';
  }
  function hashStr(s) { var h = 0; for (var i = 0; i < s.length; i++) h = (h * 31 + s.charCodeAt(i)) | 0; return Math.abs(h); }

  function statCell(k) {
    var v = r(S[k]);
    var w = prevStats ? r(prevStats[k]) : v;
    var danger = v < 25 ? ' danger' : '';
    return '<div class="cell' + danger + '">' +
      '<div class="ctop"><span class="cn" style="color:' + statColor(k) + '">' + ic(k) + statName(k) + '</span>' +
      '<span class="cv" data-num="' + k + '">' + w + '<small>%</small></span></div>' +
      '<div class="bar"><span data-k="' + k + '" style="width:' + w + '%;background:' + statColor(k) + '"></span></div>' +
      '<div class="cst">' + N.statusWord(k, v) + '</div>' +
      '</div>';
  }

  function treasuryLine() {
    var d = (N.treasuryDays ? N.treasuryDays(S) : 0);
    var tail = d > 0 ? 'تكفي ' + d + ' يوم' : 'مش مكفية';
    var nd = S.negDays || 0;
    if (S.m < 0) return 'تحت الصفر · ' + Math.min(3, Math.max(1, nd)) + '/3 · ' + tail;
    return 'دخل شهري ' + N.income(S) + ' مليار $';
  }

  function hud() {
    var mv = prevStats ? Math.round(prevStats.m) : Math.round(S.m);
    return '<div class="hud2">' +
      ['p', 'e', 's', 'a', 'r'].map(statCell).join('') +
      '<div class="cell treasury' + (S.m < 0 ? ' neg danger' : '') + '">' +
        '<div class="ctop"><span class="cn" style="color:var(--gold2)">' + ic('treasury') + 'الخزينة</span>' +
        '<span class="cv" data-num="m">' + mv + ' <small>مليار دولار</small></span></div>' +
        '<div class="cst">' + treasuryLine() + '</div>' +
      '</div></div>';
  }

  function realFacts() {
    var c = C();
    var bits = [
      ['سكان', fmtN(c.pop)],
      ['الناتج', fmtN(c.gdp) + ' دولار'],
      ['تضخم', (c.infl || 0) + '%'],
      ['بطالة', (c.unemp || 0) + '%']
    ];
    if (c.cur) bits.push(['العملة', c.cur]);
    return '<div class="realfigs">' + bits.map(function (b) {
      return '<span><i>' + b[0] + '</i><b><bdi dir="ltr">' + b[1] + '</bdi></b></span>';
    }).join('') + '</div>';
  }

  function topbar(showSound) {
    return '<div class="topbar">' +
      '<div class="brand">' + (HAS_FLAG[C().code] ? '<img class="topflag" src="flags/' + C().code.toLowerCase() + '.png" alt="">' : '<span class="icon-crest">' + ic('crest') + '</span>') +
        '<div class="brand-txt"><b>' + C().ar + '</b><i>مكتب الرئيس</i></div></div>' +
      '<div class="tbright">' +
        '<div class="meta-pill">' + ic('clock', 'width:12px;height:12px;stroke:var(--faint);fill:none;stroke-width:1.4') +
          '<span>' + stamp(S.day) + '</span>' +
          '<span class="sep">·</span><span>الفترة</span><b>' + S.term + '</b><span>من ' + N.TERMS + '</span>' +
          '<span class="sep">·</span><span class="cd">فاضل ' + months(Math.max(1, N.TERM_DAYS - (S.day % N.TERM_DAYS || N.TERM_DAYS))) + '</span></div>' +
        '<button class="icon-btn" data-act="charts" aria-label="الأداء">' + ic('trend') + '</button>' +
        '<button class="icon-btn" data-act="menu" aria-label="القايمة">' + ic('settings') + '</button>' +
        (showSound ? '<button class="icon-btn' + (soundOn ? ' on' : '') + '" data-act="sound" aria-label="الصوت">' + ic(soundOn ? 'volume' : 'mute') + '</button>' : '') +
      '</div></div>';
  }

  function streetLine() {
    var keys = [['p','الشعب'],['e','الاقتصاد'],['s','الأمن'],['a','الجيش'],['r','السمعة']];
    var low = keys[0];
    keys.forEach(function (k) { if (S[k[0]] < S[low[0]]) low = k; });
    var v = Math.round(S[low[0]]);
    var pool = v < 35
      ? ['الشارع مش مطمّن على ' + low[1] + ' خالص', low[1] + ' واقف على حرف — النار تحت الرماد', 'الناس بدأت تسأل: ' + low[1] + ' رايح على فين؟']
      : v < 50
      ? ['الكلام في القهاوي كله عن ' + low[1], low[1] + ' مش مطمّن حد، والملفات مفتوحة', 'الشارع بيتكلم عن ' + low[1] + ' أكتر من أي حاجة']
      : ['الشارع متابع ' + low[1] + ' بس مش قلقان', 'الأمور ماشية في ' + low[1] + '، والعين على الباقي'];
    return pool[Math.abs(S.day * 7 + v) % pool.length];
  }

  function ticker() {
    var line = S.headline;
    var TK = (typeof window !== 'undefined' && window.TICKER) || [];
    if (TK.length && (!line || S.day % 3 === 0)) line = TK[S.day % TK.length];
    if (!line) return '';
    return '<div class="ticker"><span class="dot"></span><span class="txt">' + line + '</span></div>';
  }

  function projBar() {
    if (!S.proj) return '';
    var pct = Math.round((1 - S.proj.left / S.proj.days) * 100);
    return '<div class="proj"><div class="ptop">' + ic('project') + '<span>' + S.proj.title + '</span>' +
      '<b>' + (S.proj.left <= 1 ? 'بيكمل الشهر ده' : 'فاضل ' + months(S.proj.left - 1)) + '</b></div>' +
      '<div class="pbar"><span style="width:' + Math.max(4, Math.min(100, pct)) + '%"></span></div></div>';
  }

  function hintHtml(opt) {
    var h = N.hintOf(opt); if (!h.length) return '';
    return '<span class="h">' + h.map(function (x) {
      var cls = x.dir === 'up' ? 'up' : 'dn';
      if (x.cash && x.dir === 'up') cls = 'cash';
      var arrow = x.dir === 'up'
        ? '<path d="M9 14V4M4.6 8.4L9 4l4.4 4.4"/>'
        : '<path d="M9 4v10M4.6 9.6L9 14l4.4-4.4"/>';
      var svg = '<svg viewBox="0 0 18 18">' + arrow + '</svg>';
      return '<span class="hint ' + cls + '">' + svg + (x.strong ? svg : '') + x.name + '</span>';
    }).join('') + '</span>';
  }

  function deltaRows(list) {
    if (!list || !list.length) return '';
    return '<div class="deltas">' + list.map(function (d) {
      var up = d.v > 0;
      var val = d.k === 'm' ? (Math.abs(d.v) + '<small>مليار دولار</small>') : (Math.abs(d.v) + '<small>%</small>');
      return '<div class="d"><span class="n" style="color:' + (d.k === 'm' ? 'var(--gold)' : statColor(d.k)) + '">' +
        ic(d.k === 'm' ? 'treasury' : d.k) + d.name + '</span>' +
        '<span class="v ' + (up ? 'up' : 'dn') + '" dir="ltr">' + (up ? '+' : '−') + val + '</span></div>';
    }).join('') + '</div>';
  }

  function advisorBox(a) {
    if (!a) return '';
    return '<div class="advice">' + ic('advice') + '<div><b>' + a.who + '</b><span>' + a.line + '</span></div></div>';
  }

  function actions(html) { return '<div class="actions">' + html + '</div>'; }

  /* ---------- country list ---------- */
  var HAS_FLAG = { EG:1, SA:1, AE:1, TR:1, MA:1, JO:1, QA:1, KW:1, NG:1, ID:1, KE:1, PK:1 };
  var ART = { EG:'egypt', SA:'saudi-arabia', TR:'turkey', NG:'nigeria', PK:'pakistan', BR:'brazil', GR:'greece', KR:'south-korea' };
  var selOpen = {}, selQuery = '';
  var ORDER = ['EG', 'SA', 'TR', 'NG', 'PK', 'BR', 'GR', 'KR'];

  function allCountries() {
    if (window.__all) return window.__all;
    var crafted = {};
    (window.COUNTRIES || []).forEach(function (c) { crafted[c.code] = c; });
    var list = (window.WB || []).map(function (w) {
      var c = crafted[w.c];
      var cr = N.country(w.c);
      return {
        code: w.c, ar: w.ar, en: w.en, pop: cr.pop || w.pop, gdp: cr.gdp || w.gdp, gdppc: w.gdppc,
        infl: w.infl, unemp: w.unemp, milPct: w.mil, debt: w.debt,
        region: (window.WB_REGIONS || [])[w.r] || '', income: (window.WB_INCOME || [])[w.inc] || '',
        featured: ORDER.indexOf(w.c) !== -1, issues: c ? c.issues : [], cur: c ? c.cur : ''
      };
    });
    (window.COUNTRIES || []).forEach(function (c) {
      if (!list.some(function (x) { return x.code === c.code; })) {
        list.push({ code: c.code, ar: c.ar, en: c.en, pop: c.pop, gdp: c.gdp, gdppc: Math.round(c.gdp / c.pop),
          infl: c.infl, unemp: c.unemp, region: '', income: '', featured: ORDER.indexOf(c.code) !== -1, issues: c.issues, cur: c.cur });
      }
    });
    window.__all = list;
    return list;
  }

  function countryRow(c) {
    var art = ART[c.code];
    var flag = art
      ? '<img class="flag" src="art/flags/' + art + '.svg" alt="" loading="lazy">'
      : (HAS_FLAG[c.code] ? '<img class="flag" src="flags/' + c.code.toLowerCase() + '.png" alt="" loading="lazy">' : '<span class="flagnone">' + String(c.ar).replace(/^ال/, '').slice(0, 1) + '</span>');
    var map = art
      ? '<img class="cmapimg" src="art/maps/' + art + '.svg" alt="" loading="lazy">'
      : ((window.MAPS[c.code]) ? '<svg class="cmap" viewBox="0 0 100 ' + window.MAPS[c.code].h + '" preserveAspectRatio="xMidYMid meet"><path d="' + window.MAPS[c.code].d + '"/></svg>' : '');
    return '<button class="ccard" data-act="ask" data-code="' + c.code + '">' +
      '<span class="flagwrap">' + flag + map + '</span>' +
      '<span class="cinfo"><b>' + c.ar + '</b>' +
        '<span class="cmeta"><bdi dir="ltr">' + fmtN(c.pop) + '</bdi> نسمة · <bdi dir="ltr">' + fmtN(c.gdp) + '</bdi> دولار</span>' +
        '<span class="cissues">' + (c.featured && c.issues && c.issues.length ? c.issues.slice(0, 2).join(' · ') : (c.region || '') + (c.income ? ' · ' + c.income : '')) + '</span></span>' +
      ic('chevron') + '</button>';
  }

  function countryList() {
    var list = allCountries();
    var q = selQuery.trim().toLowerCase();
    if (q) {
      var hits = list.filter(function (c) {
        return c.ar.toLowerCase().indexOf(q) !== -1 || (c.en || '').toLowerCase().indexOf(q) !== -1 || c.code.toLowerCase() === q;
      });
      var shown = hits.slice(0, 30);
      var more = hits.length > 30 ? '<div class="morehint">في ' + (hits.length - 30) + ' بلد تانية — كمّل حروف البحث</div>' : '';
      return '<div class="cgrid">' + (shown.length ? shown.map(countryRow).join('') : '<div class="nores">مفيش بلد بالاسم ده</div>') + '</div>' + more;
    }
    var featured = list.filter(function (c) { return c.featured; }).sort(function (a, b) {
      return ORDER.indexOf(a.code) - ORDER.indexOf(b.code);
    });
    var regions = {};
    list.forEach(function (c) {
      if (c.featured) return;
      var rg = c.region || 'دول تانية';
      (regions[rg] = regions[rg] || []).push(c);
    });
    var out = '<div class="secttl">مختارة بعناية</div><div class="cgrid">' + featured.map(countryRow).join('') + '</div>';
    Object.keys(regions).forEach(function (rg) {
      var open = !!selOpen[rg];
      out += '<button class="rhead" data-act="region" data-region="' + rg + '">' +
        '<span>' + rg + '</span><span class="rcount">' + regions[rg].length + '</span>' +
        '<svg viewBox="0 0 18 18" class="' + (open ? 'rot' : '') + '"><path d="M4.5 7l4.5 4.5L13.5 7"/></svg></button>';
      if (open) out += '<div class="cgrid tight">' + regions[rg].map(countryRow).join('') + '</div>';
    });
    return out;
  }

  function resumeCard(st) {
    var c = N.country(st.country);
    var total = N.TERM_DAYS * N.TERMS;
    var last = (st.history && st.history.length) ? st.history[st.history.length - 1] : null;
    var stats = [['p', 'الشعب'], ['e', 'الاقتصاد'], ['s', 'الأمن'], ['a', 'الجيش'], ['r', 'السمعة']]
      .map(function (x) {
        return '<span class="rs" style="color:' + statColor(x[0]) + '"><i>' + x[1] + '</i><b>' + Math.round(st[x[0]]) + '%</b></span>';
      }).join('');
    var art = ART[c.code];
    var flag = art ? '<img class="rflag" src="art/flags/' + art + '.svg" alt="">'
      : (HAS_FLAG[c.code] ? '<img class="rflag" src="flags/' + c.code.toLowerCase() + '.png" alt="">' : '<span class="rflag ph">' + String(c.ar).replace(/^ال/, '').slice(0, 1) + '</span>');
    return '<div class="resumecard">' +
      '<div class="rhead2">' + flag + '<div><b>' + c.ar + '</b><span>' + stamp(st.day) + ' · الفترة ' + st.term + ' من ' + N.TERMS + '</span></div></div>' +
      (last ? '<div class="rlast"><i>آخر قرار — ' + stamp(last.day) + '</i><span>' + last.title + ' · ' + last.choice + '</span></div>' : '') +
      '<div class="rstats">' + stats + '<span class="rs gold"><i>الخزينة</i><b>' + Math.round(st.m) + ' مليار</b></span></div>' +
      '<button class="btn btn-primary" data-act="resume">كمّل حكمك' + ic('arrow') + '</button>' +
      '<button class="btn btn-quiet" data-act="newCountry">بلد جديدة</button>' +
      '</div>';
  }

  function select() {
    var list = allCountries();
    var saved = loadSave();
    return '<div class="screen sel">' +
      '<div class="topbar"><div class="brand"><span class="icon-crest">' + ic('crest') + '</span>' +
        '<div class="brand-txt"><b>حكم البلدان</b><i>لعبة قرارات</i></div></div>' +
        '<button class="icon-btn" data-act="rules" aria-label="قواعد">' + ic('book') + '</button></div>' +
      '<div class="hero">' +
        '<div class="heroimg" style="background-image:url(art/hero-title.webp)"></div>' +
        '<div class="herotext"><h1>اختار البلد</h1>' +
        '<p>هتحكم بلد حقيقية بأرقامها الحقيقية: سكان، اقتصاد، تضخم، جيش، ومشاكلها اللي على الأرض.</p></div>' +
      '</div>' +
      '<div id="worldmap" class="worldmap"></div>' +
      (saved ? resumeCard(saved) : '') +
      '<div class="searchwrap"><input id="q" class="search" type="search" placeholder="دوّر على بلد — ' + list.length + ' بلد" autocomplete="off" value="' + selQuery.replace(/"/g, '&quot;') + '">' +
        '</div>' +
      '<div class="listnote">آخر بيانات البنك الدولي · السكان والناتج</div>' +
      '<div id="clist">' + countryList() + '</div>' +
      '<p class="fine">الأرقام من البنك الدولي وصندوق النقد ومنظمات تانية (آخر سنة متاحة). اللعبة تقديرية، والقرارات مش منسوبة لأي شخص حقيقي.<br><span class="ver">' + (N.VERSION || '') + ' · ' + list.length + ' بلد · ' + (window.DECISIONS || []).length + ' قرار</span></p>' +
      '</div>';
  }

  /* ---------- game screens ---------- */
  function cleanWho(w) { return String(w || 'مجلس الوزراء').replace(/[\s—–-]+$/, ''); }

  function optionBtn(o, i, act, hideIdx, locked) {
    var need = N.needOf ? N.needOf(S, o) : 0;
    var tail;
    if (locked) tail = '<span class="needline">' + ic('treasury') + 'محتاج ' + need + ' مليار — عندك ' + Math.round(S.m) + '</span>';
    else if (i === hideIdx) tail = '<span class="h"><span class="hint unk">الأثر مش واضح</span></span>';
    else tail = hintHtml(o);
    return '<button class="opt' + (locked ? ' locked' : '') + '" data-act="' + act + '" data-i="' + i + '"' + (locked ? ' disabled' : '') + '>' +
      '<span class="kbd">' + (i + 1) + '</span>' +
      '<span class="t"><span>' + o.t + '</span>' + ic('chevron') + '</span>' + tail + '</button>';
  }
  function hideIdxFor(card) {
    return card.opts.length > 2 ? hashStr(card.id || card.title || '') % card.opts.length : -1;
  }

  function decision() {
    var card = N.findCard(S.cur, S);
    if (!card) {
      for (var tries = 0; tries < 6 && !card; tries++) { S.cur = N.drawCard(S); card = N.findCard(S.cur, S); }
      if (!card) { S.cur = null; }
    }
    if (!card) {
      return '<div class="screen game">' + topbar(false) + '<div class="gleft">' + hud() +
        '<div class="result"><div class="rhead"><div class="rlabel">استرجاع</div><h2>القرار ده مش لاقي ملف</h2></div>' +
        '<div class="rtext">حصلت مشكلة في تحميل القرار. اضغط تحت وكمّل من غير ما تخسر حكمك.</div></div></div>' +
        '<div class="gright">' + actions('<button class="btn btn-primary" data-act="bail">كمّل القرار' + ic('arrow') + '</button>') + '</div></div>';
    }
    var hideIdx = -1; /* الإخفاء اتشال: كل الاختيارات بتظهر بأثرها */
    var locks = N.lockMask ? N.lockMask(S, card) : card.opts.map(function (o) { return N.optionLocked(S, o); });
    var allLocked = locks.length > 0 && locks.every(function (x) { return x; });
    if (allLocked) locks = locks.map(function () { return true; });
    var opts = card.opts.map(function (o, i) { return optionBtn(o, i, 'pick', hideIdx, locks[i]); }).join('');
    if (allLocked) opts = '<button class="opt bailout" data-act="bail" data-i="0"><span class="kbd">0</span>' +
      '<span class="t"><span>اسحب القرار وكمّل</span>' + ic('chevron') + '</span>' +
      '<span class="h"><span class="hint dn">الشعب −2%</span></span></button>';
    return '<div class="screen game">' + topbar(true) +
      '<div class="gleft">' + hud() + realFacts() + ticker() +
        '<div class="card">' +
          '<div class="eyebrow"><span class="who">' + cleanWho(card.who) + '</span><span class="tag">' + (card.tag || 'قرار') + '</span></div>' +
          '<h2>' + (card.title || '') + '</h2><div class="body">' + (card.body || '') + '</div>' +
        '</div>' + projBar() +
      '</div>' +
      '<div class="gright"><div class="opts">' + opts + '</div>' +
        actions('<button class="btn btn-quiet" data-act="bail">انسحاب من القرار (الشعب −2%)</button>' +
          '<div class="dual"><button class="btn btn-quiet" data-act="history">السجل</button>' +
          '<button class="btn btn-quiet" data-act="menu">القايمة</button></div>') +
      '</div></div>';
  }

  function outcome() {
    var r2 = S.lastResult || { title: '', text: '', deltas: [], why: '' };
    var over = !!S.over;
    return '<div class="screen game">' + topbar(true) +
      '<div class="gleft">' + hud() + ticker() +
        '<div class="result">' +
          '<div class="rhead"><div class="rlabel">نتيجة القرار</div><h2>' + r2.title + '</h2></div>' +
          '<div class="rtext">' + r2.text + '</div>' +
          (r2.why ? '<div class="why"><b>اللي هيحصل بعد كده:</b> ' + r2.why + '</div>' : '') +
          (r2.proj ? '<div class="why"><b>مشروع بدأ:</b> ' + r2.proj.title + ' — ' + r2.proj.days + ' شهور، والنتيجة بتظهر آخر المشروع.</div>' : '') +
          deltaRows(r2.deltas) +
        '</div>' + projBar() +
      '</div>' +
      '<div class="gright">' + advisorBox(r2.advisor) +
        actions('<button class="btn btn-primary" data-act="next">' + (over ? 'شوف اللي حصل' : 'القرار التالي') + ic('arrow') + '</button>') +
      '</div></div>';
  }

  function event() {
    var ev = S.pendingEvent; if (!ev) return '';
    if (ev.opts && ev.opts.length) {
      var opts = ev.opts.map(function (o, i) { return optionBtn(o, i, 'pickEvent', -1, false); }).join('');
      return '<div class="screen game">' + topbar(true) +
        '<div class="gleft">' + hud() + ticker() +
          '<div class="card crisis"><div class="eyebrow"><span class="who">حدث طارئ</span><span class="tag">لازم قرار</span></div>' +
            '<h2>' + ev.h + '</h2>' + (ev.report ? '<div class="ereport">' + ev.report + '</div>' : '') + '<div class="body">' + ev.t + '</div></div>' +
        '</div>' +
        '<div class="gright"><div class="opts">' + opts + '</div>' +
          actions('<div class="dual"><button class="btn btn-quiet" data-act="history">السجل</button><button class="btn btn-quiet" data-act="rules">إزاي بتتلعب</button></div>') +
        '</div></div>';
    }
    return '<div class="screen game">' + topbar(true) +
      '<div class="gleft">' + hud() +
        '<div class="result"><div class="rhead"><div class="rlabel">حدث طارئ</div><h2>' + ev.h + '</h2></div>' +
          (ev.report ? '<div class="rtext ereport">' + ev.report + '</div>' : '') +
          '<div class="rtext">' + ev.t + '</div>' + deltaRows(ev.deltas) + '</div>' +
      '</div>' +
      '<div class="gright">' + actions('<button class="btn btn-primary" data-act="next2">' + (S.over ? 'شوف اللي حصل' : 'كمّل') + ic('arrow') + '</button>') + '</div></div>';
  }

  function eventResult() {
    var ev = S.pendingEvent || {};
    var res = ev.resolved || { title: '', text: '', deltas: [] };
    return '<div class="screen game">' + topbar(true) +
      '<div class="gleft">' + hud() + ticker() +
        '<div class="result"><div class="rhead"><div class="rlabel">نتيجة الحدث</div><h2>' + res.title + '</h2></div>' +
          '<div class="rtext">' + res.text + '</div>' +
          (res.why ? '<div class="why"><b>اللي هيحصل بعد كده:</b> ' + res.why + '</div>' : '') +
          deltaRows(res.deltas) + '</div>' +
      '</div>' +
      '<div class="gright">' + advisorBox(res.advisor) +
        actions('<button class="btn btn-primary" data-act="next2">' + (S.over ? 'شوف اللي حصل' : 'القرار التالي') + ic('arrow') + '</button>') + '</div></div>';
  }

  function mercy() {
    var m = S.mercy || { name: 'الشعب', gain: 22 };
    var line = m.m
      ? 'الخزينة وصلت لحد الخطر، ووقفنا الصرف في آخر لحظة قبل ما البلد تتوقف.'
      : m.name + ' كان خلاص بيقع، والبلد وقف معاك في آخر لحظة و' + m.name + ' رجع ' + m.gain + '% بس.';
    return '<div class="screen game">' + topbar(false) +
      '<div class="gleft">' + hud() +
        '<div class="result mercycard"><div class="rhead"><div class="rlabel">لقطة رجوع — مرة واحدة بس</div><h2>الحكم كان قريب يقع</h2></div>' +
          '<div class="rtext">' + line + '</div>' +
          (m.m ? deltaRows([{ k: 'm', v: 10, name: 'الخزينة' }]) : deltaRows([{ k: m.key, v: m.gain, name: m.name }])) +
        '</div>' +
      '</div>' +
      '<div class="gright"><div class="advice">' + ic('alert') + '<div><b>اللي جاي</b><span>الفرصة دي مش هتتكرر. أي مؤشر يرجع صفر تاني = نهاية الحكم فورًا.</span></div></div>' +
        actions('<button class="btn btn-primary" data-act="afterMercy">كمّل الحكم' + ic('arrow') + '</button>') + '</div></div>';
  }

  function election() {
    var el = S.election || { votes: 0, need: 53, passed: false, turnout: 50, term: 1 };
    var rows = [['p', 'الشعب'], ['e', 'الاقتصاد'], ['a', 'الجيش'], ['s', 'الأمن'], ['r', 'السمعة']].map(function (x) {
      return '<div class="row"><span class="l" style="color:' + statColor(x[0]) + '">' + ic(x[0]) +
        '<span style="color:var(--text2)">' + x[1] + '</span></span><b>' + r(S[x[0]]) + '%</b></div>';
    }).join('');
    var gap = el.votes - el.need;
    return '<div class="screen elect">' +
      '<div class="kick">' + (el.term === 1 ? 'محطة المقاعد — برلمانية' : el.term === 2 ? 'الانتخابات الرئاسية' : 'حكم تاريخي') + '</div>' +
      '<h1>' + (el.passed ? 'كسبت الفترة' : 'خسرت الانتخابات') + '</h1>' +
      '<div class="big"><bdi dir="ltr">' + el.votes + '%</bdi></div>' +
      '<p class="sub">نصيبك من الأصوات · محتاج <bdi dir="ltr">' + el.need + '%</bdi> عشان تكمل' +
        ' · ' + (gap >= 0 ? 'زيادة ' + gap + ' نقطة' : 'ناقص ' + Math.abs(gap) + ' نقطة') + '</p>' +
      '<div class="gauge"><div class="track"><div class="fill" id="fill" style="width:0"></div>' +
        '<div class="mark" style="right:' + el.need + '%"></div></div>' +
        '<div class="glabels"><span>0%</span><span>100%</span></div></div>' +
      '<p class="sub turn">نسبة المشاركة في الانتخابات <bdi dir="ltr">' + el.turnout + '%</bdi> — دي نسبة اللي نزلوا، مش شرط الفوز.</p>' +
      '<div class="tally">' + rows + '</div>' +
      actions('<button class="btn ' + (el.passed ? 'btn-primary' : 'btn-secondary') + '" data-act="afterElection">' +
        (el.passed ? 'ابدأ الفترة الجديدة' : 'شوف النهاية') + ic('arrow') + '</button>') +
      '</div>';
  }

  function drawCard() {
    if (!S) return;
    var W = 1080, H = 1350;
    var cv = document.createElement('canvas'); cv.width = W; cv.height = H;
    var g = cv.getContext('2d');
    g.fillStyle = '#0A0C10'; g.fillRect(0, 0, W, H);
    var grad = g.createLinearGradient(0, 0, 0, H);
    grad.addColorStop(0, 'rgba(198,161,91,.16)'); grad.addColorStop(.45, 'rgba(10,12,16,0)');
    g.fillStyle = grad; g.fillRect(0, 0, W, H);
    g.strokeStyle = 'rgba(198,161,91,.35)'; g.lineWidth = 3; g.strokeRect(34, 34, W - 68, H - 68);
    var c = C(), end = (window.ENDINGS || {})[S.over && S.over.reason] || {};
    g.direction = 'rtl'; g.textAlign = 'right'; g.fillStyle = '#F2EFE8';
    g.font = '600 64px system-ui, sans-serif'; g.fillText(c.ar, W - 84, 170);
    g.font = '500 34px system-ui, sans-serif'; g.fillStyle = '#C6A15B';
    g.fillText(end.badge || 'حكم البلدان', W - 84, 226);
    g.font = '700 74px system-ui, sans-serif'; g.fillStyle = '#FBF8F1';
    var title = end.title || 'نهاية الحكم';
    g.fillText(title.slice(0, 22), W - 84, 340);
    g.font = '400 36px system-ui, sans-serif'; g.fillStyle = '#B7BEC9';
    var story = (end.story || '').slice(0, 90);
    g.fillText(story.slice(0, 44), W - 84, 400);
    g.fillText(story.slice(44, 88), W - 84, 448);
    var stats = [['الشعب', S.p], ['الاقتصاد', S.e], ['الأمن', S.s], ['الجيش', S.a], ['السمعة', S.r]];
    var y = 560;
    g.font = '600 32px system-ui, sans-serif';
    stats.forEach(function (st) {
      g.fillStyle = '#B7BEC9'; g.fillText(st[0], W - 84, y);
      g.fillStyle = 'rgba(255,255,255,.08)'; g.fillRect(300, y - 26, 660, 14);
      g.fillStyle = '#C6A15B'; g.fillRect(960 - 660 * (st[1] / 100), y - 26, 660 * (st[1] / 100), 14);
      g.fillStyle = '#F2EFE8'; g.fillText(Math.round(st[1]) + '%', 250, y);
      y += 78;
    });
    g.fillStyle = '#79828F'; g.font = '400 28px system-ui, sans-serif';
    var hist = (S.history || []).slice(-3).map(function (h) { return '• ' + h.title; });
    var hy = y + 40;
    hist.forEach(function (t) { g.fillText(t.slice(0, 40), W - 84, hy); hy += 46; });
    g.fillStyle = '#C6A15B'; g.font = '600 30px system-ui, sans-serif';
    g.fillText('حكم البلدان — ' + c.ar + ' · ' + (S.day || 45) + ' قرار', W - 84, H - 110);
    g.fillStyle = '#59616C'; g.font = '400 24px system-ui, sans-serif';
    g.fillText('galalahmedacc-create.github.io/nile-president-2', W - 84, H - 66);
    cv.toBlob(function (blob) {
      if (!blob) return;
      var url = URL.createObjectURL(blob);
      if (navigator.canShare && navigator.canShare({ files: [new File([blob], 'rule.png', { type: 'image/png' })] })) {
        navigator.share({ files: [new File([blob], 'حكم-' + c.ar + '.png', { type: 'image/png' })], title: 'حكم ' + c.ar }).catch(function () {});
        return;
      }
      var a = document.createElement('a'); a.href = url; a.download = 'حكم-' + c.code + '.png';
      document.body.appendChild(a); a.click(); a.remove();
      setTimeout(function () { URL.revokeObjectURL(url); }, 4000);
    }, 'image/png');
    toast('جهزت الصورة');
  }

  function endReason(o) {
    var names = { people: 'الشعب', economy: 'الاقتصاد', security: 'الأمن', army: 'الجيش', reputation: 'السمعة', money: 'الخزينة' };
    if (o.reason === 'win') return 'كملت ' + N.TERMS + ' فترات — آخر محطة ' + o.votes + '% من ' + o.need + '%';
    if (o.reason === 'money') return 'الخزينة وصلت ' + Math.round(S.m) + ' مليار';
    if (o.reason === 'election') {
      var gap = (o.need || 0) - (o.votes || 0);
      return 'الأصوات ' + o.votes + '% والمطلوب ' + o.need + '% — ناقص ' + gap + ' نقطة';
    }
    var nm = names[o.reason] || o.reason;
    var v = Math.round(S[({ people: 'p', economy: 'e', security: 's', army: 'a', reputation: 'r' })[o.reason]] || 0);
    return nm + ' وصل ' + v + '% — الحد الأدنى للاستمرار أكبر من كده';
  }
  function cmpRows() {
    var c = C(), s0 = N.startStats(c);
    var rows = [['p', 'الشعب'], ['e', 'الاقتصاد'], ['s', 'الأمن'], ['a', 'الجيش'], ['r', 'السمعة']];
    return rows.map(function (x) {
      var from = Math.round(s0[x[0]]), to = Math.round(S[x[0]]), d = to - from;
      var col = d > 0 ? 'var(--ok)' : d < 0 ? 'var(--bad)' : 'var(--muted)';
      return '<div class="cell"><i>' + x[1] + ' ' + from + '% ← ' + to + '%</i><b style="color:' + col + '">' + (d > 0 ? '+' : d < 0 ? '−' : '') + Math.abs(d) + '</b></div>';
    }).join('') + '<div class="cell"><i>الخزينة ' + Math.round(S.m0 || 0) + ' ← ' + Math.round(S.m) + ' مليار</i><b style="color:' + (S.m >= (S.m0 || 0) ? 'var(--ok)' : 'var(--bad)') + '">' + (S.m >= (S.m0 || 0) ? '+' : '−') + Math.abs(Math.round(S.m - (S.m0 || 0))) + '</b></div>';
  }

  function over() {
    var o = S.over || { reason: 'election' };
    var end = (window.ENDINGS || {})[o.reason] || (window.ENDINGS || {}).election;
    var win = o.reason === 'win';
    var cells = [
      ['قرارات في الحكم', S.day], ['فترات كاملة', Math.max(0, S.term - (win ? 0 : 1))],
      ['الشعب', r(S.p) + '%'], ['الاقتصاد', r(S.e) + '%'],
      ['الجيش', r(S.a) + '%'], ['الأمن', r(S.s) + '%'],
      ['السمعة', r(S.r) + '%'], ['الخزينة', r(S.m) + ' مليار دولار']
    ].map(function (c) { return '<div class="cell"><i>' + c[0] + '</i><b>' + c[1] + '</b></div>'; }).join('');
    return '<div class="screen end">' +
      '<div class="badge ' + (win ? 'win' : 'lose') + '">' + end.badge + '</div>' +
      '<h1>' + end.title + '</h1>' +
      '<p class="verdict">' + endReason(o) + '</p>' +
      '<p class="story">' + end.story + '</p>' +
      '<div class="stats">' + cmpRows() + '</div>' +
      actions('<button class="btn btn-primary" data-act="new">حكم جديد' + ic('arrow') + '</button>' +
        '<button class="btn btn-secondary" data-act="share">شارك حكمك' + ic('arrow') + '</button>' +
        '<div class="dual"><button class="btn btn-quiet" data-act="history">السجل</button>' +
        '<button class="btn btn-quiet" data-act="archive">أحكامك السابقة</button></div>') +
      '</div>';
  }

  /* ---------- animation ---------- */
  function animateStats() {
    if (!prevStats) return;
    var from = prevStats, dur = 620, t0 = performance.now();
    function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      ['p', 'e', 'a', 's', 'r', 'm'].forEach(function (key) {
        var to = S[key], fromV = from[key];
        var val = fromV + (to - fromV) * e;
        var numEl = app.querySelector('[data-num="' + key + '"]');
        var barEl = app.querySelector('.bar>span[data-k="' + key + '"]');
        if (numEl) {
          if (key === 'm') numEl.innerHTML = Math.round(val) + ' <small>مليار دولار</small>';
          else numEl.innerHTML = Math.round(val) + '<small>%</small>';
        }
        if (barEl && key !== 'm') barEl.style.width = Math.max(0, Math.min(100, val)) + '%';
      });
      if (k < 1) requestAnimationFrame(step);
      else prevStats = null;
    }
    requestAnimationFrame(step);
  }

  function render() {
    if (S && window.genCards) { try { window.genCards(N.country(S.country)); } catch (e) {} }
    if (!S) {
      app.innerHTML = select(); prevStats = null; loadWorld();
      var sv = loadSave(); if (sv) setTimeout(function () { flyTo(sv.country); }, 120);
      return;
    }
    switch (S.phase) {
      case 'decision': app.innerHTML = decision(); break;
      case 'outcome': app.innerHTML = outcome(); break;
      case 'event': app.innerHTML = event(); break;
      case 'eventResult': app.innerHTML = eventResult(); break;
      case 'mercy': app.innerHTML = mercy(); break;
      case 'election': app.innerHTML = election(); break;
      case 'over': app.innerHTML = over(); break;
      default: app.innerHTML = decision();
    }
    if (S.phase === 'election') {
      var fill = document.getElementById('fill');
      if (fill) setTimeout(function () { fill.style.width = S.election.votes + '%'; }, 90);
      sfx(S.election.passed ? 'win' : 'bad');
    }
    if (S.phase === 'over') { sfx(S.over && S.over.reason === 'win' ? 'win' : 'bad'); archAdd(); }
    animateStats();
    setTimeout(function () {
      var sc = app.querySelector('.screen');
      if (sc) sc.style.animation = 'none';
    }, 340);
    window.scrollTo({ top: 0, behavior: 'smooth' });
    save();
  }

  var worldLoaded = false;
  function loadWorld() {
    var box = document.getElementById('worldmap');
    if (!box || box.getAttribute('data-done')) return;
    box.setAttribute('data-done', '1');
    fetch('art/maps/world.svg').then(function (r) { return r.text(); }).then(function (t) {
      box.innerHTML = t;
      var svg = box.querySelector('svg');
      if (svg) { svg.removeAttribute('width'); svg.removeAttribute('height'); svg.setAttribute('preserveAspectRatio', 'xMidYMid meet'); }
    }).catch(function () { box.style.display = 'none'; });
  }

  var WORLD0 = [-1001, -508, 2002, 1016], worldAnim = null, BBCACHE = {};
  function worldSvg() { var b = document.getElementById('worldmap'); return b ? b.querySelector('svg') : null; }
  function flyTo(code) {
    var svg = worldSvg(); if (!svg) return;
    var art = ART[code];
    var g = art ? svg.querySelector('#map-' + art) : null;
    Array.prototype.forEach.call(svg.querySelectorAll('#playable g'), function (x) { x.classList.remove('on'); });
    if (!g) { animateBox(svg, WORLD0); return; }
    g.classList.add('on');
    /* getBBox مرة واحدة لكل بلد — كل نداء بيعمل reflow، والنتيجة ثابتة */
    var bb = BBCACHE[code];
    if (!bb) { try { bb = BBCACHE[code] = g.getBBox(); } catch (e) { return; } }
    var pad = Math.max(bb.width, bb.height) * 1.9 + 60;
    animateBox(svg, [bb.x + bb.width / 2 - pad, bb.y + bb.height / 2 - pad * 0.62, pad * 2, pad * 1.24]);
  }
  function animateBox(svg, to) {
    var from = (svg.getAttribute('viewBox') || WORLD0.join(' ')).split(/[\s,]+/).map(Number);
    if (from.length !== 4) from = WORLD0.slice();
    var t0 = performance.now(), dur = 520;
    if (worldAnim) cancelAnimationFrame(worldAnim);
    function step(now) {
      var k = Math.min(1, (now - t0) / dur), e = 1 - Math.pow(1 - k, 3);
      var v = from.map(function (f, i) { return f + (to[i] - f) * e; });
      svg.setAttribute('viewBox', v.join(' '));
      if (k < 1) worldAnim = requestAnimationFrame(step);
    }
    worldAnim = requestAnimationFrame(step);
  }

  function snapshot() { prevStats = { p: S.p, e: S.e, a: S.a, s: S.s, r: S.r, m: S.m }; }

  /* ---------- sheets ---------- */
  function openSheet(html) { sheetBody.innerHTML = html; sheet.classList.remove('hidden'); }
  function closeSheet() { sheet.classList.add('hidden'); var svg = worldSvg(); if (svg) { Array.prototype.forEach.call(svg.querySelectorAll('#playable g'), function (x) { x.classList.remove('on'); }); animateBox(svg, WORLD0); } }

  function historySheet() {
    var items = (S && S.history) ? S.history.slice().reverse() : [];
    var body = items.length ? items.map(function (h) {
      return '<div class="li"><div class="dd">' + stamp(h.day) + '</div><div class="cc"><b>' + h.title + '</b><span>' + h.choice + '</span></div></div>';
    }).join('') : '<p>لسه مفيش قرارات اتاخدت.</p>';
    openSheet('<h3>سجل الرئاسة</h3><div class="log">' + body + '</div>' +
      '<div style="height:14px"></div><button class="btn btn-quiet" data-act="closeSheet">اقفل</button>');
  }

  function spark(key, color, label, unit) {
    var raw = (S.series || []).map(function (x) { return x[key]; });
    if (raw.length < 3) {
      return '<div class="chart"><div class="chead"><span class="cl" style="color:' + color + '">' +
        ic(key === 'm' ? 'treasury' : key) + label + '</span><span class="cv" dir="ltr">' + (raw[0] || 0) + '<small>' + unit + '</small></span></div>' +
        '<div class="cwait">الخط هيبدأ يترسم بعد كام قرار</div></div>';
    }
    var data = raw, w = 300, h = 78, pad = 4;
    var min = Math.min.apply(null, data), max = Math.max.apply(null, data);
    if (max - min < 4) { var mid = (max + min) / 2; min = mid - 2; max = mid + 2; }
    var pts = data.map(function (v, i) {
      var x = pad + (i / (data.length - 1)) * (w - pad * 2);
      var y = h - pad - ((v - min) / (max - min)) * (h - pad * 2);
      return [x, y];
    });
    var line = pts.map(function (p, i) { return (i ? 'L' : 'M') + p[0].toFixed(1) + ' ' + p[1].toFixed(1); }).join(' ');
    var area = line + ' L' + pts[pts.length - 1][0].toFixed(1) + ' ' + h + ' L' + pts[0][0].toFixed(1) + ' ' + h + ' Z';
    var last = data[data.length - 1];
    return '<div class="chart">' +
      '<div class="chead"><span class="cl" style="color:' + color + '">' + ic(key === 'm' ? 'treasury' : key) + label + '</span>' +
        '<span class="cv" dir="ltr">' + last + '<small>' + unit + '</small></span></div>' +
      '<svg viewBox="0 0 ' + w + ' ' + h + '" preserveAspectRatio="none" class="csvg">' +
        '<path d="' + area + '" fill="' + color + '" opacity=".08"/>' +
        '<path class="cl' + key + '" d="' + line + '" fill="none" stroke="' + color + '" stroke-width="1.6" stroke-linejoin="round" stroke-linecap="round"/>' +
      '</svg>' +
      '<div class="caxis"><span>' + stamp(1) + '</span><span>' + stamp(S.day) + '</span></div>' +
      '</div>';
  }

  function chartSheet() {
    if (!S || !S.series) { toast('لسه مفيش بيانات كفاية'); return; }
    var body = spark('p', '#58A57E', 'الشعب', '%') +
      spark('e', '#6E93C9', 'الاقتصاد', '%') +
      spark('m', '#C6A15B', 'الخزينة', ' مليار دولار');
    openSheet('<h3>الأداء خلال الفترة</h3>' + body +
      '<p style="margin-top:10px;font-size:10.5px;color:var(--faint)">الخط بيبدأ من أول شهر لحد الشهر الحالي. الأرقام بتتحسب بعد كل قرار.</p>' +
      '<button class="btn btn-quiet" data-act="closeSheet">اقفل</button>');
    setTimeout(function () {
      Array.prototype.forEach.call(sheetBody.querySelectorAll('path[class^="cl"]'), function (p) {
        var len = p.getTotalLength();
        p.style.strokeDasharray = len; p.style.strokeDashoffset = len;
        p.style.transition = 'stroke-dashoffset 1s cubic-bezier(.22,.61,.36,1)';
        requestAnimationFrame(function () { p.style.strokeDashoffset = 0; });
      });
    }, 30);
  }

  function tutorial() {
    openSheet('<h3>قبل ما تبدأ — 4 حاجات بس</h3>' +
      '<div class="tut">' +
        '<div class="tstep"><span class="tn">1</span><div><b>كل شهر قرار واحد</b><span>كارت واحد و3 اختيارات. اقرا، اختار، وخلاص. مفيش مؤقت — إلا الوضع السريع.</span></div></div>' +
        '<div class="tstep"><span class="tn">2</span><div><b>5 مؤشرات + خزينة</b><span>الشعب، الاقتصاد، الجيش، الأمن، السمعة، والخزينة. الخزينة = الفلوس اللي بتصرف منها، ولو خلصت الاختيارات الغالية بتتقفل.</span></div></div>' +
        '<div class="tstep"><span class="tn">3</span><div><b>مش كل أثر واضح</b><span>قبل ما تختار هتشوف اتجاه الأثر بس (فوق/تحت)، والأرقام بتظهر بعد القرار. وبعض القرارات أثرها بيظهر بعد شهور.</span></div></div>' +
        '<div class="tstep"><span class="tn">4</span><div><b>كل 15 قرار محطة انتخابية</b><span>محتاج نصيبك من الأصوات يوصل للحد المطلوب. 3 فترات كاملة = حكم تاريخي، وأي مؤشر يوصل صفر = نهاية الحكم.</span></div></div>' +
      '</div>' +
      '<button class="btn btn-primary" data-act="closeTut" style="margin-top:14px">فهمت، ابدأ</button>' +
      '<div style="height:8px"></div><button class="btn btn-quiet" data-act="rules">التفاصيل الكاملة</button>');
  }

  function rulesSheet() {
    var c = C();
    var rows = [
      ['clock', 'كل قرار = شهر. مفيش شهر بيعدي من غير ما تختار.'],
      ['people', 'المؤشرات: الشعب، الاقتصاد، الجيش، الأمن، السمعة. كل واحد من 0 لـ100.'],
      ['treasury', 'الخزينة بالدولار: بتبدأ ' + N.budgetOf(c) + ' مليار دولار (تقدير 35% من ناتج ' + c.ar + ')، والدخل الشهري حوالي ' + N.income(S || { m0: N.budgetOf(c), e: 55 }) + ' مليار. الاختيار الغالي بيتقفل لو الخزينة مش كفاية.'],
      ['trend', 'مش كل أثر ظاهر. بعض الاختيارات أثرها بيظهر بعد شهور، وبعضها بيفتح مشروع 4 شهور بشريط تقدم.'],
      ['alert', 'بعد كل قرار ممكن يجي حدث طارئ بقراره.'],
      ['ballot', 'كل 15 قرار محطة انتخابية. الحد المطلوب: ' + N.NEEDS.join(' / ') + ' للتلات فترات.'],
      ['check', '3 فترات كاملة = حكم تاريخي. أي مؤشر يوصل صفر = نهاية الحكم.'],
      ['advice', 'مرة واحدة بس في الحكم، لو مؤشر وصل صفر، البلد بيديك لقطة رجوع. بعدها مفيش.']
    ].map(function (x) { return '<div class="rl">' + ic(x[0]) + '<span>' + x[1] + '</span></div>'; }).join('');
    openSheet('<h3>إزاي بتتلعب</h3>' +
      '<div class="rl">' + ic('flag') + '<span><b>' + c.ar + '</b> · ' + fmtN(c.pop) + ' نسمة · الناتج ' + fmtN(c.gdp) + ' دولار · التضخم ' + (c.infl || 0) + '% · البطالة ' + (c.unemp || 0) + '%' + (c.cur ? ' · العملة ' + c.cur : '') + '</span></div>' +
      rows +
      '<p style="margin-top:14px;font-size:10.5px;color:var(--faint)">على الكمبيوتر: 1 / 2 / 3 للاختيار، وEnter أو مسافة للتكميل.</p>' +
      '<button class="btn btn-quiet" data-act="closeSheet">اقفل</button>' +
      '<div style="height:8px"></div><button class="btn btn-quiet" data-act="leaveGame">سيب الحكم وارجع للقائمة</button>');
  }

  function archiveSheet() {
    var list = archList();
    var reasons = { win: 'حكم تاريخي', election: 'خسارة الصندوق', people: 'الشعب', economy: 'الاقتصاد', security: 'الأمن', army: 'الجيش', reputation: 'السمعة', money: 'الخزينة' };
    var body = list.length ? list.map(function (x) {
      return '<div class="li"><div class="dd">' + (x.d || 0) + '</div><div class="cc"><b>' + (N.country(x.c).ar || x.c) + ' — ' + (reasons[x.r] || x.r) + '</b><span>' + (x.mode === 'fast' ? 'جولة سريعة · ' : '') + (x.t || 1) + ' فترات</span></div></div>';
    }).join('') : '<p>لسه مفيش أحكام مسجلة.</p>';
    openSheet('<h3>أحكامك السابقة</h3><div class="log">' + body + '</div><div style="height:14px"></div><button class="btn btn-quiet" data-act="closeSheet">اقفل</button>');
  }

  function menuSheet() {
    openSheet('<h3>القايمة</h3>' +
      '<button class="btn btn-quiet" data-act="rules" style="margin-bottom:8px">إزاي بتتلعب</button>' +
      '<button class="btn btn-quiet" data-act="history" style="margin-bottom:8px">سجل القرارات</button>' +
      '<button class="btn btn-quiet" data-act="charts" style="margin-bottom:8px">الأداء</button>' +
      '<button class="btn btn-quiet" data-act="leaveGame">سيب الحكم وارجع للقائمة</button>' +
      '<div style="height:8px"></div><button class="btn btn-quiet" data-act="closeSheet">اقفل</button>');
  }
  function confirmSheet(code) {
    var c = N.country(code);
    flyTo(code);
    var s0 = N.startStats(c);
    openSheet('<h3>تحكم ' + c.ar + '؟</h3>' +
      '<div class="cfacts">' +
        '<div class="cf"><i>سكان</i><b><bdi dir="ltr">' + fmtN(c.pop) + '</bdi></b></div>' +
        '<div class="cf"><i>الناتج (2025)</i><b><bdi dir="ltr">' + fmtN(c.gdp) + ' $</bdi></b></div>' +
        '<div class="cf"><i>تضخم</i><b><bdi dir="ltr">' + (c.infl || 0) + '%</bdi></b></div>' +
        '<div class="cf"><i>بطالة</i><b><bdi dir="ltr">' + (c.unemp || 0) + '%</bdi></b></div>' +
        '<div class="cf"><i>خزينة البداية</i><b><bdi dir="ltr">' + s0.m + ' مليار دولار</bdi></b></div>' +
        '<div class="cf"><i>العملة</i><b>' + (c.cur || 'دولار') + '</b></div>' +
      '</div>' +
      (c.issues && c.issues.length ? '<p style="margin-top:10px">أهم الملفات: ' + c.issues.slice(0, 3).join(' · ') + '</p>' : '') +
      '<p style="font-size:11px;color:var(--faint)">3 فترات، كل واحدة 15 قرار (سنة وشوية)، ومحطة انتخابية في آخر كل فترة.</p>' +
      '<button class="btn btn-primary" data-act="start" data-code="' + code + '" style="margin-top:8px">ابدأ الحكم' + ic('arrow') + '</button>' +
      '<div style="height:8px"></div><button class="btn btn-quiet" data-act="closeSheet">رجوع للقائمة</button>');
  }

  /* ---------- actions ---------- */
  function stampPress(el) {
    if (!el) return;
    el.classList.add('pressed');
    setTimeout(function () { el.classList.remove('pressed'); }, 180);
  }
  function pick(i) {
    if (!S || S.phase !== 'decision') return;
    snapshot();
    stampPress(document.querySelector('.opt[data-i="' + i + '"]'));
    var res = N.choose(S, i);
    if (!res) { toast('القرار ده مش متاح — الخزينة مش كفاية'); return; }
    sfx('tap');
    render();
  }
  function bail() {
    if (!S || S.phase !== 'decision') return;
    snapshot();
    if (N.bail) N.bail(S); else { S.p = Math.max(0, S.p - 2); S.phase = 'outcome'; }
    render();
  }
  function pickEvent(i) {
    if (!S || S.phase !== 'event') return;
    snapshot();
    var res = N.chooseEvent(S, i);
    if (!res) return;
    sfx('tap');
    render();
  }

  function next() {
    if (!S) return;
    snapshot();
    if (S.phase === 'outcome') N.continueFromOutcome(S);
    else if (S.phase === 'event' || S.phase === 'eventResult') N.continueFromEvent(S);
    else if (S.phase === 'mercy') N.continueFromMercy(S);
    else if (S.phase === 'election') N.continueFromElection(S);
    if (S.phase === 'over') clearSave();
    render();
  }

  function startNew(code) {
    closeSheet();
    code = code || 'EG';
    if (window.loadCountryPack && !(window.COUNTRY_CARDS && window.COUNTRY_CARDS[code])) {
      var go = function () { startNew2(code); };
      window.loadCountryPack(code).then(go, go);
      return;
    }
    startNew2(code);
  }
  function startNew2(code) {
    S = N.newGame(undefined, code || 'EG'); prevStats = null; clearSave(); render();
    try { history.pushState({ g: 1 }, '', location.pathname); } catch (e) {}
    var seen = false;
    try { seen = localStorage.getItem('nile.tut.v2') === '1'; } catch (e) {}
    if (!seen) setTimeout(tutorial, 300);
  }
  function toggleSound() {
    soundOn = !soundOn;
    try { localStorage.setItem(SOUND_KEY, soundOn ? '1' : '0'); } catch (e) {}
    if (soundOn) sfx('tap');
    render();
  }

  app.addEventListener('input', function (e) {
    if (e.target && e.target.id === 'q') {
      selQuery = e.target.value;
      var cl = document.getElementById('clist');
      if (cl) cl.innerHTML = countryList();
    }
  });

  app.addEventListener('click', function (e) {
    var btn = e.target.closest('[data-act]'); if (!btn) return;
    var act = btn.getAttribute('data-act');
    if (act === 'pick') pick(parseInt(btn.getAttribute('data-i'), 10));
    else if (act === 'pickEvent') pickEvent(parseInt(btn.getAttribute('data-i'), 10));
    else if (act === 'next' || act === 'next2' || act === 'afterElection' || act === 'afterMercy') next();
    else if (act === 'new') { S = null; clearSave(); render(); }
    else if (act === 'menu') menuSheet();
    else if (act === 'ask') confirmSheet(btn.getAttribute('data-code'));
    else if (act === 'bail') bail();
    else if (act === 'start') startNew(btn.getAttribute('data-code'));
    else if (act === 'region') {
      var rg = btn.getAttribute('data-region'); selOpen[rg] = !selOpen[rg];
      var cl2 = document.getElementById('clist'); if (cl2) cl2.innerHTML = countryList();
    }
    else if (act === 'resume') {
      S = loadSave();
      if (!S) { render(); return; }
      prevStats = null;
      var away = S.savedAt ? Math.floor((Date.now() - S.savedAt) / 86400000) : 0;
      if (away >= 1 && S.phase === 'decision') {
        var days = Math.min(away, 5);
        for (var i = 0; i < days; i++) { S.m += N.income(S); N.drift(S); }
        S.m += 0;
        S.headline = 'غبت فترة. البلد اتحرك من غيرك، والخزينة دفعت.';
        S.away = days;
      }
      render();
      if (S.away) toast('غبت فترة — الشارع اتكلم');
    }
    else if (act === 'share') drawCard();
    else if (act === 'archive') archiveSheet();
    else if (act === 'history') historySheet();
    else if (act === 'rules') rulesSheet();
    else if (act === 'menu') menuSheet();
    else if (act === 'sound') toggleSound();
    else if (act === 'charts') chartSheet();
    else if (act === 'leaveGame') { save(); closeSheet(); S = null; render(); }
    else if (act === 'newCountry') { save(); closeSheet(); S = null; render(); }
  });

  sheet.addEventListener('click', function (e) {
    if (e.target.classList.contains('sheet-bg')) { closeSheet(); return; }
    var btn = e.target.closest('[data-act]');
    if (!btn) return;
    var act = btn.getAttribute('data-act');
    if (act === 'closeSheet') closeSheet();
    else if (act === 'closeTut') { try { localStorage.setItem('nile.tut.v2', '1'); } catch (err) {} closeSheet(); }
    else if (act === 'rules') rulesSheet();
    else if (act === 'menu') menuSheet();
    else if (act === 'start') startNew(btn.getAttribute('data-code'));
    else if (act === 'leaveGame') { save(); closeSheet(); S = null; render(); }
    else if (act === 'newCountry') { save(); closeSheet(); S = null; render(); }
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSheet(); return; }
    if (!S || !sheet.classList.contains('hidden')) return;
    if ((S.phase === 'decision' || S.phase === 'event') && /^[1-4]$/.test(e.key)) {
      if (S.phase === 'event') {
        var evo = S.pendingEvent && S.pendingEvent.opts;
        if (evo && evo[parseInt(e.key, 10) - 1]) { e.preventDefault(); pickEvent(parseInt(e.key, 10) - 1); }
        return;
      }
      var idx = parseInt(e.key, 10) - 1, card = N.findCard(S.cur, S);
      if (card && card.opts[idx]) { e.preventDefault(); pick(idx); }
    } else if ((S.phase === 'outcome' || S.phase === 'eventResult' || S.phase === 'election' || S.phase === 'mercy') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); next();
    }
  });

  window.addEventListener('popstate', function () {
    if (S && S.phase !== 'over') { save(); S = null; render(); }
  });

  /* ---------- boot ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  app.innerHTML = select();
  loadWorld();
})();
