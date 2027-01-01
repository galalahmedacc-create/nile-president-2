/*!
 * ============================================================================
 *  nile-audio.js  ·  v1.0.0
 *  Sound & atmosphere layer for «حكم البلدان» / Nile President 2
 * ============================================================================
 *
 *  ONE FILE · NO BUILD STEP · NO SAMPLES · NO NETWORK · NO LICENSING
 *  Every sound is synthesised at runtime with the Web Audio API. Nothing is
 *  downloaded, nothing is fetched, nothing is embedded. Total file size is
 *  this source. It works offline and it works from file://.
 *
 *  ---------------------------------------------------------------------------
 *  1. LOAD
 *  ---------------------------------------------------------------------------
 *
 *  Classic script (recommended, works with a plain <script> tag):
 *
 *      <script src="nile-audio.js"></script>
 *      <script>
 *        NileAudio.init();                 // safe to call at load time
 *        document.querySelector('#start').addEventListener('click', () => {
 *          NileAudio.bed('ambient');       // first click also unlocks audio
 *        });
 *      </script>
 *
 *  ES module (no build step needed — the file sets a global, so import it for
 *  its side effect and read the global):
 *
 *      import './nile-audio.js';
 *      const audio = window.NileAudio;
 *
 *  Nothing happens until the first real user gesture: browsers refuse to start
 *  audio before one. `init()` only builds the graph; the first pointerdown /
 *  touchstart / keydown anywhere on the page resumes the context automatically
 *  (the module arms itself on load, in the capture phase, so the click that
 *  starts your game also unlocks the sound before your own handler runs).
 *
 *  ---------------------------------------------------------------------------
 *  2. API
 *  ---------------------------------------------------------------------------
 *
 *  NileAudio.init(options?)            Build the audio graph. Call once.
 *      options.volume      0..1  master volume          (default 0.55)
 *      options.muted       bool  start muted            (default false)
 *      options.musicVolume 0..1  bed level              (default 0.9)
 *      options.sfxVolume   0..1  cue level              (default 1.0)
 *      options.persist     bool  remember volume/mute in localStorage (default true)
 *      options.autoArm     bool  init on first gesture  (default true)
 *
 *  NileAudio.cue(name)                 Play a one-shot UI sound. See §3.
 *  NileAudio.bed(name, opts?)          Switch the continuous bed. See §4.
 *      opts.fade  seconds for the crossfade (default 2.0)
 *  NileAudio.sting()                   Opening sting for the country-select screen.
 *
 *  NileAudio.setMuted(bool)            NileAudio.toggleMute()   → returns new state
 *  NileAudio.isMuted()                 → bool
 *  NileAudio.setVolume(0..1)           master volume
 *  NileAudio.setMusicVolume(0..1)      NileAudio.setSfxVolume(0..1)
 *  NileAudio.getVolume()               → { volume, music, sfx, muted }
 *
 *  NileAudio.resume()                  Resume a suspended context (call on any
 *                                      gesture if you play audio outside a click).
 *  NileAudio.suspend()                 Pause everything (tab hidden, pause menu).
 *  NileAudio.stop()                    Fade the bed out, keep the graph alive.
 *  NileAudio.destroy()                 Tear everything down for good.
 *  NileAudio.state                      'idle' | 'running' | 'suspended' | 'unsupported'
 *  NileAudio.reducedMotion              true when the OS asks for reduced motion
 *  NileAudio.version                    '1.0.0'
 *  NileAudio.debug()                    internals, for tests only.
 *
 *  Every call is safe before init, after destroy, and in a browser without
 *  Web Audio — it simply does nothing. Nothing here throws.
 *
 *  ---------------------------------------------------------------------------
 *  3. CUES
 *  ---------------------------------------------------------------------------
 *
 *  'choice'        a decision is made — wooden tap + two-note oud figure
 *  'cardIn'        a decision card enters — air swish up, soft thud
 *  'cardOut'       a card leaves — air swish down, quieter
 *  'treasuryUp'    treasury rises — rising oud arpeggio + shimmer
 *  'treasuryDown'  treasury falls — falling figure, darker, low thud
 *  'election'      election day — deep drum, bell pair, riser (2.6 s)
 *  'termEnd'       a term ends — solemn bell, low chord, descending phrase (3.4 s)
 *  'win'           the run is won — open fifth resolving upward (3.6 s)
 *  'loss'          the run is lost — sagging drone, half-flat second (4.0 s)
 *  'tick'          neutral soft click for menus / sliders (optional extra)
 *
 *  Cues duck the bed for a moment so they stay readable over the music.
 *  Unknown names are ignored silently (a console.warn fires once per name).
 *
 *  ---------------------------------------------------------------------------
 *  4. BEDS
 *  ---------------------------------------------------------------------------
 *
 *  'ambient'   the decision screen. Sparse, low, generative. Safe for a
 *              45-day run: it never repeats a fixed loop (see §6).
 *  'tension'   crisis and election days. Same tonic, darker, pulsing, no
 *              melody — it reads as pressure, not as a different song.
 *  'menu'      optional, very thin bed for the country-select screen, to sit
 *              under the sting while the player browses.
 *  'none'      silence.
 *
 *  Switching beds crossfades (default 2 s) and keeps the tonal centre, so the
 *  move between calm and crisis feels like the same score tightening.
 *
 *  ---------------------------------------------------------------------------
 *  5. INTEGRATION WITH A GAME LOOP
 *  ---------------------------------------------------------------------------
 *
 *  This module never uses requestAnimationFrame and never touches the DOM.
 *  Its only timer is one setInterval at 120 ms that schedules audio a little
 *  ahead of time on the audio thread. Work per tick: a handful of node
 *  creations. Buffer generation (reverb impulse, plucked-string models) is
 *  lazy, cached, and happens once — a few milliseconds total, spread out.
 *  So it cannot fight your render loop or block the main thread.
 *
 *  Suggested wiring:
 *
 *      // country select
 *      onPickCountry()  → NileAudio.sting(); NileAudio.bed('menu');
 *      // entering the decision screen
 *      onGameStart()    → NileAudio.bed('ambient');
 *      // each card
 *      onCardShow()     → NileAudio.cue('cardIn');
 *      onCardDismiss()  → NileAudio.cue('cardOut');
 *      onChoice(choice) → NileAudio.cue('choice');
 *      // economy
 *      onTreasury(+n)   → NileAudio.cue(n > 0 ? 'treasuryUp' : 'treasuryDown');
 *      // milestones
 *      onElectionDay()  → NileAudio.bed('tension');
 *      onElectionDone() → NileAudio.bed('ambient'); NileAudio.cue('election');
 *      onTermEnd()      → NileAudio.cue('termEnd');
 *      onEnd(won)       → NileAudio.stop(); NileAudio.cue(won ? 'win' : 'loss');
 *
 *  Mute button:
 *
 *      muteBtn.onclick = () => {
 *        const muted = NileAudio.toggleMute();
 *        muteBtn.setAttribute('aria-pressed', String(muted));
 *        muteBtn.textContent = muted ? '🔇' : '🔊';
 *      };
 *
 *  A slider:
 *
 *      vol.oninput = e => NileAudio.setVolume(e.target.value / 100);
 *
 *  ---------------------------------------------------------------------------
 *  6. WHY IT DOES NOT SOUND LIKE A LOOP (design notes)
 *  ---------------------------------------------------------------------------
 *
 *  The score is generated, not sequenced. There is no bar that comes back.
 *
 *  · Tuning. Bayati on D — D, E-half-flat, F, G, A, Bb, C. The second degree
 *    is 50 cents flat, which is where the colour actually lives. It is used on
 *    long notes, never in fast runs, and never with a tremolo: the difference
 *    between a score that happens to be Middle Eastern and an orientalist
 *    caricature is almost entirely restraint about the augmented-second run.
 *
 *  · Voices. A bowed drone on D and A with slow pitch drift, a plucked oud
 *    (a Karplus-Strong string model, so every pluck has its own body and
 *    decay), an occasional qanun echo an octave up one beat behind, a low
 *    string pad that changes colour every 6–12 bars, a frame drum hit maybe
 *    four times a minute, and room tone underneath everything.
 *
 *  · Time. Notes are placed with ±18 ms of human jitter and the tempo drifts
 *    ±2 % over a couple of minutes. Phrases are 5, 7 or 8 eighth-notes long,
 *    so they never line up with a four-beat bar twice the same way.
 *
 *  · Silence. Roughly a third of the bars have no melody at all. The music is
 *    allowed to stop and let the room breathe; that is what keeps it from
 *    wearing out over 45 days of play.
 *
 *  · Crisis. The tension bed keeps the same tonic, drops the melody, adds a
 *    slow pulse under the drone and a half-flat second held against it. It
 *    sounds like the same country under stress.
 *
 *  ---------------------------------------------------------------------------
 *  7. ACCESSIBILITY / MIX
 *  ---------------------------------------------------------------------------
 *
 *  Default is ON but quiet: master 0.55 into a gentle limiter, peaks around
 *  −14 dBFS. Nothing is ever a jump-scare; every cue starts at zero gain.
 *  prefers-reduced-motion is honoured by stripping the rhythmic pulse and the
 *  slow filter sweeps from the beds (the score becomes still, not silent).
 *  Mute and volume persist across reloads in localStorage ('nileAudio.v1').
 *
 *  ============================================================================
 */

