// Berechnet aus den Graten und Tälern (js/data/berg.js) das Gelände und schreibt es als Kacheln.
//  1. weiche Fläche durch alle Grate und Täler spannen
//  2. unregelmäßige Formen darüberlegen
//  3. Wasser und Hangrutsch über lange Zeit nachrechnen (Erosion): Rinnen, Rippen, Mulden
//  4. Schneedecke glättet kleine Rinnen
// Aufruf: node tools/berg-erzeugen.mjs [--bild datei.png]
import fs from 'node:fs';
import { WELT, GEBIET, KACHEL, GRATE, TAELER, HOERNER } from '../js/data/berg.js';
import { PISTEN } from '../js/data/pisten.js';
import { rauschen, fbm, sanft, zufall } from '../js/welt/rauschen.js';
import { kurve } from '../js/welt/kurve.js';
import { schummerung } from './bild.mjs';

const Z = 8;
const t0 = Date.now();
const log = (s) => console.log(((Date.now() - t0) / 1000).toFixed(1) + 's', s);

class Feld {
  constructor(m) { this.m = m; this.n = (WELT.x1 - WELT.x0) / m + 1; this.d = new Float32Array(this.n * this.n); }
  lies(x, z) {
    const gx = Math.min(this.n - 1.001, Math.max(0, (x - WELT.x0) / this.m)), gz = Math.min(this.n - 1.001, Math.max(0, (z - WELT.z0) / this.m));
    const i = gx | 0, j = gz | 0, fx = gx - i, fz = gz - j, k = j * this.n + i, d = this.d;
    return (d[k] * (1 - fx) + d[k + 1] * fx) * (1 - fz) + (d[k + this.n] * (1 - fx) + d[k + this.n + 1] * fx) * fz;
  }
  aufloesen(m) { const f = new Feld(m); for (let j = 0, k = 0; j < f.n; j++) for (let i = 0; i < f.n; i++, k++) f.d[k] = this.lies(WELT.x0 + i * m, WELT.z0 + j * m); return f; }
}

function linie(l, nr) {
  const p = kurve(l.pts, 4);
  let s = 0;
  return p.map((q, i) => {
    const a = p[Math.max(0, i - 1)], b = p[Math.min(p.length - 1, i + 1)];
    if (i) s += Math.hypot(q[0] - a[0], q[1] - a[1]);
    const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
    // an den Enden nicht wackeln, damit Anschlüsse und Gipfel an ihrem Platz bleiben
    const ende = Math.min(1, Math.min(i, p.length - 1 - i) / 30);
    const o = (rauschen(s / 230, nr * 7.3) + 0.5 * rauschen(s / 95, nr * 7.3 + 40)) * (l.wackel || 0) * ende;
    const y = q[2] + (rauschen(s / 120, nr * 5.1 + 90) + 0.5 * rauschen(s / 45, nr * 5.1 + 140)) * (l.zacken || 0) * ende;
    return [q[0] - dz / L * o, q[1] + dx / L * o, y, s];
  });
}

// ---------------------------------------------------------------- 1. Fläche
const n8 = (WELT.x1 - WELT.x0) / Z + 1;
const fest = new Float32Array(n8 * n8), wert = new Float32Array(n8 * n8), talboden = new Float32Array(n8 * n8);
const setze = (x, z, y, tal) => {
  const i = Math.round((x - WELT.x0) / Z), j = Math.round((z - WELT.z0) / Z);
  if (i < 0 || j < 0 || i >= n8 || j >= n8) return;
  const k = j * n8 + i;
  if (tal && fest[k] === 1) return;
  if (!tal && fest[k] === 1 && wert[k] > y) return;
  fest[k] = tal ? 2 : 1; wert[k] = y;
};
GRATE.forEach((g, nr) => { for (const p of linie(g, nr + 1)) setze(p[0], p[1], p[2]); });
TAELER.forEach((t, nr) => {
  const L = linie(t, nr + 50);
  const r = t.breite / 2;
  for (const p of L) for (let dz = -r * 1.5; dz <= r * 1.5; dz += Z) for (let dx = -r * 1.5; dx <= r * 1.5; dx += Z) {
    const x = p[0] + dx, z = p[1] + dz;
    const d = Math.hypot(dx, dz) / (r * (1 + 0.4 * rauschen(x / 210, z / 210)));
    if (d > 1) continue;
    const k = Math.round((z - WELT.z0) / Z) * n8 + Math.round((x - WELT.x0) / Z);
    if (x < WELT.x0 || z < WELT.z0 || x > WELT.x1 || z > WELT.z1) continue;
    // je näher an der Mittellinie, desto mehr zählt deren Höhe
    const y = p[2] + d * d * r * 0.05;
    if (fest[k] === 2 ? y < wert[k] : !fest[k]) setze(x, z, y, true);
    talboden[k] = Math.max(talboden[k], (1 - d * d) * Math.min(1, t.breite / 200));
  }
});

