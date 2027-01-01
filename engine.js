/* جمهورية النيل — المحرك (منطق اللعبة، بدون DOM) */
(function (root) {
  'use strict';

  var TERM_DAYS = 15;
  var TERMS = 3;
  var START = { p: 62, e: 58, a: 62, s: 58, m: 140 };
  var KEYS = ['p', 'e', 'a', 's'];
  var NAMES = { p: 'الشعب', e: 'الاقتصاد', a: 'الجيش', s: 'الأمن', m: 'الخزينة' };
  var NEEDS = [53, 58, 63];

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function rnd(st) {
    st.rng = (st.rng + 0x6D2B79F5) | 0;
    var t = st.rng;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  function shuffled(st, arr) {
    var a = arr.slice();
    for (var i = a.length - 1; i > 0; i--) {
      var j = Math.floor(rnd(st) * (i + 1));
      var tmp = a[i]; a[i] = a[j]; a[j] = tmp;
    }
    return a;
  }
  function country(code) {
    var list = root.COUNTRIES || [];
    for (var i = 0; i < list.length; i++) if (list[i].code === code) return list[i];
    var wb = root.WB || [];
    for (var j = 0; j < wb.length; j++) {
      if (wb[j].c === code) {
        var w = wb[j];
        return {
          code: w.c, ar: w.ar, en: w.en, mono: w.c,
          pop: w.pop, gdp: w.gdp, gdppc: w.gdppc, infl: w.infl, unemp: w.unemp,
          milPct: w.mil, mil: 0, debt: w.debt, milpers: 0,
          region: (root.WB_REGIONS || [])[w.r] || '', income: (root.WB_INCOME || [])[w.inc] || '',
          cur: 'دولار', exp: '', issues: [], featured: false
        };
      }
    }
    return list[0];
  }
  function allDecisions() { return (root.DECISIONS || []).map(function (d) { return d.id; }); }
  function pool(st) {
    var base = (root.DECISIONS || []).filter(function (c) { return !c.c || c.c === st.country; });
    var extra = (root.COUNTRY_CARDS && root.COUNTRY_CARDS[st.country]) || [];
    var made = [];
    var crafted = (root.COUNTRIES || []).some(function (c) { return c.code === st.country; });
    if (!crafted && root.genCards) made = root.genCards(country(st.country));
    return base.concat(extra, made);
  }
  function startStats(c) {
    var gdpPc = c.gdp / c.pop;
    var people = 62 - (c.infl >= 20 ? 8 : c.infl >= 10 ? 4 : 0) - (c.unemp >= 15 ? 7 : c.unemp >= 9 ? 4 : 0);
    var economy = 60 - (c.infl >= 20 ? 9 : c.infl >= 10 ? 5 : c.infl >= 5 ? 2 : 0) - (gdpPc < 3000 ? 6 : gdpPc < 8000 ? 2 : 0);
    var army = c.milpers ? 46 + Math.min(28, c.milpers / 35000) : 44 + Math.min(30, (c.milPct || 1.5) * 3.6);
    var security = 60 - (c.unemp >= 15 ? 6 : 0) - (c.pop > 200000000 ? 2 : 0);
    return { p: clamp(people, 42, 70), e: clamp(economy, 40, 74), a: clamp(army, 46, 80), s: clamp(security, 46, 66), m: 140 };
  }
  function allCrises() { return (root.CRISES || []).map(function (d) { return d.id; }); }
  function allEvents() { return (root.EVENTS || []).map(function (d) { return d.id; }); }
  function byId(list, id) {
    for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i];
    return null;
  }
  function findCard(id) {
    var hit = byId(root.DECISIONS || [], id) || byId(root.CRISES || [], id);
    if (hit) return hit;
    var cc = root.COUNTRY_CARDS || {};
    for (var k in cc) { hit = byId(cc[k], id); if (hit) return hit; }
    return null;
  }
  function findEvent(id) { return byId(root.EVENTS || [], id); }

  function consequence(e) {
    var p = e.p || 0, ec = e.e || 0, a = e.a || 0, s2 = e.s || 0, m = e.m || 0, parts = [];
    if (m <= -25) parts.push('الفاتورة هتظهر في الموازنة الشهر الجاي');
    else if (m <= -10) parts.push('الخزينة هتتحمل جزء من التكلفة');
    if (p <= -6) parts.push('الشارع هيزعل النهاردة ومش هينسى بسرعة');
    else if (p >= 6) parts.push('الناس هتحس بالفرق في حياتها اليومية');
    if (ec <= -5) parts.push('الأسعار في السوق هتتأثر قبل آخر الشهر');
    else if (ec >= 5) parts.push('تحسن الاقتصاد بياخد وقت قبل ما يوصل للبيوت');
    if (s2 <= -4) parts.push('الإحساس بالأمان بينزل قبل ما الأرقام تنزل');
    else if (s2 >= 5) parts.push('الشارع هيتنفس، والناس بتقيس الأمان بالإحساس');
    if (a <= -4) parts.push('المؤسسة العسكرية هتسجل الموقف');
    else if (a >= 5) parts.push('الجيش هيسندك، بس ده مش بيجيب أصوات');
    if (!parts.length) parts.push('قرار محدود الأثر، بس كل حاجة بتتحسب');
    return parts.slice(0, 2).join('، و') + '.';
  }

  function statusWord(k, v) {
    var table = {
      p: ['خطير', 'متوتر', 'متوسط', 'كويس', 'قوي'],
      e: ['منهار', 'متعثر', 'متوسط', 'مستقر', 'قوي'],
      a: ['متصدع', 'متوتر', 'متوسط', 'متماسك', 'قوي'],
      s: ['فلتان', 'متعثر', 'متوسط', 'آمن', 'محكم']
    }[k] || ['', '', '', '', ''];
    if (v < 30) return table[0];
    if (v < 45) return table[1];
    if (v < 60) return table[2];
    if (v < 75) return table[3];
    return table[4];
  }

  function newGame(seed, code) {
    seed = (seed === undefined || seed === null) ? (Date.now() % 2147483647) : seed;
    var c = country(code || 'EG');
    var start = startStats(c);
    var st = {
      v: 2, seed: seed, rng: seed | 0, country: c.code,
      day: 1, term: 1,
      p: start.p, e: start.e, a: start.a, s: start.s, m: start.m,
      deck: [], cdeck: [], evdeck: [],
      phase: 'decision', cur: null, pendingEvent: null, over: null, mercy: false, flags: [], seen: [], forced: [],
      election: null, history: [], series: [{ d: 1, p: start.p, e: start.e, m: start.m }], headline: 'بدأت فترتك الأولى في ' + c.ar + '. البلد مستنية أول قرار.'
    };
    st.cur = drawCard(st);
    return st;
  }

  function eligible(st, list) {
    var f = st.flags || [], seen = st.seen || [];
    return list.filter(function (c) {
      if (seen.indexOf(c.id) !== -1) return false;
      if (c.if && f.indexOf(c.if) === -1) return false;
      if (c.unless && f.indexOf(c.unless) !== -1) return false;
      return true;
    });
  }
  function markSeen(st, id) { if (!st.seen) st.seen = []; if (st.seen.indexOf(id) === -1) st.seen.push(id); }
  function drawCard(st) {
    if (st.forced && st.forced.length) {
      var forcedId = st.forced.shift();
      markSeen(st, forcedId);
      return forcedId;
    }
    var crisis = rnd(st) < 0.24;
    if (crisis) {
      if (!st.cdeck.length) st.cdeck = shuffled(st, eligible(st, root.CRISES || []).map(function (c) { return c.id; }));
      if (!st.cdeck.length) st.cdeck = shuffled(st, allCrises());
      var cid = st.cdeck.shift(); markSeen(st, cid); return cid;
    }
    if (!st.deck.length) st.deck = shuffled(st, eligible(st, pool(st)).map(function (c) { return c.id; }));
    if (!st.deck.length) st.deck = shuffled(st, allDecisions());
    var did = st.deck.shift(); markSeen(st, did); return did;
  }

  function applyEffects(st, e) {
    if (!e) return;
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i];
      if (typeof e[k] === 'number') st[k] = clamp(st[k] + e[k], 0, 100);
    }
    if (typeof e.m === 'number') st.m = Math.max(-200, st.m + e.m);
  }

  function deltaList(e) {
    var out = [];
    ['p', 'e', 'a', 's', 'm'].forEach(function (k) {
      if (e && typeof e[k] === 'number' && e[k] !== 0) out.push({ k: k, v: e[k], name: NAMES[k] });
    });
    return out;
  }

  var MERCY = {
    people: 'الشعب كان هيخرج عليك، بس مليون واحد نزلوا يدعموك في آخر لحظة. رجعت من على الحافة.',
    economy: 'البنك المركزي لقى تمويل طارئ في آخر ساعة. الاقتصاد رجع يتنفس، بس الدين ده هيتحسب.',
    security: 'الأجهزة شدّت الحزام في آخر لحظة والقوات الخاصة نزلت الشارع. الأمن رجع بالعافية.',
    army: 'القيادة العسكرية قالت إنها «هتديك فرصة أخيرة». الجيش رجع يقف معاك... مؤقتًا.',
    money: 'لقيت قرض طوارئ من دولة صديقة. الخزينة اتنفست، والدين اتحوّل لملف مفتوح.'
  };

  function checkEnd(st) {
    var r = null;
    if (st.p <= 0) r = 'people';
    else if (st.e <= 0) r = 'economy';
    else if (st.s <= 0) r = 'security';
    else if (st.a <= 0) r = 'army';
    else if (st.m <= -60) r = 'money';
    if (!r) return null;
    if (!st.mercy && st.day > 2) {
      // فرصة واحدة في الحكم: الشارع أو الأجهزة بيدّوك لقطة رجوع
      st.mercy = true;
      if (r === 'money') { st.m = -20; }
      else { st[r] = 22; }
      st.pendingEvent = { id: 'mercy', h: 'لقطة رجوع', t: MERCY[r], k: 'good', deltas: [{ k: r, v: (r === 'money' ? 40 : 22), name: NAMES[r] }] };
      st.headline = 'الحكم كان قريب يقع... ووقف تاني.';
      return null;
    }
    st.over = { reason: r, day: st.day, term: st.term };
    return r;
  }

  function optionLocked(st, opt) {
    return typeof opt.need === 'number' && st.m < opt.need;
  }

  function choose(st, idx) {
    var card = findCard(st.cur);
    if (!card) return null;
    var opt = card.opts[idx];
    if (!opt || optionLocked(st, opt)) return null;
    applyEffects(st, opt.e);
    if (opt.f) {
      if (!st.flags) st.flags = [];
      if (st.flags.indexOf(opt.f) === -1) {
        st.flags.push(opt.f);
        var chain = pool(st).filter(function (c) { return c.if === opt.f && (st.seen || []).indexOf(c.id) === -1; });
        if (chain.length) {
          if (!st.forced) st.forced = [];
          st.forced.push(chain[Math.floor(rnd(st) * chain.length)].id);
        }
      }
    }
    var res = { title: opt.t, text: opt.out, deltas: deltaList(opt.e), why: consequence(opt.e) };
    st.history.push({ day: st.day, term: st.term, title: card.title, choice: opt.t, deltas: res.deltas });
    st.headline = card.title + ' — ' + opt.t;
    checkEnd(st);

    if (!st.over && !st.pendingEvent && rnd(st) < 0.4) {
      if (!st.evdeck.length) st.evdeck = shuffled(st, allEvents());
      var ev = findEvent(st.evdeck.shift());
      if (ev) {
        applyEffects(st, ev.e);
        st.pendingEvent = { id: ev.id, h: ev.h, t: ev.t, k: ev.k, deltas: deltaList(ev.e) };
        st.headline = ev.h;
        checkEnd(st);
      }
    }
    st.phase = 'outcome';
    st.lastResult = res;
    return res;
  }

  function income(st) {
    return Math.round(3 + st.e * 0.07);
  }
  // الحكم بياكل من رصيدك كل يوم: كل ما الفترة تتقدم، التعب بيزيد
  function drift(st) {
    var k = 0.85 + 0.22 * (st.term - 1);
    st.p = clamp(st.p - (0.4 + st.p * 0.022) * k, 0, 100);
    st.e = clamp(st.e - (0.35 + st.e * 0.018) * k, 0, 100);
    st.s = clamp(st.s - (0.25 + st.s * 0.014) * k, 0, 100);
    st.a = clamp(st.a - (0.2 + st.a * 0.012) * k, 0, 100);
  }


  function advance(st) {
    st.pendingEvent = null;
    // إيرادات الدولة اليومية: بتزيد كل ما الاقتصاد يبقى أحسن
    st.m += income(st);
    drift(st);
    if (!st.series) st.series = [];
    st.series.push({ d: st.day, p: Math.round(st.p), e: Math.round(st.e), m: Math.round(st.m) });
    if (st.m < 0) st.e = clamp(st.e - 1.2, 0, 100);
    if (checkEnd(st)) { st.phase = 'over'; return; }
    if (st.day % TERM_DAYS === 0) {
      runElection(st);
    } else {
      st.day += 1;
      st.cur = drawCard(st);
      st.phase = 'decision';
    }
  }

  function runElection(st) {
    var votes = Math.round(0.55 * st.p + 0.18 * st.e + 0.14 * st.s + 0.13 * st.a);
    votes = clamp(votes, 0, 100);
    var need = NEEDS[Math.min(st.term - 1, NEEDS.length - 1)];
    var passed = votes >= need;
    st.election = { votes: votes, need: need, passed: passed, term: st.term, turnout: 40 + Math.round(rnd(st) * 25) };
    if (!passed) {
      var weakest = 'election';
      var low = 100;
      KEYS.forEach(function (k) { if (st[k] < low) { low = st[k]; weakest = { p: 'people', e: 'economy', a: 'army', s: 'security' }[k]; } });
      st.over = { reason: low < 38 ? weakest : 'election', day: st.day, term: st.term, votes: votes, need: need };
    }
    st.phase = 'election';
  }

  function continueFromOutcome(st) {
    if (st.over) { st.phase = 'over'; return; }
    if (st.pendingEvent) { st.phase = 'event'; return; }
    advance(st);
  }
  function continueFromEvent(st) {
    if (st.over) { st.phase = 'over'; return; }
    advance(st);
  }
  function continueFromElection(st) {
    if (!st.election) { st.phase = 'decision'; return; }
    if (!st.election.passed) { st.phase = 'over'; return; }
    if (st.term >= TERMS) {
      st.over = { reason: 'win', day: st.day, term: st.term, votes: st.election.votes, need: st.election.need };
      st.phase = 'over';
      return;
    }
    st.term += 1;
    st.day += 1;
    st.p = clamp(st.p + 3, 0, 100);
    st.election = null;
    st.cur = drawCard(st);
    st.phase = 'decision';
  }

  function hintOf(opt) {
    var out = [];
    ['p', 'e', 'a', 's'].forEach(function (k) {
      var v = opt.e && opt.e[k];
      if (typeof v === 'number' && v !== 0) {
        out.push({ k: k, dir: v > 0 ? 'up' : 'dn', strong: Math.abs(v) >= 6, name: NAMES[k] });
      }
    });
    out.sort(function (x, y) { return (y.strong ? 1 : 0) - (x.strong ? 1 : 0); });
    if (opt.e && typeof opt.e.m === 'number' && opt.e.m !== 0) {
      out.push({ k: 'm', dir: opt.e.m > 0 ? 'up' : 'dn', strong: Math.abs(opt.e.m) >= 20, name: NAMES.m, cash: true });
    }
    return out;
  }

  root.NILE = {
    TERM_DAYS: TERM_DAYS, TERMS: TERMS, START: START, KEYS: KEYS, NAMES: NAMES, NEEDS: NEEDS,
    income: income, drift: drift, country: country, pool: pool, startStats: startStats, consequence: consequence, statusWord: statusWord, eligible: eligible, newGame: newGame, drawCard: drawCard, choose: choose, advance: advance, runElection: runElection,
    continueFromOutcome: continueFromOutcome, continueFromEvent: continueFromEvent,
    continueFromElection: continueFromElection, checkEnd: checkEnd, hintOf: hintOf,
    optionLocked: optionLocked, findCard: findCard, findEvent: findEvent, deltaList: deltaList
  };
})(typeof window !== 'undefined' ? window : globalThis);
