#!/usr/bin/env node
/* ============================================================================
   nile-harness.js — plays حكم البلدان headlessly, no browser, no DOM.
   ----------------------------------------------------------------------------
   Usage:
     node nile-harness.js --engine engine.js [--adapter adapter.js]
                          [--games N] [--seeds 6] [--policies a,b,c]
                          [--countries ALL|EG,JO,BR] [--json out.json]

   Policies
     random      uniform over the affordable options (baseline noise)
     worst       picks the option the game itself marks as worst for you
     timid       always the option that costs the least money
     reckless    always the option that costs the most money
     careful     plays only from the on-screen hints (arrows + "strong"),
                 weights them by the election formula, protects low stats,
                 respects the treasury. This is the "player who thinks" model.
     expert      same but sees the exact numbers (oracle ceiling)
     badfirstN   plays `worst` for the first N days, then `careful`
                 (badfirst7 = bad week, badfirst21 = bad month)

   Output per policy: win rate, loss reasons, deadlocks (a card with no
   affordable option = the game hangs), treasury curve, election margins.
   ========================================================================== */
'use strict';
const fs = require('fs'), vm = require('vm'), path = require('path');

const GAME_FILES = ['data.js','data2.js','wb.js','countries.js','maps.js','events.js',
                    'data3.js','content-pack.js','gen.js','adapter.js'];

function loadGame(enginePath, adapterPath){
  const dir = __dirname;
  const sandbox = {};
  sandbox.window = sandbox; sandbox.globalThis = sandbox; sandbox.console = console;
  sandbox.document = { addEventListener(){}, createElement(){ return { style:{}, appendChild(){}, classList:{ add(){}, remove(){} } }; },
                       getElementById(){ return null; }, querySelector(){ return null; },
                       body:{ appendChild(){} }, documentElement:{} };
  sandbox.localStorage = { getItem(){ return null; }, setItem(){}, removeItem(){} };
  sandbox.navigator = { userAgent:'node' };
  sandbox.setTimeout = setTimeout; sandbox.clearTimeout = clearTimeout;
  const ctx = vm.createContext(sandbox);
  for (const f of GAME_FILES){
    const p = (f === 'adapter.js' && adapterPath) ? adapterPath : path.join(dir, f);
    vm.runInContext(fs.readFileSync(p,'utf8'), ctx, { filename:f });
  }
  vm.runInContext(fs.readFileSync(enginePath || path.join(dir,'engine.js'),'utf8'), ctx, { filename:'engine.js' });
  return sandbox;
}

/* --- how a player reads the screen ------------------------------------- */
const VOTE_W = { p:0.50, e:0.16, s:0.12, a:0.12, r:0.10 };

function valueOf(G, st, opt, mode){
  const N = G.NILE; let v = 0;
  const inc = Math.max(1, N.income(st));
  const days = st.m / inc;
  const hint = N.hintOf(opt);
  const hm = {};
  hint.forEach(h => { hm[h.k] = h; });
  for (const k of ['p','e','s','a','r']){
    const h = hm[k];
    if (!h) continue;
    let d;
    if (mode === 'expert') d = (opt.e && opt.e[k]) || 0;
    else if (mode === 'arrow') d = (h.strong ? 2 : 1) * (h.dir === 'up' ? 1 : -1);
    else if (mode === 'careful') d = (h.strong ? 6 : 3) * (h.dir === 'up' ? 1 : -1);
    else d = (h.dir === 'up' ? 1 : -1);
    if (!d) continue;
    const cur = st[k];
    if (cur > 64 && d > 0) d *= 0.35;
    if (cur < 42 && d < 0) d *= 1.5;
    if (cur + d <= 0) v -= 500;
    v += VOTE_W[k] * d * (1 + (60 - cur) / 60);
  }
  if (mode === 'blind' || mode === 'arrow'){
    /* on screen: one arrow, no amount. A flat preference, not a scaled one. */
    if (hm.m) v += (hm.m.dir === 'up' ? 0.10 : -0.22) * (days < 10 ? 2.0 : days < 20 ? 1.2 : 0.8);
    return v;
  }
  const dm = (mode === 'expert') ? ((opt.e && typeof opt.e.m === 'number') ? opt.e.m : 0)
                                 : ((hm.m ? (hm.m.dir === 'up' ? 1 : -1) : 0) * 10);
  const mw = days < 6 ? 2.2 : days < 14 ? 1.1 : days < 25 ? 0.45 : 0.18;
  v += mw * dm / inc;
  return v;
}


