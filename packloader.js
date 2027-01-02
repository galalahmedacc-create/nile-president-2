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
    if (has(code)) return Promise.resolve();
    if (cache[code]) return cache[code];
    cache[code] = fetch('pack/' + code + '.json', { cache: 'force-cache' })
      .then(function (r) { if (!r.ok) throw new Error('pack ' + code); return r.json(); })
      .then(function (d) {
        window.COUNTRY_CARDS = window.COUNTRY_CARDS || {};
        window.COUNTRY_CARDS[code] = d.decisions || [];
        if (d.events && d.events.length) window.EVENTS = (window.EVENTS || []).concat(d.events);
        if (d.chains && d.chains.length) window.CHAINS = (window.CHAINS || []).concat(d.chains);
      })
      .catch(function () { cache[code] = null; return loadFull(); });
    return cache[code];
  };
})();
