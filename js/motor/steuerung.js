// Eingaben: links Joystick (erscheint unter dem Daumen), rechts wischen = umschauen, große Tasten; am PC Tastatur und Maus.
const RADIUS = 58, TOT = 0.1;

export class Steuerung {
  constructor(flaeche, knuepf) {
    this.x = 0; this.y = 0; this.brems = false; this.hoch = 0;
    this.blick = { x: 0, y: 0 }; this.wischt = false;
    this.tasten = new Set(); this.aktiv = false;
    this.joy = null; this.wisch = new Map();
    this.k = knuepf;
    flaeche.addEventListener('pointerdown', (e) => {
      if (!this.aktiv) return;
      e.preventDefault(); flaeche.setPointerCapture?.(e.pointerId);
      if (e.pointerType !== 'mouse' && e.clientX < innerWidth * 0.45 && !this.joy) {
        this.joy = { id: e.pointerId, x: e.clientX, y: e.clientY };
        knuepf.joy.style.transform = `translate(${e.clientX}px,${e.clientY}px)`; knuepf.joy.classList.add('an'); this.knopf(0, 0);
      } else this.wisch.set(e.pointerId, [e.clientX, e.clientY]);
    });
    flaeche.addEventListener('pointermove', (e) => {
      if (this.joy?.id === e.pointerId) {
        let dx = e.clientX - this.joy.x, dy = e.clientY - this.joy.y; const l = Math.hypot(dx, dy);
        if (l > RADIUS) { dx *= RADIUS / l; dy *= RADIUS / l; }
        this.knopf(dx, dy);
        const w = (v) => { v /= RADIUS; const a = Math.max(0, Math.abs(v) - TOT) / (1 - TOT); return Math.sign(v) * a; };
        this.x = w(dx); this.y = -w(dy);
      }
      const p = this.wisch.get(e.pointerId);
      if (p) { this.blick.x += e.clientX - p[0]; this.blick.y += e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; }
      this.wischt = this.wisch.size > 0;
    });
    const los = (e) => {
      if (this.joy?.id === e.pointerId) { this.joy = null; this.x = this.y = 0; knuepf.joy.classList.remove('an'); }
      this.wisch.delete(e.pointerId); this.wischt = this.wisch.size > 0;
    };
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) flaeche.addEventListener(t, los);
    this.taste(knuepf.brems, (v) => { this.bremsTaste = v; });
    this.taste(knuepf.rauf, (v) => { this.raufTaste = v; });
    this.taste(knuepf.runter, (v) => { this.runterTaste = v; });
    addEventListener('keydown', (e) => { if (e.target.closest?.('button') && e.code === 'Space') e.preventDefault(); this.tasten.add(e.code); if (this.aktiv && /Arrow|Space/.test(e.code)) e.preventDefault(); });
    addEventListener('keyup', (e) => this.tasten.delete(e.code));
    addEventListener('blur', () => this.loslassen());
    document.addEventListener('visibilitychange', () => this.loslassen());
  }

  taste(el, f) {
    el.addEventListener('pointerdown', (e) => { e.preventDefault(); e.stopPropagation(); el.setPointerCapture?.(e.pointerId); el.classList.add('gedrueckt'); f(true); });
    for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) el.addEventListener(t, () => { el.classList.remove('gedrueckt'); f(false); });
  }

  knopf(x, y) { this.k.joy.firstElementChild.style.transform = `translate(${x}px,${y}px)`; }

  loslassen() { this.tasten.clear(); this.joy = null; this.wisch.clear(); this.wischt = false; this.x = this.y = 0; this.bremsTaste = this.raufTaste = this.runterTaste = false; this.k.joy.classList.remove('an'); }

  /** einmal pro Bild: { x, y, brems, hoch, schnell, blickX, blickY } */
  lies() {
    const t = (...k) => k.some((c) => this.tasten.has(c)) ? 1 : 0;
    const o = {
      x: Math.max(-1, Math.min(1, this.x + t('KeyD', 'ArrowRight') - t('KeyA', 'ArrowLeft'))),
      y: Math.max(-1, Math.min(1, this.y + t('KeyW', 'ArrowUp') - t('KeyS', 'ArrowDown'))),
      hoch: (this.raufTaste ? 1 : 0) - (this.runterTaste ? 1 : 0) + t('KeyE', 'Space') - t('KeyQ'),
      brems: !!(this.bremsTaste || t('Space', 'KeyS', 'ArrowDown')), schnell: !!t('ShiftLeft', 'ShiftRight'),
      blickX: this.blick.x, blickY: this.blick.y, wischt: this.wischt,
    };
    this.blick.x = this.blick.y = 0;
    return o;
  }
}
