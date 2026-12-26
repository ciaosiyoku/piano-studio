/* Song player with three ways to practice: listen, step by step, and in time. */
(function () {
  const T = window.Theory, S = window.Sound, N = window.Notation;
  const pc = (a, b) => ((a - b) % 12 + 12) % 12 === 0;
  /* Real pianos and MIDI keyboards may be played in any octave. The screen must match exactly. */
  const match = (n, target, source) => n === target || ((source === 'mic' || source === 'midi') && pc(n, target));

  function range(song, part) {
    const all = [...(part === 'L' ? [] : song.R), ...(part === 'R' ? [] : song.L)].flatMap((e) => e.notes.map(T.midi)); let lo = Math.min(...all), hi = Math.max(...all);
    while (T.isBlack(lo)) lo--; if (hi - lo < 11) hi = lo + 12; while (T.isBlack(hi)) hi++;
    return [T.nameOf(lo), T.nameOf(hi)];
  }

  function mount(el, base, opt = {}) {
    const kid = opt.kid, prefs = opt.settings || {}, own = base.R.length && base.L.length, part = opt.hands === 'L' || !base.R.length ? 'L' : 'R';
    /* Duets: the learner plays one part, and the app or a second person plays the other. */
    const pair = own ? base : base.D.length ? { ...base, L: base.D } : null, duets = !!pair && (kid || !own);
    let song = base, both = own;
    const st = { mode: opt.mode || 'learn', duet: kid && pair ? 'app' : 'solo', hands: opt.hands || (both ? 'B' : song.R.length ? 'R' : 'L'), bpm: opt.bpm || Math.round(song.bpm * (kid ? .65 : .75)),
      view: opt.view || (song.view === 'staff' && !kid ? 'staff' : 'blocks'), loop: opt.loop || null, running: false };
    let timer = null, unsub = null, stops = [], piano = null, dead = false;
    const small = () => el.clientWidth < 620;

    el.innerHTML = `<div class="player">
      <div class="player-bar">
        <div class="seg" role="group" aria-label="How to practice">
          <button data-mode="listen">Listen</button><button data-mode="learn">Step by step</button><button data-mode="play">In time</button></div>
        ${duets ? `<div class="seg" role="group" aria-label="Who plays"><button data-duet="solo">${kid ? 'Just me' : 'Alone'}</button><button data-duet="app">With the app</button><button data-duet="two">${kid ? 'With a grown-up' : 'Two players'}</button></div>` : ''}
        ${own && !kid ? `<div class="seg" role="group" aria-label="Which hands"><button data-hands="R">Right</button><button data-hands="L">Left</button><button data-hands="B">Both</button></div>` : ''}
        <label class="tempo">Speed <input type="range" min="${Math.round(song.bpm * .4)}" max="${Math.round(song.bpm * 1.25)}" value="${st.bpm}" aria-label="Speed in beats per minute"><output>${st.bpm}</output></label>
        <div class="seg" role="group" aria-label="Music view"><button data-view="blocks">Blocks</button><button data-view="staff">Sheet</button></div>
      </div>
      <div class="scorebox" tabindex="0" aria-label="Music. Select a measure to repeat it."></div>
      <div class="player-status"><p class="say" aria-live="polite"></p><button class="btn small ghost loopoff" hidden>Play the whole piece</button><button class="btn go"></button></div>
      <div class="dock"></div></div>`;
    const $ = (q) => el.querySelector(q), box = $('.scorebox'), say = $('.say'), go = $('.go');
    /* Show only the learner's part unless two people are playing. */
    const alone = () => duets && st.duet !== 'two';
    function cast() {
      if (duets) { song = st.duet === 'solo' ? base : pair; both = song.R.length && song.L.length; st.hands = st.duet === 'two' ? 'B' : part; }
      if (piano) piano.destroy(); const [lo, hi] = range(song, alone() ? part : null);
      piano = new window.Piano($('.dock'), { from: lo, to: hi, labels: prefs.labels !== false, colors: prefs.colors });
    }
    cast();
    const fullPart = () => st.hands === 'B' || !both || duets;

    const groups = () => {
      const pick = (h) => st.hands === 'B' || st.hands === h, ev = [];
      if (pick('R')) song.R.forEach((e, i) => { if (!e.rest) ev.push({ ...e, id: 'R' + i }); });
      if (pick('L')) song.L.forEach((e, i) => { if (!e.rest) ev.push({ ...e, id: 'L' + i }); });
      const inLoop = (e) => !st.loop || (e.bar >= st.loop[0] && e.bar <= st.loop[1]);
      const map = new Map(); ev.filter(inLoop).forEach((e) => { const k = e.t.toFixed(3); (map.get(k) || map.set(k, []).get(k)).push(e); });
      return [...map.values()].sort((a, b) => a[0].t - b[0].t);
    };
    const others = () => {
      if (!both || st.hands === 'B' || (duets && st.duet === 'solo')) return [];
      const p = st.hands === 'R' ? song.L : song.R, k = st.hands === 'R' ? 'L' : 'R';
      return p.map((e, i) => ({ ...e, id: k + i })).filter((e) => !e.rest && (!st.loop || (e.bar >= st.loop[0] && e.bar <= st.loop[1])));
    };
    const evEl = (id) => box.querySelector(`[data-ev="${id}"]`);
    const setEv = (id, cls) => { const e = evEl(id); if (e) { e.classList.remove('now', 'hit', 'miss'); if (cls) e.classList.add(cls); } };
    function follow(id) {
      const e = evEl(id); if (!e) return; const r = e.getBoundingClientRect(), b = box.getBoundingClientRect();
      if (r.top < b.top + 10 || r.bottom > b.bottom - 10) box.scrollBy({ top: r.top - b.top - 40, behavior: 'smooth' });
    }
    const hintFor = (g) => piano.hint(g.flatMap((e) => e.notes.map((n) => ({ n: T.midi(n), finger: st.duet === 'two' && e.hand !== part ? '●' : e.notes.length === 1 ? e.finger : 0, hand: e.hand }))));

    function draw() {
      const per = small() ? 2 : 4;
      const seen = !alone() ? song : part === 'R' ? { ...song, L: [] } : { ...song, R: [] };
      box.innerHTML = st.view === 'staff' ? N.score(seen, { per }) : N.blocks(seen, { per });
      box.querySelectorAll('.barbox').forEach((b) => {
        const n = Number(b.dataset.bar); b.classList.toggle('looped', !!st.loop && n >= st.loop[0] && n <= st.loop[1]);
      });
      el.querySelectorAll('[data-mode]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.mode === st.mode));
      el.querySelectorAll('[data-duet]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.duet === st.duet));
      el.querySelectorAll('[data-hands]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.hands === st.hands));
      el.querySelectorAll('[data-view]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.view === st.view));
      $('.tempo').classList.toggle('dim', st.mode === 'learn'); $('.loopoff').hidden = !st.loop;
      go.textContent = st.running ? 'Stop' : st.mode === 'listen' ? 'Play it to me' : st.mode === 'learn' ? 'Start' : 'Count me in';
      go.classList.toggle('stop', st.running);
      if (!st.running && !say.dataset.keep) say.textContent = st.duet === 'two' && st.mode !== 'listen' ? (kid ? 'Your grown-up plays the keys with a dot. You play the others.' : 'Player two takes the keys with a dot, down low.') : st.mode === 'listen' ? 'Listen all the way through before you play.' : st.mode === 'learn' ? 'The piano waits for you. Play each lit key.' : 'You get one measure of clicks, then play along.';
      delete say.dataset.keep;
    }
    const tell = (t) => { say.textContent = t; };
    function stop(silent) {
      st.running = false; if (timer) cancelAnimationFrame(timer); timer = null; if (unsub) unsub(); unsub = null;
      stops.forEach((f) => f()); stops = []; if (piano) { piano.clear(); piano.clear('auto'); }
      if (!dead && !silent) draw();
    }
    function finish(res) {
      stop(true); say.dataset.keep = '1'; tell(res.msg); const keep = [...box.querySelectorAll('.hit,.miss')].map((e) => [e.dataset.ev, e.classList.contains('hit')]);
      draw(); keep.forEach(([id, h]) => setEv(id, h ? 'hit' : 'miss')); tell(res.msg);
      if (opt.onResult) opt.onResult({ ...res, part: !!st.loop });
    }
    const auto = (e, sec, when) => e.notes.forEach((n) => S.playNote(T.midi(n), sec, e.hand === 'L' ? .5 : .75, when));

    function runListen() {
      const spb = 60 / st.bpm, all = [...groups().flat(), ...others()].sort((a, b) => a.t - b.t); if (!all.length) return;
      const t0 = S.now() + .25, base = all[0].t, end = Math.max(...all.map((e) => e.t + e.d)); let i = 0; const live = [];
      const tick = () => {
        if (!st.running) return; const now = S.now();
        while (i < all.length && t0 + (all[i].t - base) * spb < now + .06) {
          const e = all[i++], when = t0 + (e.t - base) * spb; auto(e, e.d * spb * .94, when); live.push({ e, on: when, off: when + e.d * spb * .92, s: 0 });
        }
        live.forEach((l) => {
          if (l.s === 0 && now >= l.on) { l.s = 1; setEv(l.e.id, 'now'); follow(l.e.id); l.e.notes.forEach((n) => { const k = piano.keys.get(T.midi(n)); if (k) k.classList.add('auto'); piano.reveal(T.midi(n)); }); }
          if (l.s === 1 && now >= l.off) { l.s = 2; setEv(l.e.id); l.e.notes.forEach((n) => { const k = piano.keys.get(T.midi(n)); if (k) k.classList.remove('auto'); }); }
        });
        if (now > t0 + (end - base) * spb + .3) { if (st.loop) { stop(true); st.running = true; runListen(); draw(); return; } finish({ mode: 'listen', msg: 'That\'s how it goes. Your turn.' }); return; }
        timer = requestAnimationFrame(tick);
      };
      timer = requestAnimationFrame(tick);
    }

    /* Pass each measure's result to the review list. */
    function remember(ok, gs) { if (!window.Review || !opt.track) return; [...new Set(gs.map((x) => x[0].bar))].forEach((b) => window.Review.log('bar', base.id + ':' + b, ok(b))); }
    function runLearn() {
      const gs = groups(), oth = others(); if (!gs.length) return; let g = 0, wrong = 0, streak = 0, need, rounds = 0, slips = {};
      const spb = 60 / st.bpm;
      const show = () => { need = gs[g].flatMap((e) => e.notes.map((n) => ({ n: T.midi(n), id: e.id }))); gs[g].forEach((e) => { setEv(e.id, 'now'); }); follow(gs[g][0].id); hintFor(gs[g]); };
      if (gs.length) show(); tell('Play the lit key. Take all the time you need.');
      unsub = S.onInput((e) => {
        if (e.type !== 'on' || !st.running) return;
        const i = need.findIndex((x) => match(e.midi, x.n, e.source));
        if (i < 0) {
          if (e.source === 'mic') { if (need.length > 1 && need.some((x) => pc(e.midi, x.n))) return; }
          if (e.source !== 'mic') slips[gs[g][0].bar] = (slips[gs[g][0].bar] || 0) + 1; wrong++; streak = 0; piano.mark(e.midi, 'bad'); tell('That was ' + T.say(e.midi) + '. Look for ' + need.map((x) => T.say(x.n)).join(' and ') + '.'); return;
        }
        piano.mark(need[i].n, 'good'); const t = gs[g][0].t;
        if (e.source === 'mic') need = []; else need.splice(i, 1);
        if (need.length) return;
        gs[g].forEach((x) => setEv(x.id, 'hit')); streak++; const nextT = gs[g + 1] ? gs[g + 1][0].t : Infinity;
        oth.filter((x) => x.t >= t - .001 && x.t < nextT - .001).forEach((x) => auto(x, x.d * spb, S.now() + (x.t - t) * spb));
        g++;
        if (g >= gs.length) {
          remember((b) => (st.loop ? !slips[b] : (slips[b] || 0) < 2), gs); slips = {};
          if (st.loop && opt.times && ++rounds >= opt.times) { finish({ mode: 'learn', stars: 0, pct: 100, msg: 'That is much safer now.' }); return; }
          if (st.loop) { g = 0; tell('Again, a little smoother.'); setTimeout(() => { if (st.running && !dead) { gs.flat().forEach((x) => setEv(x.id)); show(); } }, 500); return; }
          const stars = !fullPart() ? 1 : wrong <= Math.max(2, gs.length * .06) ? 2 : 1;
          finish({ mode: 'learn', stars, pct: Math.round(100 * gs.length / (gs.length + wrong)), msg: wrong === 0 ? 'Every note right. Try it in time next.' : wrong <= 2 ? 'Nearly spotless. Try it in time next.' : 'You reached the end. Once more will make it easier.' }); return;
        }
        if (streak === 8) tell('Eight in a row. Keep going.'); else if (streak === 16) tell('Sixteen in a row!');
        show();
      });
    }

    function runPlay() {
      const gs = groups(), oth = others(), spb = 60 / st.bpm; if (!gs.length) return;
      const firstBar = st.loop ? st.loop[0] : 0, base = firstBar * song.beats, lastBar = st.loop ? st.loop[1] : song.bars - 1, endT = (lastBar + 1) * song.beats;
      const t0 = S.now() + .3 + song.beats * spb, exp = gs.flat().flatMap((e) => e.notes.map((n) => ({ n: T.midi(n), id: e.id, bar: e.bar, t: t0 + (e.t - base) * spb, ok: false, past: false })));
      let beat = -song.beats, oi = 0, extra = 0, hi2 = -1; const sorted = oth.sort((a, b) => a.t - b.t), win = Math.max(.24, Math.min(.42, spb * .45)) * (kid ? 1.35 : 1);
      if (opt.noHints) piano.clear(); 
      unsub = S.onInput((e) => {
        if (e.type !== 'on') return; const now = S.now() - (e.source === 'mic' ? .13 : 0);
        const c = exp.filter((x) => !x.ok && !x.past && match(e.midi, x.n, e.source) && Math.abs(x.t - now) <= win).sort((a, b) => Math.abs(a.t - now) - Math.abs(b.t - now))[0];
        if (c) {
          c.ok = true; piano.mark(c.n, 'good');
          if (e.source === 'mic') exp.filter((x) => x.id === c.id).forEach((x) => { x.ok = true; });
          if (exp.filter((x) => x.id === c.id).every((x) => x.ok)) setEv(c.id, 'hit');
        } else if (now > t0 - win) { if (e.source !== 'mic') extra++; piano.mark(e.midi, 'bad'); }
      });
      const tick = () => {
        if (!st.running) return; const now = S.now();
        while (t0 + beat * spb < now + .06 && beat < endT - base) {
          const m = ((beat % song.beats) + song.beats) % song.beats; S.click(m === 0, t0 + beat * spb);
          if (beat < 0) tell(String(beat + song.beats + 1)); else if (beat === 0) tell('Go'); beat++;
        }
        while (oi < sorted.length && t0 + (sorted[oi].t - base) * spb < now + .06) { const e = sorted[oi++]; auto(e, e.d * spb * .94, t0 + (e.t - base) * spb); }
        let cur = -1; gs.forEach((g, i) => { if (t0 + (g[0].t - base) * spb <= now + win * .9) cur = i; });
        if (cur === -1) cur = 0;
        if (cur !== hi2) { hi2 = cur; gs[cur].forEach((e) => { const x = evEl(e.id); if (x && !x.classList.contains('hit')) setEv(e.id, 'now'); }); follow(gs[cur][0].id); if (!opt.noHints) hintFor(gs[cur]); }
        exp.forEach((x) => { if (!x.ok && !x.past && now > x.t + win) { x.past = true; setEv(x.id, 'miss'); } });
        if (now > t0 + (endT - base) * spb + .15) {
          if (st.loop) { stop(true); st.running = true; draw(); runPlay(); return; }
          const hits = exp.filter((x) => x.ok).length, pct = Math.max(0, Math.round(100 * (hits - extra * .25) / exp.length)), full = fullPart();
          if (pct >= 40 && pct < 90) remember((b) => { const x = exp.filter((y) => y.bar === b); return x.filter((y) => y.ok).length >= x.length * .5; }, gs);
          let stars = pct >= 90 ? 3 : pct >= 70 ? 2 : pct >= 40 ? 1 : 0; if (!full) stars = Math.min(stars, 2);
          finish({ mode: 'play', stars, pct, bpm: st.bpm, msg: pct >= 90 ? `${pct}% in time. Beautiful.` : pct >= 70 ? `${pct}% in time. Solid playing.` : pct >= 40 ? `${pct}% in time. Slow it down a notch and try again.` : 'That speed is a stretch today. Try step by step, or slow it right down.' }); return;
        }
        timer = requestAnimationFrame(tick);
      };
      timer = requestAnimationFrame(tick);
    }
    function reveal() { const r = $('.dock').getBoundingClientRect(), nav = document.body.classList.contains('focus') || innerWidth > 860 ? 0 : 66; if (r.bottom > innerHeight - nav) scrollBy({ top: r.bottom - innerHeight + nav + 10, behavior: 'smooth' }); }
    function start() { S.ensure(); reveal(); stop(true); st.running = true; delete say.dataset.keep; draw(); ({ listen: runListen, learn: runLearn, play: runPlay })[st.mode](); }

    el.querySelector('.player').addEventListener('click', (e) => {
      const b = e.target.closest('button'), bar = e.target.closest('.scorebox') && e.target.closest('svg') ? barAt(e) : null;
      if (b && b.dataset.mode) { stop(true); st.mode = b.dataset.mode; draw(); }
      else if (b && b.dataset.duet) { stop(true); st.duet = b.dataset.duet; cast(); draw(); }
      else if (b && b.dataset.hands) { stop(true); st.hands = b.dataset.hands; draw(); }
      else if (b && b.dataset.view) { stop(true); st.view = b.dataset.view; draw(); }
      else if (b && b.classList.contains('loopoff')) { stop(true); st.loop = null; draw(); }
      else if (b === go) { if (st.running) { S.ensure(); stop(); } else start(); }
      else if (bar !== null) {
        stop(true); const L = st.loop;
        st.loop = L && L[0] === L[1] && bar !== L[0] ? [Math.min(L[0], bar), Math.max(L[0], bar)] : L && L[0] === bar && L[1] === bar ? null : [bar, bar];
        draw(); tell(st.loop ? `Repeating measure ${st.loop[0] + 1}${st.loop[1] > st.loop[0] ? ' to ' + (st.loop[1] + 1) : ''}. Select another measure to stretch the loop.` : 'Playing the whole piece.');
      }
    });
    function barAt(e) {
      for (const b of box.querySelectorAll('.barbox')) { const r = b.getBoundingClientRect(); if (e.clientX >= r.left && e.clientX <= r.right && e.clientY >= r.top && e.clientY <= r.bottom) return Number(b.dataset.bar); }
      return null;
    }
    const sl = $('.tempo input'); sl.addEventListener('input', () => { st.bpm = Number(sl.value); $('.tempo output').textContent = st.bpm; if (st.running && st.mode !== 'learn') stop(); });
    let lastSmall = small(); const onRs = () => { if (small() !== lastSmall && !st.running) { lastSmall = small(); draw(); } }; addEventListener('resize', onRs);
    draw();
    return { destroy() { stop(true); dead = true; removeEventListener('resize', onRs); piano.destroy(); }, start, stop, state: st, song: base };
  }
  window.Player = { mount, range, match };
})();