/* ---- QA-style policy: maximin on the post-decision stat, raw (unscaled) deltas ---- */
function maximinPick(G, st, card, free, useScaled){
  const N=G.NILE; let best=free[0], bv=-1e9;
  for(const i of free){
    const o=card.opts[i];
    let lowest=101, sum=0;
    for(const k of ['p','e','s','a','r']){
      let d=(o.e&&o.e[k])||0;
      if(useScaled) d = d>0? d*0.50 : d*1.60;
      const after=Math.max(0,Math.min(100, st[k]+d));
      if(after<lowest) lowest=after;
      sum+=after;
    }
    const score = lowest*100 + sum;   /* maximin first, tie-break on total */
    if(score>bv){bv=score;best=i;}
  }
  return best;
}

function rndPick(st, n){
  /* unbiased: seeded once per game from the game seed, then advanced */
  if (st._p === undefined){ st._p = ((st.seed | 0) ^ 0x9E3779B9) >>> 0; }
  st._p = (Math.imul(st._p ^ (st._p >>> 15), 2246822519) + 0x9E3779B9) >>> 0;
  return Math.floor((st._p / 4294967296) * n);
}

function pick(G, st, policy, dayIndex){
  const N = G.NILE, card = N.findCard(st.cur);
  if (!card) return -1;
  const mask = N.lockMask ? N.lockMask(st, card) : card.opts.map(o => N.optionLocked(st, o));
  const free = mask.map((m, i) => m ? -1 : i).filter(i => i >= 0);
  if (!free.length) return -1;
  if (policy === 'random') return free[rndPick(st, free.length)];
  if (policy === 'maximin' || policy === 'maximin_scaled') return maximinPick(G, st, card, free, policy==='maximin_scaled');
  if (policy === 'arrow'){
    let best = [], bv = -1e9;
    for (const i of free){
      const sc = valueOf(G, st, card.opts[i], 'arrow');
      if (sc > bv + 1e-9){ bv = sc; best = [i]; }
      else if (sc > bv - 1e-9) best.push(i);
    }
    return best.length === 1 ? best[0] : best[rndPick(st, best.length)];
  }
  if (policy === 'blind'){
    let best = [], bv = -1e9;
    for (const i of free){
      const sc = valueOf(G, st, card.opts[i], 'blind');
      if (sc > bv + 1e-9){ bv = sc; best = [i]; }
      else if (sc > bv - 1e-9) best.push(i);
    }
    return best.length === 1 ? best[0] : best[rndPick(st, best.length)];
  }
  if (policy === 'worst' || policy === 'timid' || policy === 'reckless'){
    let best = free[0], bv = policy === 'worst' ? 1e9 : -1e9;
    for (const i of free){
      const o = card.opts[i];
      const s = policy === 'worst' ? valueOf(G,st,o,'expert')
              : policy === 'timid' ? -Math.abs((o.e && o.e.m) || 0)
              : -((o.e && o.e.m) || 0);
      if (policy === 'worst' ? s < bv : s > bv){ bv = s; best = i; }
    }
    return best;
  }
  if (policy.startsWith('badfirst')){
    const n = parseInt(policy.slice(8), 10);
    if (dayIndex <= n) return pick(G, st, 'worst', dayIndex);
    return pick(G, st, process.env.GOODPOL || 'careful', dayIndex);
  }
  const mode = policy === 'careful' ? 'careful' : 'expert';
  let best = free[0], bv = -1e9;
  for (const i of free){ const s = valueOf(G, st, card.opts[i], mode); if (s > bv){ bv = s; best = i; } }
  return best;
}

