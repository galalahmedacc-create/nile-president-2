/* لودر الحزمة: كل بلد بيحمّل ديكه لوحده بدل ١٫٧٥ ميجا مرة واحدة.
   لو الـfetch فشل (أوفلاين أول مرة)، بيرجع لملف الحزمة الكامل. */
(function () {
  var cache = {}, full = null;
  function has(code) { return !!(window.COUNTRY_CARDS && window.COUNTRY_CARDS[code] && window.COUNTRY_CARDS[code].length); }
  function loadFull() {
    if (full) return full;
    full = new Promise(function (res, rej) {
      var s = document.createElement('script');
      s.src = 'pack32.js?v=' + (window.NILE_PACKV || '1');
      s.onload = function () { res(); };
      s.onerror = function () { full = null; rej(new Error('pack32')); };
      document.head.appendChild(s);
    });
    return full;
  }
  window.loadCountryPack = function (code) {
    /* ملاحظة: countries.js بيحط ٢-٣ كروت لكل بلد متاح كبداية — مش ديك.
       فمانستخدمش وجود المفتاح كشرط، لازم نجيب الحزمة الحقيقية. */
    if (cache[code]) return cache[code];
    cache[code] = fetch('pack/' + code + '.json', { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('pack ' + code); return r.json(); })
      .then(function (d) {
        window.COUNTRY_CARDS = window.COUNTRY_CARDS || {};
        window.COUNTRY_CARDS[code] = d.decisions || [];
        window.__PACKLOADED = window.__PACKLOADED || {}; window.__PACKLOADED[code] = 1;
        if (d.events && d.events.length) window.EVENTS = (window.EVENTS || []).concat(d.events);
        if (d.chains && d.chains.length) window.CHAINS = (window.CHAINS || []).concat(d.chains);
        /* التنظيف لازم يحصل بعد وصول الحزمة: content-pack بيحمّل قبلها،
           فنداء التحميل كان بيفلتر على ٢-٣ كروت ويسيب الـ١٨٠ القديمة في المسار. */
        try { if (window.NILE && window.NILE.pruneDecisions) window.NILE.pruneDecisions(true); } catch (e2) {}
      })
      .catch(function () {
        /* مفيش ملف للبلد: الديك المولّد موجود في gen.js — نبنيه في الذاكرة، صفر تحميل.
           pack32 الكامل آخر حل بس. */
        try {
          var G = window.genCards;
          var co = null;
          var lists = [window.WB || [], window.COUNTRIES || []];
          for (var li = 0; li < lists.length && !co; li++) {
            for (var lj = 0; lj < lists[li].length; lj++) {
              var x = lists[li][lj];
              if ((x.c || x.code) === code) { co = x; break; }
            }
          }
          if (G && co) {
            var deck = G(co) || [];
            if (deck.length) {
              window.COUNTRY_CARDS = window.COUNTRY_CARDS || {};
              window.COUNTRY_CARDS[code] = deck;
              window.__PACKLOADED = window.__PACKLOADED || {}; window.__PACKLOADED[code] = 1;
              return;
            }
          }
        } catch (e) {}
        cache[code] = null; return loadFull();
      });
    return cache[code];
  };
})();
