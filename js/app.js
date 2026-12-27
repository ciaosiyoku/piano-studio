/* Screens, navigation and progress. */
(function () {
  const T = window.Theory, S = window.Sound, N = window.Notation, St = window.Store, Act = window.Activities, L = window.Lessons, esc = N.esc;
  const main = document.getElementById('main'), nav = document.getElementById('nav'), top = document.getElementById('top');
  let cleanup = null, session = 0, lastTouch = Date.now(), nudged = false;
  const TUNE = 'E4 G4 A4 G4 C5 B4 A4 G4 F4 A4 G4 E4 D4 E4 F4 G4 A4 G4 E4 C4 D4 F4 B3 C4'.split(' ').map(T.midi);
  const p = () => St.me(), kid = () => p().group === 'child', unit = (l) => L.units[l.unit - 1];
  const stars = (n, of = 3) => `<span class="stars" role="img" aria-label="${n} of ${of} stars">${Array.from({ length: of }, (_, i) => `<i class="${i < n ? 'on' : ''}"></i>`).join('')}</span>`;
  const plural = (n, w) => n + ' ' + w + (n === 1 ? '' : 's');

  const V = '1.1.1', X = window.Extras, R = window.Review;

  /* ---- speech ---- */
  function speak(t) {
    if (!('speechSynthesis' in window)) return; speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(t); u.rate = .92; u.lang = 'en'; speechSynthesis.speak(u);
  }
  const autoSpeak = (t) => { if (p() && p().settings.readAloud) speak(t); };

  /* ---- messages ---- */
  function toast(html, ms = 4200) { const d = document.createElement('div'); d.className = 'toast'; d.innerHTML = html; const box = document.getElementById('toasts'); while (box.children.length > 1) box.firstChild.remove(); box.appendChild(d); setTimeout(() => { d.classList.add('out'); setTimeout(() => d.remove(), 350); }, ms); }
  function rewards() { St.checkBadges().forEach((b) => toast(`<b>New badge: ${esc(b.name)}</b><span>${esc(b.how)}</span>`)); }
  function addStars(n) { if (n <= 0) return; const before = p().stars; p().stars += n; Object.entries(S.SOUNDS).forEach(([, s]) => { if (s.cost > before && s.cost <= p().stars) toast(`<b>New sound: ${s.name}</b><span>Choose it in Free play or Settings.</span>`); }); }

  /* ---- today's plan ---- */
  const GAMES = [
    { id: 'keys', name: 'Key hunt', about: 'Find the named key with no labels to help you.', levels: ['White keys', 'Add the black keys', 'Two octaves, exact key'] },
    { id: 'read', name: 'Note reader', about: 'See a note on the staff and play it.', levels: ['Landmarks', 'C position, both hands', 'The whole staff'] },
    { id: 'ear', name: 'Ear trainer', about: 'Listen, then say what you heard.', levels: ['High or low, one or many', 'Steps, skips and touch', 'Major or minor'] },
    { id: 'rhythm', name: 'Rhythm tapper', about: 'Read a rhythm and tap it with the click.', levels: ['Quarters and halves', 'Add eighths and rests', 'Faster and trickier'] },
    { id: 'echo', name: 'Echo', about: 'Copy a phrase that grows by one note each round.', levels: ['Three notes', 'Five notes', 'A whole octave'] },
    { id: 'chord', name: 'Chord changes', about: 'Move between chords with small, quick moves.', levels: ['C and G', 'C, F and G', 'Add A minor'] },
  ];
  function plan() {
    const n = St.lessonsDone(), k = St.dayKey(), q = p(); q.daily[k] = q.daily[k] || {};
    const d = q.daily[k];
    if (!d.warmId) {
      d.warmId = n >= 19 ? 'scale' : 'hill'; d.weakDue = R.due().length > 0;
      const pool = window.Songs.list.filter((s) => s.id !== d.warmId && s.lesson <= Math.max(2, n + 1) && (!s.kid || kid()));
      pool.sort((a, b) => ((q.songs[a.id] || {}).stars || 0) - ((q.songs[b.id] || {}).stars || 0) || String((q.songs[a.id] || {}).last || '').localeCompare(String((q.songs[b.id] || {}).last || '')));
      d.reviewId = pool[0].id; const g = GAMES.slice(0, n < 7 ? 1 : n < 13 ? 5 : 6).concat(n < 7 ? [GAMES[2], GAMES[3], GAMES[4]] : []);
      d.gameId = g[Math.floor(Date.now() / 864e5) % g.length].id; St.save();
    }
    return d;
  }
  function tick(kind) {
    const d = plan(); if (d[kind]) return; d[kind] = true;
    if (d.warm && d.review && d.game && (d.weak || !d.weakDue) && !d.paid) { d.paid = true; addStars(3); toast('<b>Today\'s plan is done</b><span>Three extra stars for you.</span>'); S.chime('win'); }
  }
  function recordSong(id, r) {
    if (r.part) return;
    const q = p(), s = q.songs[id] = q.songs[id] || { stars: 0, plays: 0, best: 0 };
    s.last = St.dayKey(); if (r.mode !== 'listen') { s.plays++; const d = plan(); if (id === d.warmId) tick('warm'); if (id === d.reviewId) tick('review'); }
    if (r.mode === 'play') s.best = Math.max(s.best, r.pct); if ((r.stars || 0) > s.stars) { addStars(r.stars - s.stars); s.stars = r.stars; if (r.stars === 3) S.chime('win'); }
    St.save(); rewards();
  }
  const ctx = (extra) => ({ kid: kid(), settings: p().settings, speak: autoSpeak, song: recordSong, keep: (take, name) => { p().takes.unshift({ ...take, name, date: St.dayKey(), id: Date.now() }); p().takes = p().takes.slice(0, 30); St.save(); rewards(); }, minutes: (m) => { St.addPiano(m); rewards(); }, done() {}, ...extra });

  /* ---- home ---- */
  function course(sel) {
    const next = St.nextLesson();
    return `<div class="course">${L.units.map((u) => `<section class="octave" style="--u:${u.color}" aria-label="Unit ${u.n}: ${u.name}"><h3><span>Unit ${u.n}</span> ${u.name}</h3><div class="felt"></div><div class="ckeys">${L.list.filter((l) => l.unit === u.n).map((l, i) => { const d = p().lessons[l.id]; return `<button class="ckey${d ? ' done' : ''}${next && next.id === l.id ? ' next' : ''}${sel === l.id ? ' sel' : ''}" data-l="${l.id}" style="--note:${T.color(TUNE[l.n - 1])}" aria-label="Lesson ${l.n}: ${esc(l.title)}${d ? ', finished' : ''}"><b>${l.n}</b></button>${[0, 1, 3, 4].includes(i) ? `<i class="cblack" style="--i:${i + 1}"></i>` : ''}`; }).join('')}</div></section>`).join('')}</div>`;
  }
  /* Young children take each lesson as a few short sessions, one a day. */
  const sess = (l) => { const q = p(); q.sess = q.sess || {}; return (q.sess[l.id] = q.sess[l.id] || { n: 0, last: '', got: [] }); };
  const doneToday = () => Object.values(p().sess || {}).some((x) => x.last === St.dayKey());
  function kidPanel(l) {
    const all = X.sessions(l), z = sess(l), d = p().lessons[l.id], i = d ? 0 : Math.min(z.n, all.length - 1), s = all[i], rest = !d && doneToday(), u = unit(l);
    return `<div class="lpanel" style="--u:${u.color}"><div><h2>${l.n}. ${esc(l.title)}</h2>${d ? `<p>All done! ${stars(d.stars)} You can play it again any time.</p>` : rest ? '<p><b>That\'s enough new things for today.</b> Come back tomorrow for the next one. Songs and games are still open.</p>' : `<p class="next-s">Session ${i + 1} of ${all.length}: <b>${esc(s.title)}</b></p>`}<p class="dots" aria-hidden="true">${all.map((_, j) => `<i class="${d || j < z.n ? 'on' : ''}"></i>`).join('')}</p>${d || rest ? '' : `<p class="meta">10 to 15 minutes, with a grown-up. ${esc(s.grown)}</p>`}</div><div class="row">${d ? `<a class="btn big" href="#/lesson/${l.n}">Open again</a>` : `<a class="btn ${rest ? 'ghost' : 'big'}" href="#/session/${l.n}/${i + 1}/1">${rest ? 'Do another anyway' : 'Start'}</a>`}</div></div>`;
  }
  function lessonPanel(l) {
    if (kid()) return kidPanel(l);
    const d = p().lessons[l.id], at = p().at[l.id] || 0, u = unit(l), mins = Math.round(l.steps.length * 2.2 / 5) * 5 + 5;
    return `<div class="lpanel" style="--u:${u.color}"><div><h2>${l.n}. ${esc(l.title)}</h2><p>${esc(l.goal)}</p><p class="meta">${plural(l.steps.length, 'activity').replace('activitys', 'activities')}, about ${mins} minutes${d ? '. Finished ' + d.date + ' ' + stars(d.stars) : ''}</p></div><div class="row"><a class="btn big" href="#/lesson/${l.n}${at && !d ? '/' + (at + 1) : ''}">${d ? 'Open again' : at ? 'Carry on' : 'Open lesson'}</a></div></div>`;
  }
  function home() {
    const q = p(), nx = St.nextLesson(), n = St.lessonsDone(), h = new Date().getHours(), d = plan(), w = St.week(), ok = w.filter((x) => x.ok).length, run = St.weekRun(), song = window.Songs, g = GAMES.find((x) => x.id === d.gameId);
    const sel = nx || L.list[23], min = Math.floor(St.today() / 60);
    const line = n === 0 ? 'Twenty-four lessons, one for each key below. Every lesson you finish lights a key and adds a note to a tune of your own.' : n === 24 ? 'All 24 keys are lit and your tune is complete. Press play and enjoy it.' : `${plural(n, 'key')} lit, ${24 - n} to go. Finish the next lesson to hear the next note of your tune.`;
    main.innerHTML = `<div class="fallboard"><div class="fb-in"><h1>${h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'}, ${esc(q.name)}</h1><p>${line}</p><button class="btn brass tune" ${n ? '' : 'disabled'}>${n ? 'Play my tune' : 'Your tune starts with lesson 1'}</button>${kid() ? `<div id="lsel">${lessonPanel(sel)}</div>` : ''}</div>${course(sel.id)}</div>
      <div class="wrap">${kid() ? '' : `<div id="lsel">${lessonPanel(sel)}</div>`}
      <div class="cols">${kid() && n < 2 ? between() : `<section class="today"><h2>Today's plan</h2><p class="sub">About ${kid() ? 5 : 15} minutes. Finish ${d.weakDue ? 'everything' : 'all three'} for bonus stars.</p><ul class="plan">
        ${[...(d.weakDue ? [['weak', 'Brush up', weakLine(d), '#/review']] : []), ['warm', 'Warm up', song.get(d.warmId).title, '#/song/' + d.warmId], ['review', 'Polish', song.get(d.reviewId).title, '#/song/' + d.reviewId], ['game', 'Play a game', g.name, '#/game/' + g.id]].map(([k, a, b, href]) => `<li class="${d[k] ? 'did' : ''}"><a href="${href}"><i aria-hidden="true"></i><span><b>${a}</b>${esc(b)}</span><em>${d[k] ? 'Done' : 'Start'}</em></a></li>`).join('')}</ul></section>`}
        <section class="weekbox"><h2>This week</h2><div class="week">${w.map((x) => `<div class="${x.ok ? 'ok' : ''}${x.today ? ' today' : ''}"><i></i><span>${'MTWTFSS'[(x.d.getDay() + 6) % 7]}</span></div>`).join('')}</div>
          <p>${ok >= q.goalDays ? `You've reached your goal of ${q.goalDays} days. Anything more is a bonus.` : `${ok} of ${q.goalDays} practice days. ${ok ? 'Rest days are part of the plan.' : 'Two minutes is enough to count.'}`}</p>
          <dl class="facts"><div><dt>Today</dt><dd>${min} min</dd></div><div><dt>Goal weeks in a row</dt><dd>${run}</dd></div><div><dt>Stars</dt><dd>${q.stars}</dd></div></dl></section></div></div>`;
    let tm = [];
    main.querySelector('.course').addEventListener('click', (e) => { const b = e.target.closest('.ckey'); if (!b) return; const l = L.list.find((x) => x.id === b.dataset.l); S.ensure(); S.playNote(TUNE[l.n - 1], .7, .7); main.querySelectorAll('.ckey').forEach((k) => k.classList.toggle('sel', k === b)); document.getElementById('lsel').innerHTML = lessonPanel(l); if (kid()) autoSpeak(l.title); });
    main.querySelector('.tune').addEventListener('click', () => { tm.forEach(clearTimeout); tm = playTune(main); });
    return () => tm.forEach(clearTimeout);
  }
  const weakLine = (d) => { const a = R.due(); return a.length ? a.slice(0, 2).map(R.describe).join(', ') + (a.length > 2 ? ` and ${a.length - 2} more` : '') : d.weak ? 'All caught up' : 'Nothing left to review'; };
  function between() {
    const done = X.FIRST.filter((s, i) => { const l = L.list[s.lesson - 1], k = X.FIRST.filter((y, j) => j < i && y.lesson === s.lesson).length; return p().lessons[l.id] || sess(l).n > k; }), last = done[done.length - 1];
    return `<section class="today"><h2>Between sessions</h2><p>${last ? esc(last.between) : 'Two short sessions a week is plenty to begin with. On the other days, let them play for fun.'}</p><ul class="plan">${[['Play for fun', 'Free play', '#/play'], ['Listening game', 'Bear, cat or bird?', '#/game/ear']].map(([a, b, h]) => `<li><a href="${h}"><i aria-hidden="true"></i><span><b>${a}</b>${b}</span><em>Start</em></a></li>`).join('')}</ul></section>`;
  }
  function playTune(root) {
    S.ensure(); const ls = L.list.filter((l) => p().lessons[l.id]); return ls.map((l, i) => setTimeout(() => { S.playNote(TUNE[l.n - 1], .5, .8); const k = root.querySelector(`.ckey[data-l="${l.id}"]`); if (k) { k.classList.add('ring'); setTimeout(() => k.classList.remove('ring'), 330); } }, i * 360));
  }

  /* ---- lessons ---- */
  const KIND = { card: 'Learn', quiz: 'Check', find: 'Find', ear: 'Listen', rhythm: 'Rhythm', read: 'Read', chord: 'Chords', pattern: 'Pattern', echo: 'Echo', create: 'Create', off: 'Move', song: 'Play', concert: 'Concert', wiggle: 'Fingers', piano: 'Piano' };
  const stepTitle = (s) => s.h || (s.t === 'quiz' ? 'Quick check' : KIND[s.t]);
  function lesson(n) {
    const l = L.list[n - 1]; if (!l) return notFound(); const u = unit(l), at = p().at[l.id] || 0, d = p().lessons[l.id];
    main.innerHTML = `<div class="wrap lesson-home" style="--u:${u.color}"><a class="back" href="#/">All lessons</a><header class="lhead"><h1>${esc(l.title)}</h1><p class="lead">${esc(l.goal)}</p><p>${esc(l.why)}</p>${kid() ? `<p>For ages 4 to 6 this lesson is split into ${X.sessions(l).length} short sessions. Do one a day, with a grown-up beside you.</p>` : `<div class="row"><a class="btn big" href="#/lesson/${n}/${at && !d ? at + 1 : 1}">${at && !d ? 'Carry on from step ' + (at + 1) : d ? 'Start again' : 'Start lesson ' + n}</a>${d ? stars(d.stars) : ''}</div>`}</header>
      <div class="cols lesson-cols"><section><h2>What you'll do</h2><ol class="outline">${kid() ? X.sessions(l).map((s, i) => `<li class="${d || i < sess(l).n ? 'did' : ''}"><a href="#/session/${n}/${i + 1}/1"><span>Day ${i + 1}</span>${esc(s.title)}</a></li>`).join('') : l.steps.map((s, i) => `<li class="${d || i < at ? 'did' : ''}"><a href="#/lesson/${n}/${i + 1}"><span>${KIND[s.t]}</span>${esc(stepTitle(s))}</a></li>`).join('')}</ol></section>
      <aside><h2>Words to know</h2><dl class="words">${l.words.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>
      <h2>Practice at home</h2>${homeList(l)}</aside></div>
      <details class="teach"><summary>Teaching notes for this lesson</summary><div class="teach-in"><div><h3>What to say</h3><ul>${l.teach.say.map((x) => `<li>${esc(x)}</li>`).join('')}</ul></div><div><h3>Ages 4 to 6</h3><p>${esc(l.teach.child)}</p></div><div><h3>Teens and adults</h3><p>${esc(l.teach.adult)}</p></div><div><h3>Small groups</h3><p>${esc(l.teach.group)}</p></div><div><h3>If they struggle</h3><p>${esc(l.teach.fix)}</p></div></div></details></div>`;
    bindHome(l); return null;
  }
  const homeList = (l) => `<ul class="checks">${l.practice.map((x, i) => `<li><label><input type="checkbox" data-h="${i}" ${(p().home[l.id] || [])[i] ? 'checked' : ''}><span>${esc(x)}</span></label></li>`).join('')}</ul>`;
  function bindHome(l) { main.querySelectorAll('[data-h]').forEach((c) => c.addEventListener('change', () => { const a = p().home[l.id] = p().home[l.id] || []; a[c.dataset.h] = c.checked; St.save(); })); }

  const results = {};
  const step = (n, k) => { const l = L.list[n - 1]; return l ? runStep({ l, steps: l.steps, id: l.id, k, base: `#/lesson/${n}/`, close: '#/lesson/' + n, end: 'Finish lesson', finish: () => finishLesson(l) }) : notFound(); };
  const session1 = (n, m, k) => { const l = L.list[n - 1], z = l && X.sessions(l)[m - 1]; return z ? runStep({ l, steps: z.steps, id: `${l.id}s${m}`, k, base: `#/session/${n}/${m}/`, close: '#/', end: 'All done', grown: k === 1 ? z.grown : '', finish: () => finishSession(l, m) }) : notFound(); };
  let revSteps = null;
  function review(k) {
    if (k === 1 || !revSteps) revSteps = R.build(kid());
    if (!revSteps.length) { main.innerHTML = '<div class="wrap"><h1>Nothing to review</h1><p class="lead">When something goes wrong in a lesson, it comes back here a day later, then after three days, a week and two weeks.</p><a class="btn" href="#/">Go home</a></div>'; return null; }
    return runStep({ l: L.list[Math.min(23, St.lessonsDone())], steps: revSteps, id: 'review', k, base: '#/review/', close: '#/', end: 'Finish review', finish: () => { const left = R.due().length; revSteps = null; tick('weak'); addStars(1); St.save(); rewards(); toast(`<b>Review done</b><span>${left ? 'The rest comes back tomorrow.' : 'You\'re all caught up.'}</span>`); location.hash = '#/'; } });
  }
  function runStep(z) {
    const { l, steps, k } = z, s = steps[k - 1]; if (!s) return notFound(); const u = unit(l), i = k - 1, last = i === steps.length - 1;
    if (i === 0) results[z.id] = {}; const got = results[z.id] = results[z.id] || {};
    main.innerHTML = `<div class="stage" style="--u:${u.color}"><div class="stage-top"><a class="close" href="${z.close}" aria-label="Leave the lesson"></a><div class="strip" role="progressbar" aria-valuemin="1" aria-valuemax="${steps.length}" aria-valuenow="${k}" aria-label="Lesson progress">${steps.map((_, j) => `<i class="${j < i ? 'did' : j === i ? 'now' : ''}"></i>`).join('')}</div><button class="btn small ghost aloud">Read aloud</button></div>
      <div class="stage-body"><h1>${esc(stepTitle(s))}</h1>${z.grown ? `<p class="grown"><b>For the grown-up:</b> ${esc(z.grown)}</p>` : ''}<div class="act act-${s.t}"></div></div>
      <div class="stage-foot"><a class="btn ghost" href="${i ? z.base + i : z.close}">Back</a><button class="btn big next">${last ? z.end : 'Next'}</button></div></div>`;
    const nx = main.querySelector('.next'), el = main.querySelector('.act'); let finished = false;
    const words = kid() && s.k ? s.k : s.p || (s.t === 'song' ? window.Songs.get(s.id).about : stepTitle(s));
    const aloud = main.querySelector('.aloud'); if (!('speechSynthesis' in window)) aloud.hidden = true; aloud.addEventListener('click', () => speak(stepTitle(s) + '. ' + words));
    const skipText = () => { nx.textContent = finished ? (last ? z.end : 'Next') : 'Skip for now'; nx.classList.toggle('ghost', !finished); };
    const c = ctx({ done(r) { finished = true; if (r) got[i] = r.total ? r.right / r.total : 1; skipText(); } });
    const off = Act.run[s.t](el, s, c); skipText();
    if (s.t === 'card' || s.t === 'off' || (kid() && ['create', 'piano'].includes(s.t))) autoSpeak(words);
    if (z.id !== 'review') { p().at[z.id] = i; St.save(); }
    nx.addEventListener('click', () => { if (last) z.finish(); else { if (z.id !== 'review') p().at[z.id] = i + 1; St.save(); location.hash = z.base + (k + 1); } });
    return () => { off && off(); if ('speechSynthesis' in window) speechSynthesis.cancel(); };
  }
  /* How much was tried, and how much of that went well. The piano step is a bonus. */
  function score(steps, r) {
    const need = steps.map((s, i) => (['card', 'off', 'wiggle', 'piano'].includes(s.t) || (s.t === 'song' && s.mode === 'listen') ? null : i)).filter((i) => i !== null);
    const did = need.filter((i) => i in r), avg = did.length ? did.reduce((a, i) => a + r[i], 0) / did.length : 0, share = need.length ? did.length / need.length : 1;
    return share >= .75 && (avg >= .75 || !need.length) ? 3 : share >= .5 ? 2 : 1;
  }
  function finishSession(l, m) {
    const all = X.sessions(l), s = all[m - 1], z = sess(l), id = `${l.id}s${m}`, st = score(s.steps, results[id] || {}), fresh = m > z.n;
    z.got[m - 1] = Math.max(st, z.got[m - 1] || 0); z.last = St.dayKey(); delete p().at[id]; if (fresh) z.n = m;
    if (m === all.length && z.n >= all.length) { const g = z.got.filter(Boolean); finishLesson(l, Math.round(g.reduce((a, b) => a + b, 0) / g.length)); return; }
    if (cleanup) { cleanup(); cleanup = null; } if (fresh) addStars(1); St.save(); S.chime('win');
    main.innerHTML = `<div class="fallboard finish"><div class="fb-in"><h1>All done for today</h1><p>${esc(s.title)}: finished!</p>${stars(st)}<p class="dots" aria-hidden="true">${all.map((_, j) => `<i class="${j < z.n ? 'on' : ''}"></i>`).join('')}</p><p>${plural(all.length - z.n, 'more session')} to light key ${l.n}.</p></div></div>
      <div class="wrap narrow center-text" style="--u:${unit(l).color}"><h2>Before next time</h2><p class="lead">${esc(s.between)}</p><p class="sub">Stopping while it's still fun is what brings them back.</p><div class="row center"><a class="btn big" href="#/">Finish</a></div></div>`;
    rewards(); chrome(); scrollTo(0, 0); autoSpeak('All done for today! Well played.');
  }
  function finishLesson(l, given) {
    if (cleanup) { cleanup(); cleanup = null; }
    const st = given || score(l.steps, results[l.id] || {}), old = p().lessons[l.id], first = !old;
    p().lessons[l.id] = { date: St.dayKey(), stars: Math.max(st, old ? old.stars : 0) }; delete p().at[l.id]; addStars(old ? Math.max(0, st - old.stars) : st + 1); St.save();
    const u = unit(l), nx = L.list[l.n];
    main.innerHTML = `<div class="fallboard finish"><div class="fb-in"><h1>${first ? `Key ${l.n} is lit` : 'Played again, a little better'}</h1><p>${first ? 'Listen: your tune just grew by one note.' : 'Going back over a lesson is how it sticks.'}</p>${stars(st)}<div class="row center"><button class="btn brass tune">Hear my tune</button></div></div>${course(l.id)}</div>
      <div class="wrap" style="--u:${u.color}"><div class="cols"><section><h2>Practice at home</h2><p class="sub">Tick these off before the next lesson.</p>${homeList(l)}</section><section><h2>${nx ? 'Coming up' : 'You finished the course'}</h2>${nx ? `<p><b>${nx.n}. ${esc(nx.title)}</b></p><p>${esc(nx.why)}</p><p class="sub">${kid() ? 'Tomorrow is a perfect day for it. Short lessons work best.' : 'Leave a few days of practice first if you can. Skills settle while you rest.'}</p><div class="row"><a class="btn" href="#/">Done for today</a><a class="btn ghost" href="#/lesson/${nx.n}">Look ahead</a></div>` : '<p>Twenty-four lessons, four concerts and a piece of your own. Print your certificate, then set a goal for the next three months.</p><div class="row"><a class="btn" href="#/certificate">See my certificate</a></div>'}</section></div></div>`;
    bindHome(l); let tm = []; const go = () => { tm.forEach(clearTimeout); tm = playTune(main); };
    main.querySelector('.tune').addEventListener('click', go); main.querySelector('.course').addEventListener('click', (e) => { const b = e.target.closest('.ckey'); if (b) location.hash = '#/lesson/' + b.dataset.l.slice(1); });
    if (first) { const k = main.querySelector(`.ckey[data-l="${l.id}"]`); k.classList.add('fresh'); } tm.push(setTimeout(go, 500)); rewards(); chrome(); scrollTo(0, 0); autoSpeak(first ? 'You did it! You lit a new key.' : 'Well done!');
    cleanup = () => tm.forEach(clearTimeout);
  }

  /* ---- songs ---- */
  function songs() {
    const q = p(), n = St.lessonsDone();
    main.innerHTML = `<div class="wrap"><h1>Songs</h1><p class="lead">Every piece in the course, plus the warm-ups. Three stars means you can play it in time.</p>${L.units.map((u) => `<section class="songset" style="--u:${u.color}"><h2>${['First songs', 'Reading and two hands', 'Chords and new keys', 'Fluent playing'][u.n - 1]}</h2><ul>${window.Songs.list.filter((s) => s.level === u.n && (!s.kid || kid())).map((s) => { const r = q.songs[s.id] || {}; return `<li><a href="#/song/${s.id}"><span class="nm">${esc(s.title)}</span><span class="kd">${esc(s.kind)}${s.R.length && s.L.length ? ', two hands' : ''}</span>${s.lesson > n + 1 && !r.plays ? `<span class="tag">Lesson ${s.lesson}</span>` : `<span class="tag plain">${r.best ? r.best + '% best' : r.plays ? 'Started' : 'New'}</span>`}${stars(r.stars || 0)}</a></li>`; }).join('')}</ul></section>`).join('')}</div>`; return null;
  }
  function song(id) {
    const s = window.Songs.get(id); if (!s) return notFound(); const r = p().songs[id] || {};
    main.innerHTML = `<div class="wrap wide"><a class="back" href="#/songs">All songs</a><div class="shead"><div><h1>${esc(s.title)}</h1><p>${esc((kid() && s.kidAbout) || s.about)}${s.by ? ` <span class="by">${esc(s.by)}</span>` : ''}</p></div>${stars(r.stars || 0)}</div><div class="slot"></div>${listenHelp()}</div>`;
    const P = window.Player.mount(main.querySelector('.slot'), s, { track: true, kid: kid(), settings: p().settings, onResult: (x) => { recordSong(id, x); main.querySelector('.shead .stars').outerHTML = stars((p().songs[id] || {}).stars || 0); chrome(); } });
    bindListen(); return () => P.destroy();
  }
  const listenHelp = () => `<div class="connect"><div><b>Playing a real piano?</b> <span class="micmsg">${S.micOn() ? 'Listening to your piano.' : 'Let the app hear it, or plug in a MIDI keyboard.'}</span></div><div class="row"><button class="btn small ghost micb">${S.micOn() ? 'Stop listening' : 'Use my microphone'}</button><button class="btn small ghost midib">Connect MIDI</button></div></div>`;
  function bindListen() {
    const m = main.querySelector('.micmsg'), b = main.querySelector('.micb');
    b.addEventListener('click', async () => { if (S.micOn()) { S.disableMic(); b.textContent = 'Use my microphone'; m.textContent = 'Microphone off.'; return; } const r = await S.enableMic(); m.textContent = r.msg; if (r.ok) b.textContent = 'Stop listening'; });
    main.querySelector('.midib').addEventListener('click', async () => { S.ensure(); m.textContent = (await S.enableMidi()).msg; });
  }

  /* ---- games ---- */
  function games() {
    main.innerHTML = `<div class="wrap"><h1>Games</h1><p class="lead">Five minutes here makes the lessons easier.</p><ul class="games">${GAMES.map((g) => `<li><a href="#/game/${g.id}"><h2>${g.name}</h2><p>${g.about}</p><span>${g.id in p().games ? `Best: ${p().games[g.id]}${g.id === 'echo' ? ' rounds' : ' of ' + (g.id === 'rhythm' ? 5 : 10)}` : 'Not played yet'}</span></a></li>`).join('')}</ul></div>`; return null;
  }
  const pickN = (a, n) => { const o = []; let l = null; while (o.length < n) { let x; do { x = a[Math.floor(Math.random() * a.length)]; } while (x === l && a.length > 1); o.push(x); l = x; } return o; };
  function gameStep(id, lv) {
    if (id === 'keys') return lv === 0 ? { t: 'find', targets: pickN(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4'], 10), anyOct: true, plain: true } : lv === 1 ? { t: 'find', targets: pickN(['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C#4', 'D#4', 'F#4', 'G#4', 'A#4'], 10), anyOct: true, plain: true } : { t: 'find', targets: pickN(['C3', 'E3', 'F3', 'A3', 'B3', 'C4', 'D4', 'F4', 'G4', 'A4'], 10), exact: true, plain: true, from: 'C3', to: 'B4' };
    if (id === 'read') return { t: 'read', n: 10, pool: [['C4', 'G4', 'F3'], ['C3', 'D3', 'E3', 'F3', 'G3', 'C4', 'D4', 'E4', 'F4', 'G4'], ['G2', 'A2', 'B2', 'C3', 'D3', 'E3', 'F3', 'G3', 'A3', 'B3', 'C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5', 'D5', 'E5']][lv], ...(lv === 2 ? { from: 'G2', to: 'E5' } : {}) };
    if (id === 'ear') return { t: 'ear', n: 10, kind: [kid() ? ['animal'] : ['highlow', 'chordnote'], ['stepskip', 'touch'], ['majmin']][lv] };
    if (id === 'rhythm') return { t: 'rhythm', bpm: [72, 76, 100][lv], pat: pickN([['q q q q', 'q q h', 'h q q', 'h h', 'q h q'], ['e q q q', 'q e e q', 'q r q q', 'e e h', 'h r q', 'q q r q', 'e q e q'], ['e e e q', 'r q e q', 'e q r e', 'q e e e', 'e e r q', 'q r e e']][lv], 5) };
    if (id === 'echo') return { t: 'echo', rounds: 12, endless: true, notes: [['C4', 'D4', 'E4'], ['C4', 'D4', 'E4', 'F4', 'G4'], ['C4', 'D4', 'E4', 'F4', 'G4', 'A4', 'B4', 'C5']][lv], p: 'Three slips end the game.' };
    return { t: 'chord', inv: true, seq: pickN([['C', 'G'], ['C', 'F', 'G'], ['C', 'F', 'G', 'Am']][lv], 10) };
  }
  function game(id) {
    const g = GAMES.find((x) => x.id === id); if (!g) return notFound(); let off = null, lv = Math.min(2, p().games[id + 'Lv'] || 0);
    main.innerHTML = `<div class="wrap wide"><a class="back" href="#/games">All games</a><h1>${g.name}</h1><div class="seg lv" role="group" aria-label="Level">${g.levels.map((x, i) => `<button data-lv="${i}">${x}</button>`).join('')}</div><div class="act gameact"></div><div class="over" hidden></div>${id === 'rhythm' || id === 'ear' ? '' : listenHelp()}</div>`;
    const over = main.querySelector('.over');
    const start = () => { if (off) off(); over.hidden = true; main.querySelectorAll('[data-lv]').forEach((b) => b.setAttribute('aria-pressed', Number(b.dataset.lv) === lv)); p().games[id + 'Lv'] = lv; const s = gameStep(id, lv);
      const end = (r) => { const best = p().games[id] || 0, sc = r.right; if (sc > best) p().games[id] = sc; tick('game'); const full = id === 'echo' ? sc >= 6 : r.total && sc >= r.total * .9; if (sc > best) addStars(1); St.save(); rewards(); chrome(); over.hidden = false; over.innerHTML = `<p><b>${id === 'echo' ? plural(sc, 'round') : `${sc} of ${r.total}`}</b>${sc > best && best ? ' A new best.' : ''}${full && lv < 2 ? ' You\'re ready for the next level.' : ''}</p><div class="row"><button class="btn again">Play again</button>${full && lv < 2 ? '<button class="btn ghost up">Next level</button>' : ''}<a class="btn ghost" href="#/">Home</a></div>`; over.querySelector('.again').addEventListener('click', start); const up = over.querySelector('.up'); if (up) up.addEventListener('click', () => { lv++; start(); }); over.scrollIntoView({ block: 'nearest', behavior: 'smooth' }); };
      off = Act.run[s.t](main.querySelector('.gameact'), s, ctx({ done: end })); };
    main.querySelector('.lv').addEventListener('click', (e) => { const b = e.target.closest('[data-lv]'); if (b) { lv = Number(b.dataset.lv); start(); } });
    start(); if (main.querySelector('.micb')) bindListen(); return () => off && off();
  }

  /* ---- free play ---- */
  const soundPick = () => `<div class="sounds" role="group" aria-label="Sound">${Object.entries(S.SOUNDS).map(([k, s]) => `<button data-snd="${k}" ${s.cost > p().stars ? 'disabled' : ''} aria-pressed="${p().settings.sound === k}">${s.name}${s.cost > p().stars ? `<small>${s.cost} stars</small>` : ''}</button>`).join('')}</div>`;
  function bindSounds() { const b = main.querySelector('.sounds'); b.addEventListener('click', (e) => { const x = e.target.closest('[data-snd]'); if (!x) return; p().settings.sound = x.dataset.snd; S.setSound(x.dataset.snd); St.save(); b.querySelectorAll('button').forEach((y) => y.setAttribute('aria-pressed', y === x)); [60, 64, 67].forEach((n, i) => S.playNote(n, .5, .6, S.now() + i * .12)); }); }
  function free() {
    main.innerHTML = `<div class="wrap wide"><h1>Free play</h1><p class="lead">No score and no wrong notes. Play along with a loop, or record something new.</p>${soundPick()}<div class="freebar"><div class="seg" role="group" aria-label="Play along with"><button data-loop="">No loop</button><button data-loop="black">Black key jam</button><button data-loop="pop">Four chords</button><button data-loop="blues">Blues</button></div><div class="metro"><button class="btn small ghost metrob">Metronome</button><label class="tempo"><input type="range" min="40" max="160" value="80" aria-label="Metronome speed"><output>80</output></label></div></div><div class="act"></div>${listenHelp()}</div>`;
    let stopL = null, iv = null, mt = 0, mb = 0; const small = innerWidth < 700, sl = main.querySelector('.tempo input');
    const off = Act.run.create(main.querySelector('.act'), { h: 'Free play', p: matchMedia('(hover: hover)').matches ? 'Computer keys work too: A to K are the white keys, and W, E, T, Y, U are the black keys.' : 'Use as many fingers as you like.', secs: 300, from: small ? 'C4' : 'C3', to: small ? 'E5' : 'C5' }, ctx({ kid: false }));
    const loop = (k) => { if (stopL) stopL(); stopL = null; main.querySelectorAll('[data-loop]').forEach((b) => b.setAttribute('aria-pressed', b.dataset.loop === k)); const P = window.Piano.current(); P.keys.forEach((e, n) => e.classList.toggle('glow', k === 'black' ? T.isBlack(n) : k === 'blues' ? [0, 3, 5, 6, 7, 10].includes(n % 12) : false)); if (k) { S.ensure(); stopL = Act.backing(k); } };
    main.querySelectorAll('[data-loop]').forEach((b) => b.addEventListener('click', () => loop(b.dataset.loop))); loop('');
    const mstop = () => { clearInterval(iv); iv = null; main.querySelector('.metrob') && (main.querySelector('.metrob').textContent = 'Metronome'); };
    main.querySelector('.metrob').addEventListener('click', () => { if (iv) { mstop(); return; } S.ensure(); mt = S.now() + .1; mb = 0; main.querySelector('.metrob').textContent = 'Stop'; iv = setInterval(() => { while (mt < S.now() + .15) { S.click(mb++ % 4 === 0, mt); mt += 60 / sl.value; } }, 40); });
    sl.addEventListener('input', () => { main.querySelector('.tempo output').textContent = sl.value; }); bindSounds(); bindListen();
    return () => { if (stopL) stopL(); clearInterval(iv); off(); };
  }

  /* ---- progress ---- */
  function progress() {
    const q = p(), all = Object.values(q.days).reduce((a, d) => a + St.total(d), 0), done = St.lessonsDone(), weeks = [-4, -3, -2, -1, 0].map((i) => St.week(i));
    const hm = (s) => { const m = Math.floor(s / 60); return m < 60 ? m + ' min' : Math.floor(m / 60) + ' h ' + (m % 60) + ' min'; };
    main.innerHTML = `<div class="wrap"><h1>${esc(q.name)}'s progress</h1><dl class="facts big"><div><dt>Lessons finished</dt><dd>${done} of 24</dd></div><div><dt>Time practiced</dt><dd>${hm(all)}</dd></div><div><dt>Stars</dt><dd>${q.stars}</dd></div><div><dt>Goal weeks in a row</dt><dd>${St.weekRun()}</dd></div></dl>
      <div class="cols"><section><h2>Last five weeks</h2><table class="cal"><thead><tr>${['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'].map((d) => `<th>${d}</th>`).join('')}</tr></thead><tbody>${weeks.map((w) => `<tr>${w.map((d) => `<td class="${d.future ? 'fut' : ''}${d.today ? ' today' : ''}" data-l="${d.sec >= 1800 ? 3 : d.sec >= 600 ? 2 : d.sec >= 120 ? 1 : 0}" title="${d.k}: ${Math.floor(d.sec / 60)} min"><span>${d.d.getDate()}</span></td>`).join('')}</tr>`).join('')}</tbody></table>
        <form class="addmin"><label for="mins">Practiced away from the app?</label><div class="row"><input id="mins" type="number" min="1" max="300" value="15" inputmode="numeric"><button class="btn small">Add minutes</button></div></form></section>
      <section><h2>Badges</h2><ul class="badges">${St.BADGES.map(([id, n, how]) => `<li class="${q.badges[id] ? 'got' : ''}"><i aria-hidden="true"></i><div><b>${n}</b><span>${how}</span></div></li>`).join('')}</ul></section></div>
      <section><h2>Your recordings</h2>${q.takes.length ? `<ul class="takes">${q.takes.map((t) => `<li data-id="${t.id}"><input value="${esc(t.name)}" aria-label="Recording name" maxlength="60"><span>${t.date}</span><button class="btn small ghost tplay">Play</button><button class="btn small ghost tdel">Delete</button></li>`).join('')}</ul>` : '<p>Nothing here yet. Record something in <a href="#/play">Free play</a>, and keep the ones you like.</p>'}</section>
      <section><h2>Certificate</h2>${done === 24 ? '<p>You have finished every lesson.</p><a class="btn" href="#/certificate">See my certificate</a>' : `<p>Finish all 24 lessons to earn a certificate you can print. ${plural(24 - done, 'lesson')} to go.</p>`}</section></div>`;
    let stop = null; main.querySelector('.addmin').addEventListener('submit', (e) => { e.preventDefault(); const m = Math.min(300, Math.max(1, Number(main.querySelector('#mins').value) || 0)); St.addPiano(m); rewards(); route(); toast(`<b>${plural(m, 'minute')} added</b>`); });
    main.querySelectorAll('.takes li').forEach((li) => { const t = q.takes.find((x) => x.id === Number(li.dataset.id)), b = li.querySelector('.tplay'); li.querySelector('input').addEventListener('change', (e) => { t.name = e.target.value.trim() || 'My recording'; St.save(); });
      b.addEventListener('click', () => { if (stop) { stop(); stop = null; const was = b.textContent === 'Stop'; main.querySelectorAll('.tplay').forEach((x) => { x.textContent = 'Play'; }); if (was) return; } b.textContent = 'Stop'; stop = Act.playTake(t, () => { b.textContent = 'Play'; stop = null; }); });
      const del = li.querySelector('.tdel'); del.addEventListener('click', () => { if (del.dataset.sure) { q.takes = q.takes.filter((x) => x !== t); St.save(); route(); } else { del.dataset.sure = 1; del.textContent = 'Delete for good?'; } }); });
    return () => stop && stop();
  }
  function certificate() {
    if (St.lessonsDone() < 24) { location.hash = '#/progress'; return null; }
    main.innerHTML = `<div class="wrap"><div class="cert"><h1>Certificate of Completion</h1><p>This certifies that</p><h2>${esc(p().name)}</h2><p>has completed all 24 lessons of the Piano Studio course<br>and performed in four concerts</p><div class="sig"><span>${new Date(p().lessons.L24.date + 'T12:00').toLocaleDateString(undefined, { year: 'numeric', month: 'long', day: 'numeric' })}<small>Date</small></span><span>&nbsp;<small>Teacher</small></span></div></div><div class="row center noprint"><button class="btn big print">Print certificate</button><a class="btn ghost" href="#/progress">Back</a></div></div>`;
    main.querySelector('.print').addEventListener('click', () => print()); return null;
  }

  /* ---- settings, learners, teaching ---- */
  const GROUPS = [['child', 'Ages 4 to 6', 'Short words, read aloud, colored keys'], ['kid', 'Ages 7 to 12', 'Full lessons with extra help'], ['adult', 'Teen or adult', 'Full lessons and explanations']];
  const learnerForm = (first) => `<form class="newl"><label for="nm">${first ? 'What\'s your name?' : 'Learner\'s name'}</label><input id="nm" required maxlength="24" autocomplete="off"><fieldset><legend>Who is it for?</legend>${GROUPS.map(([k, a, b], i) => `<label class="opt"><input type="radio" name="g" value="${k}" ${i === 2 ? 'checked' : ''}><span><b>${a}</b>${b}</span></label>`).join('')}</fieldset><button class="btn big">${first ? 'Start playing' : 'Add learner'}</button></form>`;
  function bindForm() { main.querySelector('.newl').addEventListener('submit', (e) => { e.preventDefault(); const n = main.querySelector('#nm').value.trim(); if (!n) return; S.ensure(); St.create(n, main.querySelector('[name=g]:checked').value); applySettings(); if (location.hash === '#/' || !location.hash || /^#\/(lesson|session|song)\//.test(location.hash)) route(); else location.hash = '#/'; }); }
  function welcome() {
    top.hidden = nav.hidden = true;
    main.innerHTML = `<div class="welcome"><div class="fallboard"><div class="fb-in"><h1>Piano Studio</h1><p>Learn the piano one key at a time. Try it now: press any key.</p></div><div class="felt solo"></div><div class="dock wdock"></div></div><div class="wrap narrow">${learnerForm(true)}<p class="sub">Your progress stays on this device. No account is needed. <a class="inst">How to install the app</a></p></div></div>`;
    const P = new window.Piano(main.querySelector('.dock'), { from: 'C4', to: innerWidth < 700 ? 'C5' : 'C6', labels: true, colors: true }); bindForm(); const ins = main.querySelector('.inst'); ins.href = '#/install';  return () => P.destroy();
  }
  function settings() {
    const q = p(), s = q.settings, chk = (k, a, b) => `<label class="tog"><input type="checkbox" data-s="${k}" ${s[k] ? 'checked' : ''}><span><b>${a}</b>${b}</span></label>`;
    main.innerHTML = `<div class="wrap"><h1>Settings</h1><div class="cols"><section><h2>For ${esc(q.name)}</h2>${chk('labels', 'Letter names on keys', 'Turn off when you know them')}${chk('colors', 'Colored keys', 'Matches the song pictures')}${chk('readAloud', 'Read lessons aloud', 'Helpful for young children')}
      <label class="field">Lesson style<select data-group>${GROUPS.map(([k, a]) => `<option value="${k}" ${q.group === k ? 'selected' : ''}>${a}</option>`).join('')}</select></label><label class="field">Practice days each week<select data-goal>${[2, 3, 4, 5, 6, 7].map((n) => `<option ${q.goalDays === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label><label class="field">Volume<input type="range" min="0" max="1" step=".05" value="${S.state.volume}" data-vol></label><h3>Sound</h3>${soundPick()}</section>
      <section><h2>Learners</h2><ul class="learners">${Object.entries(St.db.profiles).map(([id, x]) => `<li class="${id === St.db.active ? 'on' : ''}"><span><b>${esc(x.name)}</b>${GROUPS.find((g) => g[0] === x.group)[1]}, ${plural(Object.keys(x.lessons).length, 'lesson')} finished</span>${id === St.db.active ? '<em>Learning now</em>' : `<button class="btn small ghost" data-use="${id}">Switch</button>`}<button class="btn small ghost" data-del="${id}">Remove</button></li>`).join('')}</ul><details><summary>Add a learner</summary>${learnerForm(false)}</details>
      <h2>Your piano</h2>${listenHelp()}<h2>Help</h2><div class="row"><a class="btn small ghost" href="#/install">Install on this device</a><a class="btn small ghost" href="#/teach">Teaching guide</a></div><p class="sub">Version ${V}</p><h2>Backup</h2><p>Progress is stored only in this browser. Save a backup before you clear your browser data or change devices.</p><div class="row"><button class="btn small exp">Save a backup</button><label class="btn small ghost">Restore a backup<input type="file" accept="application/json,.json" class="imp" hidden></label></div><p class="impmsg" aria-live="polite"></p></section></div></div>`;
    bindSounds(); bindListen(); bindForm();
    main.querySelectorAll('[data-s]').forEach((c) => c.addEventListener('change', () => { s[c.dataset.s] = c.checked; St.save(); }));
    main.querySelector('[data-group]').addEventListener('change', (e) => { q.group = e.target.value; St.save(); }); main.querySelector('[data-goal]').addEventListener('change', (e) => { q.goalDays = Number(e.target.value); St.save(); }); main.querySelector('[data-vol]').addEventListener('input', (e) => S.setVolume(Number(e.target.value)));
    main.querySelectorAll('[data-use]').forEach((b) => b.addEventListener('click', () => { St.use(b.dataset.use); applySettings(); location.hash = '#/'; }));
    main.querySelectorAll('[data-del]').forEach((b) => b.addEventListener('click', () => { if (!b.dataset.sure) { b.dataset.sure = 1; b.textContent = 'Erase all progress?'; return; } St.remove(b.dataset.del); if (!p()) { location.hash = '#/'; route(); } else { applySettings(); route(); } }));
    main.querySelector('.exp').addEventListener('click', () => { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([St.dump()], { type: 'application/json' })); a.download = `piano-studio-backup-${St.dayKey()}.json`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2000); });
    main.querySelector('.imp').addEventListener('change', async (e) => { const f = e.target.files[0], m = main.querySelector('.impmsg'); if (!f) return; try { St.restore(await f.text()); applySettings(); route(); toast('<b>Backup restored</b>'); } catch (x) { m.textContent = 'That file isn\'t a Piano Studio backup. Choose the .json file you saved from this page.'; } });
    return null;
  }
  function teach() {
    main.innerHTML = `<div class="wrap prose"><h1>Teaching with Piano Studio</h1><p class="lead">You can teach a family member or friend with this app, even if you are only a few lessons ahead. Play each lesson through yourself first.</p>
      <h2>Teach each new skill in four moves</h2><ol><li><b>Show.</b> Play it once without talking.</li><li><b>Together.</b> Play or count along with them.</li><li><b>Alone.</b> They try while you stay quiet.</li><li><b>Feedback.</b> One thing done well, then one thing to fix.</li></ol>
      <h2>Fit the pace to the learner</h2><table class="plain"><thead><tr><th>Learner</th><th>Lesson length</th><th>Pace</th></tr></thead><tbody><tr><td>Ages 4 to 6</td><td>10 to 15 minutes, twice a week, with you beside them</td><td>One short session at a time. Two or three weeks per lesson, so Units 1 and 2 can take a year</td></tr><tr><td>Ages 7 to 12</td><td>30 minutes</td><td>One or two weeks per lesson</td></tr><tr><td>Teens and adults</td><td>45 minutes</td><td>One week per lesson</td></tr><tr><td>Two to four friends</td><td>45 to 60 minutes</td><td>One week per lesson, rotating player, counter, clapper and listener</td></tr></tbody></table>
      <h2>Ages 4 to 6 get their own path</h2><p>Choose <b>Ages 4 to 6</b> when you add the learner. Lessons 1 and 2 become eight sessions that follow the First month plan in the printed guide, and every later lesson is split the same way. The app suggests stopping after one new session a day.</p>
      <h2>Play together</h2><p>Every tune has an easy second part. Choose <b>${kid() ? 'With a grown-up' : 'Two players'}</b> above the music and take the keys marked with a dot, or choose <b>With the app</b> and it plays them for you.</p>
      <h2>Let mistakes come back</h2><p>Whatever goes wrong is saved and returns as <b>Brush up</b> on the home page after 1, 3, 7 and 16 days.</p>
      <h2>Say something they can use</h2><p>"You kept the beat steady all the way through" teaches more than "Good job". Correct one thing at a time, in this order: rhythm, notes, hand shape, expression.</p>
      <h2>Screen and piano</h2><p>The app is for learning and checking. Real progress happens at a piano or full-size keyboard, so finish each lesson by playing the pieces there. Playing should never hurt. If there is pain, tingling or numbness, stop and rest, and see a doctor if it keeps coming back.</p>
      <h2>Notes for every lesson</h2><p>Each lesson page ends with teaching notes: what to say, how to adapt it and what to do if they struggle.</p><ul class="tlist">${L.list.map((l) => `<li><a href="#/lesson/${l.n}">${l.n}. ${esc(l.title)}</a></li>`).join('')}</ul></div>`; return null;
  }
  const DEVICES = [
    ['ipad', 'iPhone or iPad', ['Open this page in <b>Safari</b>.', 'Tap the <b>Share</b> button, a square with an arrow pointing up. If you don\'t see it, tap the three dots by the address bar first, then <b>Share</b>.', 'Scroll down and tap <b>Add to Home Screen</b>. You may need <b>View More</b> to see it.', 'Leave <b>Open as Web App</b> switched on, if it is shown, and tap <b>Add</b>.', 'Open Piano Studio from its new icon, and create the learner there.']],
    ['android', 'Android phone or tablet', ['Open this page in <b>Chrome</b>.', 'Tap the three dots at the top right.', 'Tap <b>Add to Home screen</b>, then <b>Install app</b>.', 'Confirm with <b>Install</b>.', 'Open Piano Studio from its new icon.']],
    ['pc', 'Mac or Windows computer', ['Open this page in <b>Chrome</b> or <b>Edge</b>.', 'Click the install icon at the right of the address bar, or find <b>Install</b> in the browser menu.', 'On a Mac you can also use Safari: choose <b>File</b>, then <b>Add to Dock</b>.']]];
  function install() {
    const ua = navigator.userAgent, mine = /iPhone|iPad/.test(ua) || (/Mac/.test(ua) && navigator.maxTouchPoints > 1) ? 'ipad' : /Android/.test(ua) ? 'android' : 'pc', inApp = matchMedia('(display-mode: standalone)').matches || navigator.standalone;
    main.innerHTML = `<div class="wrap prose"><h1>Install the app</h1><p class="lead">${inApp ? 'You\'re already using the installed app.' : 'Put Piano Studio on the home screen and it opens full screen, like any other app. After the first visit it works without internet.'}</p>${promptEvt ? '<button class="btn big doinstall">Install Piano Studio</button>' : ''}${DEVICES.slice().sort((a, b) => (b[0] === mine) - (a[0] === mine)).map(([, n, s]) => `<h2>${n}</h2><ol class="steps">${s.map((x) => `<li><span>${x}</span></li>`).join('')}</ol>`).join('')}<h2>Good to know</h2><p>Each device keeps its own progress. To move a learner to another device, save a backup in <a href="#/settings">Settings</a> and restore it there.</p></div>`;
    const b = main.querySelector('.doinstall'); if (b) b.addEventListener('click', async () => { promptEvt.prompt(); await promptEvt.userChoice; promptEvt = null; route(); }); return null;
  }
  let promptEvt = null; addEventListener('beforeinstallprompt', (e) => { e.preventDefault(); promptEvt = e; if (location.hash === '#/install') route(); });
  function notFound() { main.innerHTML = '<div class="wrap"><h1>That page isn\'t here</h1><p><a class="btn" href="#/">Go home</a></p></div>'; return null; }

  /* ---- shell ---- */
  const NAV = [['#/', 'Lessons'], ['#/songs', 'Songs'], ['#/games', 'Games'], ['#/play', 'Free play'], ['#/progress', 'Progress']];
  function chrome() {
    const h = location.hash || '#/', sec = /^#\/(song)/.test(h) ? '#/songs' : /^#\/game/.test(h) ? '#/games' : /^#\/(lesson|session|review|$)/.test(h) || h === '#/' ? '#/' : h, inStep = /^#\/(lesson\/\d+\/\d+|session|review)/.test(h);
    document.body.classList.toggle('focus', inStep && !!main.querySelector('.stage')); if (!p()) return; document.body.classList.toggle('kid', kid()); top.hidden = nav.hidden = false;
    nav.innerHTML = NAV.map(([a, b]) => `<a href="${a}" ${a === sec ? 'aria-current="page"' : ''}>${b}</a>`).join('');
    top.querySelector('.who').innerHTML = `<b style="background:${T.COLORS['CDEFGAB'[p().name.toUpperCase().charCodeAt(0) % 7]]}">${esc(p().name[0].toUpperCase())}</b>${esc(p().name)}`; top.querySelector('.cnt').textContent = p().stars;
  }
  function applySettings() { if (p()) { const s = p().settings; if (S.SOUNDS[s.sound] && S.SOUNDS[s.sound].cost > p().stars) s.sound = 'piano'; S.setSound(s.sound); } }
  function route() {
    if (cleanup) { cleanup(); cleanup = null; } S.setSustain(false);
    if (!p()) { document.body.classList.remove('focus'); if (location.hash === '#/install') { top.hidden = nav.hidden = true; install(); main.querySelector('.wrap').insertAdjacentHTML('afterbegin', '<a class="back" href="#/">Back</a>'); scrollTo(0, 0); return; } cleanup = welcome(); return; }
    const a = (location.hash || '#/').slice(2).split('/'), r = a[0];
    cleanup = r === '' ? home() : r === 'session' ? session1(Number(a[1]), Number(a[2]), Number(a[3] || 1)) : r === 'review' ? review(Number(a[1] || 1)) : r === 'lesson' ? (a[2] ? step(Number(a[1]), Number(a[2])) : lesson(Number(a[1]))) : r === 'songs' ? songs() : r === 'song' ? song(a[1]) : r === 'games' ? games() : r === 'game' ? game(a[1]) : r === 'play' ? free() : r === 'progress' ? progress() : r === 'certificate' ? certificate() : r === 'settings' ? settings() : r === 'teach' ? teach() : r === 'install' ? install() : notFound();
    chrome(); scrollTo(0, 0); const h = main.querySelector('h1'); if (h) { h.tabIndex = -1; h.focus({ preventScroll: true }); document.title = h.textContent + ' | Piano Studio'; }
  }
  addEventListener('hashchange', route);
  ['pointerdown', 'keydown'].forEach((e) => addEventListener(e, () => { lastTouch = Date.now(); }, { passive: true })); S.onInput(() => { lastTouch = Date.now(); });
  /* Practice time counts only while the page is visible and in use. */
  setInterval(() => { if (!p() || document.hidden || Date.now() - lastTouch > 60000) return; St.addTime(5); session += 5; if (session % 15 === 0) St.save(); if (kid() && session >= 900 && !nudged) { nudged = true; toast('<b>That\'s 15 minutes</b><span>A great place to stop for today.</span>', 9000); autoSpeak('That is fifteen minutes. Well done! This is a great place to stop.'); } }, 5000);
  addEventListener('pagehide', () => St.save()); document.addEventListener('visibilitychange', () => { if (document.hidden) St.save(); });
  applySettings(); route(); if (St.memoryOnly()) toast('<b>Progress can\'t be saved here</b><span>This browser is blocking storage, perhaps because of a private window.</span>', 9000);
  if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost')) {
    const had = !!navigator.serviceWorker.controller; navigator.serviceWorker.register('sw.js').catch(() => {});
    /* A new version has been saved. Offer it, but never interrupt a lesson. */
    navigator.serviceWorker.addEventListener('controllerchange', () => { if (!had || document.querySelector('.newv')) return; const b = document.createElement('button'); b.className = 'toast newv'; b.innerHTML = '<b>A new version is ready</b><span>Tap to update now, or it will open next time.</span>'; b.addEventListener('click', () => { St.save(); location.reload(); }); document.getElementById('toasts').append(b); });
  }
})();
