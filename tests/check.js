/* Content checks. Run with: node tests/check.js */
const fs = require('fs'), path = require('path'), root = path.join(__dirname, '..');
const T = require('../js/theory.js'), S = require('../js/songs.js'); require('../js/lessons-1.js'); const L = require('../js/lessons-2.js'), X = require('../js/extras.js');
let n = 0; const bad = []; const ok = (c, m) => { n++; if (!c) bad.push(m); };
const note = (x, w) => { try { T.midi(x); ok(true); } catch (e) { ok(false, w + ': ' + e.message); } };
const BEATS = { q: 1, h: 2, w: 4, e: 1, r: 1 }, TYPES = 'card quiz find ear rhythm read chord pattern echo create song off concert wiggle piano'.split(' ');

ok(new Set(S.list.map((s) => s.id)).size === S.list.length, 'song ids repeat');
S.list.forEach((s) => {
  if (s.D.length) ok(s.D[s.D.length - 1].bar === s.bars - 1, s.id + ': duet part has a different length');
  [...s.R, ...s.L, ...s.D].forEach((e) => e.notes.forEach((x) => note(x, s.id)));
  if (s.R.length && s.L.length) ok(s.R[s.R.length - 1].bar === s.L[s.L.length - 1].bar, s.id + ': hands have different lengths');
  ok(s.lesson >= 1 && s.lesson <= 24 && s.level >= 1 && s.level <= 4, s.id + ': lesson or level');
});
ok(L.list.length === 24, 'expected 24 lessons');
L.list.forEach((l) => {
  const w = 'Lesson ' + l.n; ok(l.unit === Math.ceil(l.n / 6), w + ': unit'); ['title', 'goal', 'why'].forEach((k) => ok(l[k], w + ': ' + k));
  ok(l.practice.length === 3, w + ': practice'); ['say', 'child', 'adult', 'group', 'fix'].forEach((k) => ok(l.teach[k], w + ': teach.' + k));
  const kidPath = X.sessions(l); ok(kidPath.length >= 2, w + ': sessions'); kidPath.forEach((z, i) => ok(z.title && z.grown && z.between && z.steps.length >= 1 && z.steps.length <= 6, `${w} session ${i + 1}`));
  ok(l.steps[l.steps.length - 1].t === 'piano', w + ': piano step comes last');
  [...l.steps, ...kidPath.flatMap((z) => z.steps)].forEach((s, i) => {
    const at = `${w} step ${i + 1}`; ok(TYPES.includes(s.t), at + ': type ' + s.t);
    if (s.t === 'card') ok(s.h && s.p && s.k && s.v, at + ': card needs h, p, k and v');
    if (s.v && s.v.img) ok(fs.existsSync(path.join(root, 'img', s.v.img + '.png')) && s.v.alt, at + ': picture ' + s.v.img);
    if (s.v) ['blocks', 'staffSong'].forEach((k) => s.v[k] && ok(S.get(s.v[k]), at + ': song ' + s.v[k]));
    if (s.t === 'quiz') s.q.forEach((q) => ok(q.a[q.c] && q.why && new Set(q.a).size === q.a.length, at + ': quiz "' + q.q + '"'));
    if (s.t === 'song') { const g = S.get(s.id); ok(g, at + ': song ' + s.id); if (g && s.hands) ok(g[s.hands].length, at + ': hand ' + s.hands); }
    if (s.t === 'piano') { ok(s.p && s.k, at + ': piano text'); s.songs.forEach((id) => ok(S.get(id), at + ': song ' + id)); }
    if (s.t === 'concert') s.ids.forEach((id) => ok(S.get(id), at + ': song ' + id));
    if (s.t === 'rhythm') s.pat.forEach((p) => ok(p.split(' ').reduce((a, x) => a + BEATS[x], 0) === (s.beats || 4), at + ': rhythm "' + p + '"'));
    if (s.t === 'chord') s.seq.forEach((c) => ok(T.CHORDS[c], at + ': chord ' + c));
    [].concat(s.pool || [], s.order || [], s.only || [], s.scale || [], s.notes || [], s.from || [], s.to || []).forEach((x) => note(x, at));
  });
});
/* Every file the offline copy lists must exist. */
const sw = fs.readFileSync(path.join(root, 'sw.js'), 'utf8'), files = new Function('self', 'caches', sw + ';return FILES')({ addEventListener() {} });
files.filter((f) => f !== './').forEach((f) => ok(fs.existsSync(path.join(root, f)), 'sw.js lists a missing file: ' + f));
if (bad.length) { console.error(bad.join('\n')); console.error(`${bad.length} of ${n} checks failed`); process.exit(1); }
console.log(`All ${n} checks passed: ${L.list.length} lessons, ${L.list.reduce((a, l) => a + l.steps.length, 0)} steps, ${S.list.length} songs.`);
