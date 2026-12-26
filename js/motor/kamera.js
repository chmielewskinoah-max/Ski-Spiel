// Verfolgerkamera hinter der Figur und freie Flugkamera.
import * as THREE from '../../lib/three.js';

const klemme = (x, a, b) => Math.max(a, Math.min(b, x));

export class Verfolger {
  constructor(kamera, g) { this.k = kamera; this.g = g; this.neu = true; this.dreh = 0; this.neig = 0; this.ruhe = 0; }
  aktualisiere(dt, f, e) {
    const s = f.sicht || f;
    if (e.wischt) { this.ruhe = 0; this.dreh -= e.blickX * 0.006; this.neig = klemme(this.neig + e.blickY * 0.004, -0.35, 1.1); } else if ((this.ruhe += dt) > 1.2) { const a = Math.min(1, dt * 2.5); this.dreh = Math.atan2(Math.sin(this.dreh), Math.cos(this.dreh)) * (1 - a); this.neig *= 1 - a; }
    const v = f.tempo;
    // folgt der Fahrtrichtung, im Stand der Blickrichtung
    const ziel = v > 2.5 && !f.luft ? Math.atan2(f.vx, f.vz) : this.neu && f.steht ? f.blick : f.steht || f.brems > 0.4 ? this.w : s.richtung;
    let d = ziel - (this.w ?? ziel); d = Math.atan2(Math.sin(d), Math.cos(d));
    this.w = this.neu ? ziel : this.w + d * Math.min(1, dt * 3.6);
    const [a, b] = this.g.steigung(s.x, s.z, 8), w = this.w + this.dreh;
    const steigt = a * Math.sin(this.w) + b * Math.cos(this.w);      // negativ = bergab
    const ab = 6.2 + v * 0.06, hoch = 2.5 + this.neig * 5.5;
    const px = s.x - Math.sin(w) * ab, pz = s.z - Math.cos(w) * ab;
    const boden = Math.max(this.g.boden(px, pz), this.g.boden((px + s.x) / 2, (pz + s.z) / 2));
    let py = Math.max(s.y + hoch - klemme(steigt, -0.9, 0.6) * ab * 0.72, boden + 1.1);
    this.hy = this.neu ? py - s.y : this.hy + (py - s.y - this.hy) * Math.min(1, dt * 5);
    py = Math.max(s.y + this.hy, this.g.boden(px, pz) + 0.7);
    this.k.position.set(px, py, pz);
    const vor = 7;
    const by = s.y + 1.2 + klemme(steigt, -0.9, 0.6) * vor * 0.55 * Math.cos(this.dreh);
    this.k.up.set(0, 1, 0); this.k.lookAt(s.x + Math.sin(w) * vor * 0.6, by, s.z + Math.cos(w) * vor * 0.6);
    const fov = 60 + klemme(v - 8, 0, 25) * 0.42; this.fov = this.neu ? fov : this.fov + (fov - this.fov) * Math.min(1, dt * 2);
    this.neu = false;
  }
}

export class Flug {
  constructor(kamera, g) { this.k = kamera; this.g = g; this.p = new THREE.Vector3(0, 2300, 1500); this.w = Math.PI; this.n = -0.3; this.v = new THREE.Vector3(); this.fov = 60; }
  schaue(x, y, z, w, n) { this.p.set(x, y, z); this.w = w; this.n = n; this.v.set(0, 0, 0); }
  aktualisiere(dt, e) {
    this.w -= e.blickX * 0.0042; this.n = klemme(this.n - e.blickY * 0.0042, -1.5, 1.2);
    const ueber = Math.max(0, this.p.y - this.g.boden(this.p.x, this.p.z));
    const tempo = klemme(18 + ueber * 0.55, 18, 260) * (e.schnell ? 3 : 1);
    const cn = Math.cos(this.n), vor = new THREE.Vector3(Math.sin(this.w) * cn, Math.sin(this.n), Math.cos(this.w) * cn), re = new THREE.Vector3(-Math.cos(this.w), 0, Math.sin(this.w));
    const z = vor.multiplyScalar(e.y).addScaledVector(re, e.x); z.y += e.hoch; z.multiplyScalar(tempo);
    this.v.lerp(z, Math.min(1, dt * 4)); this.p.addScaledVector(this.v, dt);
    this.p.x = klemme(this.p.x, -2600, 2600); this.p.z = klemme(this.p.z, -2600, 2600);
    this.p.y = klemme(this.p.y, this.g.boden(this.p.x, this.p.z) + 2, 3800);
    this.k.position.copy(this.p); this.k.up.set(0, 1, 0);
    this.k.lookAt(this.p.x + Math.sin(this.w) * cn, this.p.y + Math.sin(this.n), this.p.z + Math.cos(this.w) * cn);
  }
}