let f = null;
for (const m of [256, 128, 64, 32, 16, 8]) {
  const g = f ? f.aufloesen(m) : new Feld(m);
  if (!f) g.d.fill(2000);
  const n = g.n, r = m / Z;
  const c = new Uint8Array(n * n), sum = new Float32Array(n * n), anz = new Uint16Array(n * n);
  for (let j = 0; j < n8; j++) for (let i = 0; i < n8; i++) if (fest[j * n8 + i]) {
    const k = Math.round(j / r) * n + Math.round(i / r); sum[k] += wert[j * n8 + i]; anz[k]++;
  }
  for (let k = 0; k < n * n; k++) if (anz[k]) { c[k] = 1; g.d[k] = sum[k] / anz[k]; }
  const d = g.d, w = m >= 128 ? 1.6 : 1.4, runden = m >= 64 ? 400 : m >= 16 ? 120 : 40;
  for (let it = 0; it < runden; it++) for (let far = 0; far < 2; far++) for (let j = 0; j < n; j++) {
    const o = j ? -n : n, u = j < n - 1 ? n : -n;
    for (let i = (j + far) & 1; i < n; i += 2) {
      const k = j * n + i;
      if (c[k]) continue;
      d[k] += w * (0.25 * (d[k + o] + d[k + u] + d[k + (i ? -1 : 1)] + d[k + (i < n - 1 ? 1 : -1)]) - d[k]);
    }
  }
  f = g;
}
log('Fläche gespannt');

// ---------------------------------------------------------------- 2. + 3. Formen und Erosion
function weich(src, n, r) {
  let a = Float32Array.from(src), b = new Float32Array(n * n);
  for (let p = 0; p < 3; p++) for (let achse = 0; achse < 2; achse++) {
    const s = achse ? n : 1, q = achse ? 1 : n;
    for (let j = 0; j < n; j++) {
      let sum = 0;
      const at = (i) => a[j * q + (i < 0 ? 0 : i >= n ? n - 1 : i) * s];
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < n; i++) { b[j * q + i * s] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); }
    }
    [a, b] = [b, a];
  }
  return a;
}

