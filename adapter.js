/* محوّل حزمة المحتوى: بيخلي اللعبة تتغذى على content-pack بدل الكروت المثبتة */
(function () {
  var KEYMAP = { people: 'p', economy: 'e', army: 'a', security: 's', money: 'm', treasury: 'm', budget: 'm',
                 satisfaction: 'p', public: 'p', military: 'a', safety: 's', cash: 'm' };
  function eff(o) {
    var e = {};
    if (!o) return e;
    for (var k in o) {
      var key = KEYMAP[k] || k;
      if (['p', 'e', 'a', 's', 'm'].indexOf(key) !== -1 && typeof o[k] === 'number') e[key] = o[k];
    }
    return e;
  }
  function opt(o) {
    return {
      t: o.t || o.label || o.text || '',
      e: eff(o.e || o.effects || o.impact),
      out: o.out || o.result || o.consequence || '',
      f: o.f || o.flag || undefined,
      need: o.need
    };
  }
  function card(c) {
    return {
      id: c.id, who: c.who || c.speaker || c.source || 'مكتب الرئاسة',
      tag: c.tag || c.category || c.type || 'قرار',
      title: c.title || c.headline || '',
      body: c.body || c.text || c.description || '',
      c: c.c || c.country || undefined,
      if: c.if || c.requires || undefined,
      crisis: !!c.crisis,
      opts: (c.opts || c.options || c.choices || []).map(opt)
    };
  }
  window.applyContentPack = function (pack) {
    if (!pack || typeof pack !== 'object') return;
    var cards = (pack.decisions || pack.cards || []).map(card).filter(function (c) { return c.id && c.opts.length; });
    var crises = cards.filter(function (c) { return c.crisis; });
    var normal = cards.filter(function (c) { return !c.crisis; });
    window.DECISIONS = (window.DECISIONS || []).concat(normal);
    window.CRISES = (window.CRISES || []).concat(crises);

    var evs = (pack.events || []).map(function (e) {
      return { id: e.id, k: e.k || e.kind || 'neutral', h: e.h || e.title || '', t: e.t || e.text || '', e: eff(e.e || e.effects) };
    }).filter(function (e) { return e.id && e.h; });
    window.EVENTS = (window.EVENTS || []).concat(evs);

    var chains = (pack.chains || []).map(function (ch) {
      var c = card(ch);
      if (ch.after || ch.requires) c.if = ch.after || ch.requires;
      return c;
    }).filter(function (c) { return c.id && c.opts.length; });
    if (chains.length) {
      window.DECISIONS = window.DECISIONS.concat(chains);
      if (!window.COUNTRY_CARDS) window.COUNTRY_CARDS = {};
    }

    if (pack.countries && window.COUNTRIES) {
      pack.countries.forEach(function (pc) {
        var code = pc.code || pc.iso2;
        var found = null;
        window.COUNTRIES.forEach(function (c) { if (c.code === code) found = c; });
        if (found) {
          ['pop', 'gdp', 'unemp', 'infl', 'mil', 'milpers'].forEach(function (k) { if (typeof pc[k] === 'number') found[k] = pc[k]; });
          if (pc.issues) found.issues = pc.issues;
          if (pc.exports) found.exp = pc.exports;
          if (pc.cards) {
            found.cards = (found.cards || []).concat(pc.cards.map(card));
            if (!window.COUNTRY_CARDS) window.COUNTRY_CARDS = {};
            window.COUNTRY_CARDS[code] = found.cards;
          }
        }
      });
    }
    if (window.NILE && window.NILE.pool) window.__packLoaded = true;
  };
  if (window.CONTENT_PACK) window.applyContentPack(window.CONTENT_PACK);
})();
