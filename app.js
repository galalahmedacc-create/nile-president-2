/* الجمهورية — الواجهة */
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
  var I = {
    people: '<circle cx="7" cy="6.2" r="2.3"/><path d="M2.6 14.4c0-2.5 2-4.3 4.4-4.3s4.4 1.8 4.4 4.3"/><path d="M12.2 4.4a2 2 0 010 3.8M13.4 14.4c0-1.6-.5-2.8-1.4-3.6"/>',
    economy: '<path d="M3 14.5V10M7 14.5V6.5M11 14.5V9M15 14.5V3.5"/>',
    army: '<path d="M9 2.6l2 4.1 4.5.6-3.3 3.2.8 4.5L9 13l-4 2 .8-4.5-3.3-3.2L7 6.7z"/>',
    security: '<path d="M9 2.6l5.4 2v4.2c0 3.4-2.2 6-5.4 7.4-3.2-1.4-5.4-4-5.4-7.4V4.6z"/><path d="M6.8 9l1.6 1.7 3-3.2"/>',
    treasury: '<path d="M2.6 6.6h12.8L9 3 2.6 6.6zM4.4 6.6v7M7.4 6.6v7M10.6 6.6v7M13.6 6.6v7M2.6 13.6h12.8"/>',
    chevron: '<path d="M10.5 4.5L5.5 9l5 4.5"/>',
    arrow: '<path d="M14 9H4M7.5 5.5L4 9l3.5 3.5"/>',
    crest: '<path d="M9 2.2L2.4 15.2h13.2z"/><circle cx="9" cy="1.4" r="1.1"/>',
    volume: '<path d="M3.6 7.4h2.6L9.4 4.4v9.2L6.2 10.6H3.6z"/><path d="M12.2 6.6a3.6 3.6 0 010 4.8"/>',
    mute: '<path d="M3.6 7.4h2.6L9.4 4.4v9.2L6.2 10.6H3.6z"/><path d="M12 7.5l3 3M15 7.5l-3 3"/>',
    clock: '<circle cx="9" cy="9" r="6.2"/><path d="M9 5.6V9l2.4 1.4"/>',
    ballot: '<path d="M3 7.5h12M9 2.5l6 3H3zM4.5 7.5V13M13.5 7.5V13M2.5 13.5h13"/>',
    alert: '<path d="M9 3l6.4 11.4H2.6z"/><path d="M9 7.6v3M9 12.6v.6"/>',
    book: '<path d="M3 4.2c2-1 4-1 6 0v10c-2-1-4-1-6 0zM15 4.2c-2-1-4-1-6 0v10c2-1 4-1 6 0z"/>',
    flag: '<path d="M4 15.5V3.2M4 3.6c3-1.4 6 1.4 9 0v5.2c-3 1.4-6-1.4-9 0"/>',
    check: '<path d="M4 9.2l3.4 3.4L14 5.6"/>',
    trend: '<path d="M3 12.5l4-4 3 3 5-5"/><path d="M11.5 6.5H15V10"/>'
  };
  function ic(name, style) { return '<svg viewBox="0 0 18 18"' + (style ? ' style="' + style + '"' : '') + '>' + (I[name] || '') + '</svg>'; }

  /* ---------- persistence ---------- */
  function save() { try { localStorage.setItem(SAVE, JSON.stringify({ st: S, at: Date.now() })); } catch (e) {} }
  function loadSave() {
    try {
      var raw = localStorage.getItem(SAVE); if (!raw) return null;
      var o = JSON.parse(raw);
      if (!o || !o.st || !o.st.v || o.st.phase === 'over') return null;
      if (!o.st.flags) o.st.flags = [];
      return o.st;
    } catch (e) { return null; }
  }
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
    if (n >= 1e9) return (n / 1e9).toFixed(n >= 1e11 ? 0 : 1) + ' مليار';
    if (n >= 1e6) return (n / 1e6).toFixed(1) + ' مليون';
    return String(Math.round(n));
  }
  function statColor(k) { return { p: 'var(--p)', e: 'var(--e)', a: 'var(--a)', s: 'var(--s)' }[k]; }
  function statName(k) { return N.NAMES[k]; }

  function statRow(k) {
    var v = r(S[k]);
    var danger = v < 25 ? ' danger' : '';
    var w = prevStats ? r(prevStats[k]) : v;
    return '<div class="stat' + danger + '">' +
      '<span style="color:' + statColor(k) + ';display:flex">' + ic(k) + '</span>' +
      '<div><div class="nm">' + statName(k) + ' <span style="color:var(--faint);font-size:9.5px">· ' + N.statusWord(k, v) + '</span></div>' +
        '<div class="bar"><span data-k="' + k + '" style="width:' + w + '%;background:' + statColor(k) + '"></span></div></div>' +
      '<div class="num" data-num="' + k + '">' + w + '<small>%</small></div>' +
      '</div>';
  }

  function hud() {
    var mv = prevStats ? Math.round(prevStats.m) : Math.round(S.m);
    return '<div class="hud">' + ['p', 'e', 'a', 's'].map(statRow).join('') +
      '<div class="treasury' + (S.m < 0 ? ' neg' : '') + '">' +
        '<span class="lbl">' + ic('treasury') + ' الخزينة</span>' +
        '<span class="amt" data-num="m">' + mv + '<small>مليار ' + C().cur + '</small></span>' +
      '</div></div>';
  }

  function topbar(showSound) {
    return '<div class="topbar">' +
      '<div class="brand"><img class="topflag" src="flags/' + C().code.toLowerCase() + '.png" alt="">' +
        '<div class="brand-txt"><b>' + C().ar + '</b><i>مكتب الرئيس</i></div></div>' +
      '<div style="display:flex;align-items:center;gap:8px">' +
        '<div class="meta-pill">' + ic('clock', 'width:12px;height:12px;stroke:var(--faint);fill:none;stroke-width:1.4') +
          '<span>اليوم</span><b>' + S.day + '</b>' +
          '<span style="color:var(--line3)">·</span><span>الفترة</span><b>' + S.term + '</b><span>من ' + N.TERMS + '</span></div>' +
        '<button class="icon-btn" data-act="charts" aria-label="الأداء">' + ic('trend') + '</button>' +
        (showSound ? '<button class="icon-btn' + (soundOn ? ' on' : '') + '" data-act="sound" aria-label="الصوت">' + ic(soundOn ? 'volume' : 'mute') + '</button>' : '') +
      '</div></div>';
  }

  function ticker() {
    if (!S.headline) return '';
    return '<div class="ticker"><span class="dot"></span><span class="txt">' + S.headline + '</span></div>';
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
      var val = d.k === 'm' ? (Math.abs(d.v) + '<small>مليار</small>') : (Math.abs(d.v) + '<small>%</small>');
      return '<div class="d"><span class="n" style="color:' + (d.k === 'm' ? 'var(--gold)' : statColor(d.k)) + '">' +
        ic(d.k === 'm' ? 'treasury' : d.k) + d.name + '</span>' +
        '<span class="v ' + (up ? 'up' : 'dn') + '" dir="ltr">' + (up ? '+' : '−') + val + '</span></div>';
    }).join('') + '</div>';
  }

  function actions(html) { return '<div class="actions">' + html + '</div>'; }

  /* ---------- screens ---------- */
  var HAS_FLAG = { EG:1, SA:1, AE:1, TR:1, MA:1, JO:1, QA:1, KW:1, NG:1, ID:1, KE:1, PK:1 };
  var selOpen = {}, selQuery = '';
  var ORDER = ['EG', 'SA', 'AE', 'TR', 'MA', 'JO'];

  function allCountries() {
    if (window.__all) return window.__all;
    var crafted = {};
    (window.COUNTRIES || []).forEach(function (c) { crafted[c.code] = c; });
    var list = (window.WB || []).map(function (w) {
      var c = crafted[w.c];
      return {
        code: w.c, ar: w.ar, en: w.en, pop: w.pop, gdp: w.gdp, gdppc: w.gdppc,
        infl: w.infl, unemp: w.unemp, milPct: w.mil, debt: w.debt,
        region: (window.WB_REGIONS || [])[w.r] || '', income: (window.WB_INCOME || [])[w.inc] || '',
        featured: ORDER.indexOf(w.c) !== -1, issues: c ? c.issues : []
      };
    });
    (window.COUNTRIES || []).forEach(function (c) {
      if (!list.some(function (x) { return x.code === c.code; })) {
        list.push({ code: c.code, ar: c.ar, en: c.en, pop: c.pop, gdp: c.gdp, gdppc: Math.round(c.gdp / c.pop),
          infl: c.infl, unemp: c.unemp, milPct: 0, debt: 0, region: '', income: '', featured: ORDER.indexOf(c.code) !== -1, issues: c.issues });
      }
    });
    window.__all = list;
    return list;
  }

  function countryRow(c) {
    var flag = HAS_FLAG[c.code]
      ? '<img class="flag" src="flags/' + c.code.toLowerCase() + '.png" alt="" loading="lazy">'
      : '<span class="flagnone">' + c.code + '</span>';
    return '<button class="ccard" data-act="start" data-code="' + c.code + '">' +
      '<span class="flagwrap">' + flag +
        ((window.MAPS[c.code]) ? '<svg class="cmap" viewBox="0 0 100 ' + window.MAPS[c.code].h + '" preserveAspectRatio="xMidYMid meet"><path d="' + window.MAPS[c.code].d + '"/></svg>' : '') +
      '</span>' +
      '<span class="cinfo"><b>' + c.ar + '</b>' +
        '<span class="cmeta">' + fmtN(c.pop) + ' نسمة · ' + fmtN(c.gdp) + ' دولار</span>' +
        '<span class="cissues">' + (c.featured && c.issues.length ? c.issues.slice(0, 2).join(' · ') : (c.region || '') + (c.income ? ' · ' + c.income : '')) + '</span></span>' +
      ic('chevron') + '</button>';
  }

  function countryList() {
    var list = allCountries();
    var q = selQuery.trim().toLowerCase();
    if (q) {
      var hits = list.filter(function (c) {
        return c.ar.toLowerCase().indexOf(q) !== -1 || c.en.toLowerCase().indexOf(q) !== -1 || c.code.toLowerCase() === q;
      }).slice(0, 30);
      return '<div class="cgrid">' + (hits.length ? hits.map(countryRow).join('') : '<div class="nores">مفيش بلد بالاسم ده</div>') + '</div>';
    }
    var featured = list.filter(function (c) { return c.featured; }).sort(function (a, b) {
      return ORDER.indexOf(a.code) - ORDER.indexOf(b.code);
    });
    var regions = {};
    list.forEach(function (c) {
      if (c.featured) return;
      var r = c.region || 'دول تانية';
      (regions[r] = regions[r] || []).push(c);
    });
    var out = '<div class="secttl">مختارة بعناية</div><div class="cgrid">' + featured.map(countryRow).join('') + '</div>';
    Object.keys(regions).forEach(function (r) {
      var open = !!selOpen[r];
      out += '<button class="rhead" data-act="region" data-region="' + r + '">' +
        '<span>' + r + '</span><span class="rcount">' + regions[r].length + '</span>' +
        '<svg viewBox="0 0 18 18" class="' + (open ? 'rot' : '') + '"><path d="M4.5 7l4.5 4.5L13.5 7"/></svg></button>';
      if (open) out += '<div class="cgrid tight">' + regions[r].map(countryRow).join('') + '</div>';
    });
    return out;
  }

  function select() {
    var list = allCountries();
    var saved = loadSave();
    return '<div class="screen sel">' +
      '<div class="topbar" style="padding-bottom:4px"><div class="brand"><span class="crest">' + ic('crest') + '</span>' +
        '<div class="brand-txt"><b>حكم البلدان</b><i>لعبة قرارات</i></div></div>' +
        '<button class="icon-btn" data-act="rules" aria-label="قواعد">' + ic('book') + '</button></div>' +
      '<div class="selhead"><h1>اختار البلد</h1>' +
        '<p>هتحكم بلد حقيقية بأرقامها الحقيقية: سكان، اقتصاد، تضخم، جيش، ومشاكلها اللي على الأرض.</p></div>' +
      (saved ? '<button class="btn btn-secondary" data-act="resume" style="margin:0 var(--gut) 12px">كمّل حكمك في ' + N.country(saved.country).ar + ' — يوم ' + saved.day + ic('arrow') + '</button>' : '') +
      '<div class="searchwrap"><input id="q" class="search" type="search" placeholder="دوّر على بلد — ' + list.length + ' بلد" autocomplete="off">' +
        '</div>' +
      '<div id="clist">' + countryList() + '</div>' +
      '<p class="fine">الأرقام من بيانات البنك الدولي (آخر سنة متاحة). اللعبة تقديرية، والقرارات مش منسوبة لأي شخص حقيقي.</p>' +
      '</div>';
  }

  function decision() {
    var card = N.findCard(S.cur); if (!card) return '';
    var opts = card.opts.map(function (o, i) {
      var locked = N.optionLocked(S, o);
      return '<button class="opt' + (locked ? ' locked' : '') + '" data-act="pick" data-i="' + i + '"' + (locked ? ' disabled' : '') + '>' +
        '<span class="kbd">' + (i + 1) + '</span>' +
        '<span class="t"><span>' + o.t + '</span>' + ic('chevron') + '</span>' + hintHtml(o) + '</button>';
    }).join('');
    return '<div class="screen">' + topbar(true) + hud() + ticker() +
      '<div class="card">' +
        '<div class="eyebrow"><span class="who">' + card.who + '</span><span class="tag">' + card.tag + '</span></div>' +
        '<h2>' + card.title + '</h2><div class="body">' + card.body + '</div>' +
      '</div>' +
      '<div class="opts">' + opts + '</div>' +
      actions('<div class="dual"><button class="btn btn-quiet" data-act="history">السجل</button>' +
        '<button class="btn btn-quiet" data-act="rules">إزاي بتتلعب</button></div>') +
      '</div>';
  }

  function outcome() {
    var r2 = S.lastResult || { title: '', text: '', deltas: [], why: '' };
    var over = !!S.over;
    return '<div class="screen">' + topbar(true) + hud() + ticker() +
      '<div class="result">' +
        '<div class="rhead"><div class="rlabel">نتيجة القرار</div><h2>' + r2.title + '</h2></div>' +
        '<div class="rtext">' + r2.text + '</div>' +
        (r2.why ? '<div class="why"><b>اللي هيحصل بعد كده:</b> ' + r2.why + '</div>' : '') +
        deltaRows(r2.deltas) +
      '</div>' +
      actions('<button class="btn btn-primary" data-act="next">' + (over ? 'شوف اللي حصل' : 'اليوم التالي') + ic('arrow') + '</button>') +
      '</div>';
  }

  function event() {
    var ev = S.pendingEvent; if (!ev) return '';
    var label = ev.k === 'good' ? 'خبر حلو' : (ev.k === 'bad' ? 'خبر وحش' : 'خبر');
    return '<div class="screen">' + topbar(true) + hud() +
      '<div class="result">' +
        '<div class="rhead"><div class="rlabel">خبر عاجل · ' + label + '</div><h2>' + ev.h + '</h2></div>' +
        '<div class="rtext">' + ev.t + '</div>' +
        deltaRows(ev.deltas) +
      '</div>' +
      actions('<button class="btn btn-primary" data-act="next2">' + (S.over ? 'شوف اللي حصل' : 'كمّل') + ic('arrow') + '</button>') +
      '</div>';
  }

  function election() {
    var el = S.election || { votes: 0, need: 52, passed: false, turnout: 50, term: 1 };
    var rows = [['p', 'رضا الشارع'], ['e', 'الاقتصاد'], ['a', 'الجيش'], ['s', 'الأمن']].map(function (x) {
      return '<div class="row"><span class="l" style="color:' + statColor(x[0]) + '">' + ic(x[0]) +
        '<span style="color:var(--text2)">' + x[1] + '</span></span><b>' + r(S[x[0]]) + '%</b></div>';
    }).join('');
    return '<div class="screen elect">' +
      '<div class="kick">انتخابات الفترة ' + el.term + '</div>' +
      '<h1>' + (el.passed ? 'كسبت الفترة' : 'خسرت الانتخابات') + '</h1>' +
      '<p class="sub">نسبة المشاركة <bdi dir="ltr">' + el.turnout + '%</bdi> — محتاج <bdi dir="ltr">' + el.need + '%</bdi> على الأقل</p>' +
      '<div class="big"><bdi dir="ltr">' + el.votes + '</bdi><small>%</small></div>' +
      '<div class="gauge"><div class="track"><div class="fill" id="fill" style="width:0"></div>' +
        '<div class="mark" style="right:' + el.need + '%"></div></div>' +
        '<div class="glabels"><span>0%</span><span style="color:var(--bad)">خط الخسارة <bdi dir="ltr">' + el.need + '%</bdi></span><span>100%</span></div></div>' +
      '<div class="tally">' + rows + '</div>' +
      actions('<button class="btn ' + (el.passed ? 'btn-primary' : 'btn-secondary') + '" data-act="afterElection">' +
        (el.passed ? 'ابدأ الفترة الجديدة' : 'شوف النهاية') + ic('arrow') + '</button>') +
      '</div>';
  }

  function over() {
    var o = S.over || { reason: 'election' };
    var end = (window.ENDINGS || {})[o.reason] || (window.ENDINGS || {}).election;
    var win = o.reason === 'win';
    var cells = [
      ['أيام في الحكم', S.day], ['فترات كاملة', Math.max(0, S.term - (win ? 0 : 1))],
      ['رضا الشارع', r(S.p) + '%'], ['الاقتصاد', r(S.e) + '%'],
      ['الجيش', r(S.a) + '%'], ['الأمن', r(S.s) + '%']
    ].map(function (c) { return '<div class="cell"><i>' + c[0] + '</i><b>' + c[1] + '</b></div>'; }).join('');
    return '<div class="screen end">' +
      '<div class="badge ' + (win ? 'win' : 'lose') + '">' + end.badge + '</div>' +
      '<h1>' + end.title + '</h1>' +
      '<p class="story">' + end.story + '</p>' +
      '<div class="stats">' + cells + '</div>' +
      actions('<button class="btn btn-primary" data-act="new">حكم جديد' + ic('arrow') + '</button>' +
        '<button class="btn btn-quiet" data-act="history">السجل الكامل</button>') +
      '</div>';
  }

  /* ---------- animation ---------- */
  function animateStats() {
    if (!prevStats) return;
    var from = prevStats, dur = 620, t0 = performance.now();
    var fields = [['p'], ['e'], ['a'], ['s'], ['m']];
    function step(now) {
      var k = Math.min(1, (now - t0) / dur);
      var e = 1 - Math.pow(1 - k, 3);
      fields.forEach(function (f) {
        var key = f[0], to = S[key], fromV = from[key];
        var val = fromV + (to - fromV) * e;
        var numEl = app.querySelector('[data-num="' + key + '"]');
        var barEl = app.querySelector('.bar>span[data-k="' + key + '"]');
        if (numEl) {
          if (key === 'm') numEl.innerHTML = Math.round(val) + '<small>مليار ' + C().cur + '</small>';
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
    if (!S) { app.innerHTML = select(); prevStats = null; return; }
    switch (S.phase) {
      case 'decision': app.innerHTML = decision(); break;
      case 'outcome': app.innerHTML = outcome(); break;
      case 'event': app.innerHTML = event(); break;
      case 'election': app.innerHTML = election(); break;
      case 'over': app.innerHTML = over(); break;
      default: app.innerHTML = select();
    }
    if (S.phase === 'election') {
      var fill = document.getElementById('fill');
      if (fill) setTimeout(function () { fill.style.width = S.election.votes + '%'; }, 90);
      sfx(S.election.passed ? 'win' : 'bad');
    }
    if (S.phase === 'over') sfx(S.over && S.over.reason === 'win' ? 'win' : 'bad');
    animateStats();
    window.scrollTo({ top: 0, behavior: 'smooth' });
    save();
  }

  function snapshot() { prevStats = { p: S.p, e: S.e, a: S.a, s: S.s, m: S.m }; }

  /* ---------- sheets ---------- */
  function openSheet(html) { sheetBody.innerHTML = html; sheet.classList.remove('hidden'); }
  function closeSheet() { sheet.classList.add('hidden'); }

  function historySheet() {
    var items = (S && S.history) ? S.history.slice().reverse() : [];
    var body = items.length ? items.map(function (h) {
      return '<div class="li"><div class="dd">يوم ' + h.day + '</div><div class="cc"><b>' + h.title + '</b><span>' + h.choice + '</span></div></div>';
    }).join('') : '<p>لسه مفيش قرارات اتاخدت.</p>';
    openSheet('<h3>سجل الرئاسة</h3><div class="log">' + body + '</div>' +
      '<div style="height:14px"></div><button class="btn btn-quiet" data-act="closeSheet">اقفل</button>');
  }

  function spark(key, color, label, unit) {
    var raw = (S.series || []).map(function (x) { return x[key]; });
    if (raw.length < 3) {
      return '<div class="chart"><div class="chead"><span class="cl" style="color:' + color + '">' +
        ic(key === 'm' ? 'treasury' : key) + label + '</span><span class="cv" dir="ltr">' + (raw[0] || 0) + '<small>' + unit + '</small></span></div>' +
        '<div class="cwait">الخط هيبدأ يترسم بعد كام يوم من الحكم</div></div>';
    }
    var data = raw;
    var w = 300, h = 78, pad = 4;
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
      '<div class="caxis"><span>يوم 1</span><span>يوم ' + S.day + '</span></div>' +
      '</div>';
  }

  function chartSheet() {
    if (!S || !S.series) { toast('لسه مفيش بيانات كفاية'); return; }
    var body = spark('p', '#58A57E', 'رضا الشارع', '%') +
      spark('e', '#6E93C9', 'الاقتصاد', '%') +
      spark('m', '#C6A15B', 'الخزينة', ' مليار');
    openSheet('<h3>الأداء خلال الفترة</h3>' + body +
      '<p style="margin-top:10px;font-size:10.5px;color:var(--faint)">الخط بيبدأ من يوم 1 لحد النهاردة. الأرقام بتتحسب بعد كل يوم.</p>' +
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
    openSheet('<h3>قبل ما تبدأ — ٣ حاجات بس</h3>' +
      '<div class="tut">' +
        '<div class="tstep"><span class="tn">1</span><div><b>كل يوم قرار واحد</b><span>اقرا الكارت، واختار من ٢ أو ٣ اختيارات. مفيش مؤقت، ومفيش تعقيد.</span></div></div>' +
        '<div class="tstep"><span class="tn">2</span><div><b>٥ أرقام بتتحرك</b><span>رضا الشارع، الاقتصاد، الجيش، الأمن، والخزينة. الشرائط الصغيرة تحت كل اختيار بتقول إيه اللي هيزيد وإيه اللي هيقل.</span></div></div>' +
        '<div class="tstep"><span class="tn">3</span><div><b>كل ١٥ يوم انتخابات</b><span>محتاج رضا الشارع يكفي. ٣ فترات كاملة = حكم تاريخي، وأي رقم يوصل صفر = نهاية الحكم.</span></div></div>' +
      '</div>' +
      '<button class="btn btn-primary" data-act="closeSheet" style="margin-top:14px">فهمت، ابدأ</button>' +
      '<div style="height:8px"></div><button class="btn btn-quiet" data-act="rules">التفاصيل الكاملة</button>');
  }

  function rulesSheet() {
    var rows = [
      ['clock', 'كل يوم بيجيلك قرار واحد. مفيش يوم بيعدي من غير ما تختار.'],
      ['people', 'الأرقام اللي تحت بتتحرك على طول: رضا الشارع، الاقتصاد، الجيش، الأمن، والخزينة.'],
      ['trend', 'قبل ما تختار، الشرائط الصغيرة بتقول إيه اللي هيزيد وإيه اللي هيقل — بس مش بالظبط كام.'],
      ['alert', 'بعد كل قرار ممكن يجي خبر عاجل يغيّر الحساب من غير ما يسألك.'],
      ['ballot', 'كل ١٥ يوم انتخابات. النتيجة بتحسب من الأربعة مؤشرات، ورضا الشارع هو الأثقل.'],
      ['check', '٣ فترات كاملة = حكم تاريخي. أي مؤشر يوصل صفر = نهاية الحكم، وممكن تخسر الانتخابات كمان.'],
      ['book', 'مرة واحدة في الحكم، لو أي مؤشر وصل صفر، البلد بتديك فرصة رجوع أخيرة.']
    ].map(function (x) { return '<div class="rl">' + ic(x[0]) + '<span>' + x[1] + '</span></div>'; }).join('');
    openSheet('<h3>إزاي بتتلعب</h3>' +
      '<div class="rl">' + ic('flag') + '<span>انت بتحكم <b>' + C().ar + '</b> · ' + fmtN(C().pop) + ' نسمة · الناتج ' + fmtN(C().gdp) + ' دولار · التضخم ' + C().infl + '% · البطالة ' + C().unemp + '%</span></div>' +
      rows +
      '<p style="margin-top:14px;font-size:10.5px;color:var(--faint)">على الكمبيوتر: 1 / 2 / 3 للاختيار، وEnter أو مسافة للتكميل.</p>' +
      '<button class="btn btn-quiet" data-act="closeSheet">اقفل</button>' +
      '<div style="height:8px"></div><button class="btn btn-quiet" data-act="changeCountry">تغيير البلد (هيبدأ حكم جديد)</button>');
  }

  /* ---------- actions ---------- */
  function pick(i) {
    if (!S || S.phase !== 'decision') return;
    snapshot();
    var res = N.choose(S, i);
    if (!res) { toast('القرار ده مش متاح'); return; }
    sfx('tap');
    render();
  }
  function next() {
    if (!S) return;
    snapshot();
    if (S.phase === 'outcome') N.continueFromOutcome(S);
    else if (S.phase === 'event') N.continueFromEvent(S);
    else if (S.phase === 'election') N.continueFromElection(S);
    if (S.phase === 'over') clearSave();
    render();
  }
  function startNew(code) {
    S = N.newGame(undefined, code || 'EG'); prevStats = null; clearSave(); render();
    var seen = false;
    try { seen = localStorage.getItem('nile.tut.v1') === '1'; } catch (e) {}
    if (!seen) { setTimeout(tutorial, 260); try { localStorage.setItem('nile.tut.v1', '1'); } catch (e) {} }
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
    else if (act === 'next' || act === 'next2' || act === 'afterElection') next();
    else if (act === 'new') { S = null; clearSave(); render(); }
    else if (act === 'start') startNew(btn.getAttribute('data-code'));
    else if (act === 'region') {
      var r = btn.getAttribute('data-region'); selOpen[r] = !selOpen[r];
      var cl = document.getElementById('clist'); if (cl) cl.innerHTML = countryList();
    }
    else if (act === 'resume') { S = loadSave(); if (!S) { render(); return; } prevStats = null; render(); }
    else if (act === 'history') historySheet();
    else if (act === 'rules') rulesSheet();
    else if (act === 'sound') toggleSound();
    else if (act === 'charts') chartSheet();
    else if (act === 'changeCountry') { closeSheet(); S = null; clearSave(); render(); }
  });

  sheet.addEventListener('click', function (e) {
    if (e.target.classList.contains('sheet-bg')) { closeSheet(); return; }
    var btn = e.target.closest('[data-act]');
    if (btn && btn.getAttribute('data-act') === 'closeSheet') closeSheet();
  });

  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { closeSheet(); return; }
    if (!S || !sheet.classList.contains('hidden')) return;
    if (S.phase === 'decision' && /^[1-4]$/.test(e.key)) {
      var idx = parseInt(e.key, 10) - 1, card = N.findCard(S.cur);
      if (card && card.opts[idx]) { e.preventDefault(); pick(idx); }
    } else if ((S.phase === 'outcome' || S.phase === 'event' || S.phase === 'election') && (e.key === 'Enter' || e.key === ' ')) {
      e.preventDefault(); next();
    }
  });

  /* ---------- boot ---------- */
  if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', function () { navigator.serviceWorker.register('sw.js').catch(function () {}); });
  }
  app.innerHTML = select();
})();