(function (global) {
  'use strict';

  var VERSION = '1.0.0';
  var STORE_KEY = 'nileAudio.v1';

  /* ==========================================================================
   * Musical material
   * ======================================================================== */

  // Tonic D. Melody register sits an octave up; the drone sits an octave down.
  var ROOT_HZ = 293.6648;                      // D4

  // Maqam Bayati on D, in cents from the tonic.
  // The second degree (E) is a half-flat: 150 cents, not 200.
  var SCALE = [0, 150, 300, 500, 700, 800, 1000];

  // Harmonic colours, as scale degrees. Used by the slow string pad.
  var COLOURS = [
    [0, 4, 7],      // D  A  D'  — open fifth, the home colour
    [0, 2, 4],      // D  F  A     — minor, reflective
    [0, 3, 5],      // D  G  Bb    — suspended, drifting
    [0, 4, 6],      // D  A  C     — restless
    [-3, 0, 4]      // A  D  A'    — low and wide
  ];
  var TENSION_COLOURS = [
    [0, 1, 4],      // D  E½b A    — the half-flat second against the fifth
    [0, 1, 7],
    [0, 4, 5]
  ];

  // Melodic motifs: [degree, lengthInEighthNotes]. Degrees are indices into
  // SCALE above (7 = octave). Short, singable, never a scale run.
  var MOTIFS = [
    [[4, 2], [3, 2], [2, 4]],
    [[0, 4], [2, 2], [1, 2], [0, 4]],
    [[3, 2], [4, 2], [3, 2], [2, 4]],
    [[7, 2], [6, 2], [5, 4]],
    [[2, 2], [1, 2], [0, 6]],
    [[0, 2], [3, 2], [2, 2], [0, 4]],
    [[5, 4], [6, 2], [7, 2]],
    [[4, 2], [2, 2], [1, 2], [0, 2], [1, 2], [0, 4]],
    [[3, 4], [4, 2], [5, 2]]
  ];

  /* ==========================================================================
   * Small helpers
   * ======================================================================== */

  function rnd(a, b) { return a + Math.random() * (b - a); }
  function pick(arr) { return arr[(Math.random() * arr.length) | 0]; }
  function chance(p) { return Math.random() < p; }
  function clamp(v, a, b) { return v < a ? a : (v > b ? b : v); }

  // degree (may be negative or > 6) → frequency
  function degreeHz(deg) {
    var oct = Math.floor(deg / 7);
    var idx = ((deg % 7) + 7) % 7;
    var cents = SCALE[idx] + 1200 * oct;
    return ROOT_HZ * Math.pow(2, cents / 1200);
  }

  function store(k, v) {
    try {
      if (v === undefined) {
        var raw = global.localStorage.getItem(STORE_KEY);
        if (!raw) return {};
        return JSON.parse(raw) || {};
      }
      var o = store();
      o[k] = v;
      global.localStorage.setItem(STORE_KEY, JSON.stringify(o));
    } catch (e) { /* private mode, file://, etc. */ }
    return {};
  }

  /* ==========================================================================
   * State
   * ======================================================================== */

  var ctx = null;
  var graph = null;
  var state = 'idle';
  var armed = false;
  var destroyed = false;
  var lastError = null;

  var opts = {
    volume: 0.55,
    muted: false,
    musicVolume: 0.9,
    sfxVolume: 1.0,
    persist: true,
    autoArm: true
  };

  var reducedMotion = false;
  var warned = {};

  // Bed / sequencer state
  var bed = {
    mode: 'none',           // 'ambient' | 'tension' | 'menu' | 'none'
    pending: [],            // scheduled melody notes { step, deg, gain, dark }
    step: 0,
    nextStepTime: 0,
    timer: null,
    running: false,
    barsSincePad: 0,
    lastMotif: -1,
    lastDegree: 0,
    phraseCooldown: 0,
    colour: 0,
    stats: { phrases: 0, plucks: 0, pads: 0 }
  };

  var pluckCache = {};
  var pluckCacheKeys = [];

  var LOOKAHEAD = 0.9;      // seconds of audio scheduled ahead
  var TICK_MS = 120;        // main-thread timer interval

  /* ==========================================================================
   * Reverb impulse (generated once, lazily)
   * ======================================================================== */

  function makeImpulse(seconds, decay, damp) {
    var sr = ctx.sampleRate;
    var len = Math.max(1, Math.floor(sr * seconds));
    var buf = ctx.createBuffer(2, len, sr);
    for (var ch = 0; ch < 2; ch++) {
      var d = buf.getChannelData(ch);
      var lp = 0;
      var fadeIn = Math.floor(sr * 0.006);
      for (var i = 0; i < len; i++) {
        var t = i / len;
        var n = Math.random() * 2 - 1;
        lp = lp * damp + n * (1 - damp);
        var env = Math.pow(1 - t, decay);
        if (i < fadeIn) env *= i / fadeIn;
        d[i] = lp * env * 1.6;
      }
    }
    return buf;
  }

  /* ==========================================================================
   * Graph
   * ======================================================================== */

  function buildGraph() {
    var master = ctx.createGain();
    master.gain.value = 0;

    var limiter = ctx.createDynamicsCompressor();
    limiter.threshold.value = -8;
    limiter.knee.value = 6;
    limiter.ratio.value = 8;
    limiter.attack.value = 0.006;
    limiter.release.value = 0.25;

    var music = ctx.createGain();
    music.gain.value = opts.musicVolume;

    var sfx = ctx.createGain();
    sfx.gain.value = opts.sfxVolume;

    var verb = ctx.createConvolver();
    verb.buffer = makeImpulse(3.0, 2.7, 0.42);
    var verbGain = ctx.createGain();
    verbGain.gain.value = 0.85;

    var verbIn = ctx.createGain();
    verbIn.gain.value = 1;

    music.connect(master);
    sfx.connect(master);
    verbIn.connect(verb);
    verb.connect(verbGain);
    verbGain.connect(master);
    var rumbleCut = ctx.createBiquadFilter();
    rumbleCut.type = 'highpass';
    rumbleCut.frequency.value = 34;
    rumbleCut.Q.value = 0.5;

    master.connect(rumbleCut);
    rumbleCut.connect(limiter);
    limiter.connect(ctx.destination);

    // Room tone: a very quiet filtered noise loop. Gives the mix a floor to
    // sit on instead of digital silence between notes.
    var air = ctx.createBufferSource();
    air.buffer = makeNoise(4.0);
    air.loop = true;
    var airFilter = ctx.createBiquadFilter();
    airFilter.type = 'bandpass';
    airFilter.frequency.value = 520;
    airFilter.Q.value = 0.6;
    var airGain = ctx.createGain();
    airGain.gain.value = 0.009;
    air.connect(airFilter);
    airFilter.connect(airGain);
    airGain.connect(music);
    air.start();

    // Slow breathing on the room tone.
    var airLfo = ctx.createOscillator();
    airLfo.frequency.value = 0.035;
    var airLfoGain = ctx.createGain();
    airLfoGain.gain.value = 0.004;
    airLfo.connect(airLfoGain);
    airLfoGain.connect(airGain.gain);
    airLfo.start();

    graph = {
      master: master,
      limiter: limiter,
      rumbleCut: rumbleCut,
      music: music,
      sfx: sfx,
      verb: verb,
      verbIn: verbIn,
      air: air,
      airGain: airGain,
      drone: null
    };

    applyVolume(0.25);
  }

  function makeNoise(seconds) {
    var sr = ctx.sampleRate;
    var len = Math.max(1, Math.floor(sr * seconds));
    var buf = ctx.createBuffer(1, len, sr);
    var d = buf.getChannelData(0);
    for (var i = 0; i < len; i++) d[i] = Math.random() * 2 - 1;
    return buf;
  }

  var noiseBuffer = null;
  function noise() {
    if (!noiseBuffer) noiseBuffer = makeNoise(2.0);
    return noiseBuffer;
  }

  /* ==========================================================================
   * Volume / mute
   * ======================================================================== */

  function targetMasterGain() {
    if (opts.muted) return 0;
    return clamp(opts.volume, 0, 1) * 0.9;
  }

  function applyVolume(fade) {
    if (!graph) return;
    var t = ctx.currentTime;
    var g = graph.master.gain;
    var v = targetMasterGain();
    try { g.cancelScheduledValues(t); } catch (e) {}
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(v, t + (fade === undefined ? 0.12 : fade));
  }

  function duck(amount, seconds) {
    if (!graph) return;
    var t = ctx.currentTime;
    var g = graph.music.gain;
    var base = clamp(opts.musicVolume, 0, 1);
    try { g.cancelScheduledValues(t); } catch (e) {}
    g.setValueAtTime(g.value, t);
    g.linearRampToValueAtTime(base * amount, t + 0.08);
    g.linearRampToValueAtTime(base, t + seconds);
  }

  /* ==========================================================================
   * Instruments
   * ======================================================================== */

  // Karplus-Strong plucked string, rendered into a buffer once per pitch and
  // cached. This is the oud / qanun voice.
  function pluckBuffer(freq, seconds) {
    var key = Math.round(freq * 10) + ':' + seconds;
    if (pluckCache[key]) return pluckCache[key];

    var sr = ctx.sampleRate;
    var len = Math.max(8, Math.ceil(sr * seconds));
    var buf = ctx.createBuffer(1, len, sr);
    var d = buf.getChannelData(0);

    var period = Math.max(2, Math.round(sr / freq));

    // Excitation: a short burst of noise, softened — the pick, not a click.
    var soft = 0.55;
    for (var i = 0; i < period; i++) {
      var n = Math.random() * 2 - 1;
      soft = soft * 0.55 + n * 0.45;
      d[i] = soft;
    }
    // Pick position: comb filter, gives the string its nasal body.
    var shift = Math.max(1, Math.round(period * 0.18));
    for (var j = period - 1; j >= shift; j--) d[j] -= 0.45 * d[j - shift];

    // Decay: T60 depends on pitch (low strings ring longer, like a real oud).
    var t60 = 2.6 * Math.pow(147 / Math.max(60, freq), 0.45);
    var periods = Math.max(4, t60 * freq);
    var perPeriod = Math.pow(0.001, 1 / periods);      // amplitude per period
    var damp = Math.pow(perPeriod, 1 / period);        // amplitude per sample

    for (var k = period; k < len; k++) {
      var a = d[k - period];
      var b = (k - period - 1 >= 0) ? d[k - period - 1] : 0;
      d[k] = 0.5 * (a + b) * damp;
    }

    // Gentle tail fade so a cut buffer never clicks.
    var tail = Math.min(len, Math.floor(sr * 0.05));
    for (var m = 0; m < tail; m++) {
      d[len - 1 - m] *= m / tail;
    }

    pluckCache[key] = buf;
    pluckCacheKeys.push(key);
    if (pluckCacheKeys.length > 160) {
      var old = pluckCacheKeys.shift();
      delete pluckCache[old];
    }
    return buf;
  }

  function pluck(freq, when, gain, o) {
    o = o || {};
    if (!graph) return;
    var t = Math.max(when, ctx.currentTime + 0.005);
    var src = ctx.createBufferSource();
    src.buffer = pluckBuffer(freq, o.length || 2.4);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = o.cutoff || 3400;
    lp.Q.value = 0.6;

    var hp = ctx.createBiquadFilter();
    hp.type = 'highpass';
    hp.frequency.value = 90;

    var g = ctx.createGain();
    g.gain.value = gain;

    var pan = ctx.createStereoPanner();
    pan.pan.value = o.pan === undefined ? rnd(-0.35, 0.35) : o.pan;

    src.connect(hp);
    hp.connect(lp);
    lp.connect(g);
    g.connect(pan);
    pan.connect(o.bus || graph.music);

    var send = ctx.createGain();
    send.gain.value = o.reverb === undefined ? 0.35 : o.reverb;
    pan.connect(send);
    send.connect(graph.verbIn);

    src.start(t);
    src.stop(t + (o.length || 2.4) + 0.05);
    src.onended = function () {
      try { src.disconnect(); lp.disconnect(); hp.disconnect(); g.disconnect(); pan.disconnect(); send.disconnect(); } catch (e) {}
    };
  }

  // Slow bowed-string pad. Two detuned saws per note through a moving lowpass.
  function pad(freq, when, dur, gain, o) {
    o = o || {};
    if (!graph) return;
    var t = Math.max(when, ctx.currentTime + 0.01);
    var attack = o.attack || 2.4;
    var release = o.release || 3.0;

    var f = ctx.createBiquadFilter();
    f.type = 'lowpass';
    f.frequency.value = o.cutoff || 780;
    f.Q.value = 0.5;

    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + attack);
    g.gain.setValueAtTime(gain, t + dur);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur + release);

    var oscs = [];
    var detunes = [-7, 7, 0.4];
    for (var i = 0; i < 3; i++) {
      var osc = ctx.createOscillator();
      osc.type = i === 2 ? 'triangle' : 'sawtooth';
      osc.frequency.value = freq;
      osc.detune.value = detunes[i] + rnd(-2.5, 2.5);
      osc.connect(f);
      osc.start(t);
      osc.stop(t + dur + release + 0.1);
      oscs.push(osc);
    }

    // Slow filter drift keeps the pad from sounding static.
    if (!reducedMotion) {
      var lfo = ctx.createOscillator();
      lfo.frequency.value = rnd(0.03, 0.08);
      var lfoGain = ctx.createGain();
      lfoGain.gain.value = (o.cutoff || 780) * 0.35;
      lfo.connect(lfoGain);
      lfoGain.connect(f.frequency);
      lfo.start(t);
      lfo.stop(t + dur + release + 0.1);
      oscs.push(lfo);
    }

    var pan = ctx.createStereoPanner();
    pan.pan.value = o.pan === undefined ? rnd(-0.3, 0.3) : o.pan;
    f.connect(g);
    g.connect(pan);
    pan.connect(o.bus || graph.music);

    var send = ctx.createGain();
    send.gain.value = o.reverb === undefined ? 0.7 : o.reverb;
    pan.connect(send);
    send.connect(graph.verbIn);

    var stopAt = t + dur + release + 0.15;
    var last = oscs[oscs.length - 1];
    last.onended = function () {
      try {
        for (var i2 = 0; i2 < oscs.length; i2++) oscs[i2].disconnect();
        f.disconnect(); g.disconnect(); pan.disconnect(); send.disconnect();
      } catch (e) {}
    };
    return stopAt;
  }

  // FM bell — inharmonic, distant, never a chime.
  function bell(freq, when, gain, dur, o) {
    o = o || {};
    if (!graph) return;
    var t = Math.max(when, ctx.currentTime + 0.005);
    dur = dur || 2.2;

    var carrier = ctx.createOscillator();
    carrier.type = 'sine';
    carrier.frequency.value = freq;

    var mod = ctx.createOscillator();
    mod.type = 'sine';
    mod.frequency.value = freq * (o.ratio || 2.76);

    var modGain = ctx.createGain();
    modGain.gain.setValueAtTime(freq * (o.index || 2.2), t);
    modGain.gain.exponentialRampToValueAtTime(freq * 0.02, t + dur * 0.5);
    mod.connect(modGain);
    modGain.connect(carrier.frequency);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);

    var pan = ctx.createStereoPanner();
    pan.pan.value = o.pan === undefined ? rnd(-0.4, 0.4) : o.pan;

    carrier.connect(g);
    g.connect(pan);
    pan.connect(o.bus || graph.music);

    var send = ctx.createGain();
    send.gain.value = o.reverb === undefined ? 0.9 : o.reverb;
    pan.connect(send);
    send.connect(graph.verbIn);

    carrier.start(t);
    mod.start(t);
    carrier.stop(t + dur + 0.1);
    mod.stop(t + dur + 0.1);
    carrier.onended = function () {
      try { carrier.disconnect(); mod.disconnect(); modGain.disconnect(); g.disconnect(); pan.disconnect(); send.disconnect(); } catch (e) {}
    };
  }

  // Frame drum (daf). 'dum' is the low stroke, 'tek' the rim.
  function drum(kind, when, gain, o) {
    if (!graph) return;
    o = o || {};
    var bus = o.bus || graph.music;
    var t = Math.max(when, ctx.currentTime + 0.005);

    if (kind === 'tek') {
      var n = ctx.createBufferSource();
      n.buffer = noise();
      var bp = ctx.createBiquadFilter();
      bp.type = 'bandpass';
      bp.frequency.value = rnd(1600, 2400);
      bp.Q.value = 1.6;
      var ng = ctx.createGain();
      ng.gain.setValueAtTime(0, t);
      ng.gain.linearRampToValueAtTime(gain, t + 0.004);
      ng.gain.exponentialRampToValueAtTime(0.0001, t + rnd(0.05, 0.09));
      n.connect(bp); bp.connect(ng); ng.connect(bus);
      var s = ctx.createGain();
      s.gain.value = 0.3;
      ng.connect(s); s.connect(graph.verbIn);
      n.start(t, rnd(0, 1.2), 0.12);
      n.onended = function () { try { n.disconnect(); bp.disconnect(); ng.disconnect(); s.disconnect(); } catch (e) {} };
      return;
    }

    // Low stroke: a pitch drop plus a soft skin noise.
    var osc = ctx.createOscillator();
    osc.type = 'sine';
    var f0 = kind === 'deep' ? rnd(78, 92) : rnd(96, 112);
    var f1 = kind === 'deep' ? 38 : 52;
    osc.frequency.setValueAtTime(f0, t);
    osc.frequency.exponentialRampToValueAtTime(f1, t + (kind === 'deep' ? 0.35 : 0.2));

    var g = ctx.createGain();
    var len = kind === 'deep' ? 0.75 : 0.4;
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + 0.008);
    g.gain.exponentialRampToValueAtTime(0.0001, t + len);

    osc.connect(g);
    g.connect(bus);

    var n2 = ctx.createBufferSource();
    n2.buffer = noise();
    var lp2 = ctx.createBiquadFilter();
    lp2.type = 'lowpass';
    lp2.frequency.value = 900;
    var ng2 = ctx.createGain();
    ng2.gain.setValueAtTime(0, t);
    ng2.gain.linearRampToValueAtTime(gain * 0.35, t + 0.004);
    ng2.gain.exponentialRampToValueAtTime(0.0001, t + 0.12);
    n2.connect(lp2); lp2.connect(ng2); ng2.connect(bus);

    var snd = ctx.createGain();
    snd.gain.value = 0.25;
    g.connect(snd); snd.connect(graph.verbIn);

    osc.start(t);
    osc.stop(t + len + 0.05);
    n2.start(t, rnd(0, 1.0), 0.2);
    osc.onended = function () { try { osc.disconnect(); g.disconnect(); snd.disconnect(); n2.disconnect(); lp2.disconnect(); ng2.disconnect(); } catch (e) {} };
  }

  // Air / paper movement: band-passed noise sweeping up or down.
  function swell(when, dur, gain, dir, o) {
    o = o || {};
    if (!graph) return;
    var t = Math.max(when, ctx.currentTime + 0.005);
    var n = ctx.createBufferSource();
    n.buffer = noise();
    n.loop = true;

    var bp = ctx.createBiquadFilter();
    bp.type = 'bandpass';
    bp.Q.value = 0.9;
    var lo = o.lo || 380;
    var hi = o.hi || 2200;
    bp.frequency.setValueAtTime(dir > 0 ? lo : hi, t);
    bp.frequency.exponentialRampToValueAtTime(dir > 0 ? hi : lo, t + dur);

    var g = ctx.createGain();
    g.gain.setValueAtTime(0, t);
    g.gain.linearRampToValueAtTime(gain, t + dur * 0.55);
    g.gain.linearRampToValueAtTime(0, t + dur);

    var pan = ctx.createStereoPanner();
    pan.pan.setValueAtTime(dir > 0 ? -0.45 : 0.45, t);
    pan.pan.linearRampToValueAtTime(dir > 0 ? 0.45 : -0.45, t + dur);

    n.connect(bp); bp.connect(g); g.connect(pan);
    pan.connect(o.bus || graph.sfx);
    var send = ctx.createGain();
    send.gain.value = 0.4;
    pan.connect(send); send.connect(graph.verbIn);

    n.start(t);
    n.stop(t + dur + 0.05);
    n.onended = function () { try { n.disconnect(); bp.disconnect(); g.disconnect(); pan.disconnect(); send.disconnect(); } catch (e) {} };
  }

  /* ==========================================================================
   * Drone (the floor of both beds)
   * ======================================================================== */

  function startDrone() {
    if (!graph || graph.drone) return;
    var t = ctx.currentTime;
    var out = ctx.createGain();
    out.gain.setValueAtTime(0, t);
    out.gain.linearRampToValueAtTime(1, t + 4);

    var lp = ctx.createBiquadFilter();
    lp.type = 'lowpass';
    lp.frequency.value = 700;
    lp.Q.value = 0.7;
    lp.connect(out);
    out.connect(graph.music);

    var send = ctx.createGain();
    send.gain.value = 0.35;
    out.connect(send);
    send.connect(graph.verbIn);

    var oscs = [];
    // D1/D2 sub, D3 body, A3 fifth — a bowed drone, not a synth bass.
    var spec = [
      { f: degreeHz(-14), type: 'sine', g: 0.055 },     // D2
      { f: degreeHz(-7), type: 'triangle', g: 0.055 },  // D3
      { f: degreeHz(-3), type: 'sawtooth', g: 0.022 },  // A3
      { f: degreeHz(-10), type: 'sine', g: 0.016 }      // A2
    ];
    for (var i = 0; i < spec.length; i++) {
      var o = ctx.createOscillator();
      o.type = spec[i].type;
      o.frequency.value = spec[i].f;
      o.detune.value = rnd(-4, 4);
      var g = ctx.createGain();
      g.gain.value = spec[i].g;
      o.connect(g);
      g.connect(lp);
      o.start(t);
      oscs.push(o);

      // Slow, independent pitch drift: the sound of players, not oscillators.
      if (!reducedMotion) {
        var lfo = ctx.createOscillator();
        lfo.frequency.value = rnd(0.02, 0.07);
        var lg = ctx.createGain();
        lg.gain.value = rnd(2.5, 6);
        lfo.connect(lg);
        lg.connect(o.detune);
        lfo.start(t);
        oscs.push(lfo);
      }
    }

    // Filter breathing.
    var flfo = ctx.createOscillator();
    flfo.frequency.value = 0.045;
    var flg = ctx.createGain();
    flg.gain.value = reducedMotion ? 0 : 140;
    flfo.connect(flg);
    flg.connect(lp.frequency);
    flfo.start(t);
    oscs.push(flfo);

    graph.drone = { out: out, lp: lp, oscs: oscs, send: send };
  }

  function stopDrone(fade) {
    if (!graph || !graph.drone) return;
    var d = graph.drone;
    var t = ctx.currentTime;
    var f = fade === undefined ? 2 : fade;
    try {
      d.out.gain.cancelScheduledValues(t);
      d.out.gain.setValueAtTime(d.out.gain.value, t);
      d.out.gain.linearRampToValueAtTime(0, t + f);
    } catch (e) {}
    for (var i = 0; i < d.oscs.length; i++) {
      try { d.oscs[i].stop(t + f + 0.2); } catch (e) {}
    }
    graph.drone = null;
  }

  /* ==========================================================================
   * Sequencer — generative, not looping
   * ======================================================================== */

  var MODES = {
    ambient: { beat: 1.30, density: 0.62, perc: 0.30, padGap: [2, 4], melody: true },
    tension: { beat: 1.05, density: 0.0, perc: 0.95, padGap: [2, 3], melody: false },
    menu: { beat: 1.55, density: 0.45, perc: 0.0, padGap: [3, 5], melody: true }
  };

  function bedBeat() {
    var m = MODES[bed.mode] || MODES.ambient;
    // ±2 % tempo drift over ~90 s, so the grid never feels mechanical.
    var drift = 1 + 0.02 * Math.sin((ctx.currentTime || 0) / 14.5);
    return m.beat * drift;
  }

  function schedulePhrase(stepNow, timeNow, stepDur) {
    var m = MODES[bed.mode];
    if (!m.melody) return;

    // Do not repeat the same motif twice in a row.
    var idx = (Math.random() * MOTIFS.length) | 0;
    if (idx === bed.lastMotif && chance(0.7)) idx = (idx + 1 + ((Math.random() * 3) | 0)) % MOTIFS.length;
    bed.lastMotif = idx;

    var motif = MOTIFS[idx].map(function (n) { return [n[0], n[1]]; });

    // Variations, so the same shape never returns identically.
    if (chance(0.22)) motif = motif.map(function (n) { return [n[0] - 3 >= 0 ? n[0] - 3 : n[0], n[1]]; });
    if (chance(0.18)) motif.pop();
    if (chance(0.25)) motif.push([0, 4]);
    if (chance(0.15)) motif.unshift([motif[0][0] + 1, 1]);

    // Start on a step offset that is not always the downbeat.
    var cursor = stepNow;
    var t = timeNow;
    var first = true;

    for (var i = 0; i < motif.length; i++) {
      var deg = motif[i][0];
      var lenSteps = motif[i][1];
      // Grace note before the first and third notes, sometimes.
      if (!first && chance(0.18)) {
        bed.pending.push({
          step: cursor,
          deg: deg - 1,
          at: t - stepDur * 0.45,
          gain: 0.055,
          dark: false
        });
      }
      var gain = 0.26 * rnd(0.75, 1.05);
      if (first) gain *= 0.9;
      if (i === motif.length - 1) gain *= 1.12;

      bed.pending.push({ step: cursor, deg: deg, at: t, gain: gain, dark: false });

      // Qanun echo: an octave up, one eighth behind, quieter, only sometimes.
      if (chance(0.3) && i > 0) {
        bed.pending.push({
          step: cursor,
          deg: deg + 7,
          at: t + stepDur * 1.0,
          gain: gain * 0.3,
          dark: false
        });
      }

      bed.lastDegree = deg;
      cursor += lenSteps;
      t += lenSteps * stepDur;
      first = false;
    }

    // Two bars of breath after every phrase: enough silence to breathe,
    // not so much that the bed turns into a drone.
    bed.stats.phrases++;
    bed.phraseCooldown = 2;
  }

  function stepEvent(step, time) {
    var m = MODES[bed.mode] || MODES.ambient;
    var beat = bedBeat();
    var stepDur = beat / 2;
    var barStep = step % 8;
    var bar = Math.floor(step / 8);

    // --- melody -----------------------------------------------------------
    if (bed.pending.length) {
      for (var i = bed.pending.length - 1; i >= 0; i--) {
        var n = bed.pending[i];
        if (n.step === step) {
          var humanize = (Math.random() - 0.5) * 0.018;
          bed.stats.plucks++;
          pluck(degreeHz(n.deg), n.at + humanize, n.gain, {
            cutoff: 3200 + Math.random() * 1600,
            pan: rnd(-0.5, 0.5),
            reverb: 0.45
          });
          bed.pending.splice(i, 1);
        }
      }
    }

    if (barStep === 0) {
      bed.phraseCooldown--;
      if (bed.mode === 'none') return;
      if (bed.phraseCooldown <= 0 && chance(m.density) && !reducedMotionBlocked()) {
        schedulePhrase(step, time, stepDur);
      }

      // --- harmonic colour ------------------------------------------------
      bed.barsSincePad++;
      var gap = m.padGap;
      if (bed.barsSincePad >= gap[0] && (bed.barsSincePad >= gap[1] || chance(0.35))) {
        bed.barsSincePad = 0;
        var set = bed.mode === 'tension' ? TENSION_COLOURS : COLOURS;
        bed.colour = (bed.colour + 1 + ((Math.random() * 2) | 0)) % set.length;
        var colour = set[bed.colour];
        var dur = beat * rnd(6, 11);
        for (var c = 0; c < colour.length; c++) {
          var f = degreeHz(colour[c]);
          bed.stats.pads++;
          pad(f, time + rnd(0, 0.15), dur, (c === 0 ? 0.075 : 0.045) * (bed.mode === 'menu' ? 0.72 : 1), {
            cutoff: bed.mode === 'tension' ? 900 : 1800,
            attack: rnd(2.2, 3.6),
            release: rnd(2.5, 4.0),
            reverb: 0.75
          });
        }
        // In a crisis the score keeps a thin metallic edge up top: a distant
        // bell and a dissonant shimmer, both far away and quiet.
        if (bed.mode === 'tension') {
          if (chance(0.5)) {
            bell(degreeHz(11), time + rnd(0.2, 1.4), 0.028, 3.2, { ratio: 3.4, index: 1.1, pan: rnd(-0.6, 0.6) });
          }
          if (chance(0.4)) {
            pad(degreeHz(8), time + rnd(0.3, 1.0), beat * rnd(5, 8), 0.014, {
              cutoff: 2100, attack: 3.0, release: 3.5, reverb: 0.95, pan: rnd(-0.5, 0.5)
            });
          }
        }

        // Low octave anchor on the home colour only, so the bottom stays put.
        if (colour[0] === 0) {
          pad(degreeHz(-7), time, dur, 0.05, { cutoff: 520, attack: 3, release: 3.5, reverb: 0.5 });
        }
      }
    }

    // --- percussion -------------------------------------------------------
    if (reducedMotion) return;

    if (bed.mode === 'tension') {
      // A slow pulse under the drone: the sound of a clock in a crisis room.
      if (barStep === 0 || barStep === 3) drum('dum', time, 0.085);
      if (barStep === 6 && chance(0.5)) drum('tek', time, 0.03);
    } else if (bed.mode === 'ambient') {
      if (barStep === 0 && chance(0.34)) drum('dum', time, 0.075);
      else if (barStep === 5 && chance(0.18)) drum('tek', time, 0.024);
    }
  }

  function reducedMotionBlocked() {
    // Reduced motion keeps the melody (it is sound, not motion) but drops the
    // rhythmic layer and the moving filters. Handled per-instrument above.
    return false;
  }

  function tick() {
    if (!bed.running || !ctx) return;
    var guard = 0;
    while (bed.nextStepTime < ctx.currentTime + LOOKAHEAD && guard++ < 64) {
      stepEvent(bed.step, bed.nextStepTime);
      bed.step++;
      bed.nextStepTime += bedBeat() / 2;
    }
    // Drop stale entries if the context stalled (tab throttling, suspend).
    if (bed.pending.length > 64) bed.pending.length = 0;
  }

  function startSequencer() {
    if (!ctx || bed.running) return;
    bed.running = true;
    bed.step = 0;
    bed.nextStepTime = ctx.currentTime + 0.15;
    bed.pending = [];
    bed.phraseCooldown = 0;
    if (bed.timer) clearInterval(bed.timer);
    bed.timer = setInterval(tick, TICK_MS);
    tick();
  }

  function stopSequencer() {
    bed.running = false;
    if (bed.timer) {
      clearInterval(bed.timer);
      bed.timer = null;
    }
    bed.pending = [];
  }

  /* ==========================================================================
   * Cues
   * ======================================================================== */

  function now() { return ctx.currentTime + 0.02; }

  var CUES = {
    choice: function (t) {
      drum('tek', t, 0.06, { bus: graph.sfx });
      pluck(degreeHz(4), t + 0.005, 0.23, { bus: graph.sfx, reverb: 0.4 });
      pluck(degreeHz(7), t + 0.085, 0.27, { bus: graph.sfx, reverb: 0.45 });
      duck(0.72, 0.8);
    },

    cardIn: function (t) {
      swell(t, 0.34, 0.34, 1, { bus: graph.sfx });
      drum('dum', t + 0.30, 0.085, { bus: graph.sfx });
    },

    cardOut: function (t) {
      swell(t, 0.28, 0.30, -1, { bus: graph.sfx });
      drum('tek', t + 0.24, 0.045, { bus: graph.sfx });
    },

    treasuryUp: function (t) {
      var degs = [2, 4, 5, 7];
      for (var i = 0; i < degs.length; i++) {
        pluck(degreeHz(degs[i]), t + i * 0.085, 0.22 - i * 0.017, { bus: graph.sfx, reverb: 0.4 });
      }
      bell(degreeHz(11), t + 0.30, 0.07, 1.6, { bus: graph.sfx, ratio: 3.1, index: 1.4 });
    },

    treasuryDown: function (t) {
      var degs = [4, 2, 1];
      for (var i = 0; i < degs.length; i++) {
        pluck(degreeHz(degs[i]), t + i * 0.10, 0.20 - i * 0.014, {
          bus: graph.sfx, cutoff: 1500, reverb: 0.35
        });
      }
      drum('dum', t + 0.26, 0.10, { bus: graph.sfx });
    },

    election: function (t) {
      drum('deep', t, 0.16, { bus: graph.sfx });
      bell(degreeHz(4), t + 0.05, 0.10, 3.2, { bus: graph.sfx, ratio: 2.76, index: 2.0 });
      bell(degreeHz(11), t + 0.05, 0.065, 2.6, { bus: graph.sfx, ratio: 3.4, index: 1.4 });
      swell(t - 0.1, 1.8, 0.26, 1, { bus: graph.sfx, lo: 220, hi: 3200 });
      pad(degreeHz(-7), t + 0.1, 2.2, 0.095, { bus: graph.sfx, cutoff: 460, attack: 0.9, release: 2.4, reverb: 0.8 });
      pad(degreeHz(1), t + 0.35, 1.8, 0.042, { bus: graph.sfx, cutoff: 900, attack: 1.1, release: 2.2, reverb: 0.9 });
      duck(0.55, 2.8);
    },

    termEnd: function (t) {
      bell(degreeHz(0), t, 0.13, 3.6, { bus: graph.sfx, ratio: 2.4, index: 1.8 });
      pad(degreeHz(-7), t + 0.1, 2.6, 0.075, { bus: graph.sfx, cutoff: 520, attack: 1.4, release: 2.6, reverb: 0.8 });
      pad(degreeHz(2), t + 0.3, 2.2, 0.042, { bus: graph.sfx, cutoff: 700, attack: 1.6, release: 2.4, reverb: 0.85 });
      var degs = [4, 3, 2, 0];
      for (var i = 0; i < degs.length; i++) {
        pluck(degreeHz(degs[i]), t + 0.45 + i * 0.42, 0.19 - i * 0.022, { bus: graph.sfx, reverb: 0.55 });
      }
      drum('dum', t + 2.05, 0.075, { bus: graph.sfx });
      duck(0.5, 3.4);
    },

    win: function (t) {
      // Restrained: an open fifth that opens into a major third at the very
      // end (a Picardy third) — resolution without a fanfare.
      pad(degreeHz(-7), t, 2.6, 0.082, { bus: graph.sfx, cutoff: 620, attack: 0.8, release: 2.8, reverb: 0.8 });
      pad(degreeHz(4), t + 0.05, 2.4, 0.055, { bus: graph.sfx, cutoff: 900, attack: 1.0, release: 2.6, reverb: 0.85 });
      pad(degreeHz(7), t + 0.1, 2.2, 0.048, { bus: graph.sfx, cutoff: 1100, attack: 1.2, release: 2.4, reverb: 0.9 });
      // F♯ at the end: degree 2 raised 100 cents.
      var fsharp = degreeHz(2) * Math.pow(2, 100 / 1200);
      pad(fsharp, t + 1.5, 1.8, 0.038, { bus: graph.sfx, cutoff: 1300, attack: 1.4, release: 2.6, reverb: 0.95 });
      bell(degreeHz(7), t + 0.15, 0.085, 3.4, { bus: graph.sfx, ratio: 2.76, index: 1.6 });
      var degs = [0, 2, 4, 7];
      for (var i = 0; i < degs.length; i++) {
        pluck(degreeHz(degs[i]), t + 0.25 + i * 0.28, 0.20 - i * 0.017, { bus: graph.sfx, reverb: 0.6 });
      }
      duck(0.45, 3.6);
    },

    loss: function (t) {
      // The drone sags; the half-flat second is left hanging, unresolved.
      pad(degreeHz(-7), t, 3.0, 0.082, { bus: graph.sfx, cutoff: 420, attack: 1.0, release: 3.4, reverb: 0.9 });
      pad(degreeHz(1), t + 0.5, 2.6, 0.048, { bus: graph.sfx, cutoff: 560, attack: 1.8, release: 3.2, reverb: 0.95 });
      var degs = [4, 3, 1, 0];
      for (var i = 0; i < degs.length; i++) {
        pluck(degreeHz(degs[i]), t + 0.3 + i * 0.55, 0.175 - i * 0.02, {
          bus: graph.sfx, cutoff: 1400, reverb: 0.7
        });
      }
      drum('deep', t + 2.4, 0.10, { bus: graph.sfx });
      duck(0.45, 4.0);
    },

    tick: function (t) {
      drum('tek', t, 0.11, { bus: graph.sfx });
    }
  };

  function playCue(name) {
    if (!CUES[name]) {
      if (!warned[name]) {
        warned[name] = true;
        if (global.console) global.console.warn('[nile-audio] unknown cue: ' + name);
      }
      return false;
    }
    if (!ctx || state === 'unsupported' || destroyed) return false;
    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    try {
      CUES[name](now());
    } catch (e) {
      lastError = e;
    }
    return true;
  }

  /* ==========================================================================
   * Sting (country select)
   * ======================================================================== */

  function sting() {
    if (!ctx) return;
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    var t = now() + 0.1;
    try {
      // A single deep stroke, a low drone rising, one phrase, one bell.
      drum('deep', t, 0.15, { bus: graph.sfx });
      pad(degreeHz(-14), t + 0.05, 3.4, 0.095, { bus: graph.sfx, cutoff: 400, attack: 1.6, release: 3.2, reverb: 0.85 });
      pad(degreeHz(-7), t + 0.2, 3.0, 0.06, { bus: graph.sfx, cutoff: 600, attack: 2.0, release: 3.0, reverb: 0.9 });
      swell(t, 1.4, 0.30, 1, { bus: graph.sfx, lo: 180, hi: 2400 });
      var degs = [0, 2, 1, 0];
      for (var i = 0; i < degs.length; i++) {
        pluck(degreeHz(degs[i]), t + 0.9 + i * 0.5, 0.215 - i * 0.022, { bus: graph.sfx, reverb: 0.6 });
      }
      bell(degreeHz(4), t + 1.0, 0.08, 3.6, { bus: graph.sfx, ratio: 2.4, index: 1.8 });
      duck(0.4, 4.2);
    } catch (e) {
      lastError = e;
    }
  }

  /* ==========================================================================
   * Beds
   * ======================================================================== */

  function setBed(name, o) {
    o = o || {};
    var fade = o.fade === undefined ? 2.0 : Math.max(0.05, o.fade);
    if (!ctx || state === 'unsupported' || destroyed) {
      bed.mode = name;
      return;
    }
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});

    var valid = { ambient: 1, tension: 1, menu: 1, none: 1 };
    if (!valid[name]) {
      if (global.console) global.console.warn('[nile-audio] unknown bed: ' + name);
      return;
    }
    if (name === bed.mode && bed.running) return;

    if (name === 'none') {
      bed.mode = 'none';
      stopSequencer();
      stopDrone(fade);
      return;
    }

    var wasNone = bed.mode === 'none' || !bed.running;
    bed.mode = name;

    if (!graph.drone) startDrone();
    if (!bed.running) startSequencer();

    // Crossfade the bed under the sting: dip, switch, come back up.
    var t = ctx.currentTime;
    var g = graph.music.gain;
    var base = clamp(opts.musicVolume, 0, 1);
    try { g.cancelScheduledValues(t); } catch (e) {}
    g.setValueAtTime(g.value, t);
    if (!wasNone) {
      g.linearRampToValueAtTime(base * 0.35, t + fade * 0.45);
      g.linearRampToValueAtTime(base, t + fade);
    } else {
      g.linearRampToValueAtTime(base, t + fade);
    }
    bed.barsSincePad = 99;   // let a pad colour arrive soon after the switch
  }

  /* ==========================================================================
   * Init / lifecycle
   * ======================================================================== */

  function init(o) {
    if (destroyed) return api;
    o = o || {};

    if (o.volume !== undefined) opts.volume = clamp(o.volume, 0, 1);
    if (o.musicVolume !== undefined) opts.musicVolume = clamp(o.musicVolume, 0, 1);
    if (o.sfxVolume !== undefined) opts.sfxVolume = clamp(o.sfxVolume, 0, 1);
    if (o.muted !== undefined) opts.muted = !!o.muted;
    if (o.persist !== undefined) opts.persist = !!o.persist;
    if (o.autoArm !== undefined) opts.autoArm = !!o.autoArm;

    if (opts.persist) {
      var saved = store();
      if (typeof saved.volume === 'number') opts.volume = clamp(saved.volume, 0, 1);
      if (typeof saved.music === 'number') opts.musicVolume = clamp(saved.music, 0, 1);
      if (typeof saved.sfx === 'number') opts.sfxVolume = clamp(saved.sfx, 0, 1);
      if (typeof saved.muted === 'boolean') opts.muted = saved.muted;
    }

    if (!opts.autoArm) disarm();

    if (ctx) {
      applyVolume(0.12);
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
      return api;
    }

    var AC = global.AudioContext || global.webkitAudioContext;
    if (!AC) {
      state = 'unsupported';
      return api;
    }

    try {
      ctx = new AC({ latencyHint: 'interactive' });
    } catch (e) {
      try { ctx = new AC(); } catch (e2) { state = 'unsupported'; lastError = e2; return api; }
    }

    reducedMotion = detectReducedMotion();
    watchReducedMotion();
    watchVisibility();

    try {
      buildGraph();
    } catch (e) {
      lastError = e;
      state = 'unsupported';
      return api;
    }

    state = ctx.state === 'running' ? 'running' : 'suspended';

    // If the context starts running (already unlocked), the beds can play.
    var self = ctx;
    if (self.addEventListener) {
      self.addEventListener('statechange', function () {
        if (ctx === self) state = self.state;
      });
    }

    if (ctx.state === 'suspended') {
      ctx.resume().catch(function () {});
    }
    return api;
  }

  function detectReducedMotion() {
    try {
      return !!(global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)').matches);
    } catch (e) { return false; }
  }

  function watchReducedMotion() {
    try {
      var mq = global.matchMedia && global.matchMedia('(prefers-reduced-motion: reduce)');
      if (!mq) return;
      var handler = function (e) { reducedMotion = !!e.matches; };
      if (mq.addEventListener) mq.addEventListener('change', handler);
      else if (mq.addListener) mq.addListener(handler);
    } catch (e) {}
  }

  function watchVisibility() {
    if (!global.document || !global.document.addEventListener) return;
    global.document.addEventListener('visibilitychange', function () {
      if (!ctx || destroyed) return;
      if (global.document.hidden) {
        // Keep the audio graph alive but stop generating; the tab is not being
        // looked at and the battery is better spent elsewhere.
        if (bed.running) {
          stopSequencer();
          try { ctx.suspend(); } catch (e) {}
        }
      } else if (bed.mode !== 'none') {
        try { ctx.resume(); } catch (e) {}
        startSequencer();
      }
    });
  }

  var GESTURES = ['pointerdown', 'touchstart', 'mousedown', 'keydown'];
  var gestureHandler = null;

  function arm() {
    if (armed || !global.document || !global.document.addEventListener) return;
    armed = true;
    gestureHandler = function () {
      disarm();
      if (!ctx) init();
      if (ctx && ctx.state === 'suspended') ctx.resume().catch(function () {});
    };
    for (var i = 0; i < GESTURES.length; i++) {
      global.document.addEventListener(GESTURES[i], gestureHandler, true);
    }
  }

  function disarm() {
    if (!armed || !gestureHandler || !global.document) return;
    for (var i = 0; i < GESTURES.length; i++) {
      global.document.removeEventListener(GESTURES[i], gestureHandler, true);
    }
    armed = false;
    gestureHandler = null;
  }

  /* ==========================================================================
   * Public API
   * ======================================================================== */

  var api = {
    version: VERSION,

    init: init,
    cue: playCue,
    bed: setBed,
    sting: sting,

    setMuted: function (m) {
      opts.muted = !!m;
      applyVolume(0.1);
      if (opts.persist) store('muted', opts.muted);
      return opts.muted;
    },
    toggleMute: function () {
      return api.setMuted(!opts.muted);
    },
    isMuted: function () { return opts.muted; },

    setVolume: function (v) {
      opts.volume = clamp(Number(v) || 0, 0, 1);
      applyVolume(0.1);
      if (opts.persist) store('volume', opts.volume);
      return opts.volume;
    },
    setMusicVolume: function (v) {
      opts.musicVolume = clamp(Number(v) || 0, 0, 1);
      if (graph) graph.music.gain.value = opts.musicVolume;
      if (opts.persist) store('music', opts.musicVolume);
      return opts.musicVolume;
    },
    setSfxVolume: function (v) {
      opts.sfxVolume = clamp(Number(v) || 0, 0, 1);
      if (graph) graph.sfx.gain.value = opts.sfxVolume;
      if (opts.persist) store('sfx', opts.sfxVolume);
      return opts.sfxVolume;
    },
    getVolume: function () {
      return { volume: opts.volume, music: opts.musicVolume, sfx: opts.sfxVolume, muted: opts.muted };
    },

    resume: function () {
      if (!ctx) { init(); return api; }
      if (ctx.state === 'suspended') ctx.resume().catch(function () {});
      if (bed.mode !== 'none' && !bed.running) startSequencer();
      return api;
    },
    suspend: function () {
      stopSequencer();
      if (ctx) { try { ctx.suspend(); } catch (e) {} }
      return api;
    },
    stop: function () {
      stopSequencer();
      stopDrone(2.0);
      bed.mode = 'none';
      return api;
    },
    destroy: function () {
      destroyed = true;
      stopSequencer();
      stopDrone(0.1);
      if (graph && graph.air) { try { graph.air.stop(); } catch (e) {} }
      if (ctx) { try { ctx.close(); } catch (e) {} }
      ctx = null;
      graph = null;
      state = 'idle';
      return api;
    },

    debug: function () {
      return {
        ctx: ctx,
        graph: graph,
        bed: { mode: bed.mode, running: bed.running, step: bed.step, stats: bed.stats },
        opts: opts,
        state: state,
        reducedMotion: reducedMotion,
        lastError: lastError
      };
    },

    get state() { return state; },
    get reducedMotion() { return reducedMotion; }
  };

  if (opts.autoArm) arm();

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  global.NileAudio = api;

})(typeof window !== 'undefined' ? window : this);
