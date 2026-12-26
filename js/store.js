/* Learner profiles and progress, kept only in this browser. */
(function () {
  const KEY = 'piano-path-v1';
  const blank = () => ({ v: 1, active: null, profiles: {} });
  let db = blank(), memoryOnly = false;
  try { const raw = localStorage.getItem(KEY); if (raw) db = Object.assign(blank(), JSON.parse(raw)); } catch (e) { memoryOnly = true; }
  function save() { try { localStorage.setItem(KEY, JSON.stringify(db)); memoryOnly = false; } catch (e) { memoryOnly = true; } }
  const pad = (n) => String(n).padStart(2, '0');
  const dayKey = (d = new Date()) => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  const addDays = (d, n) => new Date(d.getFullYear(), d.getMonth(), d.getDate() + n);
  const monday = (d) => addDays(d, -((d.getDay() + 6) % 7));

  const fresh = (name, group) => ({
    name, group, goalDays: group === 'child' ? 4 : 5, goalMin: group === 'child' ? 5 : 15,
    settings: { labels: true, colors: group === 'child', sound: 'piano', readAloud: group === 'child' },
    lessons: {}, at: {}, songs: {}, games: {}, days: {}, takes: [], stars: 0, daily: {}, badges: {}, home: {}, created: dayKey(),
  });
  const me = () => db.profiles[db.active] || null;
  function create(name, group) { const id = 'p' + Date.now().toString(36); db.profiles[id] = fresh(name, group); db.active = id; save(); return id; }

  function addTime(sec) { const p = me(); if (!p) return; const k = dayKey(); p.days[k] = p.days[k] || { sec: 0, off: 0 }; p.days[k].sec += sec; }
  function addPiano(min) { const p = me(), k = dayKey(); p.days[k] = p.days[k] || { sec: 0, off: 0 }; p.days[k].off += min * 60; save(); }
  const total = (d) => (d ? d.sec + d.off : 0);
  const today = () => total(me().days[dayKey()]);
  /* A day counts once there have been two minutes of practice. */
  const counted = (p, k) => total(p.days[k]) >= 120;
  function week(offset = 0) {
    const p = me(), m = addDays(monday(new Date()), offset * 7);
    return [0, 1, 2, 3, 4, 5, 6].map((i) => { const d = addDays(m, i), k = dayKey(d); return { k, d, sec: total(p.days[k]), ok: counted(p, k), today: k === dayKey(), future: k > dayKey() }; });
  }
  /* Weeks in a row that met the goal. The current week can only add to it. */
  function weekRun() {
    const g = me().goalDays; let n = week(0).filter((d) => d.ok).length >= g ? 1 : 0;
    for (let i = -1; i > -260; i--) { if (week(i).filter((d) => d.ok).length >= g) n++; else break; }
    return n;
  }
  const lessonsDone = () => window.Lessons.list.filter((l) => me().lessons[l.id]).length;
  const nextLesson = () => window.Lessons.list.find((l) => !me().lessons[l.id]) || null;

  const BADGES = [
    ['first', 'First notes', 'Finish your first lesson', (p) => Object.keys(p.lessons).length >= 1],
    ['unit1', 'First sounds', 'Finish Unit 1', (p) => [1, 2, 3, 4, 5, 6].every((i) => p.lessons['L' + i])],
    ['unit2', 'Music reader', 'Finish Unit 2', (p) => [7, 8, 9, 10, 11, 12].every((i) => p.lessons['L' + i])],
    ['unit3', 'Accompanist', 'Finish Unit 3', (p) => [13, 14, 15, 16, 17, 18].every((i) => p.lessons['L' + i])],
    ['unit4', 'Pianist', 'Finish Unit 4', (p) => [19, 20, 21, 22, 23, 24].every((i) => p.lessons['L' + i])],
    ['songs5', 'Songbook', 'Get two stars on five songs', (p) => Object.values(p.songs).filter((s) => s.stars >= 2).length >= 5],
    ['three', 'Polished', 'Get three stars on a song', (p) => Object.values(p.songs).some((s) => s.stars >= 3)],
    ['composer', 'Composer', 'Save three recordings', (p) => p.takes.length >= 3],
    ['ear', 'Golden ear', 'Score 9 or more in Ear trainer', (p) => (p.games.ear || 0) >= 9],
    ['reader', 'Sharp eyes', 'Score 9 or more in Note reader', (p) => (p.games.read || 0) >= 9],
    ['days10', 'Ten good days', 'Practice on ten different days', (p) => Object.keys(p.days).filter((k) => counted(p, k)).length >= 10],
    ['hour', 'First hour', 'Practice for one hour in total', (p) => Object.values(p.days).reduce((a, d) => a + total(d), 0) >= 3600],
  ];
  /* Returns badges earned just now. */
  function checkBadges() { const p = me(), out = []; BADGES.forEach(([id, name, how, test]) => { if (!p.badges[id] && test(p)) { p.badges[id] = dayKey(); out.push({ id, name, how }); } }); if (out.length) save(); return out; }

  function restore(text) {
    const d = JSON.parse(text);
    if (!d || d.v !== 1 || typeof d.profiles !== 'object' || !d.profiles) throw new Error('not a backup');
    Object.values(d.profiles).forEach((p) => { if (typeof p.name !== 'string' || typeof p.lessons !== 'object') throw new Error('not a backup'); });
    Object.keys(d.profiles).forEach((id) => { const p = d.profiles[id]; d.profiles[id] = Object.assign(fresh(p.name, p.group), p); });
    db = d; if (!db.profiles[db.active]) db.active = Object.keys(db.profiles)[0] || null; save();
  }
  window.Store = { get db() { return db; }, me, save, create, addTime, addPiano, today, week, weekRun, dayKey, addDays, total, lessonsDone, nextLesson, BADGES, checkBadges, restore,
    use: (id) => { db.active = id; save(); }, remove: (id) => { delete db.profiles[id]; if (db.active === id) db.active = Object.keys(db.profiles)[0] || null; save(); },
    dump: () => JSON.stringify(db, null, 1), memoryOnly: () => memoryOnly };
})();
