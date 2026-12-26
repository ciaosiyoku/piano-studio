/* Sessions for ages 4 to 6, the end-of-lesson piano step, and duet helpers. */
(function (root) {
  const L = root.Lessons, card = (n, i) => L.list[n - 1].steps[i];
  /* The first eight sessions follow the First month plan in the printed guide. Each takes about 15 minutes. */
  const FIRST = [
    { lesson: 1, title: 'Low and high', grown: 'Sit beside them and put a box under their feet. Let them explore first.', between: 'Listen for low and high sounds around the house.',
      steps: [card(1, 0),
        { t: 'create', h: 'What sounds can it make?', secs: 60, p: 'Let them explore every part of the keyboard with gentle hands.', k: 'This is your piano. What sounds can it make? Press start and try lots of keys!', from: 'C3', to: 'B5' },
        { t: 'ear', kind: 'animal', n: 5, h: 'Bear, cat or bird?' },
        { t: 'find', h: 'Play me an animal', targets: ['bear', 'bird', 'bear', 'cat', 'bird'], from: 'C2', to: 'B5', plain: true, pic: 'animals' }] },
    { lesson: 1, title: 'Groups of two', grown: 'Point to the black keys on your real piano too.', between: 'Find a family of two on the piano each day.',
      steps: [{ t: 'ear', kind: 'animal', n: 3, h: 'Which animal is it?' }, card(1, 3),
        { t: 'find', h: 'Find the families of two', targets: ['group2', 'group2', 'group2', 'group2'], from: 'C3', to: 'B5', plain: true },
        { t: 'create', h: 'Whisper on the twos', secs: 45, p: 'Play the black keys in twos, as softly as possible, like a secret.', k: 'Play the families of two. Can you play them very, very softly, like a secret?', from: 'C3', to: 'B4', only: ['C#3', 'D#3', 'C#4', 'D#4'] }] },
    { lesson: 1, title: 'Groups of three', grown: 'March together. At the piano, you play two low black keys while they jam.', between: 'Have a one-minute black key jam together.',
      steps: [{ t: 'off', h: 'March like a drummer', secs: 30, bpm: 76, p: 'March together and count to four.', k: 'Stand up! March to the click. One, two, three, four!' },
        { t: 'find', h: 'Find the families of three', targets: ['group3', 'group3', 'group3', 'group3'], from: 'C3', to: 'B5', plain: true },
        { t: 'find', h: 'Two or three?', targets: ['group2', 'group3', 'group3', 'group2'], from: 'C3', to: 'B4', plain: true }, card(1, 5)] },
    { lesson: 1, title: 'Sound story', grown: 'Tell the story slowly, and pause so they can add the sounds.', between: 'Ask for a performance of the sound story.',
      steps: [{ t: 'rhythm', h: 'Copy the claps', pat: ['q q q q', 'q r q q'], bpm: 72 },
        { t: 'create', h: 'Rain and thunder', secs: 45, p: 'Soft high notes for rain, low notes for thunder.', k: 'Make some rain with tiny high notes. Now make thunder with low notes!', from: 'C2', to: 'B5' },
        { t: 'create', h: 'Tell a sound story', secs: 75, p: 'A bear walks through the forest. It starts to rain. A bird sings. The bear falls asleep.', k: 'A bear walks through the forest. It starts to rain. A little bird sings. Then the bear falls asleep. Play all the sounds!', from: 'C2', to: 'B5' }] },
    { lesson: 2, title: 'Finger names', grown: 'Trace both their hands on paper and number the fingers together.', between: 'Call out a finger number at breakfast and see who wiggles it first.',
      steps: [card(2, 0), { t: 'wiggle', h: 'Wiggle that finger', n: 8 }, card(2, 1),
        { t: 'pattern', h: 'Three fingers on three keys', order: ['F#4', 'G#4', 'A#4'], fingers: [2, 3, 4], reps: 3, p: 'Use fingers 2, 3 and 4 on the family of three black keys.', k: 'Put three fingers on the family of three. Play them one, two, three.' }] },
    { lesson: 2, title: 'Find C', grown: 'Put a small sticker on middle C of your real piano.', between: 'Touch every C on the piano once a day.',
      steps: [{ t: 'wiggle', h: 'Finger warm-up', n: 5 }, card(2, 2), { t: 'find', h: 'Find every C', targets: ['C', 'C', 'C'], unique: true, plain: true, from: 'C3', to: 'C5' },
        { t: 'song', id: 'bell', mode: 'learn', h: 'Ring the C bell' }] },
    { lesson: 2, title: 'C, D, E', grown: 'Add stickers on D and E. Sing the letters while they play.', between: 'Play C, D, E up and down, once loud and once soft.',
      steps: [{ t: 'find', h: 'Quick C', targets: ['C', 'C'], unique: true, plain: true, from: 'C3', to: 'C5' }, card(2, 4),
        { t: 'pattern', h: 'Climb and slide', order: ['C4', 'D4', 'E4', 'D4'], fingers: [1, 2, 3, 2], reps: 3, p: 'C, D, E climbs up. E, D, C slides down.', k: 'C, D, E climbs up. Then slide back down!' },
        { t: 'find', h: 'Play the key I say', targets: ['C4', 'E4', 'D4', 'E4', 'C4'], anyOct: true }, card(2, 8)] },
    { lesson: 2, title: 'My first song', grown: 'Sing along. If the middle is hard, you play the quick notes.', between: 'Give a tiny concert for the family, with a bow.',
      steps: [{ t: 'song', id: 'hcb', mode: 'listen', h: 'Listen to the song' }, { t: 'song', id: 'hcb', mode: 'learn', h: 'Play Hot Cross Buns' }, { t: 'song', id: 'hcb', mode: 'play', bpm: 50, h: 'Play it with the band' }] },
  ];

  /* Smaller doses and lighter parts for young children. */
  function adapt(s) {
    const o = { ...s }, g = s.t === 'song' ? root.Songs.get(s.id) : null;
    if (s.t === 'quiz') o.q = s.q.slice(0, 2); if (s.t === 'read') o.n = Math.min(5, s.n); if (s.t === 'ear') o.n = Math.min(4, s.n);
    if (s.t === 'find') o.targets = s.targets.slice(0, 6); if (s.t === 'rhythm') o.pat = s.pat.slice(0, 2); if (s.t === 'echo') o.rounds = 3; if (s.t === 'pattern') o.reps = Math.min(3, s.reps); if (s.t === 'chord') { o.seq = s.seq.slice(0, 5); o.one = true; }
    if (g) { if (g.R.length && g.L.length && s.hands !== 'L') { o.hands = 'R'; if (/both hands|chords|hand alone|changes/i.test(s.h || '')) o.h = g.title.replace(/, two hands| with chords/, '') + (s.mode === 'play' ? ', in time' : ', together'); } if (s.bpm) o.bpm = Math.round(s.bpm * .85); }
    return o;
  }
  /* Steps that wait until the hand is bigger, and what replaces them. */
  const SKIP = { 15: [3], 19: [1, 2, 4, 7], 20: [4] };
  const ADD = { 19: [{ t: 'card', h: 'Share the climb', v: { kb: { from: 'C4', to: 'C5', hl: { C4: '4', D4: '3', E4: '2', F4: '1', G4: '1', A4: '2', B4: '3', C5: '4' } } }, p: 'Split the scale between the hands, four notes each.', k: 'Eight keys make a scale. Lefty climbs the first four. Righty climbs the next four!' }] };
  const EXTRA = { 15: { t: 'song', id: 'twinkle', mode: 'learn', h: 'Play it while someone sings' }, 20: { t: 'song', id: 'mary', mode: 'learn', h: 'Mary, with a long echo' } };
  const kidSteps = (l) => [...(ADD[l.n] || []), ...l.steps.filter((s, i) => !(SKIP[l.n] || []).includes(i + 1) && s.t !== 'piano').flatMap((s) => (EXTRA[l.n] && s.t === 'quiz' ? [EXTRA[l.n], s] : [s]))].map((s) => adapt(s));
  const WEIGHT = { card: .6, quiz: .6, song: 1.4, create: 1.2, concert: 3, piano: 1.2 };
  const cache = {};
  /* Every lesson as a list of short sessions. */
  function sessions(l) {
    if (cache[l.id]) return cache[l.id];
    let out = l.n <= 2 ? FIRST.filter((s) => s.lesson === l.n).map((s) => ({ ...s, steps: s.steps.map(adapt) })) : [];
    if (!out.length) {
      let cur = [], w = 0; const max = 3.6;
      kidSteps(l).forEach((s) => { const x = WEIGHT[s.t] || 1; if (cur.length && w + x > max) { out.push(cur); cur = []; w = 0; } cur.push(s); w += x; });
      if (cur.length) { const last = cur.reduce((a, s) => a + (WEIGHT[s.t] || 1), 0); if (last < 1 && out.length) out[out.length - 1].push(...cur); else out.push(cur); }
      out = out.map((steps, i) => ({ lesson: l.n, title: (steps.find((s) => ['song', 'concert', 'create', 'find', 'read', 'chord'].includes(s.t)) || steps[0]).h || l.title, steps, grown: i ? 'Start by playing something from last time.' : l.teach.child, between: l.practice[Math.min(i, l.practice.length - 1)] + '.' }));
    }
    const end = out[out.length - 1]; end.steps = [...end.steps, realStep(l)];
    return (cache[l.id] = out);
  }

  /* What to play on a real piano at the end of each lesson: [full text, short text for young children, songs]. */
  const REAL = [
    ['Find every group of two and three black keys, from the bottom of your piano to the top. Then improvise on the black keys for a minute.', 'Find the families of two and three on your big piano. Then play a black key jam!', []],
    ['Touch every C on your piano. Then put your thumb on middle C and play Hot Cross Buns.', 'Touch every C on your big piano. Then play Hot Cross Buns!', ['hcb']],
    ['Walk the five-finger hill three times, then play Mary Had a Little Lamb without stopping.', 'Walk up the hill, C to G. Then play Mary Had a Little Lamb.', ['hill', 'mary']],
    ['Find the C below middle C with your left little finger. Play Hot Cross Buns with your left hand.', 'Lefty\'s turn! Play Hot Cross Buns with your left hand.', ['hcbL']],
    ['Play Ode to Joy, and hold every long note for its full length. Count aloud.', 'Play Ode to Joy. Hold the long notes!', ['ode']],
    ['Give your concert at the real piano, with a bow before and after.', 'Play your concert on the big piano. Take a bow!', ['hcb', 'mary']],
    ['Find middle C, the G above it and the F below it without looking anything up. Play each three times.', 'Find middle C on your big piano. Then find G.', ['ode']],
    ['Play Morning Steps from the music. Keep your eyes on the page as much as you can.', 'Play Morning Steps. Do the notes go up or down?', ['morning', 'stones']],
    ['Play the hill loud, soft, smooth and short. Notice how much more your real piano changes than the screen does.', 'Play the hill loud like an elephant. Then soft like a feather.', ['hill', 'twinkle']],
    ['Play Question and Answer, with both hands resting in place before you start.', 'One hand asks. The other hand answers!', ['question']],
    ['Play Hot Cross Buns with both hands, slowly enough to get it right. Then try Ode to Joy.', 'Play the tune while your grown-up plays the low notes.', ['hcb2', 'ode2']],
    ['Give your concert at the real piano, including one piece from sheet music.', 'Play your concert on the big piano. Take a bow!', ['question', 'ode2']],
    ['Change between C and G ten times without looking up. Then play Mary with chords.', 'Play the tune of Mary while your grown-up plays the chords.', ['maryCh']],
    ['Play C, F, G, C with the smallest movements you can. Then play one line of the Saints.', 'Play the Saints while your grown-up plays the chords.', ['saints']],
    ['Play the broken pattern on C, F and G, then accompany a song you can sing.', 'Sing Twinkle while your grown-up plays. Then swap!', ['twinkle']],
    ['Play the left hand of Little Waltz while counting in three. Then add the right hand.', 'Play Little Waltz with your grown-up. Sway while you play!', ['waltz']],
    ['Play Ode to Joy in C, then in G. Listen for the same tune in a new place.', 'Put your thumb on G and play Ode to Joy.', ['odeG']],
    ['Lead your sing-along at the real piano. Give the singers four beats and their first note.', 'Play while everyone sings!', ['saints', 'jingle']],
    ['Play the scale with each hand. Listen for a bump when the thumb passes under.', 'Climb up all eight keys, then slide down.', ['scale']],
    ['Play the four-chord loop using your real pedal. Say "play, change" with each chord.', 'Ask your grown-up to press the pedal while you play. Listen to it ring!', ['loop']],
    ['Play C major and C minor, and listen to the middle note. Then play Quiet Rain.', 'Play Quiet Rain, very softly, like drops on a window.', ['rain']],
    ['Play Evening Song with the tune clearly louder than the chords. Record it if you can.', 'Play the tune so it sings, while your grown-up plays softly.', ['evening']],
    ['Play your own piece from beginning to end. Write down anything you want to remember.', 'Play the song you made up. Give it a name!', []],
    ['Give your final concert at the real piano, and finish with your own piece.', 'Play your big concert, and finish with your own song!', ['ode2', 'waltz', 'evening']],
  ];
  const realStep = (l) => ({ t: 'piano', h: 'Now on your real piano', p: REAL[l.n - 1][0], k: REAL[l.n - 1][1], songs: REAL[l.n - 1][2] });
  L.list.forEach((l) => l.steps.push(realStep(l)));

  const api = { FIRST, sessions, adapt, REAL };
  root.Extras = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
