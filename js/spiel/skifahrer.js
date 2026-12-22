// Einfaches Gleiten (Platzhalter für das spätere richtige Skifahren).
import { schneeAn } from '../welt/schnee.js';
import { GEBIET } from '../data/berg.js';

const G = 9.81, SCHRITT = 1 / 120, RAND = 60;

export class Skifahrer {
  constructor(gelaende) { this.g = gelaende; this.setze(0, 0, 0); this.rest = 0; }

  setze(x, z, richtung) {
    Object.assign(this, { x, z, y: this.g.boden(x, z), vx: 0, vy: 0, vz: 0, richtung, lage: 0, tempo: 0, luft: false, steil: 0, brems: 0, sicher: [x, z] });
    this.alt = { x: this.x, y: this.y, z: this.z, richtung };
    this.n = this.normale();
  }

  normale() { const [a, b] = this.g.steigung(this.x, this.z, 0.9), l = 1 / Math.sqrt(1 + a * a + b * b); return [-a * l, l, -b * l]; }

  /** Fahrtrichtung bergab an dieser Stelle (Winkel) */
  falllinie() { const [a, b] = this.g.steigung(this.x, this.z, 6); return Math.atan2(-a, -b); }

  bewege(dt, e) {
    this.rest = Math.min(this.rest + dt, 0.1);
    while (this.rest >= SCHRITT) {
      this.alt = { x: this.x, y: this.y, z: this.z, richtung: this.richtung };
      this.schritt(SCHRITT, e); this.rest -= SCHRITT;
    }
    // zwischen zwei Rechenschritten weich überblenden
    const t = this.rest / SCHRITT, m = (a, b) => a + (b - a) * t;
    this.sicht = { x: m(this.alt.x, this.x), y: m(this.alt.y, this.y), z: m(this.alt.z, this.z), richtung: m(this.alt.richtung, this.richtung) };
  }

  schritt(dt, e) {
    const boden = this.g.boden(this.x, this.z), schnee = schneeAn(this.x, this.z);
    this.luft = this.y > boden + 0.06;
    const v = Math.hypot(this.vx, this.vz);
    const lenk = e.x, ziel = lenk * (v < 2 ? 1.6 : 2.05 / (1 + v * 0.045));
    this.drehung = (this.drehung || 0) + (ziel - (this.drehung || 0)) * Math.min(1, dt * 7);
    this.richtung -= this.drehung * dt * (this.luft ? 0.35 : 1);
    this.lage += (lenk * Math.min(1, v / 11) - this.lage) * Math.min(1, dt * 6);
    this.brems += ((e.brems ? 1 : 0) - this.brems) * Math.min(1, dt * 8);
    const fx = Math.sin(this.richtung), fz = Math.cos(this.richtung);
    if (this.luft) this.vy -= G * dt;
    else {
      const n = this.n = this.normale();
      // Hangabtrieb
      this.vx += n[0] * n[1] * G * dt; this.vy += (n[1] * n[1] - 1) * G * dt; this.vz += n[2] * n[1] * G * dt;
      // Ski-Richtung auf dem Hang und quer dazu
      const fy = -(fx * n[0] + fz * n[2]) / n[1], fl = 1 / Math.hypot(1, fy);
      const F = [fx * fl, fy * fl, fz * fl], Q = [n[1] * F[2] - n[2] * F[1], n[2] * F[0] - n[0] * F[2], n[0] * F[1] - n[1] * F[0]];
      let a = this.vx * F[0] + this.vy * F[1] + this.vz * F[2], q = this.vx * Q[0] + this.vy * Q[1] + this.vz * Q[2];
      // die Kanten halten: seitliches Rutschen wird abgebaut, ein Teil des Schwungs geht in die neue Richtung
      const halt = 1 - Math.exp(-dt * (a > -0.5 ? 5.5 : 2)), weg = q * halt; q -= weg;
      if (a > 1) a = Math.sqrt(a * a + Math.max(0, weg * (2 * q + weg)) * 0.82);
      const s = Math.sign(a);
      let br = (0.32 + (1 - schnee.glaette) * 2 + schnee.tiefe * 6) + a * a * 0.0044 + this.brems * 10.5 + Math.abs(this.lage) * a * a * 0.0016;
      a = Math.abs(a) < br * dt ? 0 : a - s * br * dt;
      // im Flachen mit den Stöcken anschieben
      if (e.y > 0.2 && a < 4.5 && !e.brems) a += e.y * 3.2 * dt * (1 - a / 4.6);
      this.vx = F[0] * a + Q[0] * q; this.vy = F[1] * a + Q[1] * q; this.vz = F[2] * a + Q[2] * q;
      // fast im Stand dreht die Skispitze von selbst zum Tal
      if (v < 2.5 && !e.brems && Math.abs(lenk) < 0.1 && n[1] < 0.995 && e.y < 0.2) { let d = Math.atan2(n[0], n[2]) - this.richtung; d = Math.atan2(Math.sin(d), Math.cos(d)); this.richtung += d * dt * 1.2; }
    }
    this.x += this.vx * dt; this.y += this.vy * dt; this.z += this.vz * dt;
    const neu = this.g.boden(this.x, this.z);
    if (this.y <= neu || (!this.luft && this.y < neu + 0.1)) {
      this.y = neu;
      const n = this.normale(), p = this.vx * n[0] + this.vy * n[1] + this.vz * n[2];
      if (p < 0 || !this.luft) { this.vx -= n[0] * p; this.vy -= n[1] * p; this.vz -= n[2] * p; }
    }
    this.tempo = Math.hypot(this.vx, this.vy, this.vz);
    this.steil = Math.sqrt(1 / (this.n[1] * this.n[1]) - 1);
    // Kartenrand
    const r = Math.min(this.x - GEBIET.x0, GEBIET.x1 - this.x, this.z - GEBIET.z0, GEBIET.z1 - this.z);
    if (r > RAND) this.sicher = [this.x, this.z];
    this.draussen = r < 0;
  }
}
