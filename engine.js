/* حكم البلدان — المحرك (منطق اللعبة، بدون DOM) */
(function (root) {
  'use strict';

  var TERM_DAYS = 15;
  var TERMS = 3;
  var KEYS = ['p', 'e', 'a', 's', 'r'];
  var NAMES = { p: 'الشعب', e: 'الاقتصاد', a: 'الجيش', s: 'الأمن', r: 'السمعة', m: 'الخزينة' };
  var REASON_KEY = { people: 'p', economy: 'e', security: 's', army: 'a', reputation: 'r' };
  var NEEDS = [53, 53, 52];
  var BUDGET_MIN = 60, BUDGET_MAX = 180;
  var GAIN = 0.50, LOSS = 1.60;
  var SAT = 62, SAT_DECAY = 0.33, FLOOR = 42, FLOOR_GAIN = 0.3;
  var CRISIS_P = 0.28, EVENT_P = 0.48;
  var MERCY_GAIN = 12;
  var INC_BASE = 0.033;
  var MONEY_SCALE = 1.0, MONEY_EXP = 1.0, REF_BUDGET = 136;
  function mscOf(st) { return MONEY_SCALE * Math.pow(((st && st.m0) || REF_BUDGET) / REF_BUDGET, MONEY_EXP); }
  var BUDGET_SHARE = 0.35; /* نصيب الخزينة من الناتج السنوي (تقدير اللعبة) */

  var ADVISORS = [
    { id: 'fin', name: 'وزير المالية', k: 'm' },
    { id: 'int', name: 'وزير الداخلية', k: 's' },
    { id: 'def', name: 'وزير الدفاع', k: 'a' },
    { id: 'med', name: 'المتحدث الحكومي', k: 'p' },
    { id: 'fx', name: 'وزيرة الخارجية', k: 'r' },
    { id: 'eco', name: 'محافظ البنك المركزي', k: 'e' }
  ];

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
  function byId(list, id) { for (var i = 0; i < list.length; i++) if (list[i].id === id) return list[i]; return null; }

  function country(code) {
    var list = root.COUNTRIES || [];
    for (var i = 0; i < list.length; i++) if (list[i].code === code) return list[i];
    var wb = root.WB || [];
    for (var j = 0; j < wb.length; j++) {
      if (wb[j].c === code) {
        var w = wb[j];
        return {
          code: w.c, ar: w.ar, en: w.en, pop: w.pop, gdp: w.gdp, gdppc: w.gdppc,
          infl: w.infl, unemp: w.unemp, milPct: w.mil, debt: w.debt, milpers: 0, mil: 0,
          region: (root.WB_REGIONS || [])[w.r] || '', income: (root.WB_INCOME || [])[w.inc] || '',
          cur: 'دولار', exp: '', issues: [], featured: false
        };
      }
    }
    return list[0];
  }

  function budgetOf(c) {
    var t = root.TREASURY && root.TREASURY[c && c.code];
    if (t && typeof t.v === 'number') return t.v;
    var b = Math.round((c.gdp || 1e11) / 1e9 * BUDGET_SHARE);
    return clamp(b, BUDGET_MIN, BUDGET_MAX);
  }
  function treasuryInfo(code) { return (root.TREASURY && root.TREASURY[code]) || null; }
  function startStats(c) {
    var gdpPc = c.gdp / c.pop;
    var people = 62 - (c.infl >= 20 ? 8 : c.infl >= 10 ? 4 : 0) - (c.unemp >= 15 ? 7 : c.unemp >= 9 ? 4 : 0);
    var economy = 60 - (c.infl >= 20 ? 9 : c.infl >= 10 ? 5 : c.infl >= 5 ? 2 : 0) - (gdpPc < 3000 ? 6 : gdpPc < 8000 ? 2 : 0);
    var army = c.milpers ? 46 + Math.min(28, c.milpers / 35000) : 44 + Math.min(30, (c.milPct || 1.5) * 3.6);
    var security = 60 - (c.unemp >= 15 ? 6 : 0) - (c.pop > 200000000 ? 2 : 0);
    return {
      p: clamp(people, 42, 70), e: clamp(economy, 40, 74), a: clamp(army, 46, 80),
      s: clamp(security, 46, 66), r: 55, m: Math.max(180, budgetOf(c))
    };
  }

  /* تنظيف مرة واحدة: أي id في DECISIONS موجود كمان في COUNTRY_CARDS بيتشال
     (content-pack بيحمّل قبل الحزمة، فالفلتر في الأدابتر مش شايفها) */
  var _pruned = false;
  function pruneDecisions(force) {
    if (_pruned && !force) return; _pruned = true;
    var cc = root.COUNTRY_CARDS || {}, ids = {};
    for (var k in cc) for (var i = 0; i < cc[k].length; i++) ids[cc[k][i].id] = 1;
    if (root.DECISIONS) root.DECISIONS = root.DECISIONS.filter(function (c) { return !ids[c.id]; });
    if (root.CRISES) root.CRISES = root.CRISES.filter(function (c) { return !ids[c.id]; });
  }
  function pool(st) {
    pruneDecisions();
    /* دمج بالـid: كروت الحزمة + الكروت اليدوية، من غير تكرار ومن غير إسقاط. */
    var extra = (root.COUNTRY_CARDS && root.COUNTRY_CARDS[st.country]) || [];
    var seen = {};
    extra.forEach(function (c) { seen[c.id] = 1; });
    var base = (root.DECISIONS || []).filter(function (c) {
      if (seen[c.id]) return false;
      return !c.c || c.c === st.country;
    });
    if (extra.length || base.length) return base.concat(extra);
    if (root.genCards) return root.genCards(country(st.country)) || [];
    return [];
  }
  function ensurePlayable(card) {
    if (!card || !card.opts || !card.opts.length || card._nf) return card;
    var allCost = card.opts.every(function (o) { return o.e && typeof o.e.m === 'number' && o.e.m < 0; });
    if (allCost) {
      card.opts.push({ t: 'أجّل القرار واشتغل بالمتاح', e: { p: -2, e: -1 }, out: 'الملف اتأجل. مفيش فلوس اتصرفت، والضغط زاد شوية.' });
    }
    card._nf = 1;
    return card;
  }

  /* خلط ترتيب الاختيارات: الترتيب الثابت كان بيخلي الخانة الأولى صح ٧٣٪ من الوقت.
     نسخة من الكارت (الحزمة ماتتلوثش) + بذرة من seed الجيم وid الكارت — نفس البذرة = نفس الترتيب. */
  function h32(str) { var h = 0; for (var i = 0; i < str.length; i++) h = (Math.imul(h, 31) + str.charCodeAt(i)) | 0; return h >>> 0; }
  function shuffleOpts(card, seed) {
    if (!card || !card.opts || card.opts.length < 2) return card;
    var c = {}; for (var kk in card) c[kk] = card[kk];
    c.opts = card.opts.slice();
    var s = ((h32(String(c.id)) ^ (seed | 0)) >>> 0);
    for (var i = c.opts.length - 1; i > 0; i--) {
      s = (Math.imul(s ^ (s >>> 15), 2246822519) + 0x9E3779B9) >>> 0;
      var j = (s / 4294967296 * (i + 1)) | 0;
      var t = c.opts[i]; c.opts[i] = c.opts[j]; c.opts[j] = t;
    }
    return c;
  }
  function findCard(id, st) {
    if (id === '__bankrupt') return (st && st.bankObj) || root.__bankCard || null;
    /* الخلط بيغطي كل المسارات: ديك البلد · DECISIONS · CRISES · الحزمة كلها · المولّد.
       من غيره ٢٥-٣٠٪ من القرارات كانت بتيجي بترتيبها الثابت. */
    /* البذرة من seed الجيم بس — لو دخل اليوم، نفس الكارت يتخلط ترتيب مختلف بعد كل خطوة،
       والخانة اللي اللاعب ضغطها تبقى غير اللي المحرك بيطبقها */
    var sd = ((st && st.seed) | 0);
    /* النسخة الأول، بعدها ensurePlayable، وبعدها الخلط — عشان خيار «أجّل» مايفضلش آخر خانة دايمًا */
    function out(card) {
      if (!card) return card;
      var cp = {}; for (var kk in card) cp[kk] = card[kk];
      cp.opts = (card.opts || []).slice();
      return shuffleOpts(ensurePlayable(cp), sd);
    }
    /* ديك البلد الأول: نفس الـid في data.js كان بيظلّل كارت الحزمة (١٨٠/١٨٠ في مصر) */
    if (st && st.country && root.COUNTRY_CARDS && root.COUNTRY_CARDS[st.country]) {
      var own = byId(root.COUNTRY_CARDS[st.country], id);
      if (own) return out(own);
    }
    var hit = byId(root.DECISIONS || [], id) || byId(root.CRISES || [], id);
    if (hit) return out(hit);
    var cc = root.COUNTRY_CARDS || {};
    for (var k in cc) { hit = byId(cc[k], id); if (hit) return out(hit); }
    var gc = root.__genCache || {};
    for (var k2 in gc) { hit = byId(gc[k2], id); if (hit) return out(hit); }
    return null;
  }
  function findEvent(id) { return byId(root.EVENTS || [], id); }
  function eventPool(st) {
    return (root.EVENTS || []).filter(function (e) { return !e.c || e.c === st.country; });
  }

  function eligible(st, list) {
    var f = st.flags || [], seen = st.seen || [], termSeen = st.termSeen || [];
    return list.filter(function (c) {
      if (seen.indexOf(c.id) !== -1) return false;
      if (termSeen.indexOf(c.id) !== -1) return false;
      if (c.if && f.indexOf(c.if) === -1) return false;
      if (c.unless && f.indexOf(c.unless) !== -1) return false;
      return true;
    });
  }
  function markSeen(st, id) {
    if (!st.seen) st.seen = [];
    if (!st.termSeen) st.termSeen = [];
    if (st.seen.indexOf(id) === -1) st.seen.push(id);
    if (st.termSeen.indexOf(id) === -1) st.termSeen.push(id);
  }

  function countryBias(code) { return (root.BIAS && root.BIAS[code]) || 0; }
  function countryNeedAdj(code) { return (root.NEEDADJ && root.NEEDADJ[code]) || 0; }
  function countryDmg(code) { return (root.DMG && root.DMG[code]) || 1; }

  function newGame(seed, code) {
    seed = (seed === undefined || seed === null) ? (Date.now() % 2147483647) : seed;
    var c = country(code || 'EG');
    var s0 = startStats(c);
    var st = {
      v: 4, seed: seed, rng: seed | 0, country: c.code,
      day: 1, term: 1,
      p: s0.p, e: s0.e, a: s0.a, s: s0.s, r: s0.r, m: s0.m, m0: s0.m,
      deck: [], cdeck: [], evdeck: [], queue: [], later: [],
      phase: 'decision', cur: null, pendingEvent: null, over: null, mercy: null,
      flags: [], seen: [], termSeen: [], forced: [],
      proj: null, projDone: null, laterDone: null, advice: null, adv: {},
      election: null, history: [], bias: countryBias(c.code), needAdj: countryNeedAdj(c.code), dmg: countryDmg(c.code),
      free: 0, leg: {}, famHist: [], famTerm: {}, negDays: 0, bankruptcies: 0, spendSum: 0, spendN: 0, bankCard: false,
      series: [{ d: 1, p: Math.round(s0.p), e: Math.round(s0.e), m: s0.m }],
      headline: 'بدأت فترتك الأولى في ' + c.ar + '. البلد مستنية أول قرار.'
    };
    st.cur = drawCard(st);
    return st;
  }

  function bankruptCard(st) {
    var days = treasuryDays(st);
    return { id: '__bankrupt', who: 'وزير المالية', tag: 'الخزينة', title: 'الخزينة تحت الصفر',
      body: 'الخزينة تحت الصفر ' + (st.negDays || 3) + ' شهور ورا بعض. لازم تختار طريق، وكل طريق ليه تمنه بعدين.',
      opts: [
        { t: 'تخفيضات في الموازنة', e: { p: -12, m: 20 }, later: { in: 3, e: { s: -6, a: -5 } }, res: 'الشعب حس بيها النهاردة، والأمن والجيش بعدين.' },
        { t: 'قرض بشروط', e: { m: 28, r: -8, e: 2 }, later: { in: 4, e: { e: -6, r: -4 } }, res: 'الخزينة اتنفست، بس الشروط هترجع في كروت الفترة الجاية.' },
        { t: 'طبع فلوس', e: { m: 32, e: -8 }, later: { in: 2, e: { e: -7, p: -4 } }, res: 'الفلوس زادت، والتضخم هياخد الاقتصاد لآخر الجولة.' }
      ] };
  }
  function treasuryDays(st) {
    var avg = (st.spendN || 0) > 0 ? (st.spendSum / st.spendN) : Math.max(1, income(st));
    return Math.max(0, Math.floor((st.m || 0) / Math.max(1, avg)));
  }

  function drawCard(st) {
    if (st.queue && st.queue.length) {
      for (var q = 0; q < st.queue.length; q++) {
        if (st.queue[q].day <= st.day) {
          var due = st.queue.splice(q, 1)[0];
          if ((st.seen || []).indexOf(due.id) === -1) { markSeen(st, due.id); return due.id; }
        }
      }
    }
    while (st.forced && st.forced.length) {
      var forcedId = st.forced.shift();
      if ((st.seen || []).indexOf(forcedId) !== -1 || (st.termSeen || []).indexOf(forcedId) !== -1) continue;
      markSeen(st, forcedId);
      return forcedId;
    }
    var crisis = rnd(st) < CRISIS_P;
    if (crisis) {
      if (!st.cdeck.length) st.cdeck = shuffled(st, eligible(st, root.CRISES || []).map(function (c) { return c.id; }));
      if (!st.cdeck.length) {
        var cfresh = (root.CRISES || []).filter(function (c) {
          return (st.seen || []).indexOf(c.id) === -1 && (st.termSeen || []).indexOf(c.id) === -1;
        });
        if (cfresh.length) st.cdeck = shuffled(st, cfresh.map(function (c) { return c.id; }));
      }
      if (st.cdeck.length) { var cid = st.cdeck.shift(); markSeen(st, cid); return cid; }
    }
    if (!st.deck.length) st.deck = shuffled(st, pool(st).map(function (c) { return c.id; }));
    if (!st.deck.length) {
      var fresh = pool(st).filter(function (c) { return (st.termSeen || []).indexOf(c.id) === -1; });
      if (fresh.length) {
        st.deck = shuffled(st, fresh.map(function (c) { return c.id; }));
      } else {
        st.termSeen = [];
        st.deck = shuffled(st, weightedIds(st));
      }
    }
    for (var guard = 0; guard < 10; guard++) {
      if (!st.deck.length) {
        var dFresh = pool(st).filter(function (c) { return (st.termSeen || []).indexOf(c.id) === -1; });
        if (!dFresh.length) { st.termSeen = []; dFresh = pool(st).filter(function (c) { return (st.seen || []).indexOf(c.id) === -1; }); }
        st.deck = shuffled(st, (dFresh.length ? dFresh : pool(st)).map(function (c) { return c.id; }));
      }
      var did = st.deck.shift();
      if (!did) continue;
      var cand = findCard(did, st);
      if (!cand) continue;
      var mask = lockMask(st, cand);
      if (mask.every(Boolean)) continue;
      /* شرط العائلات: ممنوع كارت من نفس العائلة في آخر ٣ سحبات (general = wildcard) */
      var fam = (cand.family && cand.family !== 'general') ? cand.family : null;
      var fh = st.famHist || [];
      if (fam && fh.length >= 1 && fh.slice(-3).indexOf(fam) !== -1 && st.deck.length > 3) { st.deck.push(did); continue; }
      /* سقف ١١ كارت لعائلة واحدة في الجولة */
      if (fam && (st.famTerm || {})[fam] >= 11 && st.deck.length > 3) { st.deck.push(did); continue; }
      markSeen(st, did);
      st.famHist = fh; fh.push(fam || 'general'); if (fh.length > 6) fh.shift();
      if (fam) { st.famTerm = st.famTerm || {}; st.famTerm[fam] = (st.famTerm[fam] || 0) + 1; }
      return did;
    }
    var fresh2 = pool(st).filter(function (c) { return (st.termSeen || []).indexOf(c.id) === -1 && !lockMask(st, c).every(Boolean); });
    if (!fresh2.length) { st.termSeen = []; fresh2 = pool(st).filter(function (c) { return !lockMask(st, c).every(Boolean); }); }
    var any = fresh2[0];
    if (any) { markSeen(st, any.id); return any.id; }
    if (!root.__emptyCard) {
      root.__emptyCard = { id: 'empty_treasury', who: 'وزير المالية', tag: 'موازنة', title: 'الخزينة فاضية',
        body: 'مفيش سيولة كافية لأي قرار من الملفات المفتوحة. لازم تختار توفير أو تمويل قبل أي حاجة جديدة.',
        opts: [
          { t: 'تقشف: أوقف الصرف غير الضروري', e: { p: -3, e: 2, m: 14 }, out: 'الصرف اتوقف. الشارع حس بالضيق، والخزينة اتنفست.' },
          { t: 'اقترض قصير الأجل', e: { e: -2, m: 22 }, out: 'القرض دخل بسرعة. الفايدة هتظهر في الموازنة الجاية.' },
          { t: 'أجّل كل الملفات لأسبوع', e: { p: -2, s: -1, m: 4 }, out: 'الملفات اتأجلت. مفيش فلوس اتصرفت، والضغط زاد.' }
        ] };
      (root.DECISIONS = root.DECISIONS || []).push(root.__emptyCard);
    }
    markSeen(st, 'empty_treasury');
    return 'empty_treasury';
  }

  function applyEffects(st, e) {
    if (!e) return;
    for (var i = 0; i < KEYS.length; i++) {
      var k = KEYS[i];
      if (typeof e[k] === 'number') {
        /* ضرر دائم: الاختيار الوحش بيسيب أثر مايترجعش — ده اللي بيدّي اللعبة ذاكرة */
        if (e[k] < 0) { st.leg = st.leg || {}; st.leg[k] = Math.min(6, (st.leg[k] || 0) + (-e[k]) * 0.20); }
        var v = e[k] > 0 ? e[k] * GAIN : e[k] * LOSS * (st.dmg || 1);
        st[k] = clamp(st[k] + v, 0, 100);
      }
    }
    if (typeof e.m === 'number') st.m = Math.max(-400, st.m + (e.m > 0 ? e.m * GAIN : e.m * LOSS * (st.dmg || 1)) * mscOf(st));
  }
  function deltaList(e, st) {
    var out = [];
    var ms = mscOf(st || {});
    ['p', 'e', 'a', 's', 'r', 'm'].forEach(function (k) {
      if (e && typeof e[k] === 'number' && e[k] !== 0) {
        var v = e[k] > 0 ? e[k] * GAIN : e[k] * LOSS * (st.dmg || 1);
        if (k === 'm') v = v * ms;
        out.push({ k: k, v: Math.round(v), name: NAMES[k] });
      }
    });
    return out;
  }
  function consequence(e) {
    var p = e.p || 0, ec = e.e || 0, a = e.a || 0, s2 = e.s || 0, rp = e.r || 0, m = e.m || 0, parts = [];
    if (m <= -12) parts.push('الفاتورة هتظهر في الموازنة الشهر الجاي');
    else if (m <= -5) parts.push('الخزينة هتتحمل جزء من التكلفة');
    if (p <= -6) parts.push('الشارع هيزعل النهاردة ومش هينسى بسرعة');
    else if (p >= 6) parts.push('الناس هتحس بالفرق في حياتها اليومية');
    if (ec <= -5) parts.push('الأسعار في السوق هتتأثر قبل آخر الشهر');
    else if (ec >= 5) parts.push('تحسن الاقتصاد بياخد وقت قبل ما يوصل للبيوت');
    if (s2 <= -4) parts.push('الإحساس بالأمان بينزل قبل ما الأرقام تنزل');
    if (a <= -4) parts.push('المؤسسة العسكرية هتسجل الموقف');
    if (rp <= -4) parts.push('الصورة بره البلد هتتأثر');
    else if (rp >= 4) parts.push('الصورة الدولية هتتحسن');
    if (!parts.length) parts.push('قرار محدود الأثر، بس كل حاجة بتتحسب');
    return parts.slice(0, 2).join('، و') + '.';
  }
  function statusWord(k, v) {
    var table = {
      p: ['خطير', 'متوتر', 'متوسط', 'كويس', 'قوي'],
      e: ['منهار', 'متعثر', 'متوسط', 'مستقر', 'قوي'],
      a: ['متصدع', 'متوتر', 'متوسط', 'متماسك', 'قوي'],
      s: ['فلتان', 'متعثر', 'متوسط', 'آمن', 'محكم'],
      r: ['منهارة', 'ضعيفة', 'متوسطة', 'كويسة', 'قوية']
    }[k] || ['', '', '', '', ''];
    if (v < 30) return table[0];
    if (v < 45) return table[1];
    if (v < 60) return table[2];
    if (v < 75) return table[3];
    return table[4];
  }

  /* الخزينة: الحاجة الحقيقية اللي بتقفل الاختيارات */
  /* التكلفة الحقيقية زي ما المحرك بيطبقها (LOSS + تحجيم الموازنة) */
  function effCost(st, opt) {
    var c = opt.e && opt.e.m;
    if (typeof c !== 'number' || c >= 0) return 0;
    return c * LOSS * mscOf(st);
  }
  function needOf(st, opt) {
    var cost = effCost(st, opt);
    return cost < 0 ? Math.ceil(-cost) : 0;
  }
  function optionLocked(st, opt) {
    var cost = effCost(st, opt);
    if (cost >= 0) return false;
    return st.m + cost < 0;
  }
  /* كل كارت لازم يفضل فيه اختيار واحد على الأقل قابل للعب */
  function lockMask(st, card) {
    if (card && card.id === '__bankrupt') return card.opts.map(function () { return false; });
    var opts = (card && card.opts) || [];
    var mask = opts.map(function (o) { return optionLocked(st, o); });
    return mask;
  }

  function checkEnd(st) {
    var r = null;
    if (st.p <= 0) r = 'people';
    else if (st.e <= 0) r = 'economy';
    else if (st.s <= 0) r = 'security';
    else if (st.a <= 0) r = 'army';
    else if (st.r <= 0) r = 'reputation';
    if (!r) return null;
    if (!st.mercyUsed && !st.mercy && st.day > 2) {
      var key = REASON_KEY[r] || 'm';
      var gain = MERCY_GAIN;
      if (key === 'm') { st.m = Math.max(st.m, 10); }
      else { st[key] = clamp(st[key] + gain, 0, 100); }
      st.mercyUsed = true;
      st.mercy = { reason: r, key: key, name: NAMES[key], gain: key === 'm' ? 0 : gain, m: key === 'm' };
      st.headline = 'الحكم كان قريب يقع... ووقف تاني.';
      return null;
    }
    st.over = { reason: r, day: st.day, term: st.term };
    return r;
  }

  function scheduleChains(st, choiceId) {
    var chains = root.CHAINS || [];
    for (var i = 0; i < chains.length; i++) {
      var ch = chains[i];
      if (ch.trigger_choice_id === choiceId) {
        var lo = ch.delay_days_min || 10, hi = ch.delay_days_max || 25;
        var wait = lo + Math.floor(rnd(st) * (hi - lo + 1));
        if (!st.queue) st.queue = [];
        st.queue.push({ id: ch.unlocks_decision_id, day: st.day + wait });
      }
    }
  }

  function advisorFor(st, opt) {
    var worst = null, low = 0;
    ['p', 'e', 'a', 's', 'r', 'm'].forEach(function (k) {
      var v = opt.e && opt.e[k];
      if (typeof v === 'number' && v < low) { low = v; worst = k; }
    });
    var best = null, high = 0;
    ['p', 'e', 'a', 's', 'r'].forEach(function (k) {
      var v = opt.e && opt.e[k];
      if (typeof v === 'number' && v > high) { high = v; best = k; }
    });
    var key = worst || best;
    if (!key) return null;
    var pick = ADVISORS.filter(function (a) { return a.k === key; })[0] || ADVISORS[0];
    if (!st.adv) st.adv = {};
    st.adv[pick.id] = (st.adv[pick.id] || 0) + 1;
    var times = st.adv[pick.id];
    var bad = low < 0;
    var lines;
    if (bad) {
      lines = [
        'مش مرتاح للقرار ده. ' + NAMES[key] + ' هياخد ضربة مش هنلحق نصلحها قبل الانتخابات.',
        'تاني مرة ناخد قرار بيضر ' + NAMES[key] + '. المرة اللي فاتت الناس افتكرتها.',
        'بقيت أقول الكلام ده كتير: ' + NAMES[key] + ' مش بتحمل قرارات زي دي كل أسبوع.'
      ];
    } else {
      lines = [
        'القرار ده هيمشي. ' + NAMES[key] + ' هتتحسن، بس على حساب حاجة تانية.',
        'أحسن قرار ناخده الأسبوع ده، و' + NAMES[key] + ' هيبان فيه الفرق.',
        'متفق معاك، وده هيدينا مساحة نتحرك في ' + NAMES[key] + '.'
      ];
    }
    return { who: pick.name, line: lines[Math.min(lines.length - 1, times - 1)] };
  }

  function projectFor(card, opt) {
    if (opt.proj && typeof opt.proj === 'object') {
      return { title: opt.proj.title || card.title, days: opt.proj.days || 4, left: opt.proj.days || 4, e: opt.proj.e || { e: 4, p: 2 } };
    }
    if (opt.e && typeof opt.e.m === 'number' && opt.e.m <= -10) {
      return { title: card.title, days: 4, left: 4, e: { e: 3, p: 2, m: Math.round(opt.e.m * -0.15) } };
    }
    return null;
  }

  function bail(st) {
    st.p = clamp(st.p - 2, 0, 100);
    var res = { title: 'الشهر عدّى', text: 'مفيش اختيار تقدر تدفعه من الخزينة، فالقرار اتأجل. الشارع خد باله.', deltas: [{ k: 'p', v: -2, name: NAMES.p }], why: 'الملف هيرجع تاني بعد شهور، والضغط هيزيد.', bail: true };
    st.history.push({ day: st.day, term: st.term, title: 'قرار مسحوب', choice: 'الشهر عدّى من غير قرار', deltas: res.deltas });
    st.headline = 'سحبت القرار — الشارع حس إنك بتأجل.';
    st.lastResult = res;
    checkEnd(st);
    st.phase = st.mercy ? 'mercy' : 'outcome';
    return res;
  }

  function choose(st, idx) {
    var card = findCard(st.cur, st);
    if (!card) return null;
    var mask = lockMask(st, card);
    if (mask.every(Boolean)) return bail(st);
    var opt = card.opts[idx];
    if (!opt || mask[idx]) return null;
    if (opt.e && typeof opt.e.m === 'number') {
      if (opt.e.m < 0) { st.spendSum = (st.spendSum || 0) + Math.abs(opt.e.m) * mscOf(st); st.spendN = (st.spendN || 0) + 1; }
    }
    if (typeof opt.fw !== 'undefined' ? opt.fw : false) st.free = (st.free || 0) + 1;
    else if (opt.e && typeof opt.e.m === 'number' && opt.e.m > 0 && typeof opt.fw === 'undefined') {
      var freeCost = 0;
      ['p','e','s','a','r'].forEach(function (k) { if (typeof opt.e[k] === 'number' && opt.e[k] < 0) freeCost += -opt.e[k]; });
      if (!freeCost) st.free = (st.free || 0) + 1;
    }
    applyEffects(st, opt.e);
    if (opt.id) scheduleChains(st, opt.id);
    if (!opt.later && opt.e && typeof opt.e.m === 'number' && opt.e.m <= -12) {
      if (!st.later) st.later = [];
      st.later.push({ day: st.day + 4, e: { e: -2, p: -1 }, title: card.title });
    }
    if (opt.later && typeof opt.later.e === 'object') {
      if (!st.later) st.later = [];
      st.later.push({ day: st.day + (opt.later.in || 3), e: opt.later.e, title: card.title });
    }
    var proj = projectFor(card, opt);
    if (proj) {
      if (st.proj) { if (!st.projQueue) st.projQueue = []; st.projQueue.push(proj); }
      else st.proj = proj;
    }
    st.advice = advisorFor(st, opt);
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
    var res = { title: opt.t, text: opt.out, deltas: deltaList(opt.e, st), why: opt.why || consequence(opt.e), advisor: st.advice, proj: proj };
    st.history.push({ day: st.day, term: st.term, title: card.title, choice: opt.t, deltas: res.deltas });
    st.headline = card.title + ' — ' + opt.t;
    checkEnd(st);
    if (!st.over && !st.mercy && rnd(st) < EVENT_P) {
      if (!st.evdeck.length) st.evdeck = shuffled(st, eligible(st, eventPool(st)).map(function (e) { return e.id; }));
      if (!st.evdeck.length) st.evdeck = shuffled(st, eventPool(st).map(function (e) { return e.id; }));
      var ev = findEvent(st.evdeck.shift());
      if (ev) {
        if (ev.opts && ev.opts.length) {
          st.pendingEvent = { id: ev.id, h: ev.h, t: ev.t, report: ev.report || '', k: ev.k || 'news', opts: ev.opts, waiting: true };
        } else {
          applyEffects(st, ev.e);
          st.pendingEvent = { id: ev.id, h: ev.h, t: ev.t, k: ev.k, deltas: deltaList(ev.e, st) };
          checkEnd(st);
        }
        st.headline = ev.h;
      }
    }
    st.phase = st.mercy ? 'mercy' : 'outcome';
    st.lastResult = res;
    return res;
  }

  function chooseEvent(st, idx) {
    var ev = st.pendingEvent;
    if (!ev || !ev.opts) return null;
    var opt = ev.opts[idx];
    if (!opt) return null;
    applyEffects(st, opt.e);
    if (opt.id) scheduleChains(st, opt.id);
    var res = { title: opt.t, text: opt.out, deltas: deltaList(opt.e, st), why: opt.why || consequence(opt.e), advisor: advisorFor(st, opt) };
    st.pendingEvent = { id: ev.id, h: ev.h, t: ev.t, k: ev.k, deltas: res.deltas, resolved: res };
    st.headline = ev.h + ' — ' + opt.t;
    st.history.push({ day: st.day, term: st.term, title: ev.h, choice: opt.t, deltas: res.deltas });
    checkEnd(st);
    st.phase = st.mercy ? 'mercy' : 'eventResult';
    return res;
  }

  function income(st) {
    var base = (st.m0 || 100) * INC_BASE;
    return Math.max(1, Math.round(base * (0.6 + st.e / 125)));
  }
  function drift(st) {
    var k = 0.52 + 0.13 * (st.term - 1);
    ['p', 'e', 's', 'a', 'r'].forEach(function (kk) {
      if (st[kk] > SAT) st[kk] = clamp(st[kk] - (st[kk] - SAT) * SAT_DECAY * k, 0, 100);
      else if (st[kk] < FLOOR) st[kk] = clamp(st[kk] + FLOOR_GAIN, 0, 100);
    });
    if (st.m < 0) { st.e = clamp(st.e - 0.8, 0, 100); st.p = clamp(st.p - 0.5, 0, 100); }
  }

  function advance(st) {
    st.pendingEvent = null;
    st.projDone = null; st.laterDone = null;
    st.m += income(st);
    drift(st);
    if (st.proj) {
      st.proj.left -= 1;
      if (st.proj.left <= 0) {
        applyEffects(st, st.proj.e);
        st.projDone = { title: st.proj.title, deltas: deltaList(st.proj.e, st) };
        st.headline = 'خلصت: ' + st.proj.title;
        st.proj = (st.projQueue && st.projQueue.length) ? st.projQueue.shift() : null;
      }
    }
    if (st.later && st.later.length) {
      var due = [], keep = [];
      st.later.forEach(function (x) { (x.day <= st.day + 1 ? due : keep).push(x); });
      st.later = keep;
      due.forEach(function (x) { applyEffects(st, x.e); });
      if (due.length) {
        var last = due[due.length - 1];
        st.laterDone = { title: last.title, deltas: deltaList(last.e, st) };
        st.headline = 'قرار قديم بدأ يبان أثره: ' + last.title;
      }
    }
    if (!st.series) st.series = [];
    st.series.push({ d: st.day, p: Math.round(st.p), e: Math.round(st.e), m: Math.round(st.m) });
    /* أرضية خزينة في التيرم الأول: بلد بيبدأ بـ120 ودخل 4 ميقدرش يقوم من أسبوع سيئ. */
    if (st.term <= 1 && st.m < 0 && (st.floorN || 0) < 2) {
      st.floorN = (st.floorN || 0) + 1;
      st.m = 0;
      st.headline = 'الخزينة لمست الصفر — الحكومة غطّت العجز من احتياطي طارئ.';
    }
    if (st.m < 0) st.e = clamp(st.e - 1.0, 0, 100);
    if (checkEnd(st)) { st.phase = st.mercy ? 'mercy' : 'over'; return; }
    st.negDays = (st.m < 0) ? (st.negDays || 0) + 1 : 0;
    var bank = false;
    if (st.negDays >= 3) {
      if ((st.bankruptcies || 0) >= 1) { st.over = { reason: 'money', day: st.day, term: st.term }; st.phase = 'over'; return; }
      bank = true;
    }
    if (st.day % TERM_DAYS === 0) { runElection(st); }
    else {
      st.day += 1;
      if (bank) {
        st.bankObj = bankruptCard(st); root.__bankCard = st.bankObj; st.bankCard = true;
        st.bankruptcies = (st.bankruptcies || 0) + 1; st.cur = '__bankrupt';
      } else { st.cur = drawCard(st); }
      st.phase = 'decision';
    }
  }

  function runElection(st) {
    var base = 0.5 * st.p + 0.16 * st.e + 0.12 * st.s + 0.12 * st.a + 0.1 * st.r;
    var leg = st.leg || {}, legSum = 0;
    for (var lk in leg) legSum += leg[lk];
    var votes = Math.round(base - legSum * 0.48) + (st.bias || 0);
    if ((st.free || 0) >= 12) votes -= 1;
    votes = clamp(votes, 0, 100);
    var need = NEEDS[Math.min(st.term - 1, NEEDS.length - 1)] - (st.needAdj || 0);
    var passed = votes >= need;
    st.election = { votes: votes, need: need, passed: passed, term: st.term, turnout: 38 + Math.round(rnd(st) * 22) };
    if (!passed) {
      var weakest = 'election', low = 100;
      ['p', 'e', 'a', 's', 'r'].forEach(function (k) { if (st[k] < low) { low = st[k]; weakest = REASON_KEY_NAME[k]; } });
      st.over = { reason: low < 38 ? weakest : 'election', day: st.day, term: st.term, votes: votes, need: need };
    }
    st.phase = 'election';
  }
  var REASON_KEY_NAME = { p: 'people', e: 'economy', a: 'army', s: 'security', r: 'reputation' };

  function continueFromOutcome(st) {
    if (st.over) { st.phase = 'over'; return; }
    if (st.mercy) { st.phase = 'mercy'; return; }
    if (st.pendingEvent) { st.phase = 'event'; return; }
    advance(st);
  }
  function continueFromEvent(st) {
    if (st.over) { st.phase = 'over'; return; }
    if (st.mercy) { st.phase = 'mercy'; return; }
    advance(st);
  }
  function continueFromMercy(st) {
    st.mercy = null;
    if (st.over) { st.phase = 'over'; return; }
    if (st.pendingEvent) { st.phase = 'event'; return; }
    if (st.phase === 'mercy') { advance(st); if (st.phase === 'mercy') st.phase = 'decision'; }
  }
  function continueFromElection(st) {
    if (!st.election) { st.phase = 'decision'; return; }
    if (!st.election.passed) { st.phase = 'over'; return; }
    if (st.term >= TERMS) {
      st.over = { reason: 'win', day: st.day, term: st.term, votes: st.election.votes, need: st.election.need };
      st.phase = 'over'; return;
    }
    st.term += 1; st.day += 1; st.p = clamp(st.p + 3, 0, 100); st.election = null; st.termSeen = []; st.famTerm = {};
    st.cur = drawCard(st); st.phase = 'decision';
  }

  function hintOf(opt) {
    var out = [];
    ['p', 'e', 'a', 's', 'r'].forEach(function (k) {
      var v = opt.e && opt.e[k];
      if (typeof v === 'number' && v !== 0) out.push({ k: k, v: v, dir: v > 0 ? 'up' : 'dn', strong: Math.abs(v) >= 6, name: NAMES[k] });
    });
    out.sort(function (x, y) { return (y.strong ? 1 : 0) - (x.strong ? 1 : 0); });
    if (opt.e && typeof opt.e.m === 'number' && opt.e.m !== 0) out.push({ k: 'm', v: opt.e.m, dir: opt.e.m > 0 ? 'up' : 'dn', strong: Math.abs(opt.e.m) >= 20, name: NAMES.m, cash: true });
    return out;
  }

  root.NILE = {
    VERSION: 'v21.48',
    TERM_DAYS: TERM_DAYS, TERMS: TERMS, KEYS: KEYS, NAMES: NAMES, NEEDS: NEEDS, ADVISORS: ADVISORS,
    newGame: newGame, drawCard: drawCard, choose: choose, chooseEvent: chooseEvent, advance: advance,
    runElection: runElection, continueFromOutcome: continueFromOutcome, continueFromEvent: continueFromEvent,
    continueFromMercy: continueFromMercy, continueFromElection: continueFromElection,
    checkEnd: checkEnd, countryBias: countryBias, hintOf: hintOf, needOf: needOf,
    optionLocked: optionLocked, lockMask: lockMask, bail: bail, needOf: needOf, effCost: effCost, findCard: findCard, findEvent: findEvent, deltaList: deltaList,
    income: income, drift: drift, country: country, pool: pool, startStats: startStats, budgetOf: budgetOf, treasuryInfo: treasuryInfo, treasuryDays: treasuryDays,
    consequence: consequence, statusWord: statusWord, eligible: eligible, pruneDecisions: pruneDecisions
  };
})(typeof window !== 'undefined' ? window : globalThis);