function play(G, seed, code, policy, maxSteps){
  const N = G.NILE;
  const st = N.newGame(seed, code);
  const rec = { country:code, seed, policy,
    start:{ p:st.p, e:st.e, a:st.a, s:st.s, r:st.r, m:st.m }, m0:st.m0, income:N.income(st),
    elections:[], lockedOpts:0, deadlocks:0, deadlockDay:null, cards:0,
    minM:st.m, negDays:0, mercies:0, series:[] };
  let steps = 0, dayIndex = 0;
  maxSteps = maxSteps || 800;
  while (steps++ < maxSteps){
    const ph = st.phase;
    if (ph === 'over') break;
    if (ph === 'decision'){
      const card = N.findCard(st.cur);
      rec._termSeen = rec._termSeen || {};
      if (st.cur){
        const key = st.term + '|' + st.cur;
        if (rec._termSeen[key]) { rec.dupCards = (rec.dupCards || 0) + 1; rec.dupIds = rec.dupIds || {}; rec.dupIds[st.cur] = (rec.dupIds[st.cur]||0)+1; }
        rec._termSeen[key] = 1;
      }
      const opts = card ? card.opts : [];
      const mask = (card && N.lockMask) ? N.lockMask(st, card) : opts.map(o => N.optionLocked(st, o));
      const freeIdx = mask.map((m, i) => m ? -1 : i).filter(i => i >= 0);
      const free = freeIdx.map(i => opts[i]);
      rec.lockedOpts += opts.length - free.length; rec.cards++;
      if (freeIdx.some(i => N.optionLocked(st, opts[i]))) rec.forcedUnaffordable = (rec.forcedUnaffordable || 0) + 1;
      if (!card || free.length === 0){ rec.deadlocks++; rec.deadlockDay = rec.deadlockDay || st.day; rec.deadlockCard = st.cur; rec.deadlockM = st.m; break; }
      dayIndex++;
      const i = pick(G, st, policy, dayIndex);
      if (i < 0){ rec.deadlocks++; rec.deadlockDay = rec.deadlockDay || st.day; rec.deadlockCard = st.cur; rec.deadlockM = st.m; break; }
      const res = N.choose(st, i);
      if (!res){ rec.chooseRefused = (rec.chooseRefused || 0) + 1; if (rec.chooseRefused > 3){ rec.deadlocks++; rec.deadlockCard = st.cur; break; } continue; }
    } else if (ph === 'outcome'){ N.continueFromOutcome(st); }
    else if (ph === 'event'){
      const ev = st.pendingEvent, opts = (ev && ev.opts) ? ev.opts : [];
      if (!opts.length){ N.continueFromEvent(st); continue; }
      let idx = 0;
      if (policy === 'random') idx = rndPick(st, opts.length);
      else if (policy === 'maximin' || policy === 'maximin_scaled'){
        let bv=-1e9, bi=0;
        for(let i=0;i<opts.length;i++){ const o=opts[i]; let lowest=101,sum=0;
          for(const k of ['p','e','s','a','r']){ let d=(o.e&&o.e[k])||0;
            if(policy==='maximin_scaled') d=d>0?d*0.50:d*1.60;
            const after=Math.max(0,Math.min(100,st[k]+d)); if(after<lowest)lowest=after; sum+=after; }
          const sc=lowest*100+sum; if(sc>bv){bv=sc;bi=i;} }
        idx=bi;
      }
      else if (policy === 'blind'){
        let best = [], bv = -1e9;
        for (let i = 0; i < opts.length; i++){ const sc = valueOf(G, st, opts[i], 'blind');
          if (sc > bv + 1e-9){ bv = sc; best = [i]; } else if (sc > bv - 1e-9) best.push(i); }
        idx = best[rndPick(st, best.length)];
      }
      else {
        let bv = (policy === 'worst') ? 1e9 : -1e9;
        const mode = (policy === 'worst') ? 'expert' : (policy === 'blind' || policy === 'arrow') ? policy
                   : (policy === 'careful' || policy.startsWith('badfirst')) ? 'careful' : 'expert';
        for (let i = 0; i < opts.length; i++){
          const s = valueOf(G, st, opts[i], policy === 'worst' ? 'expert' : mode);
          if (policy === 'worst' ? s < bv : s > bv){ bv = s; idx = i; }
        }
      }
      N.chooseEvent(st, idx);
    }
    else if (ph === 'eventResult'){ N.continueFromEvent(st); }
    else if (ph === 'mercy'){ rec.mercies++; N.continueFromMercy(st); }
    else if (ph === 'election'){
      if (st.election) rec.elections.push({ term:st.election.term, votes:st.election.votes,
        need:st.election.need, passed:st.election.passed, margin:st.election.votes - st.election.need });
      N.continueFromElection(st);
    }
    else break;
    if (st.mercy && !rec._sawMercy){ rec._sawMercy = 1; rec.mercies++; }
    if (st.m < rec.minM) rec.minM = st.m;
    if (st.m < 0) rec.negDays++;
  }
  delete rec._sawMercy;
  rec.series = st.series.slice();
  rec.over = st.over ? { reason:st.over.reason, day:st.over.day, term:st.over.term,
                         votes:st.over.votes, need:st.over.need } : null;
  rec.win  = !!(st.over && st.over.reason === 'win');
  rec.lost = !!(st.over && st.over.reason !== 'win');
  rec.hung = !rec.win && !rec.lost;                 // no result = soft lock
  rec.end = { p:st.p, e:st.e, a:st.a, s:st.s, r:st.r, m:Math.round(st.m) };
  rec.days = st.day; rec.term = st.term;
  return rec;
}

