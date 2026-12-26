/* Every interactive step type. Each function fills el and calls done({right, total}) when the learner has finished it.
   Each returns a cleanup function. */
(function () {
  const T = window.Theory, S = window.Sound, N = window.Notation, esc = N.esc;
  const shuffle = (a) => { a = a.slice(); for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const rnd = (a) => a[Math.floor(Math.random() * a.length)];
  const beads = (n) => `<div class="beads" aria-hidden="true">${'<i></i>'.repeat(n)}</div>`;
  const setBead = (el, i, ok) => { const b = el.querySelectorAll('.beads i')[i]; if (b) b.className = ok ? 'ok' : 'no'; };
  const pianoOpts = (c, o) => ({ labels: c.settings.labels !== false, colors: c.settings.colors, ...o });
  const A = {};
  const log = (kind, id, ok) => { if (window.Review) window.Review.log(kind, id, ok); };
  const ANIMAL = { bear: [0, 52], cat: [55, 65], bird: [69, 127] };

  A.card = (el, s, c) => {
    el.innerHTML = `<div class="card-step"><div class="card-text"><p>${esc(c.kid && s.k ? s.k : s.p)}</p></div><div class="card-vis">${N.visual(s.v, el.clientWidth < 620)}</div></div>`;
    c.done(null); return () => {};
  };

  A.quiz = (el, s, c) => {
    let i = 0, right = 0, tried = false;
    const show = () => {
      const q = s.q[i], opts = shuffle(q.a.map((t, k) => ({ t, ok: k === q.c }))); tried = false;
      el.innerHTML = `${beads(s.q.length)}<div class="quiz">${q.v ? `<div class="qv">${N.staff(q.v)}</div>` : ''}<h3>${esc(q.q)}</h3><div class="answers">${opts.map((o) => `<button class="answer">${esc(o.t)}</button>`).join('')}</div><div class="why" aria-live="polite"></div></div>`;
      s._r = s._r || []; s._r.slice(0, i).forEach((ok, k) => setBead(el, k, ok));
      if (c.kid) c.speak(q.q + ' ' + opts.map((o) => o.t).join(', or ') + '?');
      el.querySelectorAll('.answer').forEach((b, k) => b.addEventListener('click', () => {
        if (el.querySelector('.answer.right')) return;
        if (!opts[k].ok) { b.classList.add('wrong'); b.disabled = true; tried = true; S.chime('no'); el.querySelector('.why').textContent = 'Not that one. Try again.'; return; }
        b.classList.add('right'); S.chime('good'); if (!tried) right++; s._r[i] = !tried; setBead(el, i, !tried); if (!q.v) log('quiz', q.q, !tried);
        const last = i === s.q.length - 1;
        el.querySelector('.why').innerHTML = `<p>${esc(q.why)}</p>${last ? '' : '<button class="btn small">Next question</button>'}`;
        if (last) c.done({ right, total: s.q.length }); else { const n = el.querySelector('.why .btn'); n.addEventListener('click', () => { i++; show(); }); n.focus({ preventScroll: true }); }
      }));
    };
    s._r = []; show(); return () => {};
  };

  A.find = (el, s, c) => {
    const names = s.targets, prompts = { group2: 'Play a black key in a group of two', group3: 'Play a black key in a group of three', bear: 'Play a bear sound, down low', cat: 'Play a cat sound, in the middle', bird: 'Play a bird sound, up high' };
    const from = s.from || (names.every((n) => /4$/.test(n)) ? 'C4' : 'C3'), to = s.to || (from === 'C3' ? 'B4' : 'C5');
    el.innerHTML = `${beads(names.length)}${s.pic ? `<img class="hintpic" src="img/${s.pic}.png" alt="A bear at the low end of the keyboard, a cat in the middle and a bird at the high end">` : ''}<p class="prompt" aria-live="polite"></p><p class="fb" aria-live="polite"></p><div class="dock"></div>`;
    const P = new window.Piano(el.querySelector('.dock'), pianoOpts(c, { from, to, labels: s.plain ? false : c.settings.labels, colors: false }));
    let i = 0, miss = 0, right = 0; const used = new Set(), pr = el.querySelector('.prompt'), fb = el.querySelector('.fb');
    const ask = () => { const t = names[i]; pr.textContent = prompts[t] || (t.length === 1 ? (i ? `Now find a different ${t}` : `Play any ${t}`) : 'Play ' + T.say(T.midi(t))); miss = 0; if (c.kid) c.speak(pr.textContent); };
    const ok = (n) => { const t = names[i], l = T.letter(n);
      if (ANIMAL[t]) return n >= ANIMAL[t][0] && n <= ANIMAL[t][1];
      if (t === 'group2') return l === 'C#' || l === 'D#'; if (t === 'group3') return ['F#', 'G#', 'A#'].includes(l);
      if (t.length === 1) return l === t && !(s.unique && used.has(n) && P.whites.filter((w) => T.letter(w) === t).length > used.size);
      return s.anyOct ? l === T.letter(T.midi(t)) : n === T.midi(t); };
    const good = () => [...P.keys.keys()].filter((n) => ok(n)).map((n) => ({ n }));
    const off = S.onInput((e) => {
      if (e.type !== 'on' || i >= names.length) return;
      if (ok(e.midi)) {
        if (!ANIMAL[names[i]]) log('key', names[i].length === 1 || prompts[names[i]] ? names[i] : T.letter(T.midi(names[i])), miss === 0);
        used.add(e.midi); P.clear(); P.mark(e.midi, 'good'); setBead(el, i, miss === 0); if (!miss) right++;
        fb.textContent = miss ? 'Got it.' : rnd(['Yes.', 'Right.', 'That\'s it.', 'Quick!']); i++;
        if (i === names.length) { pr.textContent = right === names.length ? 'Found every one, first try.' : 'All found.'; S.chime('good'); c.done({ right, total: names.length }); } else ask();
      } else { miss++; P.mark(e.midi, 'bad'); fb.textContent = ANIMAL[names[i]] ? 'Listen again. ' + (names[i] === 'bear' ? 'Bears live on the left.' : names[i] === 'bird' ? 'Birds live on the right.' : 'Cats live in the middle.') : used.has(e.midi) && s.unique ? 'You have already found that one.' : 'That was ' + T.say(e.midi) + '.' + (miss > 1 ? ' The right keys are lit.' : ' Have another look.'); if (miss > 1) P.hint(good()); }
    });
    ask(); return () => { off(); P.destroy(); };
  };

  const EAR = {
    animal: { ask: 'Bear, cat or bird?', opts: ['Bear', 'Cat', 'Bird'], make() { const c = Math.floor(Math.random() * 3), r = [36, 57, 80][c] + Math.floor(Math.random() * 7); return { play: [[r], [r], [r + 2]], gap: .42, len: .5, c }; } },
    highlow: { ask: 'Which sound was higher?', opts: ['The first', 'The second'], make() { const a = 48 + Math.floor(Math.random() * 28); let b; do { b = 48 + Math.floor(Math.random() * 28); } while (Math.abs(a - b) < 5); return { play: [[a], [b]], c: a > b ? 0 : 1 }; } },
    stepskip: { ask: 'Was that a step or a skip?', opts: ['Step', 'Skip'], make() { const w = [60, 62, 64, 65, 67, 69, 71, 72], skip = Math.random() < .5, i = Math.floor(Math.random() * 5), up = Math.random() < .5, p = [w[i], w[i + (skip ? 2 : 1)]]; return { play: (up ? p : p.reverse()).map((x) => [x]), c: skip ? 1 : 0 }; } },
    touch: { ask: 'Smooth or bouncy?', opts: ['Smooth (legato)', 'Bouncy (staccato)'], make() { const st = Math.random() < .5, r = 60 + rnd([0, 2, 5, 7]); return { play: [0, 2, 4, 2, 0].map((x) => [r + x]), gap: .34, len: st ? .07 : .36, c: st ? 1 : 0 }; } },
    chordnote: { ask: 'One note, or a chord?', opts: ['One note', 'A chord'], make() { const ch = Math.random() < .5, r = 55 + Math.floor(Math.random() * 12); return { play: [ch ? [r, r + 4, r + 7] : [r]], len: 1.2, c: ch ? 1 : 0 }; } },
    majmin: { ask: 'Bright (major) or dark (minor)?', opts: ['Bright', 'Dark'], make() { const mi = Math.random() < .5, r = 55 + Math.floor(Math.random() * 10); return { play: [[r, r + (mi ? 3 : 4), r + 7], [r], [r + (mi ? 3 : 4)], [r + 7]], len: .9, gap: .5, first: 1.1, c: mi ? 1 : 0 }; } },
  };
  A.ear = (el, s, c) => {
    let i = 0, right = 0, cur, busy = false; const kinds = [].concat(s.kind), slips = {};
    const play = () => { let t = S.now() + .08; cur.q.play.forEach((ns, k) => { ns.forEach((n) => S.playNote(n, cur.q.len || .6, .7, t)); t += k === 0 && cur.q.first ? cur.q.first : cur.q.gap || .75; }); };
    const next = (auto) => {
      const k = EAR[kinds[i % kinds.length]]; cur = { k, q: k.make() }; busy = false;
      el.querySelector('.earq').innerHTML = `<h3>${k.ask}</h3><button class="btn big hear">Play the sound</button><div class="answers ${k.opts.length > 2 ? 'three' : 'two'}">${k.opts.map((o) => `<button class="answer">${o}</button>`).join('')}</div><p class="fb" aria-live="polite"></p>`;
      el.querySelector('.hear').addEventListener('click', () => { play(); el.querySelector('.hear').textContent = 'Play it again'; });
      el.querySelectorAll('.answer').forEach((b, a) => b.addEventListener('click', () => {
        if (busy) return; busy = true; const good = a === cur.q.c; if (good) right++; else slips[kinds[i % kinds.length]] = (slips[kinds[i % kinds.length]] || 0) + 1; setBead(el, i, good);
        el.querySelectorAll('.answer')[cur.q.c].classList.add('right'); if (!good) b.classList.add('wrong');
        el.querySelector('.fb').textContent = good ? 'Good ear.' : `It was "${k.opts[cur.q.c].toLowerCase()}". Listen once more.`; if (!good) play(); else S.chime('good');
        i++; setTimeout(() => { if (!alive) return; if (i >= s.n) { kinds.forEach((x) => log('ear', x, (slips[x] || 0) < Math.max(2, s.n / kinds.length * .3))); el.querySelector('.earq').innerHTML = `<h3>${right} of ${s.n}</h3><p>${right === s.n ? 'Perfect listening.' : right >= s.n * .7 ? 'Your ear is getting sharp.' : 'Ears improve quickly with a little practice each day.'}</p>`; c.done({ right, total: s.n }); } else next(true); }, good ? 900 : 2600);
      }));
      if (c.kid) c.speak(k.ask); if (auto) setTimeout(() => alive && cur && !busy && play(), c.kid ? 1700 : 250), el.querySelector('.hear').textContent = 'Play it again';
    };
    let alive = true; el.innerHTML = `${beads(s.n)}<div class="earq"></div>`; next(false); return () => { alive = false; };
  };

  const LEN = { q: [1], h: [2], w: [4], e: [.5, .5], r: [-1], d: [3] };
  A.rhythm = (el, s, c) => {
    const beats = s.beats || 4; let p = 0, right = 0, run = null, off = null, tries = 0;
    const stop = () => { if (run) cancelAnimationFrame(run); run = null; };
    const show = () => {
      el.innerHTML = `${beads(s.pat.length)}<div class="rhy">${N.rhythm(s.pat[p])}</div><p class="prompt" aria-live="polite">Listen to it, then tap it yourself.</p><div class="row center"><button class="btn ghost hear">Hear it</button><button class="btn go">Count me in</button></div><button class="pad">Tap here<small>or press the space bar</small></button>`;
      (s._r || []).forEach((ok, k) => setBead(el, k, ok));
      const ev = []; let t = 0; s.pat[p].split(' ').forEach((k) => LEN[k].forEach((d) => { if (d > 0) ev.push(t); t += Math.abs(d); }));
      const spb = 60 / s.bpm, say = el.querySelector('.prompt'), pad = el.querySelector('.pad'), evs = [];
      el.querySelectorAll('.rhy .ev').forEach((g) => { g.querySelectorAll('.nh').forEach((x) => evs.push(x)); });
      let taps = [], t0 = 0, on = false;
      const tap = () => { S.ensure(); pad.classList.add('hit'); setTimeout(() => pad.classList.remove('hit'), 90); S.playNote(67, .12, .6); if (on) taps.push(S.now()); };
      pad.addEventListener('pointerdown', (e) => { e.preventDefault(); tap(); });
      el._key = (e) => { if ((e.code === 'Space' || (e.key === 'Enter' && document.activeElement === pad)) && !e.repeat) { if (document.activeElement && document.activeElement !== pad && document.activeElement.tagName === 'BUTTON' && !on) return; e.preventDefault(); tap(); } };
      if (off) off(); off = S.onInput((e) => { if (e.type === 'on' && e.source !== 'touch') { if (on) taps.push(S.now()); } });
      const lead = (cb, demo) => {
        S.ensure(); stop(); t0 = S.now() + .25 + beats * spb; let b = -beats; taps = []; on = !demo; evs.forEach((x) => x.classList.remove('good', 'bad'));
        if (demo) ev.forEach((x, i) => S.playNote(67, .14, .8, t0 + x * spb));
        const tick = () => {
          const now = S.now(); while (t0 + b * spb < now + .06 && b < t) { S.click(((b % beats) + beats) % beats === 0, t0 + b * spb); say.textContent = b < 0 ? String(b + beats + 1) : demo ? 'Listen' : 'Tap'; b++; }
          if (demo) ev.forEach((x, i) => { if (evs[i]) evs[i].classList.toggle('good', now >= t0 + x * spb && now < t0 + x * spb + .22); });
          if (now > t0 + t * spb + .1) { run = null; on = false; cb(); } else run = requestAnimationFrame(tick);
        }; run = requestAnimationFrame(tick);
      };
      el.querySelector('.hear').addEventListener('click', () => lead(() => { say.textContent = 'Now you try.'; }, true));
      el.querySelector('.go').addEventListener('click', () => lead(() => {
        const win = Math.max(.15, Math.min(.24, spb * .28)) * (c.kid ? 1.5 : 1); let hits = 0; const left = taps.slice();
        ev.forEach((x, i) => { const at = t0 + x * spb, k = left.findIndex((y) => Math.abs(y - at) <= win); const ok = k >= 0; if (ok) { hits++; left.splice(k, 1); } if (evs[i]) evs[i].classList.add(ok ? 'good' : 'bad'); });
        const pass = hits / ev.length >= .75 && left.length <= Math.max(1, ev.length * .3), perfect = hits === ev.length && !left.length;
        if (pass) {
          s._r = s._r || []; s._r[p] = perfect; setBead(el, p, perfect); log('rhythm', s.pat[p] + '|' + beats, tries < 2); tries = 0; if (perfect) right++; S.chime('good');
          if (p < s.pat.length - 1) { say.textContent = perfect ? 'Right on the beat.' : 'Close enough. On to the next one.'; p++; setTimeout(() => alive && show(), 1300); } else { say.textContent = perfect ? 'Right on the beat. All done.' : 'All done.'; c.done({ right, total: s.pat.length }); }
        } else { tries++; const avg = taps.length && ev.length ? taps[0] - (t0 + ev[0] * spb) : 0; say.textContent = taps.length < ev.length ? 'A few taps went missing. Say the words aloud as you tap.' : avg < -.12 ? 'A little early. Wait for the click.' : avg > .12 ? 'A little late. Listen for the click coming.' : 'Not quite. Hear it once more, then try again.'; }
      }));
    };
    const key = (e) => el._key && el._key(e); addEventListener('keydown', key);
    let alive = true; s._r = []; show(); return () => { alive = false; stop(); if (off) off(); removeEventListener('keydown', key); };
  };

  A.read = (el, s, c) => {
    const pool = s.pool, bass = pool.some((n) => T.step(n) < 0), from = s.from || (bass ? 'C3' : 'C4'), to = s.to || (pool.some((n) => T.midi(n) >= 72) ? 'E5' : bass && !pool.some((n) => T.step(n) >= 0) ? 'C4' : 'B4');
    el.innerHTML = `${beads(s.n)}<div class="flash"></div><p class="fb" aria-live="polite">Play the note you see.</p><div class="dock"></div>`;
    const P = new window.Piano(el.querySelector('.dock'), { from, to, labels: false }); let i = 0, right = 0, miss = 0, cur = null; const line = s.each ? [...shuffle(pool), ...shuffle(pool)] : [], fb = el.querySelector('.fb');
    const next = () => { let n = line.shift(); if (!n) do { n = rnd(pool); } while (n === cur && pool.length > 1); cur = n; miss = 0; el.querySelector('.flash').innerHTML = N.staff(cur, { w: 220 }); };
    const off = S.onInput((e) => {
      if (e.type !== 'on' || i >= s.n) return;
      if (window.Player.match(e.midi, T.midi(cur), e.source)) { P.clear(); P.mark(e.midi, 'good'); setBead(el, i, !miss); log('read', cur, !miss); if (!miss) right++; fb.textContent = 'Yes, ' + T.say(T.midi(cur)) + '.'; i++; if (i === s.n) { fb.textContent = `${right} of ${s.n} first time.`; S.chime('good'); c.done({ right, total: s.n }); } else setTimeout(() => alive && next(), 350); }
      else { miss++; P.mark(e.midi, 'bad'); fb.textContent = T.letter(e.midi) === T.letter(T.midi(cur)) ? 'Right name, wrong octave.' : 'That was ' + T.say(e.midi) + '. Count from the nearest landmark.'; if (miss > 1) P.hint([{ n: T.midi(cur) }]); }
    });
    let alive = true; next(); return () => { alive = false; off(); P.destroy(); };
  };

  A.chord = (el, s, c) => {
    const notes = (ch) => all(ch).slice(0, s.one ? 1 : 3), all = (ch) => (s.inv ? N.CH3[ch].map(T.midi) : T.chordNotes(ch, ch === 'G' || ch === 'Am' ? 3 : 3));
    el.innerHTML = `<div class="chordline">${s.seq.map((x) => `<b style="--c:${T.COLORS[x[0]]}">${T.chordName(x)}</b>`).join('')}</div><p class="prompt" aria-live="polite"></p><p class="fb">${s.one ? 'Play the lowest note of each chord. The app adds the rest.' : 'Press the notes together. On a computer, you can click them one after another.'}</p><div class="dock"></div>`;
    const P = new window.Piano(el.querySelector('.dock'), pianoOpts(c, { from: s.inv ? 'B2' : 'C3', to: s.inv ? 'C4' : 'E4' })); let i = 0, wrong = 0, slip = 0, got = new Set(); const pr = el.querySelector('.prompt'), tiles = el.querySelectorAll('.chordline b');
    const ask = () => { got = new Set(); tiles.forEach((t, k) => { t.className = k < i ? 'did' : k === i ? 'now' : ''; }); pr.textContent = T.chordName(s.seq[i]) + ': ' + notes(s.seq[i]).map(T.say).join(', '); P.hint(notes(s.seq[i]).map((n) => ({ n }))); if (c.kid) c.speak(T.chordName(s.seq[i])); };
    const off = S.onInput((e) => {
      if (e.type !== 'on' || i >= s.seq.length) return; const want = notes(s.seq[i]), hit = want.find((n) => window.Player.match(e.midi, n, e.source));
      if (hit === undefined) { wrong++; slip++; P.mark(e.midi, 'bad'); return; }
      got.add(hit); P.mark(hit, 'good'); if (e.source !== 'mic' && got.size < want.length) return;
      if (s.one) all(s.seq[i]).slice(1).forEach((n) => S.playNote(n, 1.2, .5)); log('chord', s.seq[i], slip < 2); slip = 0;
      i++; if (i === s.seq.length) { tiles.forEach((t) => { t.className = 'did'; }); P.clear(); pr.textContent = wrong ? 'All changes made.' : 'Clean changes, every one.'; S.chime('good'); c.done({ right: Math.max(1, s.seq.length - wrong), total: s.seq.length }); } else ask();
    });
    ask(); return () => { off(); P.destroy(); };
  };

  A.pattern = (el, s, c) => {
    const ns = s.order.map(T.midi), lo = Math.min(...ns), hi = Math.max(...ns);
    el.innerHTML = `${s.p ? `<p class="lead">${esc(s.p)}</p>` : ''}<div class="chordline">${s.order.map((n) => `<b style="--c:${T.color(T.midi(n))}">${T.letter(T.midi(n))}</b>`).join('')}</div>${beads(s.reps)}<p class="fb" aria-live="polite">Play the lit keys in order. Do the pattern ${s.reps} times.</p><div class="dock"></div>`;
    const P = new window.Piano(el.querySelector('.dock'), pianoOpts(c, { from: T.nameOf(Math.floor(lo / 12) * 12), to: T.nameOf(Math.max(hi, Math.floor(lo / 12) * 12 + 12)) })); let i = 0, r = 0, w = 0, clean = 0, times = []; const tiles = el.querySelectorAll('.chordline b'), fb = el.querySelector('.fb');
    const show = () => { tiles.forEach((t, k) => { t.className = k === i ? 'now' : ''; }); P.hint([{ n: ns[i], finger: s.fingers ? s.fingers[i] : 0 }]); };
    const off = S.onInput((e) => {
      if (e.type !== 'on' || r >= s.reps) return; if (!window.Player.match(e.midi, ns[i], e.source)) { w++; P.mark(e.midi, 'bad'); return; }
      P.mark(ns[i], 'good'); times.push(S.now()); i++;
      if (i === ns.length) { i = 0; setBead(el, r, !w); if (!w) clean++; w = 0; r++; const g = times.slice(1).map((t, k) => t - times[k]), m = g.reduce((a, b) => a + b, 0) / g.length, dev = Math.sqrt(g.reduce((a, b) => a + (b - m) ** 2, 0) / g.length) / m; times = [];
        fb.textContent = dev < .14 ? 'Beautifully even.' : dev < .3 ? 'Good. Make the gaps match.' : 'Slow down until every gap is the same.'; if (r === s.reps) { P.clear(); tiles.forEach((t) => { t.className = 'did'; }); S.chime('good'); c.done({ right: clean, total: s.reps }); return; } }
      show();
    });
    show(); return () => { off(); P.destroy(); };
  };

  A.echo = (el, s, c) => {
    const ns = s.notes.map(T.midi), lo = Math.floor(Math.min(...ns) / 12) * 12;
    el.innerHTML = `${s.p ? `<p class="lead">${esc(s.p)}</p>` : ''}${beads(s.rounds)}<p class="prompt" aria-live="polite">Listen first.</p><div class="row center"><button class="btn go">Play the phrase</button></div><div class="dock"></div>`;
    const P = new window.Piano(el.querySelector('.dock'), pianoOpts(c, { from: T.nameOf(lo), to: T.nameOf(Math.max(lo + 12, ...ns)) })), pr = el.querySelector('.prompt'), go = el.querySelector('.go');
    let seq = [rnd(ns), rnd(ns)], i = 0, r = 0, turn = false, miss = 0, right = 0, tm = [];
    const demo = () => { turn = false; pr.textContent = 'Listen.'; tm.forEach(clearTimeout); tm = []; S.ensure(); seq.forEach((n, k) => { tm.push(setTimeout(() => { S.playNote(n, .42, .75); P.keys.get(n).classList.add('auto'); setTimeout(() => P.keys.get(n) && P.keys.get(n).classList.remove('auto'), 380); }, 250 + k * 560)); }); tm.push(setTimeout(() => { turn = true; i = 0; pr.textContent = `Your turn: ${seq.length} notes.`; if (c.kid) c.speak('Your turn'); }, 300 + seq.length * 560)); go.textContent = 'Hear it again'; };
    go.addEventListener('click', demo);
    const off = S.onInput((e) => {
      if (e.type !== 'on' || !turn) return;
      if (!window.Player.match(e.midi, seq[i], e.source)) { miss++; P.mark(e.midi, 'bad'); turn = false; if (s.endless && miss > 2) { pr.textContent = `You reached ${r} ${r === 1 ? 'round' : 'rounds'}.`; c.done({ right: r, total: Math.max(r, 1) }); return; } pr.textContent = 'Not that one. Listen again.'; tm.push(setTimeout(demo, 900)); return; }
      P.mark(seq[i], 'good'); i++;
      if (i === seq.length) { turn = false; setBead(el, r, !miss); if (!miss) right++; r++; if (!s.endless) miss = 0; if (!s.endless && r === s.rounds) { pr.textContent = 'You have a good memory for sound.'; go.hidden = true; S.chime('good'); c.done({ right, total: s.rounds }); return; } seq.push(rnd(ns)); pr.textContent = s.endless ? `Round ${r + 1}. One more note.` : 'Yes. One more note this time.'; if (c.score) c.score(r); tm.push(setTimeout(demo, 1000)); }
    });
    return () => { off(); tm.forEach(clearTimeout); P.destroy(); };
  };

  /* Backing loops for improvising. */
  const LOOPS = {
    black: { bpm: 60, bars: [['F#2', 'C#3'], ['D#2', 'A#2']] }, CFGC: { bpm: 72, bars: ['C', 'F', 'G', 'C'].map((x) => N.CH3[x]) }, pop: { bpm: 72, bars: ['C', 'G', 'Am', 'F'].map((x) => N.CH3[x]) },
    blues: { bpm: 96, bars: 'C7 C7 C7 C7 F7 F7 C7 C7 G7 F7 C7 C7'.split(' ').map((x) => T.chordNotes(x, 2).map(T.nameOf)), swing: true },
  };
  function backing(kind) {
    const L = LOOPS[kind], spb = 60 / L.bpm; let t = S.now() + .3, b = 0;
    const fill = () => { while (t < S.now() + 1) { const ns = L.bars[Math.floor(b / 4) % L.bars.length].map(T.midi), k = b % 4;
      if (L.swing) { ns.forEach((n) => S.playNote(n + (n < 48 ? 12 : 0), spb * .55, .34, t)); if (k % 2 === 0) S.playNote(ns[0], spb * .9, .55, t); } else if (k === 0) ns.forEach((n) => S.playNote(n, spb * 3.8, .42, t)); else if (k === 2) S.playNote(ns[0], spb * 1.8, .3, t);
      b++; t += spb; } };
    fill(); const h = setInterval(fill, 200); return () => clearInterval(h);
  }
  function recorder() {
    let ev = [], t0 = 0, off = null; return {
      start() { ev = []; t0 = S.now(); off = S.onInput((e) => { if (ev.length < 4000) ev.push([+(S.now() - t0).toFixed(3), e.type === 'on' ? 1 : 0, e.midi, +(e.vel || 0).toFixed(2)]); }); },
      stop() { if (off) off(); off = null; return { ev, len: +(S.now() - t0).toFixed(2) }; }, get count() { return ev.filter((e) => e[1]).length; } };
  }
  function playTake(take, onEnd) {
    S.ensure(); const t0 = S.now() + .1, first = (take.ev[0] || [0])[0], tm = [];
    take.ev.forEach((e, i) => { if (!e[1]) return; const o = take.ev.slice(i + 1).find((x) => !x[1] && x[2] === e[2]); tm.push(setTimeout(() => S.playNote(e[2], Math.max(.08, (o ? o[0] : e[0] + .5) - e[0]), e[3]), (e[0] - first) * 1000)); });
    const last = take.ev.length ? take.ev[take.ev.length - 1][0] : 0; tm.push(setTimeout(() => onEnd && onEnd(), (last - first) * 1000 + 700)); return () => tm.forEach(clearTimeout);
  }
  A.create = (el, s, c) => {
    const from = s.from || (s.black ? 'C3' : 'C4'), to = s.to || (s.black ? 'B4' : 'C5');
    el.innerHTML = `<p class="lead">${esc(c.kid && s.k ? s.k : s.p)}</p><div class="studio"><button class="btn big rec">Start recording</button><span class="clock" aria-live="off">0:00</span><button class="btn ghost hear" hidden>Listen back</button><button class="btn ghost keep" hidden>Keep it</button><label class="chk"><input type="checkbox" class="sus" ${s.sustain ? 'checked' : ''}> Sustain</label></div><p class="fb" aria-live="polite"></p><div class="dock"></div>`;
    const P = new window.Piano(el.querySelector('.dock'), pianoOpts(c, { from, to })), R = recorder(), $ = (q) => el.querySelector(q);
    const glow = s.black ? [...P.keys.keys()].filter(T.isBlack) : (s.only || s.scale || []).map(T.midi); glow.forEach((n) => { const k = P.keys.get(n); if (k) k.classList.add('glow'); });
    let on = false, stopB = null, iv = null, take = null, stopP = null, t0 = 0; S.setSustain(!!s.sustain);
    const fmt = (x) => Math.floor(x / 60) + ':' + String(Math.floor(x % 60)).padStart(2, '0');
    const end = () => { if (!on) return; on = false; clearInterval(iv); if (stopB) stopB(); stopB = null; take = R.stop(); $('.rec').textContent = 'Record again'; $('.rec').classList.remove('stop'); const n = take.ev.filter((e) => e[1]).length; $('.hear').hidden = $('.keep').hidden = !n; $('.keep').disabled = false; $('.keep').textContent = 'Keep it'; $('.fb').textContent = n ? `You played ${n} notes. Listen back.` : 'Nothing recorded yet. Press Start and play.'; if (n >= 3) c.done({ right: 1, total: 1 }); };
    $('.rec').addEventListener('click', () => { if (on) { end(); return; } S.ensure(); if (stopP) stopP(); on = true; t0 = S.now(); R.start(); if (s.backing) stopB = backing(s.backing); $('.rec').textContent = 'Stop'; $('.rec').classList.add('stop'); $('.fb').textContent = 'Recording. Play whatever you like.'; $('.hear').hidden = $('.keep').hidden = true; iv = setInterval(() => { const x = S.now() - t0; $('.clock').textContent = fmt(x); if (x > (s.secs || 60)) end(); }, 200); });
    $('.hear').addEventListener('click', () => { if (stopP) { stopP(); stopP = null; $('.hear').textContent = 'Listen back'; return; } $('.hear').textContent = 'Stop'; stopP = playTake(take, () => { stopP = null; if ($('.hear')) $('.hear').textContent = 'Listen back'; }); });
    $('.keep').addEventListener('click', () => { c.keep(take, s.h || 'My recording'); $('.keep').disabled = true; $('.keep').textContent = 'Kept'; $('.fb').textContent = 'Saved in Progress, under your recordings.'; });
    $('.sus').addEventListener('change', (e) => S.setSustain(e.target.checked));
    return () => { on = false; clearInterval(iv); if (stopB) stopB(); if (stopP) stopP(); R.stop(); S.setSustain(false); P.destroy(); };
  };

  A.off = (el, s, c) => {
    const beats = s.beats || 4;
    el.innerHTML = `<p class="lead">${esc(c.kid && s.k ? s.k : s.p)}</p>${s.chart ? N.chart(s.chart) : ''}<div class="offscreen"><div class="count" aria-hidden="true">1</div><button class="btn big go">Start the beat</button><p class="fb" aria-live="polite">${s.secs} seconds, away from the screen.</p></div>`;
    let iv = null; const go = el.querySelector('.go'), cn = el.querySelector('.count'), stop = () => { cancelAnimationFrame(iv); iv = null; go.textContent = 'Start the beat'; cn.classList.remove('on'); };
    go.addEventListener('click', () => { if (iv) { stop(); return; } S.ensure(); const t0 = S.now() + .2, spb = 60 / s.bpm; let b = 0, shown = -1; go.textContent = 'Stop'; cn.classList.add('on');
      const tick = () => { const now = S.now(); while (t0 + b * spb < now + .06) { S.click(b % beats === 0, t0 + b * spb); b++; } const k = Math.floor((now - t0) / spb); if (k !== shown && k >= 0) { shown = k; cn.textContent = k % beats + 1; cn.classList.toggle('one', k % beats === 0); } if (now - t0 > s.secs) { stop(); el.querySelector('.fb').textContent = 'Nicely done. Move on, or go again.'; S.chime('good'); c.done(null); return; } iv = requestAnimationFrame(tick); }; iv = requestAnimationFrame(tick); });
    c.done(null); return stop;
  };

  A.song = (el, s, c) => {
    const song = window.Songs.get(s.id); el.innerHTML = `<p class="lead">${esc((c.kid && song.kidAbout) || song.about)}</p><div class="slot"></div>`;
    const P = window.Player.mount(el.querySelector('.slot'), song, { mode: s.mode, hands: s.hands, bpm: s.bpm, view: s.view, loop: s.loop, times: s.times, track: true, kid: c.kid, settings: c.settings, onResult: (r) => { c.song(song.id, r); if (r.mode === 'listen' ? s.mode === 'listen' : true) c.done(r.mode === 'listen' ? null : { right: r.stars || 0, total: r.mode === 'play' ? 3 : 2 }); } });
    return () => P.destroy();
  };

  /* Call a finger, wiggle it, tap to go on. */
  A.wiggle = (el, s, c) => {
    const calls = []; while (calls.length < s.n) { const x = [rnd(['Left', 'Right']), 1 + Math.floor(Math.random() * 5)], l = calls[calls.length - 1]; if (!l || l[1] !== x[1]) calls.push(x); }
    const hand = (side) => { const X = [22, 58, 96, 134, 178], H = side === 'Left' ? [92, 128, 142, 126, 70] : [70, 126, 142, 128, 92]; return `<g transform="translate(${side === 'Left' ? 0 : 236} 0)">${[1, 2, 3, 4, 5].map((f) => { const k = side === 'Left' ? 5 - f : f - 1, hh = H[k], y = 170 - hh; return `<g class="fgr" data-f="${side}${f}"><rect x="${X[k] - 16}" y="${y}" width="32" height="${hh + 24}" rx="16"/><text x="${X[k]}" y="${y + 24}">${f}</text></g>`; }).join('')}<rect class="palm" x="6" y="164" width="188" height="70" rx="26"/><text class="hn" x="100" y="207">${side}</text></g>`; };
    el.innerHTML = `${beads(s.n)}<p class="prompt" aria-live="polite"></p><svg class="hands" viewBox="0 0 436 240" role="img" aria-label="Left and right hands with fingers numbered 1 to 5">${hand('Left')}${hand('Right')}</svg><div class="row center"><button class="btn big go">I wiggled it</button></div>`;
    let i = 0; const pr = el.querySelector('.prompt'), go = el.querySelector('.go');
    const ask = () => { const [h, f] = calls[i]; pr.textContent = `${h} hand, finger ${f}`; el.querySelectorAll('.fgr').forEach((g) => g.classList.toggle('on', g.dataset.f === h + f)); if (c.kid) c.speak(`Wiggle finger ${f} on your ${h.toLowerCase()} hand`); };
    go.addEventListener('click', () => { S.ensure(); S.playNote(60 + [0, 2, 4, 5, 7][calls[i][1] - 1], .5, .7); setBead(el, i, true); i++; if (i === s.n) { pr.textContent = 'All your fingers are awake!'; go.hidden = true; el.querySelectorAll('.fgr').forEach((g) => g.classList.remove('on')); S.chime('good'); c.done(null); } else ask(); });
    ask(); return () => {};
  };

  /* The end of every lesson: take it to a real piano, with the app listening if that helps. */
  A.piano = (el, s, c) => {
    const songs = (s.songs || []).map((id) => window.Songs.get(id)); let P = null, mic = false;
    el.innerHTML = `<p class="lead">${esc(c.kid && s.k ? s.k : s.p)}</p><div class="real"><section><h2>Let the app listen</h2><p>${songs.length ? 'Choose a piece, then turn on the microphone and play it on your piano. The app follows along and waits for you.' : 'This one is for your ears and hands. Put the screen aside and enjoy it.'}</p>${songs.length ? `<div class="row">${songs.map((g) => `<button class="btn small ghost pc" data-id="${g.id}">${esc(g.title)}</button>`).join('')}</div><div class="row mics" hidden><button class="btn small micb">Use my microphone</button><button class="btn small ghost midib">Connect MIDI</button></div><p class="micmsg" aria-live="polite"></p>` : ''}</section>
      <section><h2>How long did you play?</h2><p>The time counts toward your week.</p><div class="row mins">${(c.kid ? [2, 5, 10] : [5, 10, 20]).map((m) => `<button class="btn small ghost" data-m="${m}">About ${m} minutes</button>`).join('')}</div><p class="fb" aria-live="polite"></p></section></div><div class="slot"></div>`;
    const msg = el.querySelector('.micmsg'), mb = el.querySelector('.micb');
    el.querySelectorAll('.pc').forEach((b) => b.addEventListener('click', () => { if (P) P.destroy(); el.querySelector('.mics').hidden = false; const g = window.Songs.get(b.dataset.id); P = window.Player.mount(el.querySelector('.slot'), g, { mode: 'learn', track: true, kid: c.kid, settings: c.settings, onResult: (r) => { c.song(g.id, r); if (r.mode !== 'listen') c.done({ right: 1, total: 1 }); } }); el.querySelector('.slot').scrollIntoView({ block: 'nearest', behavior: 'smooth' }); }));
    if (mb) { mb.addEventListener('click', async () => { if (S.micOn()) { S.disableMic(); mic = false; mb.textContent = 'Use my microphone'; msg.textContent = 'Microphone off.'; return; } const r = await S.enableMic(); mic = r.ok; msg.textContent = r.msg; if (r.ok) mb.textContent = 'Stop listening'; });
      el.querySelector('.midib').addEventListener('click', async () => { S.ensure(); msg.textContent = (await S.enableMidi()).msg; }); }
    el.querySelector('.mins').addEventListener('click', (e) => { const b = e.target.closest('[data-m]'); if (!b || el.querySelector('.mins .picked')) return; b.classList.add('picked'); el.querySelectorAll('.mins button').forEach((x) => { x.disabled = x !== b; }); c.minutes(Number(b.dataset.m)); el.querySelector('.fb').textContent = `${b.dataset.m} minutes added.`; S.chime('good'); c.done({ right: 1, total: 1 }); });
    return () => { if (P) P.destroy(); if (mic) S.disableMic(); };
  };

  A.concert = (el, s, c) => {
    let picked = [], cur = null; const need = c.kid ? Math.min(2, s.pick) : s.pick;
    const choose = () => {
      el.innerHTML = `<p class="lead">${esc(s.p)}</p><div class="setlist">${s.ids.map((id) => { const g = window.Songs.get(id), k = picked.indexOf(id); return `<button class="pick" data-id="${id}" aria-pressed="${k >= 0}"><i>${k >= 0 ? k + 1 : ''}</i>${esc(g.title)}</button>`; }).join('')}</div><button class="btn big go" ${picked.length < need ? 'disabled' : ''}>${picked.length < need ? `Choose ${need - picked.length} more` : 'Start the concert'}</button>`;
      el.querySelectorAll('.pick').forEach((b) => b.addEventListener('click', () => { const id = b.dataset.id, k = picked.indexOf(id); if (k >= 0) picked.splice(k, 1); else if (picked.length < need) picked.push(id); choose(); }));
      el.querySelector('.go').addEventListener('click', () => perform(0, []));
    };
    const perform = (i, res) => {
      if (cur) { cur.destroy(); cur = null; }
      if (i === picked.length) { const avg = Math.round(res.reduce((a, r) => a + r.pct, 0) / res.length); applause(); el.innerHTML = `<div class="bravo"><h3>Bravo!</h3><p>${picked.map((id, k) => `${esc(window.Songs.get(id).title)}: ${res[k].pct}% in time`).join('<br>')}</p><p>${avg >= 70 ? 'A confident performance. Take a bow.' : 'You played for an audience, and that takes courage. Take a bow.'}</p></div>`; c.done({ right: avg >= 70 ? 3 : 2, total: 3 }); return; }
      const g = window.Songs.get(picked[i]); el.innerHTML = `<p class="prompt">Piece ${i + 1} of ${picked.length}: ${esc(g.title)}</p><div class="slot"></div><div class="row center"><button class="btn next" hidden>${i === picked.length - 1 ? 'Take a bow' : 'Next piece'}</button></div>`;
      let last = null; cur = window.Player.mount(el.querySelector('.slot'), g, { mode: 'play', track: true, kid: c.kid, settings: c.settings, onResult: (r) => { c.song(g.id, r); if (r.mode === 'play') { last = r; const n = el.querySelector('.next'); n.hidden = false; n.focus({ preventScroll: true }); } } });
      el.querySelector('.next').addEventListener('click', () => perform(i + 1, [...res, last]));
    };
    choose(); return () => { if (cur) cur.destroy(); };
  };
  function applause() {
    const ctx = S.ensure(); if (!ctx) return; const n = ctx.sampleRate * 2.6, buf = ctx.createBuffer(1, n, ctx.sampleRate), d = buf.getChannelData(0);
    for (let k = 0; k < 420; k++) { const at = Math.floor(Math.random() * n * .92), a = .25 * Math.sin(Math.PI * at / n) + .04; for (let j = 0; j < 500 && at + j < n; j++) d[at + j] += (Math.random() * 2 - 1) * a * Math.exp(-j / 90); }
    const src = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain(); f.type = 'bandpass'; f.frequency.value = 1500; f.Q.value = .5; g.gain.value = .5; src.buffer = buf; src.connect(f); f.connect(g); g.connect(ctx.destination); src.start();
  }
  window.Activities = { run: A, backing, recorder, playTake, applause, LOOPS };
})();
