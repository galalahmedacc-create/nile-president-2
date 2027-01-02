/* محوّل حزمة المحتوى: بيحوّل content-pack للعبة */
(function () {
  var MAP = { 'الشعب': 'p', 'الاقتصاد': 'e', 'الأمن': 's', 'الجيش': 'a', 'الخزينة': 'm', 'السمعة': 'r',
              people: 'p', economy: 'e', security: 's', army: 'a', treasury: 'm', money: 'm', reputation: 'r',
              satisfaction: 'p', military: 'a', safety: 's', budget: 'm' };
  function eff(o) {
    var e = {};
    if (!o) return e;
    for (var k in o) {
      var key = MAP[k] || k;
      if (['p', 'e', 'a', 's', 'r', 'm'].indexOf(key) !== -1 && typeof o[k] === 'number' && o[k] !== 0) e[key] = o[k];
    }
    return e;
  }
  function opt(c) {
    return { id: c.id, t: c.text || c.t || '', e: eff(c.effects || c.e), out: c.consequence || c.out || '', why: c.note };
  }
  var SPEAK = { p: 'المتحدث الحكومي', e: 'وزير المالية', a: 'وزير الدفاع', s: 'وزير الداخلية', r: 'وزيرة الخارجية', m: 'وزير المالية' };
  var TAGW = { p: 'شارع', e: 'اقتصاد', a: 'دفاع', s: 'أمن', r: 'سياسة خارجية', m: 'موازنة' };
  function lead(card) {
    var sum = {};
    (card.opts || []).forEach(function (o) {
      for (var k in (o.e || {})) { if (['p','e','a','s','r','m'].indexOf(k) !== -1) sum[k] = (sum[k] || 0) + o.e[k]; }
    });
    var best = null, hi = 0;
    for (var k2 in sum) { var v = Math.abs(sum[k2]); if (v > hi) { hi = v; best = k2; } }
    return best;
  }
  function ensureFree(c) {
    var opts = c.opts || [];
    if (!opts.length) return c;
    var hasFree = opts.some(function (o) { return !(o.e && o.e.m <= -1); });
    if (!hasFree) {
      opts.push({ t: 'أجّل القرار واشتغل بالمتاح', e: { p: -2, e: -1 }, out: 'الملف اتأجل. مفيش فلوس اتصرفت، والضغط زاد شوية.' });
    }
    return c;
  }
  function card(d) {
    var c0 = { id: d.id, who: d.who, tag: d.tag, opts: (d.choices || d.opts || []).map(opt) };
    var k = lead(c0);
    var generic = !d.who || /مجلس الوزراء|مجلس الوزراء|الحكومة/.test(d.who);
    var built = {
      id: d.id, who: generic ? (SPEAK[k] || 'المتحدث الحكومي') : String(d.who).replace(/[\s—–-]+$/, ''),
      tag: (!d.tag || d.tag === 'قرار') ? (TAGW[k] || 'قرار') : d.tag,
      title: d.title || '', body: d.situation || d.body || '',
      c: d.country || 'EG', crisis: !!d.crisis, family: d.family || 'general',
      opts: (d.choices || d.opts || []).map(opt)
    };
    return ensureFree(built);
  }

  window.applyContentPack = function (pack) {
    if (!pack || typeof pack !== 'object') return;

    /* كروت الحزمة بقت هي المصدر: أي id موجود في COUNTRY_CARDS بيتشال من DECISIONS
       (كانت ١٨٠ نسخة مكررة بتظلّل كروت الحزمة في مصر) */
    var inPack = {};
    var ccAll = window.COUNTRY_CARDS || {};
    for (var pk in ccAll) for (var pi = 0; pi < ccAll[pk].length; pi++) inPack[ccAll[pk][pi].id] = 1;
    var decisions = (pack.decisions || []).map(card).filter(function (c) { return c.id && c.opts.length && !inPack[c.id]; });
    if (decisions.length) {
      window.DECISIONS = decisions;
      window.DECISION_INDEX = {};
      decisions.forEach(function (c) { window.DECISION_INDEX[c.id] = c; });
    }

    var events = (pack.events || []).map(function (e) {
      return {
        id: e.id, k: 'news', h: e.title || '', c: e.country || null,
        t: (e.text || e.report || ''),
        report: e.report || '',
        opts: (e.choices || []).map(opt)
      };
    }).filter(function (e) { return e.id && e.h; });
    if (window.EVENTS_CLEAN) {
      /* events-clean اتحمّل: الأحداث جاهزة وموزعة. ممنوع نعيد بناءها من الحزمة. */
    } else if (events.length) {
      var legacy = (window.EVENTS || []).filter(function (e) { return !e.opts; });
      window.EVENTS = events.concat(legacy);
    }

    if (pack.chains) window.CHAINS = pack.chains;

    if (pack.countries && window.COUNTRIES) {
      var ISO = {};
      window.COUNTRIES.forEach(function (c) { ISO[c.code] = c; });
      var map3 = { EGY: 'EG', SAU: 'SA', TUR: 'TR', NGA: 'NG', PAK: 'PK', BRA: 'BR', GRC: 'GR', KOR: 'KR' };
      pack.countries.forEach(function (pc) {
        var code = map3[pc.id] || pc.id;
        var val = function (x) { return x && typeof x === 'object' ? x.value : x; };
        var c = ISO[code];
        if (!c) {
          c = { code: code, ar: pc.name, en: pc.name_en, mono: code, cards: [], issues: [], short: true };
          window.COUNTRIES.push(c); ISO[code] = c;
        }
        if (val(pc.population)) c.pop = val(pc.population);
        if (val(pc.gdp_usd)) c.gdp = val(pc.gdp_usd);
        if (val(pc.unemployment_pct)) c.unemp = val(pc.unemployment_pct);
        if (val(pc.inflation_pct)) c.infl = val(pc.inflation_pct);
        if (val(pc.military_active)) c.milpers = val(pc.military_active);
        if (val(pc.debt_to_gdp_pct)) c.debtPct = val(pc.debt_to_gdp_pct);
        if (pc.currency && pc.currency.name) c.cur = pc.currency.name;
        if (pc.main_exports) c.exp = Array.isArray(pc.main_exports) ? pc.main_exports.join('، ') : pc.main_exports;
        if (pc.issues) c.issues = pc.issues.map(function (i) { return typeof i === 'string' ? i : (i.title || i.name || ''); }).filter(Boolean);
        c.featured = true;
        c.sourced = true;
      });
    }
  };

  if (window.CONTENT_PACK) window.applyContentPack(window.CONTENT_PACK);
})();
