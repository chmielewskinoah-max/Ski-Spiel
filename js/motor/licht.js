// Sonne, Schatten der Berge und Himmelslicht – einmal beim Start berechnet, danach kostet es nichts.
import * as THREE from '../../lib/three.js';
import { WELT } from '../data/berg.js';

export const SONNE = { azimut: 112, hoehe: 23 };       // Grad: 0 = Norden, 90 = Osten; Höhe über dem Horizont

export function sonnenrichtung() {
  const a = SONNE.azimut * Math.PI / 180, h = SONNE.hoehe * Math.PI / 180;
  return new THREE.Vector3(Math.sin(a) * Math.cos(h), Math.sin(h), -Math.cos(a) * Math.cos(h));
}

/** Textur: R = Sonne (0 Schatten, 1 Licht), G = offener Himmel (dunkler in Rinnen und engen Tälern) */
export function lichtkarte(natur, L) {
  const m = 9, n = Math.round((WELT.x1 - WELT.x0) / m), H = new Float32Array(n * n), S = new Float32Array(n * n).fill(-1e9), W = new Float32Array(n * n);
  for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) H[j * n + i] = natur.hoehe(WELT.x0 + (i + 0.5) * m, WELT.z0 + (j + 0.5) * m);
  // Schattenhöhe von der Sonne weg durch das ganze Gelände schieben
  const inX = Math.abs(L.x) > Math.abs(L.z), q = inX ? L.z / Math.abs(L.x) : L.x / Math.abs(L.z);
  const vor = (inX ? L.x : L.z) > 0;
  const schritt = Math.hypot(1, q) * m, fall = schritt * L.y / Math.hypot(L.x, L.z);
  for (let a = 1; a < n; a++) {
    const r = vor ? n - 1 - a : a, r0 = vor ? r + 1 : r - 1;
    for (let b = 0; b < n; b++) {
      const f = Math.min(n - 1.001, Math.max(0, b + q)), i = f | 0, t = f - i;
      const k = inX ? b * n + r : r * n + b, k1 = inX ? i * n + r0 : r0 * n + i, k2 = inX ? (i + 1) * n + r0 : r0 * n + i + 1;
      const h1 = Math.max(H[k1], S[k1]), h2 = Math.max(H[k2], S[k2]);
      S[k] = h1 + (h2 - h1) * t - fall;
      const w1 = S[k1] > H[k1] ? W[k1] : 0, w2 = S[k2] > H[k2] ? W[k2] : 0;
      W[k] = w1 + (w2 - w1) * t + schritt;                    // Entfernung zur schattenwerfenden Kante
    }
  }
  const weit = weichzeichnen(H, n, 14), nah = weichzeichnen(H, n, 4);
  const d = new Uint8Array(n * n * 4);
  for (let k = 0; k < n * n; k++) {
    const rand = 2.5 + W[k] * 0.022;                          // weiter weg = weicherer Schattenrand
    const s = Math.min(1, Math.max(0, 0.5 + (H[k] - S[k]) / rand * 0.5));
    d[k * 4] = 255 * s * s * (3 - 2 * s);
    d[k * 4 + 1] = 255 * Math.min(1, Math.max(0, 0.8 + (H[k] - weit[k]) * 0.0045 + (H[k] - nah[k]) * 0.018));
    d[k * 4 + 3] = 255;
  }
  const t = new THREE.DataTexture(d, n, n, THREE.RGBAFormat);
  t.minFilter = t.magFilter = THREE.LinearFilter; t.needsUpdate = true;
  return t;
}

function weichzeichnen(src, n, r) {
  let a = src, b = new Float32Array(n * n);
  for (let p = 0; p < 4; p++) {
    const s = p & 1 ? n : 1, q = p & 1 ? 1 : n, z = new Float32Array(n * n);
    for (let j = 0; j < n; j++) {
      let sum = 0; const at = (i) => a[j * q + (i < 0 ? 0 : i >= n ? n - 1 : i) * s];
      for (let i = -r; i <= r; i++) sum += at(i);
      for (let i = 0; i < n; i++) { z[j * q + i * s] = sum / (2 * r + 1); sum += at(i + r + 1) - at(i - r); }
    }
    b = z; a = b;
  }
  return b;
}
