/* Every song and practice piece.
   Notation: "E4 D4:2 r | ..." means note:beats (1 beat if omitted), r = rest, | = bar line,
   and C3+E3+G3 = notes played together. f / fl map note names to finger numbers. */
(function (root) {
  const RC = { C4: 1, D4: 2, E4: 3, F4: 4, G4: 5, A4: 5 };
  const LC = { C3: 5, D3: 4, E3: 3, F3: 2, G3: 1 };
  const ODE = 'E4 E4 F4 G4|G4 F4 E4 D4|C4 C4 D4 E4|E4 D4 D4:2|E4 E4 F4 G4|G4 F4 E4 D4|C4 C4 D4 E4|D4 C4 C4:2';
  const HCB = 'E4 D4 C4:2|E4 D4 C4:2|C4:.5 C4:.5 C4:.5 C4:.5 D4:.5 D4:.5 D4:.5 D4:.5|E4 D4 C4:2';
  const MARY = 'E4 D4 C4 D4|E4 E4 E4:2|D4 D4 D4:2|E4 G4 G4:2|E4 D4 C4 D4|E4 E4 E4 E4|D4 D4 E4 D4|C4:4';
  const JA = 'E4 E4 E4:2|E4 E4 E4:2|E4 G4 C4:1.5 D4:.5|E4:4|';
  const CH = { C: 'C3+E3+G3:4', F: 'C3+F3+A3:4', G: 'B2+D3+G3:4', Am: 'C3+E3+A3:4' };
  const lh = (s) => s.split(' ').map((c) => CH[c]).join('|');

  const SONGS = [
    { id: 'bell', title: 'Ring the C bell', kind: 'First piece', level: 1, lesson: 2, bpm: 69, f: RC, kid: true,
      about: 'A whole song on one key. Let every bell ring for its full length.', rh: 'C4:2 C4:2|C4:2 C4:2|C4 C4 C4:2|C4:4',
      duet: 'C3:2 F3:2|A3:2 F3:2|C3:2 E3:2|C3:4' },
    { id: 'hill', title: 'Five-finger hill', kind: 'Warm-up', level: 1, lesson: 3, bpm: 72, f: RC,
      about: 'Walk up from C to G and back down. Every note should sound the same size.',
      rh: 'C4 D4 E4 F4|G4 F4 E4 D4|C4 D4 E4 F4|G4 F4 E4 D4|C4:4',
      duet: 'C3:2 C3:2|G3:2 G3:2|C3:2 C3:2|G3:2 G3:2|C3:4' },
    { id: 'hcb', title: 'Hot Cross Buns', kind: 'Song', level: 1, lesson: 2, bpm: 76, f: RC, by: 'Traditional',
      about: 'Your first song. It needs only three keys: E, D and C.', rh: HCB,
      duet: 'C3:2 C3:2|C3:2 C3:2|C3:2 G3:2|G3:2 C3:2' },
    { id: 'mary', title: 'Mary Had a Little Lamb', kind: 'Song', level: 1, lesson: 3, bpm: 88, f: RC, by: 'Traditional',
      about: 'Listen for the long note at the end of each phrase.', rh: MARY,
      duet: 'C3:2 C3:2|C3:2 C3:2|G3:2 G3:2|C3:2 C3:2|C3:2 C3:2|C3:2 C3:2|G3:2 G3:2|C3:4' },
    { id: 'hcbL', title: 'Hot Cross Buns, left hand', kind: 'Song', level: 1, lesson: 4, bpm: 72, fl: LC, by: 'Traditional',
      about: 'The same tune, one C lower. Your left hand starts on finger 3.', lh: HCB.replace(/4(?=[:\s|]|$)/g, '3') },
    { id: 'ode', title: 'Ode to Joy', kind: 'Song', level: 1, lesson: 5, bpm: 92, f: RC, by: 'Ludwig van Beethoven',
      about: 'Two lines that are almost twins. Only the ending changes.', rh: ODE,
      duet: 'C3:2 C3:2|G3:2 G3:2|C3:2 C3:2|C3:2 G3:2|C3:2 C3:2|G3:2 G3:2|C3:2 C3:2|G3:2 C3:2' },
    { id: 'morning', title: 'Morning Steps', kind: 'Reading piece', level: 2, lesson: 8, bpm: 84, f: RC, view: 'staff',
      about: 'Only steps and repeated notes. Follow the shape of the line.',
      rh: 'C4 D4 E4 F4|G4 G4 G4:2|F4 E4 D4 E4|D4:2 C4:2|C4 D4 E4 F4|G4 F4 E4:2|D4 E4 D4:2|C4:4',
      duet: 'C3:2 C3:2|C3:2 C3:2|G3:2 G3:2|G3:2 C3:2|C3:2 C3:2|G3:2 C3:2|G3:2 G3:2|C3:4' },
    { id: 'stones', title: 'Skipping Stones', kind: 'Reading piece', level: 2, lesson: 8, bpm: 84, f: RC, view: 'staff',
      about: 'Mostly skips. Your fingers leave one key out each time.',
      rh: 'C4 E4 G4:2|E4 G4 E4:2|D4 F4 D4 F4|E4:2 C4:2|C4 E4 G4:2|E4 G4 E4:2|D4 F4 E4 D4|C4:4',
      duet: 'C3:2 C3:2|C3:2 C3:2|G3:2 G3:2|C3:2 C3:2|C3:2 C3:2|C3:2 C3:2|G3:2 G3:2|C3:4' },
    { id: 'twinkle', title: 'Twinkle Twinkle Little Star', kind: 'Song', level: 2, lesson: 9, bpm: 88, f: RC, by: 'Traditional',
      about: 'Stretch your little finger up one key to reach A.',
      rh: 'C4 C4 G4 G4|A4 A4 G4:2|F4 F4 E4 E4|D4 D4 C4:2|G4 G4 F4 F4|E4 E4 D4:2|G4 G4 F4 F4|E4 E4 D4:2|C4 C4 G4 G4|A4 A4 G4:2|F4 F4 E4 E4|D4 D4 C4:2',
      duet: 'C3:2 C3:2|F3:2 C3:2|F3:2 C3:2|G3:2 C3:2|C3:2 F3:2|C3:2 G3:2|C3:2 F3:2|C3:2 G3:2|C3:2 C3:2|F3:2 C3:2|F3:2 C3:2|G3:2 C3:2' },
    { id: 'question', title: 'Question and Answer', kind: 'Reading piece', level: 2, lesson: 10, bpm: 80, f: RC, fl: LC, view: 'staff',
      about: 'The right hand asks and the left hand replies.',
      rh: 'E4 F4 G4:2|r:4|D4 E4 F4:2|r:4|E4 G4 F4 E4|r:4|G4 F4 E4 D4|r:4',
      lh: 'r:4|G3 F3 E3:2|r:4|F3 E3 D3:2|r:4|D3 E3 F3 G3|r:4|C3:4' },
    { id: 'hcb2', title: 'Hot Cross Buns, two hands', kind: 'Song', level: 2, lesson: 11, bpm: 66, f: RC, fl: LC, by: 'Traditional',
      about: 'The left hand holds one note while the right hand plays the tune.', rh: HCB, lh: 'C3:4|C3:4|C3:4|C3:4' },
    { id: 'ode2', title: 'Ode to Joy, two hands', kind: 'Song', level: 3, lesson: 11, bpm: 76, f: RC, fl: LC, by: 'Ludwig van Beethoven',
      about: 'C and G in the left hand, one long note in each measure.', rh: ODE,
      lh: 'C3:4|G3:4|C3:4|G3:4|C3:4|G3:4|C3:4|C3:4' },
    { id: 'maryCh', title: 'Mary with chords', kind: 'Song', level: 3, lesson: 13, bpm: 72, f: RC, by: 'Traditional',
      about: 'The left hand changes between C and G chords.', rh: MARY, lh: lh('C C G C C C G C') },
    { id: 'saints', title: 'When the Saints Go Marching In', kind: 'Song', level: 3, lesson: 14, bpm: 104, f: RC, by: 'Traditional',
      about: 'It starts after a silent beat. Say "one", then play on "two".',
      rh: 'r C4 E4 F4|G4:4|r C4 E4 F4|G4:4|r C4 E4 F4|G4:2 E4:2|C4:2 E4:2|D4:4|r E4 E4 D4|C4:3 C4|E4:2 G4 G4|F4:4|r:2 E4 F4|G4:2 E4:2|C4:2 D4:2|C4:4',
      lh: lh('C C C C C C C G C C C F F C G C') },
    { id: 'jingle', title: 'Jingle Bells chorus', kind: 'Song', level: 3, lesson: 14, bpm: 108, f: RC, by: 'James Lord Pierpont',
      about: 'Lines 1 and 3 are identical. Practice line 4 by itself.',
      rh: JA + 'F4 F4 F4:1.5 F4:.5|F4 E4 E4 E4:.5 E4:.5|E4 D4 D4 E4|D4:2 G4:2|' + JA + 'F4 F4 F4 F4|F4 E4 E4 E4:.5 E4:.5|G4 G4 F4 D4|C4:4',
      lh: lh('C C C C F C G G C C C C F C G C') },
    { id: 'waltz', title: 'Little Waltz', kind: 'Reading piece', level: 3, lesson: 16, bpm: 96, beats: 3, f: RC, fl: LC, view: 'staff',
      about: 'Three beats in each measure. Lean gently on beat one.',
      rh: 'E4:2 G4|F4:2 D4|E4 D4 C4|D4:3|E4:2 G4|F4:2 D4|D4 E4 D4|C4:3',
      lh: 'C3:3|G3:3|C3:3|G3:3|C3:3|G3:3|G3:3|C3:3' },
    { id: 'odeG', title: 'Ode to Joy in G', kind: 'Song', level: 3, lesson: 17, bpm: 88, f: { G4: 1, A4: 2, B4: 3, C5: 4, D5: 5 }, by: 'Ludwig van Beethoven',
      about: 'The tune has moved house. The finger pattern stays the same.',
      rh: 'B4 B4 C5 D5|D5 C5 B4 A4|G4 G4 A4 B4|B4 A4 A4:2|B4 B4 C5 D5|D5 C5 B4 A4|G4 G4 A4 B4|A4 G4 G4:2',
      duet: 'G3:2 G3:2|D3:2 D3:2|G3:2 G3:2|G3:2 D3:2|G3:2 G3:2|D3:2 D3:2|G3:2 G3:2|D3:2 G3:2' },
    { id: 'scale', title: 'C major scale', kind: 'Warm-up', level: 4, lesson: 19, bpm: 72,
      about: 'Eight notes, five fingers. The thumb passes under after finger 3.',
      fseq: [1, 2, 3, 1, 2, 3, 4, 5, 4, 3, 2, 1, 3, 2, 1], kidSeq: [4, 3, 2, 1, 1, 2, 3, 4, 3, 2, 1, 1, 2, 3, 4],
      kidAbout: 'Lefty plays the first four keys. Righty plays the next four. Then come back down!', rh: 'C4 D4 E4 F4|G4 A4 B4 C5|B4 A4 G4 F4|E4 D4 C4:2',
      duet: 'C3:2 F3:2|C3:2 G3:2|G3:2 C3:2|G3:2 C3:2' },
    { id: 'loop', title: 'Four-chord loop', kind: 'Chords', level: 4, lesson: 20, bpm: 66,
      about: 'C, G, A minor, F. Change the pedal just after each chord.', lh: 'C3+E3+G3:4|B2+D3+G3:4|C3+E3+A3:4|C3+F3+A3:4|C3+E3+G3:4' },
    { id: 'rain', title: 'Quiet Rain', kind: 'Reading piece', level: 4, lesson: 21, bpm: 72, f: { A4: 1, B4: 2, C5: 3, D5: 4, E5: 5 }, fl: { A3: 1, E3: 4 }, view: 'staff',
      about: 'In A minor. Soft, with a small swell in the third measure.',
      rh: 'A4 C5 E5:2|D5 C5 B4:2|A4 B4 C5 D5|E5:4|A4 C5 E5:2|D5 C5 B4:2|C5 B4 A4 B4|A4:4',
      lh: 'A3:4|E3:4|A3:4|E3:4|A3:4|E3:4|E3:4|A3:4' },
    { id: 'evening', title: 'Evening Song', kind: 'Reading piece', level: 4, lesson: 22, bpm: 72, f: RC, view: 'staff',
      about: 'Let the top line sing. The chords stay soft and low.',
      rh: 'E4:2 G4:2|A4:2 F4:2|G4 F4 D4:2|E4:4|E4:2 G4:2|A4:2 F4:2|G4 F4 E4 D4|C4:4', lh: lh('C F G C C F G C') },
  ];

  /* Turn a part into timed events: {t, d, notes, bar, rest}. */
  function parse(part, beats) {
    let t = 0; const out = [];
    part.split('|').forEach((bar, b) => {
      let sum = 0;
      bar.trim().split(/\s+/).forEach((tok) => {
        const [n, d] = tok.split(':'); const dur = d ? Number(d) : 1;
        out.push({ t, d: dur, bar: b, rest: n === 'r', notes: n === 'r' ? [] : n.split('+') });
        t += dur; sum += dur;
      });
      if (Math.abs(sum - beats) > 1e-9) throw new Error('Bar ' + (b + 1) + ' has ' + sum + ' beats: ' + bar);
    });
    return out;
  }
  SONGS.forEach((s) => {
    s.beats = s.beats || 4;
    s.R = s.rh ? parse(s.rh, s.beats) : [];
    s.L = s.lh ? parse(s.lh, s.beats) : [];
    /* An easy second part for a partner, played by the app or by another person. */
    s.D = s.duet ? parse(s.duet, s.beats) : [];
    s.bars = Math.max(...[...s.R, ...s.L].map((e) => e.bar)) + 1;
    let k = 0;
    s.R.forEach((e) => { e.hand = 'R'; e.finger = e.rest ? 0 : s.fseq ? s.fseq[k++] : (s.f || {})[e.notes[0]] || 0; });
    s.L.forEach((e) => { e.hand = 'L'; e.finger = e.rest || e.notes.length > 1 ? 0 : (s.fl || {})[e.notes[0]] || 0; });
  });
  SONGS.forEach((s) => s.D.forEach((e) => { e.hand = 'L'; e.finger = 0; }));
  const api = { list: SONGS, get: (id) => SONGS.find((s) => s.id === id) };
  root.Songs = api;
  if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
