/* Remembers what went wrong and brings it back after 1, 3, 7 and 16 days. */
(function () {
  const St = window.Store, T = window.Theory, GAP = [1, 3, 7, 16];
  const W = () => (St.me().weak = St.me().weak || {});
  const later = (n) => St.dayKey(St.addDays(new Date(), n));
  /* kind: key, read, ear, rhythm, quiz, chord or bar. */
  function log(kind, id, ok) {
    const w = W(), k = kind + '~' + id, x = w[k], today = St.dayKey();
    if (!ok) { w[k] = { box: 0, due: later(1), miss: (x ? x.miss : 0) + 1 }; return; }
    if (!x || x.due > today) return;
    x.box++; if (x.box >= GAP.length) delete w[k]; else x.due = later(GAP[x.box]);
  }
  const all = () => Object.entries(W()).map(([k, v]) => ({ kind: k.split('~')[0], id: k.slice(k.indexOf('~') + 1), ...v }));
  /* Skip anything whose song or question has since been removed from the course. */
  const real = (x) => (x.kind === 'quiz' ? question(x.id) : x.kind === 'bar' ? window.Songs.get(x.id.split(':')[0]) : true);
  const due = () => all().filter((x) => x.due <= St.dayKey() && real(x)).sort((a, b) => a.box - b.box || b.miss - a.miss);
  const question = (text) => { for (const l of window.Lessons.list) for (const s of l.steps) if (s.t === 'quiz') { const q = s.q.find((y) => y.q === text && !y.v); if (q) return q; } return null; };
  function describe(x) {
    if (x.kind === 'key') return x.id.length > 2 ? 'Black key groups' : 'Finding ' + T.say(T.midi(x.id + '4'));
    if (x.kind === 'read') return 'Reading ' + T.say(T.midi(x.id)) + (T.midi(x.id) < 60 ? ' on the bass staff' : '');
    if (x.kind === 'ear') return { highlow: 'High and low sounds', stepskip: 'Steps and skips by ear', touch: 'Smooth and bouncy', chordnote: 'Notes and chords', majmin: 'Major and minor', animal: 'Bear, cat and bird' }[x.id];
    if (x.kind === 'rhythm') return 'A rhythm to tap'; if (x.kind === 'chord') return 'The ' + T.chordName(x.id) + ' chord'; if (x.kind === 'quiz') return x.id;
    const [s, b] = x.id.split(':'), g = window.Songs.get(s); return g ? g.title + ', measure ' + (Number(b) + 1) : 'A song';
  }
  /* A short set of steps from everything that is due. */
  function build(kid) {
    const items = due().slice(0, kid ? 4 : 8), by = (k) => items.filter((x) => x.kind === k).map((x) => x.id), steps = [], twice = (a) => (a.length === 1 ? [a[0], a[0]] : [...a, ...a.slice().reverse()]);
    const keys = by('key'); if (keys.length) steps.push({ t: 'find', h: 'Find these again', targets: twice(keys).map((x) => (x.length > 2 ? x : x + '4')), anyOct: true, plain: true, from: 'C3', to: 'B4' });
    const read = by('read'); if (read.length) { const pool = read.length > 1 ? read : [read[0], ...['C4', 'G4'].filter((x) => x !== read[0]).slice(0, 1)]; steps.push({ t: 'read', h: 'Read these again', pool, each: true, n: pool.length * 2 }); }
    by('ear').forEach((k) => steps.push({ t: 'ear', h: 'Listen again', kind: k, n: 4 }));
    const rh = by('rhythm'); [4, 3].forEach((b) => { const r = rh.filter((x) => Number(x.split('|')[1]) === b).map((x) => x.split('|')[0]); if (r.length) steps.push({ t: 'rhythm', h: 'Tap it again', pat: r, bpm: 69, beats: b }); });
    const ch = by('chord'); if (ch.length) steps.push({ t: 'chord', h: 'Chord changes', inv: true, one: kid, seq: ['C', ...ch.flatMap((x) => (x === 'C' ? ['F', 'C'] : [x, 'C']))] });
    by('bar').slice(0, 2).forEach((x) => { const [id, b] = x.split(':'), g = window.Songs.get(id); if (g) steps.push({ t: 'song', id, h: g.title + ', the tricky part', mode: 'learn', loop: [Math.max(0, Number(b) - 1), Number(b)], times: 3 }); });
    const q = by('quiz').map(question).filter(Boolean).slice(0, 4); if (q.length) steps.push({ t: 'quiz', h: 'Do you remember?', q });
    return steps;
  }
  window.Review = { log, due, all, build, describe };
})();
