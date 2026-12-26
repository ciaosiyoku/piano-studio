/* Sound out (synthesized piano, click) and notes in (MIDI keyboard, microphone). */
(function () {
  const T = window.Theory;
  let ctx = null, master = null, mic = null, midiAccess = null;
  const voices = new Map();
  const state = { sustain: false, sound: 'piano', volume: 0.8 };
  const SOUNDS = {
    piano: { name: 'Grand piano', cost: 0, partials: [1, .42, .22, .12, .07, .04, .025], decay: 2.6, attack: .004, bright: 9 },
    musicbox: { name: 'Music box', cost: 10, partials: [1, 0, .3, 0, 0, .22], decay: 1.5, attack: .001, bright: 16, up: 12 },
    electric: { name: 'Electric piano', cost: 25, partials: [1, .1, .05, .28, 0, .03], decay: 3, attack: .003, bright: 6 },
    organ: { name: 'Church organ', cost: 45, partials: [1, .7, .35, .5, .1, .25, 0, .2], decay: 0, attack: .05, bright: 12 },
    marimba: { name: 'Marimba', cost: 70, partials: [1, 0, 0, .32, 0, 0, 0, 0, .06], decay: .7, attack: .001, bright: 7 },
  };
  function ensure() {
    if (!ctx) {
      const AC = window.AudioContext || window.webkitAudioContext;
      if (!AC) return null;
      ctx = new AC();
      const comp = ctx.createDynamicsCompressor();
      comp.threshold.value = -16; comp.ratio.value = 5;
      master = ctx.createGain(); master.gain.value = state.volume;
      master.connect(comp); comp.connect(ctx.destination);
    }
    if (ctx.state !== 'running') ctx.resume().catch(() => {});
    return ctx;
  }
  /* iPhone and iPad start sound only from a finished tap, and mute it with the side switch unless told this is playback. */
  if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ } }
  ['touchend', 'pointerup', 'click', 'keydown'].forEach((ev) => document.addEventListener(ev, () => { if (!ctx || ctx.state !== 'running') ensure(); }, { passive: true, capture: true }));
  document.addEventListener('visibilitychange', () => { if (!document.hidden && ctx && ctx.state !== 'running') ctx.resume().catch(() => {}); });
  const waves = {};
  function wave(name) {
    if (!waves[name]) {
      const p = SOUNDS[name].partials, re = new Float32Array(p.length + 1), im = new Float32Array(p.length + 1);
      p.forEach((v, i) => { im[i + 1] = v; });
      waves[name] = ctx.createPeriodicWave(re, im);
    }
    return waves[name];
  }
  /* Start a note. Returns a function that releases it. */
  function start(midi, vel = .8, when = 0) {
    if (!ensure()) return () => {};
    const s = SOUNDS[state.sound] || SOUNDS.piano, t = Math.max(ctx.currentTime, when), f = T.freq(midi + (s.up || 0));
    const g = ctx.createGain(), lp = ctx.createBiquadFilter(), peak = .34 * vel * (midi < 52 ? 1.15 : 1);
    lp.type = 'lowpass'; lp.frequency.setValueAtTime(Math.min(16000, f * s.bright * (.5 + vel * .6) + 600), t);
    if (s.decay) lp.frequency.exponentialRampToValueAtTime(Math.min(16000, f * 2.2 + 400), t + s.decay);
    g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + s.attack);
    const d = s.decay * Math.pow(2, (60 - midi) / 30);
    if (s.decay) { g.gain.exponentialRampToValueAtTime(peak * .35, t + s.attack + d * .22); g.gain.exponentialRampToValueAtTime(.0006, t + s.attack + d * 1.6); }
    const osc = [-2.2, 2.2].map((c) => { const o = ctx.createOscillator(); o.setPeriodicWave(wave(state.sound)); o.frequency.value = f; o.detune.value = c; o.connect(lp); o.start(t); return o; });
    const out = ctx.createGain(); lp.connect(g); g.connect(out); out.connect(master);
    let done = false;
    const stopAll = (at) => osc.forEach((o) => { try { o.stop(at); } catch (e) { /* already stopped */ } });
    if (s.decay) stopAll(t + d * 1.7 + .1);
    return (at) => {
      if (done) return; done = true;
      const r = Math.max(at || ctx.currentTime, t + .03);
      out.gain.setValueAtTime(1, r); out.gain.setTargetAtTime(.0001, r, .07); stopAll(r + .5);
    };
  }
  function noteOn(midi, vel) {
    const old = voices.get(midi); if (old) old();
    voices.set(midi, start(midi, vel));
  }
  const pending = new Set();
  function noteOff(midi) {
    if (state.sustain) { pending.add(midi); return; }
    const v = voices.get(midi); if (v) { v(); voices.delete(midi); }
  }
  function setSustain(on) {
    state.sustain = on;
    if (!on) { pending.forEach((m) => { const v = voices.get(m); if (v) { v(); voices.delete(m); } }); pending.clear(); }
  }
  function playNote(midi, sec, vel = .75, when = 0) {
    const stop = start(midi, vel, when); if (!ctx) return;
    stop(Math.max(ctx.currentTime, when) + sec);
  }
  function click(strong, when = 0) {
    if (!ensure()) return;
    const t = Math.max(ctx.currentTime, when), o = ctx.createOscillator(), g = ctx.createGain();
    o.type = 'triangle'; o.frequency.value = strong ? 1500 : 1000;
    g.gain.setValueAtTime(strong ? .5 : .28, t); g.gain.exponentialRampToValueAtTime(.001, t + .06);
    o.connect(g); g.connect(master); o.start(t); o.stop(t + .08);
  }
  const now = () => (ensure() ? ctx.currentTime : performance.now() / 1000);
  function chime(kind) {
    const seq = kind === 'good' ? [76, 84] : kind === 'win' ? [72, 76, 79, 84] : [55];
    const t = now(); seq.forEach((m, i) => playNote(m, kind === 'win' ? .5 : .18, kind === 'no' ? .3 : .42, t + i * .09));
  }

  /* ---- shared input bus: on-screen keys, computer keys, MIDI and microphone all land here ---- */
  const listeners = new Set();
  function emit(type, midi, vel, source) { [...listeners].forEach((fn) => fn({ type, midi, vel, source })); }
  function onInput(fn) { listeners.add(fn); return () => listeners.delete(fn); }

  async function enableMidi() {
    if (!navigator.requestMIDIAccess) return { ok: false, msg: 'This browser can\'t connect to MIDI keyboards. Chrome and Edge can.' };
    try { midiAccess = midiAccess || await navigator.requestMIDIAccess(); } catch (e) { return { ok: false, msg: 'MIDI access was blocked. Allow it in your browser\'s site settings, then try again.' }; }
    const hook = () => midiAccess.inputs.forEach((i) => { i.onmidimessage = handleMidi; });
    hook(); midiAccess.onstatechange = hook;
    const n = [...midiAccess.inputs.values()].map((i) => i.name);
    return n.length ? { ok: true, msg: 'Connected: ' + n.join(', ') } : { ok: false, msg: 'No keyboard found. Plug it in with a USB cable, switch it on, and try again.' };
  }
  function handleMidi(e) {
    const [st, n, v] = e.data, cmd = st & 0xf0;
    if (cmd === 0x90 && v > 0) { noteOn(n, .3 + v / 127 * .7); emit('on', n, v / 127, 'midi'); }
    else if (cmd === 0x80 || (cmd === 0x90 && v === 0)) { noteOff(n); emit('off', n, 0, 'midi'); }
    else if (cmd === 0xb0 && n === 64) setSustain(v >= 64);
  }

  /* Pitch detection by normalized autocorrelation. Works for one note at a time. */
  function detect(buf, rate) {
    const n = buf.length, half = n >> 1; let rms = 0;
    for (let i = 0; i < n; i++) rms += buf[i] * buf[i];
    rms = Math.sqrt(rms / n);
    if (rms < .008) return { rms, midi: null };
    const minLag = Math.floor(rate / 1100), maxLag = Math.min(half, Math.floor(rate / 60));
    const nsdf = new Float32Array(maxLag + 2); let best = 0;
    for (let lag = minLag; lag <= maxLag; lag++) {
      let ac = 0, m = 0;
      for (let i = 0; i < half; i++) { const a = buf[i], b = buf[i + lag]; ac += a * b; m += a * a + b * b; }
      nsdf[lag] = m ? 2 * ac / m : 0; if (nsdf[lag] > best) best = nsdf[lag];
    }
    if (best < .8) return { rms, midi: null };
    for (let lag = minLag + 1; lag < maxLag; lag++) {
      if (nsdf[lag] > best * .92 && nsdf[lag] >= nsdf[lag - 1] && nsdf[lag] >= nsdf[lag + 1]) {
        const a = nsdf[lag - 1], b = nsdf[lag], c = nsdf[lag + 1], den = a - 2 * b + c;
        const x = lag + (den ? .5 * (a - c) / den : 0), f = rate / x, m = 69 + 12 * Math.log2(f / 440);
        return Math.abs(m - Math.round(m)) < .45 ? { rms, midi: Math.round(m), f } : { rms, midi: null };
      }
    }
    return { rms, midi: null };
  }
  async function enableMic() {
    if (mic) return { ok: true, msg: 'Listening to your piano.' };
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) return { ok: false, msg: 'This browser can\'t use the microphone here. Try Chrome, Edge or Safari.' };
    if (!ensure()) return { ok: false, msg: 'Sound isn\'t available in this browser.' };
    let stream; if (navigator.audioSession) { try { navigator.audioSession.type = 'play-and-record'; } catch (e) { /* older Safari */ } }
    try { stream = await navigator.mediaDevices.getUserMedia({ audio: { echoCancellation: false, noiseSuppression: false, autoGainControl: false } }); }
    catch (e) { return { ok: false, msg: 'The microphone was blocked. Allow it in your browser\'s site settings, then try again.' }; }
    const src = ctx.createMediaStreamSource(stream), an = ctx.createAnalyser(); an.fftSize = 4096; src.connect(an);
    const buf = new Float32Array(an.fftSize); let last = null, same = 0, held = null, prev = 0, quiet = 0;
    const timer = setInterval(() => {
      an.getFloatTimeDomainData(buf);
      const r = detect(buf, ctx.sampleRate);
      const attack = r.rms > prev * 1.6 && r.rms > .015; prev = r.rms;
      if (attack) held = null;
      if (r.midi === null) { same = 0; last = null; if (++quiet > 4 && held !== null) { emit('off', held, 0, 'mic'); held = null; } return; }
      quiet = 0; same = r.midi === last ? same + 1 : 1; last = r.midi;
      if (same >= 2 && r.midi !== held) { if (held !== null) emit('off', held, 0, 'mic'); held = r.midi; emit('on', r.midi, .7, 'mic'); }
    }, 40);
    mic = { stream, timer, src };
    return { ok: true, msg: 'Listening to your piano. Play one note at a time.' };
  }
  function disableMic() { if (!mic) return; clearInterval(mic.timer); mic.src.disconnect(); mic.stream.getTracks().forEach((t) => t.stop()); mic = null; if (navigator.audioSession) { try { navigator.audioSession.type = 'playback'; } catch (e) { /* older Safari */ } } }

  window.Sound = { SOUNDS, state, ensure, start, noteOn, noteOff, playNote, setSustain, click, chime, now, emit, onInput, enableMidi, enableMic, disableMic, detect,
    micOn: () => !!mic, setSound: (s) => { if (SOUNDS[s]) state.sound = s; }, setVolume: (v) => { state.volume = v; if (master) master.gain.value = v; } };
})();