function summarise(recs){
  const n = recs.length;
  const wins = recs.filter(r => r.win).length;
  const reasons = {};
  recs.filter(r => r.lost).forEach(r => { reasons[r.over.reason] = (reasons[r.over.reason] || 0) + 1; });
  const hung = recs.filter(r => r.hung).length;
  const margins = {};
  recs.forEach(r => r.elections.forEach(e => { (margins[e.term] = margins[e.term] || []).push(e.margin); }));
  const byCountry = {};
  recs.forEach(r => { const c = byCountry[r.country] = byCountry[r.country] || { n:0, w:0 }; c.n++; if (r.win) c.w++; });
  // treasury curve: mean m by day, only over games still alive that day
  const curve = [];
  for (let d = 1; d <= 45; d++){
    const vals = recs.map(r => r.series.find(x => x.d === d)).filter(Boolean).map(x => x.m);
    if (!vals.length) break;
    curve.push({ d, m:+(vals.reduce((a,b)=>a+b,0)/vals.length).toFixed(1), n:vals.length });
  }
  return {
    games:n, wins, winRate:+(wins/n).toFixed(3), hung,
    deadlockGames:recs.filter(r => r.deadlocks > 0).length,
    lossReasons:reasons,
    avgLockedOptions:+(recs.reduce((a,r) => a + r.lockedOpts, 0)/n).toFixed(2),
    avgLossDay:+(recs.filter(r => r.lost).reduce((a,r) => a + r.over.day, 0)/Math.max(1, recs.filter(r => r.lost).length)).toFixed(1),
    avgMinTreasury:+(recs.reduce((a,r) => a + r.minM, 0)/n).toFixed(1),
    avgNegDays:+(recs.reduce((a,r) => a + r.negDays, 0)/n).toFixed(2),
    avgMercies:+(recs.reduce((a,r) => a + r.mercies, 0)/n).toFixed(2),
    electionMargin:Object.fromEntries(Object.entries(margins).map(([t,v]) =>
      [t, { mean:+(v.reduce((a,b) => a+b,0)/v.length).toFixed(1), min:Math.min(...v), max:Math.max(...v), n:v.length }])),
    endStats:Object.fromEntries(['p','e','a','s','r'].map(k =>
      [k, +(recs.reduce((a,r) => a + r.end[k], 0)/n).toFixed(0)])),
    byCountry:Object.fromEntries(Object.entries(byCountry).map(([c,v]) => [c, v.w + '/' + v.n])),
    treasuryCurve:curve
  };
}

module.exports = { loadGame, play, summarise, valueOf };

if (require.main === module){
  const args = process.argv.slice(2);
  const get = (f, d) => { const i = args.indexOf(f); return i >= 0 ? args[i+1] : d; };
  const engine  = get('--engine', path.join(__dirname, 'engine.js'));
  const adapter = get('--adapter', null);
  const nGames  = parseInt(get('--games', '10'), 10);
  const nSeeds  = parseInt(get('--seeds', '6'), 10);
  const policies = get('--policies', 'random,careful,worst').split(',');
  const countryArg = get('--countries', 'ALL');
  const outJson = get('--json', null);

  const G = loadGame(engine, adapter);
  const allCodes = G.COUNTRIES.map(c => c.code);
  const codes = countryArg === 'ALL' ? allCodes : countryArg.split(',');
  const per = Math.max(1, Math.round(nGames / codes.length));
  const seeds = [];
  for (let i = 0; i < Math.max(nSeeds, per); i++) seeds.push((i + 1) * 11);

  const report = { engine, adapter, gamesPerPolicy:per * codes.length, policies:[] };
  for (const pol of policies){
    const recs = [];
    for (const code of codes) for (let s = 0; s < per; s++) recs.push(play(G, seeds[s], code, pol));
    const s = summarise(recs);
    report.policies.push({ policy:pol, ...s });
    console.log(`\n### ${pol}  —  win ${s.wins}/${s.games} (${(100*s.winRate).toFixed(1)}%)  hung:${s.hung}  deadlockGames:${s.deadlockGames}`);
    console.log('   losses:', JSON.stringify(s.lossReasons), ' avgLossDay:', s.avgLossDay);
    console.log('   election margin:', JSON.stringify(s.electionMargin));
    console.log('   avgMinTreasury:', s.avgMinTreasury, ' negDays:', s.avgNegDays, ' mercies:', s.avgMercies, ' lockedOpts/game:', s.avgLockedOptions);
    console.log('   end stats:', JSON.stringify(s.endStats));
    console.log('   by country:', Object.entries(s.byCountry).map(([c,v]) => c + ':' + v).join(' '));
  }
  if (outJson) fs.writeFileSync(outJson, JSON.stringify(report, null, 1));
}
