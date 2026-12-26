/* Draws staffs, song pictures, small keyboards and chord diagrams as SVG. */
(function () {
  const T = window.Theory, INK = '#1b2030', LINE = '#7a8496';
  const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const G = 12;
  const line = (x, y, X, Y, w = 1.2, c = LINE) => `<line x1="${x}" y1="${y}" x2="${X}" y2="${Y}" stroke="${c}" stroke-width="${w}"/>`;
  const five = (x, y, w) => [0, 1, 2, 3, 4].map((i) => line(x, y + i * G, x + w, y + i * G)).join('');
  const clef = (kind, x, y) => kind === 'treble'
    ? `<text x="${x}" y="${y + 3 * G}" font-family="Music" font-size="${G * 4}" fill="${INK}">\u{1D11E}</text>`
    : `<text x="${x}" y="${y + G}" font-family="Music" font-size="${G * 4}" fill="${INK}">\u{1D122}</text>`;
  /* yb = bottom line of the staff; base = staff step of that line (2 = E4 treble, -10 = G2 bass). */
  function note(x, yb, base, names, d, id, cls = '') {
    const st = names.map(T.step), ys = st.map((s) => yb - (s - base) * G / 2), mid = base + 4, open = d >= 2; let o = '';
    st.forEach((s, i) => {
      for (let l = base - 2; l >= s; l -= 2) o += line(x - 12, yb - (l - base) * G / 2, x + 12, yb - (l - base) * G / 2, 1.3);
      for (let l = base + 10; l <= s; l += 2) o += line(x - 12, yb - (l - base) * G / 2, x + 12, yb - (l - base) * G / 2, 1.3);
      o += `<ellipse class="${open ? 'nh open' : 'nh'}" cx="${x}" cy="${ys[i]}" rx="7" ry="5.2" transform="rotate(-18 ${x} ${ys[i]})"/>`;
      if (names[i].includes('#')) o += `<text x="${x - 20}" y="${ys[i] + 5}" font-size="16" fill="${INK}">♯</text>`;
    });
    if (d === 3 || d === 1.5) o += `<circle cx="${x + 13}" cy="${ys[0] - 3}" r="2" fill="${INK}"/>`;
    if (d < 4) {
      const up = st[0] < mid;
      o += up ? line(x + 6.5, ys[ys.length - 1] - 2, x + 6.5, ys[ys.length - 1] - 36, 1.8, INK) : line(x - 6.5, ys[0] + 2, x - 6.5, ys[0] + 36, 1.8, INK);
      if (d === .5) { const X = up ? x + 6.5 : x - 6.5, Y = up ? ys[0] - 36 : ys[0] + 36, s = up ? 1 : -1; o += `<path d="M${X} ${Y}q2 ${10 * s} 9 ${14 * s}q-1 ${-6 * s} -9 ${-9 * s}z" fill="${INK}"/>`; }
    }
    return `<g class="ev ${cls}" ${id ? `data-ev="${id}"` : ''}>${o}</g>`;
  }
  function restSym(x, yb, d, full) {
    if (d >= full) return `<rect x="${x - 8}" y="${yb - 3 * G}" width="16" height="6" fill="${INK}"/>`;
    if (d === 2) return `<rect x="${x - 8}" y="${yb - 2 * G - 6}" width="16" height="6" fill="${INK}"/>`;
    return `<text x="${x - 5}" y="${yb - 2 * G}" font-family="Music" font-size="${G * 4}" fill="${INK}">\u{1D13D}</text>`;
  }

  /* Full score for a song. per = measures per line. */
  function score(song, { per = 4, bars = song.bars, from = 0 } = {}) {
    const both = song.R.length && song.L.length, one = !both, W = per * 170 + 92, H = both ? 208 : 116, sys = Math.ceil((bars - from) / per);
    let o = '';
    for (let s = 0; s < sys; s++) {
      const y = 38 + s * H, y2 = y + 96, treble = song.R.length > 0, sig = s === 0;
      const top = treble ? y : null, bot = song.L.length ? (treble ? y2 : y) : null;
      if (top !== null) o += five(8, top, W - 16) + clef('treble', 12, top);
      if (bot !== null) o += five(8, bot, W - 16) + clef('bass', 12, bot);
      const y0 = top !== null ? top : bot, y1 = (bot !== null ? bot : top) + 4 * G;
      if (both) o += line(8, y0, 8, y1, 2, INK);
      if (sig) [top, bot].forEach((yy) => { if (yy !== null) o += `<text x="62" y="${yy + 2 * G - 1}" class="sig">${song.beats}</text><text x="62" y="${yy + 4 * G - 1}" class="sig">4</text>`; });
      const X = 84, bw = (W - 92) / per;
      for (let b = 0; b < per; b++) {
        const bar = from + s * per + b; if (bar >= bars) break;
        o += `<rect class="barbox" data-bar="${bar}" x="${X + b * bw}" y="${y0 - 18}" width="${bw}" height="${y1 - y0 + 36}" rx="6"/>`;
        [[song.R, 2, top], [song.L, -10, bot]].forEach(([part, base, yy], pi) => {
          if (yy === null) return;
          part.forEach((e, i) => {
            if (e.bar !== bar) return;
            const x = X + b * bw + 22 + (e.t - bar * song.beats) * (bw - 26) / song.beats;
            o += e.rest ? restSym(e.d >= song.beats ? X + b * bw + bw / 2 : x, yy + 4 * G, e.d, song.beats) : note(x, yy + 4 * G, base, e.notes, e.d, (pi ? 'L' : 'R') + i);
          });
        });
        const xx = X + (b + 1) * bw, end = bar === bars - 1;
        o += end ? line(xx - 6, y0, xx - 6, y1, 1.4, INK) + line(xx - 1, y0, xx - 1, y1, 4, INK) : line(xx, y0, xx, y1, 1.3);
      }
    }
    return `<svg class="score" viewBox="0 0 ${W} ${sys * H + 24}" role="img" aria-label="Sheet music for ${esc(song.title)}">${o}</svg>`;
  }

  /* Colored block picture of a song. */
  function blocks(song, { per = 4, bars = song.bars, from = 0 } = {}) {
    const bt = 46, W = per * song.beats * bt + 4, pitches = song.R.concat(song.R.length ? [] : song.L).filter((e) => !e.rest).flatMap((e) => e.notes.map(T.step));
    const main = song.R.length ? song.R : song.L, lh = song.R.length ? song.L : [], lo = Math.min(...pitches), hi = Math.max(...pitches);
    const rh = (hi - lo) * 9 + 36, H = rh + (lh.length ? 40 : 0) + 20, sys = Math.ceil((bars - from) / per); let o = '';
    for (let s = 0; s < sys; s++) for (let b = 0; b < per; b++) {
      const bar = from + s * per + b; if (bar >= bars) break;
      const X = 2 + b * song.beats * bt, Y = 4 + s * H;
      o += `<rect class="barbox" data-bar="${bar}" x="${X}" y="${Y}" width="${song.beats * bt}" height="${H - 12}" rx="6"/>`;
      main.forEach((e, i) => {
        if (e.bar !== bar) return; const x = X + (e.t - bar * song.beats) * bt, w = e.d * bt - 4;
        if (e.rest) { o += `<text x="${x + e.d * bt / 2}" y="${Y + rh / 2 + 6}" class="rest">rest</text>`; return; }
        const y = Y + 5 + (hi - T.step(e.notes[0])) * 9;
        o += `<g class="ev" data-ev="${song.R.length ? 'R' : 'L'}${i}"><rect class="blk" x="${x + 2}" y="${y}" width="${w}" height="30" rx="5" fill="${T.color(T.midi(e.notes[0]))}"/><text x="${x + (e.d < 1 ? 2 + w / 2 : 11)}" y="${y + 21}" class="bl" ${e.d < 1 ? 'text-anchor="middle"' : ''}>${e.notes.length > 1 ? '' : e.notes[0].slice(0, -1)}</text>${e.finger && e.d >= 1 ? `<text x="${x + w - 4}" y="${y + 24}" class="fg">${e.finger}</text>` : ''}</g>`;
      });
      lh.forEach((e, i) => {
        if (e.bar !== bar || e.rest) return; const x = X + (e.t - bar * song.beats) * bt, c = T.color(T.midi(e.notes[0]));
        o += `<g class="ev" data-ev="L${i}"><rect class="blk lh" x="${x + 3}" y="${Y + rh + 6}" width="${e.d * bt - 6}" height="26" rx="5" style="stroke:${c}"/><text x="${x + 12}" y="${Y + rh + 24}" class="ls">${e.notes.length > 1 ? e.notes.map((n) => n.slice(0, -1)).join(' ') : 'Left ' + e.notes[0].slice(0, -1)}</text></g>`;
      });
    }
    return `<svg class="score blocks" viewBox="0 0 ${W} ${sys * H}" role="img" aria-label="Block picture of ${esc(song.title)}">${o}</svg>`;
  }

  /* Short row of notes, used for reading cards and quizzes. */
  function staff(notes, { clef: c, w = 340 } = {}) {
    const names = notes.split(' '), bass = c === 'bass' || (!c && T.step(names[0]) < 0), y = 40;
    const gap = (w - 90) / names.length;
    return `<svg class="score small" viewBox="0 0 ${w} 130" role="img" aria-label="${names.length} note${names.length > 1 ? 's' : ''} on the ${bass ? 'bass' : 'treble'} staff">${five(8, y, w - 16)}${clef(bass ? 'bass' : 'treble', 12, y)}${names.map((n, i) => note(84 + gap * (i + .4), y + 4 * G, bass ? -10 : 2, [n], 1)).join('')}</svg>`;
  }

  /* Keyboard diagram. hl maps note names to a finger number or ''. */
  function keyboard({ from = 'C4', to = 'B4', hl = {}, black, sharp = [] }, title) {
    const a = T.midi(from), z = T.midi(to), wh = []; for (let n = a; n <= z; n++) if (!T.isBlack(n)) wh.push(n);
    const w = Math.min(46, 640 / wh.length), H = Math.max(110, w * 3); let o = '';
    wh.forEach((n, i) => {
      const nm = T.nameOf(n), on = nm in hl;
      o += `<rect x="${i * w + 1}" y="1" width="${w}" height="${H}" rx="4" fill="${on ? T.color(n) : '#fff'}" stroke="#8f98a8" stroke-width="1.2"/>`;
      if (on) o += `<text x="${i * w + 1 + w / 2}" y="${H - 9}" class="kl">${T.letter(n)}</text>`;
      if (on && hl[nm]) o += `<circle cx="${i * w + 1 + w / 2}" cy="${H + 20}" r="12" fill="#fff" stroke="${LINE}" stroke-width="1.3"/><text x="${i * w + 1 + w / 2}" y="${H + 25}" class="kf">${hl[nm]}</text>`;
    });
    wh.forEach((n, i) => {
      if (n + 1 > z || !T.isBlack(n + 1)) return;
      const l = T.letter(n + 1), nm = T.nameOf(n + 1);
      const f = sharp.includes(nm) ? '#d6324a' : nm in hl ? T.color(n + 1) : black === 'groups' ? (l === 'C#' || l === 'D#' ? '#e07b2c' : '#3f78d8') : INK;
      o += `<rect x="${(i + 1) * w + 1 - w * .29}" y="1" width="${w * .58}" height="${H * .6}" rx="3" fill="${f}" stroke="${INK}"/>`;
    });
    const fing = Object.values(hl).some(Boolean);
    return `<svg class="kbd" viewBox="0 0 ${wh.length * w + 2} ${H + (fing ? 36 : 4)}" style="max-width:${Math.round(wh.length * w * 1.25)}px" role="img" aria-label="${esc(title || 'Keyboard diagram')}">${o}</svg>`;
  }
  function rhythm(pat) {
    let x = 26, o = ''; const y = 62;
    pat.split(/\s+/).forEach((k) => {
      if (k === '|') { o += line(x - 8, 20, x - 8, 78, 1.5); x += 18; return; }
      if (k === 'r') { o += `<text x="${x - 6}" y="${y - 6}" font-family="Music" font-size="48" fill="${INK}">\u{1D13D}</text>`; x += 58; return; }
      const nh = (X, open) => `<ellipse class="nh${open ? ' open' : ''}" cx="${X}" cy="${y}" rx="8" ry="6" transform="rotate(-18 ${X} ${y})"/>` + line(X + 7.4, y - 2, X + 7.4, y - 40, 2, INK);
      if (k === 'e') { o += `<g class="ev">${nh(x)}${nh(x + 26)}${line(x + 6.6, y - 40, x + 34.2, y - 40, 6, INK)}</g>`; x += 62; } else { o += `<g class="ev">${nh(x, k === 'h')}</g>`; x += k === 'h' ? 96 : 58; }
    });
    return `<svg class="score small" viewBox="0 0 ${x} 90" style="max-width:${x * 1.5}px" role="img" aria-label="Rhythm pattern">${o}</svg>`;
  }
  const CH3 = { C: ['C3', 'E3', 'G3'], F: ['C3', 'F3', 'A3'], G: ['B2', 'D3', 'G3'], Am: ['C3', 'E3', 'A3'] };
  function chords(list, inv) {
    return `<div class="chordrow">${list.map((c) => {
      const ns = inv ? CH3[c] : T.chordNotes(c, 3).map(T.nameOf), hl = Object.fromEntries(ns.map((n) => [n, '']));
      return `<figure>${keyboard({ from: inv ? 'B2' : 'C3', to: inv ? 'B3' : 'E4', hl }, T.chordName(c) + ' chord')}<figcaption>${T.chordName(c)}: ${ns.map((n) => T.say(T.midi(n))).join(', ')}</figcaption></figure>`;
    }).join('')}</div>`;
  }
  const chart = (rows) => `<div class="chart">${rows.map((r) => r.map((c) => `<span>${c.split(' ').map((x) => `<b style="background:${T.COLORS[x[0]]}">${esc(x)}</b>`).join('')}</span>`).join('')).join('')}</div>`;

  function visual(v, small) {
    if (!v) return '';
    if (v.img) return `<img class="pic" src="img/${v.img}.png" alt="${esc(v.alt)}" loading="lazy">`;
    if (v.kb) return keyboard(v.kb);
    if (v.staff) return staff(v.staff, { clef: v.clef });
    if (v.blocks) return blocks(window.Songs.get(v.blocks), { bars: v.bars, per: small ? 2 : 4 });
    if (v.staffSong) return score(window.Songs.get(v.staffSong), { bars: v.bars, per: small ? 2 : 4 });
    if (v.rhythm) return rhythm(v.rhythm);
    if (v.chords) return chords(v.chords, v.inv);
    if (v.chart) return chart(v.chart);
    if (v.list) return `<ol class="steps">${v.list.map((x) => `<li>${esc(x)}</li>`).join('')}</ol>`;
    return '';
  }
  window.Notation = { score, blocks, staff, keyboard, rhythm, chords, chart, visual, CH3, esc };
})();
