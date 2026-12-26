/* The on-screen piano. One instance per screen; notes go to Sound's input bus. */
(function () {
  const T = window.Theory, S = window.Sound;
  const KEYMAP = 'awsedftgyhujkolp'.split('');
  let current = null;

  class Piano {
    constructor(el, o = {}) {
      this.el = el; this.from = T.midi(o.from || 'C4'); this.to = T.midi(o.to || 'C5');
      if (T.isBlack(this.from)) this.from--; if (T.isBlack(this.to)) this.to++;
      this.labels = o.labels !== false; this.colors = !!o.colors; this.silent = !!o.silent;
      this.keys = new Map(); this.down = new Map(); this.kbDown = new Map();
      this.render(); this.bind(); current = this;
    }
    render() {
      const whites = []; for (let n = this.from; n <= this.to; n++) if (!T.isBlack(n)) whites.push(n);
      const W = 100 / whites.length;
      this.el.innerHTML = ''; this.el.classList.add('piano');
      const mk = (dir, label) => { const b = document.createElement('button'); b.className = 'shift'; b.textContent = label; b.setAttribute('aria-label', dir < 0 ? 'Show lower keys' : 'Show higher keys'); b.addEventListener('click', () => this.scroller.scrollBy({ left: dir * this.scroller.clientWidth * .6, behavior: 'smooth' })); return b; };
      this.shifts = document.createElement('div'); this.shifts.className = 'shifts'; this.shifts.append(mk(-1, 'Lower keys'), mk(1, 'Higher keys'));
      this.scroller = document.createElement('div'); this.scroller.className = 'piano-scroll';
      const bed = document.createElement('div'); bed.className = 'piano-bed';
      bed.style.setProperty('--whites', whites.length);
      const add = (n, black, x) => {
        const k = document.createElement('div'); k.className = 'key ' + (black ? 'black' : 'white');
        k.dataset.n = n; k.style.left = x + '%'; k.style.width = (black ? W * .58 : W) + '%';
        k.setAttribute('role', 'button'); k.setAttribute('aria-label', T.say(n) + (n === 60 ? ', middle C' : '')); k.tabIndex = -1;
        k.style.setProperty('--note', T.color(n));
        k.innerHTML = '<span class="finger"></span>' + (black ? '' : '<span class="label">' + T.letter(n) + '</span>');
        bed.appendChild(k); this.keys.set(n, k);
      };
      whites.forEach((n, i) => add(n, false, i * W));
      whites.forEach((n, i) => { if (n + 1 <= this.to && T.isBlack(n + 1)) add(n + 1, true, (i + 1) * W - W * .29); });
      this.scroller.appendChild(bed); this.el.append(this.shifts, this.scroller); this.bed = bed;
      const fit = () => { this.shifts.hidden = this.scroller.scrollWidth <= this.scroller.clientWidth + 2; }; fit(); this.ro = new ResizeObserver(fit); this.ro.observe(this.scroller);
      this.el.classList.toggle('show-labels', this.labels); this.el.classList.toggle('show-colors', this.colors);
      this.whites = whites;
    }
    setLabels(on) { this.labels = on; this.el.classList.toggle('show-labels', on); }
    keyAt(x, y) { const e = document.elementFromPoint(x, y); const k = e && e.closest && e.closest('.key'); return k && this.bed.contains(k) ? Number(k.dataset.n) : null; }
    press(n, vel, source) { const k = this.keys.get(n); if (k) k.classList.add('down'); if (!this.silent) S.noteOn(n, vel); S.emit('on', n, vel, source); }
    release(n, source) { const k = this.keys.get(n); if (k) k.classList.remove('down'); S.noteOff(n); S.emit('off', n, 0, source); }
    bind() {
      this.bed.addEventListener('pointerdown', (e) => {
        const n = this.keyAt(e.clientX, e.clientY); if (n === null) return;
        e.preventDefault(); S.ensure();
        const r = this.keys.get(n).getBoundingClientRect(), v = .5 + .45 * Math.min(1, (e.clientY - r.top) / r.height);
        this.down.set(e.pointerId, n); this.press(n, v, 'touch');
      });
      this.move = (e) => {
        if (!this.down.has(e.pointerId)) return;
        const n = this.keyAt(e.clientX, e.clientY), was = this.down.get(e.pointerId);
        if (n !== null && n !== was) { this.release(was, 'touch'); this.down.set(e.pointerId, n); this.press(n, .7, 'touch'); }
      };
      this.up = (e) => { if (!this.down.has(e.pointerId)) return; this.release(this.down.get(e.pointerId), 'touch'); this.down.delete(e.pointerId); };
      this.kd = (e) => {
        if (e.repeat || e.metaKey || e.ctrlKey || e.altKey || /INPUT|TEXTAREA|SELECT/.test(e.target.tagName)) return;
        const i = KEYMAP.indexOf(e.key.toLowerCase()); if (i < 0) return;
        const base = this.from <= 60 && this.to >= 64 ? 60 : Math.ceil(this.from / 12) * 12, n = base + i;
        if (this.kbDown.has(e.code) || !this.keys.has(n)) return;
        this.kbDown.set(e.code, n); this.press(n, .75, 'keys');
      };
      this.ku = (e) => { if (!this.kbDown.has(e.code)) return; this.release(this.kbDown.get(e.code), 'keys'); this.kbDown.delete(e.code); };
      this.off = S.onInput((e) => { if (e.source !== 'midi' && e.source !== 'mic') return; const k = this.keys.get(e.midi); if (k) k.classList.toggle('down', e.type === 'on'); });
      addEventListener('pointermove', this.move); addEventListener('pointerup', this.up); addEventListener('pointercancel', this.up);
      addEventListener('keydown', this.kd); addEventListener('keyup', this.ku);
    }
    destroy() {
      this.down.forEach((n) => this.release(n, 'touch')); this.kbDown.forEach((n) => this.release(n, 'keys'));
      removeEventListener('pointermove', this.move); removeEventListener('pointerup', this.up); removeEventListener('pointercancel', this.up);
      removeEventListener('keydown', this.kd); removeEventListener('keyup', this.ku); this.off(); this.ro.disconnect(); if (current === this) current = null;
    }
    /* Show which keys to play. finger is optional. */
    hint(list, cls = 'hint') {
      this.clear(cls);
      list.forEach(({ n, finger, hand }) => {
        const k = this.keys.get(n); if (!k) return; k.classList.add(cls);
        if (hand) k.dataset.hand = hand; k.querySelector('.finger').textContent = finger || '';
      });
      if (list.length) this.reveal(list[0].n);
    }
    clear(cls = 'hint') { this.keys.forEach((k) => { if (k.classList.contains(cls)) { k.classList.remove(cls); k.querySelector('.finger').textContent = ''; delete k.dataset.hand; } }); }
    mark(n, cls, ms = 380) { const k = this.keys.get(n); if (!k) return; k.classList.remove(cls); void k.offsetWidth; k.classList.add(cls); setTimeout(() => k.classList.remove(cls), ms); }
    reveal(n) {
      const k = this.keys.get(n), b = this.scroller; if (!k || b.scrollWidth <= b.clientWidth + 2) return;
      const x = k.offsetLeft, w = k.offsetWidth;
      if (x < b.scrollLeft + 10 || x + w > b.scrollLeft + b.clientWidth - 10) b.scrollTo({ left: x - b.clientWidth / 2 + w / 2, behavior: 'smooth' });
    }
  }
  Piano.current = () => current;
  window.Piano = Piano;
})();
