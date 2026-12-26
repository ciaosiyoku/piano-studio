/* Note names, chords and small helpers shared by the whole app. */
(function (root) {
  const LETTERS = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B'];
  const SPOKEN = { 'C#': 'C sharp', 'D#': 'E flat', 'F#': 'F sharp', 'G#': 'G sharp', 'A#': 'B flat' };
  const BASE = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, B: 11 };
  const COLORS = { C: '#F59A92', D: '#FDBA74', E: '#FDE047', F: '#86EFAC', G: '#7DD3FC', A: '#C4B5FD', B: '#F9A8D4' };

  function midi(name) {
    const m = /^([A-G])([#b]?)(-?\d)$/.exec(name);
    if (!m) throw new Error('Bad note name: ' + name);
    return 12 * (Number(m[3]) + 1) + BASE[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  }
  const letter = (n) => LETTERS[((n % 12) + 12) % 12];
  const nameOf = (n) => letter(n) + (Math.floor(n / 12) - 1);
  const isBlack = (n) => letter(n).length > 1;
  const say = (n) => SPOKEN[letter(n)] || letter(n);
  const freq = (n) => 440 * Math.pow(2, (n - 69) / 12);
  const color = (n) => COLORS[letter(n)[0]];
  /* Position on the staff counted in lines and spaces: C4 = 0, D4 = 1 ... */
  const step = (name) => 'CDEFGAB'.indexOf(name[0]) + 7 * (Number(name.slice(-1)) - 4);

  const CHORDS = {
    C: ['C', 'E', 'G'], F: ['F', 'A', 'C'], G: ['G', 'B', 'D'], Am: ['A', 'C', 'E'],
    Dm: ['D', 'F', 'A'], Em: ['E', 'G', 'B'], Cm: ['C', 'D#', 'G'],
    C7: ['C', 'E', 'G', 'A#'], F7: ['F', 'A', 'C', 'D#'], G7: ['G', 'B', 'D', 'F'],
  };
  const CHORD_NAMES = { Am: 'A minor', Dm: 'D minor', Em: 'E minor', Cm: 'C minor' };
  /* Notes of a chord stacked upward from its root at or above a given octave. */
  function chordNotes(ch, octave) {
    let last = -1;
    return CHORDS[ch].map((l) => {
      let n = 12 * (octave + 1) + LETTERS.indexOf(l);
      while (n <= last) n += 12;
      last = n;
      return n;
    });
  }
  const chordName = (ch) => CHORD_NAMES[ch] || ch;

  const T = { LETTERS, COLORS, CHORDS, midi, letter, nameOf, isBlack, say, freq, color, step, chordNotes, chordName };
  root.Theory = T;
  if (typeof module !== 'undefined') module.exports = T;
})(typeof window !== 'undefined' ? window : globalThis);