function erosion(g, runden, K, halten, mWinkel, radius, kriech) {
  const n = g.n, N = n * n, h = g.d, m = g.m;
  const ziel = weich(h, n, Math.round(radius / m));
  const boden = new Float32Array(N);
  for (let j = 0, k = 0; j < n; j++) for (let i = 0; i < n; i++, k++) boden[k] = talboden[Math.round(j * m / Z) * n8 + Math.round(i * m / Z)];
  const rec = new Int32Array(N), len = new Float32Array(N), A = new Float32Array(N), ord = new Int32Array(N), voll = new Float32Array(N);
  const mittelA = new Float32Array(N), neu = new Float32Array(N);
  const heap = new Int32Array(N + 1), fertig = new Uint8Array(N);
  const D = [-1, 1, -n, n, -n - 1, -n + 1, n - 1, n + 1], DL = [1, 1, 1, 1, 1.414, 1.414, 1.414, 1.414];
  for (let it = 0; it < runden; it++) {
    // Senken füllen und Abflussrichtung bestimmen (Prioritätsflut vom Rand her)
    let hs = 0;
    const push = (k) => { let c = ++hs; while (c > 1 && voll[heap[c >> 1]] > voll[k]) { heap[c] = heap[c >> 1]; c >>= 1; } heap[c] = k; };
    const pop = () => { const top = heap[1], k = heap[hs--]; let c = 1; for (;;) { let q = c * 2; if (q > hs) break; if (q < hs && voll[heap[q + 1]] < voll[heap[q]]) q++; if (voll[heap[q]] >= voll[k]) break; heap[c] = heap[q]; c = q; } heap[c] = k; return top; };
    fertig.fill(0);
    let o = 0;
    for (let i = 0; i < n; i++) for (const k of [i, (n - 1) * n + i, i * n, i * n + n - 1]) if (!fertig[k]) { fertig[k] = 1; voll[k] = h[k]; rec[k] = k; push(k); }
    while (hs) {
      const k = pop(); ord[o++] = k;
      const i = k % n, j = (k / n) | 0;
      for (let q = 0; q < 8; q++) {
        const kk = k + D[q];
        const ii = i + (q === 0 || q === 4 || q === 6 ? -1 : q === 1 || q === 5 || q === 7 ? 1 : 0);
        if (ii < 0 || ii >= n || kk < 0 || kk >= N || fertig[kk]) continue;
        fertig[kk] = 1; voll[kk] = Math.max(h[kk], voll[k] + 0.002); rec[kk] = k; len[kk] = DL[q] * m; push(kk);
      }
      void j;
    }
    // Abflussrichtung würfeln zwischen den zwei Nachbarn links und rechts vom echten Gefälle.
    // Über viele Runden gemittelt fließt das Wasser so in jede Richtung, nicht nur im Raster.
    for (let k = 0; k < N; k++) {
      const i = k % n; if (rec[k] === k || i === 0 || i === n - 1 || k < n || k >= N - n) continue;
      const gx = voll[k - 1] - voll[k + 1], gz = voll[k - n] - voll[k + n];
      const ax = Math.abs(gx), az = Math.abs(gz);
      const sx = gx > 0 ? 1 : -1, sz = gz > 0 ? n : -n;
      const schraeg = zufall(k, it * 7 + 1) < Math.min(ax, az) / (Math.max(ax, az) + 1e-6);
      let kk = schraeg ? k + sx + sz : ax > az ? k + sx : k + sz, L = schraeg ? 1.414 : 1;
      if (voll[kk] >= voll[k]) {
        let best = 0; kk = -1;
        for (let q = 0; q < 8; q++) { const e = k + D[q]; const s = (voll[k] - voll[e]) / DL[q]; if (s > best) { best = s; kk = e; L = DL[q]; } }
        if (kk < 0) continue;
      }
      rec[k] = kk; len[k] = L * m;
    }
    A.fill(m * m);
    for (let q = N - 1; q >= 0; q--) { const k = ord[q]; if (rec[k] !== k) A[rec[k]] += A[k]; }
    for (let k = 0; k < N; k++) mittelA[k] = it ? mittelA[k] * 0.75 + A[k] * 0.25 : A[k];
    for (let q = 0; q < N; q++) {
      const k = ord[q], r = rec[k]; if (r === k) continue;
      const e = K * Math.pow(Math.min(mittelA[k], 1.4e5), 0.5) / len[k] * (1 - 0.95 * boden[k]);
      if (h[k] > h[r]) h[k] = (h[k] + e * h[r]) / (1 + e);
    }
    // Kriechen: rundet Hänge und bestimmt, wie weit Rinnen auseinander liegen
    neu.set(h);
    for (let k = n + 1; k < N - n - 1; k++) neu[k] = h[k] + kriech * ((h[k - 1] + h[k + 1] + h[k - n] + h[k + n]) * 0.2 + (h[k - n - 1] + h[k - n + 1] + h[k + n - 1] + h[k + n + 1]) * 0.05 - h[k]);
    h.set(neu);
    // Hangrutsch: was steiler ist als der Haltewinkel, rutscht nach
    for (let p = 0; p < 4; p++) for (let q = N - 1; q >= 0; q--) {
      const k = ord[q], i = k % n; if (i === 0 || i === n - 1 || k < n || k >= N - n) continue;
      for (let w = 0; w < 8; w++) {
        const kk = k + D[w], x = kk % n, zc = (kk / n) | 0;
        const mx = mWinkel * SCHROFF[zc * m / Z * n8 + x * m / Z] * (1 + (SCHROFF[zc * m / Z * n8 + x * m / Z] - 0.6) * 0.62 * RAU[Math.min(n8 - 1, Math.round(zc * m / Z)) * n8 + Math.min(n8 - 1, Math.round(x * m / Z))]);
        const u = h[k] - h[kk] - mx * DL[w] * m;
        if (u > 0) { h[k] -= u * 0.2; h[kk] += u * 0.2; }
      }
    }
    // die große Form bleibt, wie sie in den Daten steht
    const jetzt = weich(h, n, Math.round(radius / m));
    for (let k = 0; k < N; k++) h[k] += (ziel[k] - jetzt[k]) * halten;
  }
}

