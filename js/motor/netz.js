// Zeichnet das Gelände: nah 1-m-Felder, mit der Entfernung immer gröber, fließend überblendet.
import * as THREE from '../../lib/three.js';
import { FELDER, baueStueck } from './netz-bau.js';

const N = FELDER, WURZEL = 16384, KLEIN = 32;

/** gemeinsames Raster aller Stücke: Lage 0..1 und Schürze gegen feinste Lücken */
function raster() {
  const g = [], idx = [];
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) g.push(i / N, 0, j / N);
  const W = N + 1;
  // die Diagonale liegt genau wie in Gelaende.boden()
  for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const a = j * W + i; idx.push(a, a + W + 1, a + 1, a, a + W, a + W + 1); }
  let v = W * W;
  const kante = (f, um) => {
    for (let i = 0; i <= N; i++) { const k = f(i); g.push(g[k * 3], 1, g[k * 3 + 2]); }
    for (let i = 0; i < N; i++) { const a = f(i), b = f(i + 1), c = v + i, d = v + i + 1; if (um) idx.push(a, d, b, a, c, d); else idx.push(a, b, d, a, d, c); }
    v += W;
  };
  kante((i) => i, false); kante((i) => N * W + i, true); kante((i) => i * W, true); kante((i) => i * W + N, false);
  return { pos: new THREE.BufferAttribute(new Float32Array(g), 3), idx: new THREE.BufferAttribute(new Uint16Array(idx), 1) };
}

export class Netz {
  constructor(szene, material, gelaende) {
    this.szene = szene; this.material = material; this.g = gelaende;
    this.raster = raster();
    this.stuecke = new Map();       // fertige Stücke
    this.offen = new Map();         // in Arbeit
    this.schlange = [];
    this.faktor = 1.5;              // größer = feiner, aber langsamer
    this.bild = 0;
    this.gruppe = new THREE.Group(); szene.add(this.gruppe);
    this.arbeiter = [];
    const paket = gelaende.paket();
    for (let i = 0; i < 2; i++) {
      const a = { w: new Worker(new URL('./netz-arbeiter.js', import.meta.url), { type: 'module' }), last: 0 };
      a.w.postMessage({ paket });
      a.w.onmessage = (e) => { a.last--; this.fertig(e.data); };
      this.arbeiter.push(a);
    }
  }

  fertig(d) {
    const o = this.offen.get(d.k);
    this.offen.delete(d.k);
    if (!o || this.stuecke.has(d.k)) return;
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', this.raster.pos);
    geo.setIndex(this.raster.idx);
    geo.setAttribute('aH', new THREE.BufferAttribute(d.h, 2));
    geo.setAttribute('aN', new THREE.BufferAttribute(d.n, 4, true));
    // Hülle in den Einheiten des Stücks (0..1 breit, Höhe in m)
    const r = Math.max(o.s * 0.75, (d.max - d.min) * 0.6 + o.s * 0.71);
    const m = new THREE.Mesh(geo, this.material);
    m.position.set(o.x, 0, o.z); m.scale.set(o.s, 1, o.s);
    m.updateMatrixWorld(); m.matrixAutoUpdate = false; m.matrixWorldAutoUpdate = false;
    m.frustumCulled = false; m.visible = false;
    this.gruppe.add(m);
    this.stuecke.set(d.k, { m, geo, x: o.x, z: o.z, s: o.s, kugel: new THREE.Sphere(new THREE.Vector3(o.x + o.s / 2, (d.min + d.max) / 2, o.z + o.s / 2), r), zuletzt: this.bild });
  }

  /** Abstand wie im Shader: waagrecht oder Höhe über Grund, was größer ist */
  abstand(x, z, s, p, ueber) {
    const dx = Math.max(x - p.x, 0, p.x - x - s), dz = Math.max(z - p.z, 0, p.z - z - s);
    return Math.max(Math.sqrt(dx * dx + dz * dz), ueber);
  }

  aktualisiere(kamera, wartend = false) {
    this.bild++;
    const p = kamera.position, ueber = Math.max(0, p.y - this.g.natur.hoehe(p.x, p.z)) * 0.8;
    const u = this.material.uniforms;
    u.uAuge.value.set(p.x, p.z, ueber); u.uFaktor.value = this.faktor;
    this.frustum ||= new THREE.Frustum(); this.mat ||= new THREE.Matrix4();
    this.frustum.setFromProjectionMatrix(this.mat.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse));
    for (const s of this.stuecke.values()) s.m.visible = false;
    this.schlange.length = 0;
    this.gezeigt = 0; this.fehlt = 0;
    this.gehe(-WURZEL / 2, -WURZEL / 2, WURZEL, p, ueber);
    this.schlange.sort((a, b) => a.wert - b.wert);
    for (const q of this.schlange) {
      const a = this.arbeiter[0].last <= this.arbeiter[1].last ? this.arbeiter[0] : this.arbeiter[1];
      if (a.last >= (wartend ? 40 : 4)) break;
      if (this.offen.has(q.k)) continue;
      this.offen.set(q.k, q); a.last++;
      a.w.postMessage({ k: q.k, x: q.x, z: q.z, s: q.s });
    }
    if (this.bild % 60 === 0) for (const [k, s] of this.stuecke) if (this.bild - s.zuletzt > 400) { this.gruppe.remove(s.m); s.geo.dispose(); this.stuecke.delete(k); }
  }

  hole(x, z, s, wert) {
    const k = s + '_' + x + '_' + z, t = this.stuecke.get(k);
    if (t) { t.zuletzt = this.bild; return t; }
    if (!this.offen.has(k)) this.schlange.push({ k, x, z, s, wert });
    this.fehlt++;
    return null;
  }

  gehe(x, z, s, p, ueber) {
    const d = this.abstand(x, z, s, p, ueber);
    if (s > 2048 || (s > KLEIN && d < this.faktor * s)) {
      const h = s / 2, K = [[x, z], [x + h, z], [x, z + h], [x + h, z + h]];
      if (h > 1024) { for (const [a, b] of K) this.gehe(a, b, h, p, ueber); return; }
      let alle = true;
      for (const [a, b] of K) if (!this.hole(a, b, h, this.abstand(a, b, h, p, ueber) / h)) alle = false;
      if (alle || !this.stuecke.has(s + '_' + x + '_' + z)) { for (const [a, b] of K) this.gehe(a, b, h, p, ueber); return; }
    } else if (s > KLEIN && d < this.faktor * s * 1.25) {
      // bald nötige feinere Stücke schon vorbereiten
      const h = s / 2; const f = this.fehlt;
      for (const [a, b] of [[x, z], [x + h, z], [x, z + h], [x + h, z + h]]) this.hole(a, b, h, 5 + d / s);
      this.fehlt = f;
    }
    const t = this.hole(x, z, s, d / s);
    if (t && this.frustum.intersectsSphere(t.kugel)) { t.m.visible = true; this.gezeigt++; }
  }

  /** alles für den ersten Blick fertig? */
  get bereit() { return this.fehlt === 0; }
}
export { baueStueck };