const RAU = new Float32Array(n8 * n8);
for (let j = 0, k = 0; j < n8; j++) for (let i = 0; i < n8; i++, k++) RAU[k] = fbm(i / 60 + 3, j / 60 - 8, 3);

// draußen und an der Nordwand der Klamm hält der Fels viel steiler als im Skigebiet
const SCHROFF = new Float32Array(n8 * n8);
for (let j = 0, k = 0; j < n8; j++) for (let i = 0; i < n8; i++, k++) { const x = WELT.x0 + i * Z, z = WELT.z0 + j * Z; SCHROFF[k] = 1 + 0.75 * Math.max(sanft(-1200, -1450, z), sanft(1500, 1900, z), sanft(1500, 1800, Math.abs(x))); }

let g = f.aufloesen(16);
const glatt = weich(g.d, g.n, 12);
for (let j = 0, k = 0; j < g.n; j++) for (let i = 0; i < g.n; i++, k++) {
  const x = WELT.x0 + i * 16, z = WELT.z0 + j * 16;
  const b = talboden[j * 2 * n8 + i * 2];
  const hoch = sanft(1420, 1650, glatt[k]);
  // verbogene, gefaltete Formen: Rippen, Rinnen und Schultern verschiedener Größe
  const vx = x + 130 * fbm(x / 600 + 31, z / 600 - 12, 2), vz = z + 130 * fbm(x / 600 - 20, z / 600 + 44, 2);
  const falte = (q, o) => { const v = Math.abs(rauschen(vx / q + o, vz / q - o)); return 0.42 - Math.sqrt(v * v + 0.004); };
  const wild = 0.45 + 0.55 * sanft(-0.35, 0.35, fbm(x / 900 + 7, z / 900 + 3, 2));
  const kern = Math.exp(-(((x - 100) / 90) ** 2) - ((z + 450) / 90) ** 2);
  g.d[k] += (fbm(vx / 520 + 5, vz / 520 - 3, 3) * 46 + (falte(430, 3.3) * 74 * wild + falte(210, 9.1) * 42 * wild) * (SCHROFF[j * 2 * n8 + i * 2] * 2 - 1) + fbm(x / 120 - 7, z / 120 + 2, 3) * 11)
    * (0.04 + 0.96 * hoch) * (1 - 0.95 * b) * (1 - 0.8 * kern);
}
erosion(g, 30, 0.02, 0.4, 1.15, 100, 0.12);
log('Erosion grob');
g = g.aufloesen(8);
for (let j = 0, k = 0; j < g.n; j++) for (let i = 0; i < g.n; i++, k++) {
  const x = WELT.x0 + i * 8, z = WELT.z0 + j * 8;
  g.d[k] += (fbm(x / 90 + 1, z / 90 + 6, 3) * 6 + (0.3 - Math.abs(rauschen(x / 150 + 8, z / 125 - 2))) * 13) * (1 - 0.95 * talboden[k]) * sanft(1410, 1600, g.d[k]);
}
erosion(g, 8, 0.01, 0.4, 1.1, 60, 0.12);
log('Erosion fein');

// ---------------------------------------------------------------- Felshörner und Felsbänder
const PL = PISTEN.flatMap((p) => kurve(p.pts, 16).map((q) => [q[0], q[1], q[2] / 2]));
{
  const n = g.n, h = g.d;
  for (let k = 0; k < n * n; k++) {
    const x = WELT.x0 + (k % n) * Z, z = WELT.z0 + ((k / n) | 0) * Z;
    for (const [hx, hz, hh, r] of HOERNER) {
      if (Math.abs(x - hx) > r * 1.8 || Math.abs(z - hz) > r * 1.8) continue;
      const d = Math.hypot(x - hx, z - hz) / (r * (1 + 0.5 * rauschen(x / (r * 0.45) + hx, z / (r * 0.45))));
      if (d < 1) h[k] += hh * Math.max(0, 1.005 - Math.sqrt(d * d + 0.01)) ** 1.35 * (1 + 0.35 * rauschen(x / (r * 0.22), z / (r * 0.22) + hz));
    }
  }
  const w = weich(h, n, 3);
  for (let k = 0; k < n * n; k++) {
    const i = k % n, j = (k / n) | 0; if (i < 2 || j < 2 || i > n - 3 || j > n - 3) continue;
    const x = WELT.x0 + i * Z, z = WELT.z0 + j * Z;
    const s = Math.hypot(w[k + 1] - w[k - 1], w[k + n] - w[k - n]) / (2 * Z);
    // Felsbänder: Steilstufen und Absätze im Wechsel, nur wo es ohnehin steil ist und keine Piste liegt
    let a = sanft(0.54, 0.85, s + 0.3 * fbm(x / 170 + 9, z / 170, 2)) * sanft(-0.12, 0.2, fbm(x / 420 - 3, z / 420 + 8, 2) + 0.2);
    if (a > 0 && Math.abs(x) < 1300 && z > -1100 && z < 1100) { let d = 1e9; for (const q of PL) d = Math.min(d, Math.hypot(q[0] - x, q[1] - z) - q[2]); a *= sanft(30, 75, d); }
    if (a > 0) {
      const B = 46 + 14 * rauschen(x / 500, z / 500), y = (h[k] + 26 * fbm(x / 140, z / 140 + 4, 3)) / B, q = y - Math.floor(y);
      const stufe = q < 0.45 ? q * 0.5 : q < 0.75 ? 0.225 + (q - 0.45) * 2.05 : 0.84 + (q - 0.75) * 0.64;
      h[k] += (stufe - q) * B * 0.8 * a;
      // Rinnen und Pfeiler
      h[k] += (0.35 - Math.abs(rauschen(x / 46 + 2, z / 46 - 6))) * 17 * a;
    }
  }
}

// ---------------------------------------------------------------- 4. Schneedecke
{
  const n = g.n, h = g.d;
  const w1 = weich(h, n, 1), w3 = weich(h, n, 5);
  for (let k = 0; k < n * n; k++) {
    const i = k % n; if (!i || i === n - 1 || k < n || k >= n * n - n) continue;
    const s = Math.hypot(w1[k + 1] - w1[k - 1], w1[k + n] - w1[k - n]) / 16;
    const steil = sanft(0.5, 0.85, s);
    // Schnee füllt Rinnen stärker, als er Kanten abträgt
    const ziel = w1[k] * steil + w3[k] * (1 - steil);
    h[k] = ziel + (h[k] - ziel) * (h[k] > ziel ? Math.max(steil * 0.9, 0.5) : 0.1 + steil * (Math.abs(WELT.x0 + i * Z) < 1500 ? 0.12 : 0.75));
  }
}

// ---------------------------------------------------------------- Kacheln schreiben
// 16-Bit-Zahlen in 5-cm-Schritten ab 1000 m (reicht bis 4276 m)
const BASIS = 1000, STUFE = 0.05;
const packe = (x0, z0, laenge, m) => {
  const n = laenge / m + 1, a = new Uint16Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) a[j * n + i] = Math.round((g.lies(x0 + i * m, z0 + j * m) - BASIS) / STUFE);
  return Buffer.from(a.buffer);
};
if (g.d.some((v) => !(v > 1000))) throw new Error('Ungültige Höhen – nichts geschrieben');
fs.rmSync('data/gelaende', { recursive: true, force: true });
fs.mkdirSync('data/gelaende', { recursive: true });
let zahl = 0;
// feine Kacheln: Spielgebiet und eine Reihe darum herum
for (let z = GEBIET.z0 - KACHEL; z < GEBIET.z1 + KACHEL; z += KACHEL) for (let x = GEBIET.x0 - KACHEL; x < GEBIET.x1 + KACHEL; x += KACHEL) {
  fs.writeFileSync(`data/gelaende/k_${x / KACHEL}_${z / KACHEL}.bin`, packe(x, z, KACHEL, Z)); zahl++;
}
fs.writeFileSync('data/gelaende/kulisse.bin', packe(WELT.x0, WELT.z0, WELT.x1 - WELT.x0, 16));
log(zahl + ' Kacheln geschrieben');

const b = process.argv.indexOf('--bild');
if (b > 0) {
  schummerung(process.argv[b + 1], (x, z) => g.lies(x, z), GEBIET, 3, 20);
  schummerung(process.argv[b + 1].replace('.png', '-welt.png'), (x, z) => g.lies(x, z), WELT, 9, 0);
}
