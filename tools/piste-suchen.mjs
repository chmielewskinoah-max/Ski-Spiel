// Hilfe beim Planen: sucht zwischen groben Wegpunkten einen Verlauf mit gewünschtem Gefälle im echten Gelände.
// Das Ergebnis sind Vorschläge für js/data/pisten.js (dort danach frei änderbar).
import { Naturhoehe } from '../js/welt/hoehe.js';
import { lade } from './laden.mjs';
import { ENTWURF } from './piste-entwurf.mjs';

const nh = await Naturhoehe.laden(lade);
const M = 16, X0 = -1440, Z0 = -1440, N = 181;
const H = new Float32Array(N * N);
for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) H[j * N + i] = nh.hoehe(X0 + i * M, Z0 + j * M);
const R = [];
for (let a = -3; a <= 3; a++) for (let b = -3; b <= 3; b++) { const g = (p, q) => q ? g(q, p % q) : Math.abs(p); if ((a || b) && g(a, b) === 1) R.push([a, b, Math.hypot(a, b) * M, Math.atan2(b, a)]); }
const belegt = new Float32Array(N * N);

function suche(a, b, ziel) {
  // Zustand = Ort + Richtung (damit enge Kehren etwas kosten)
  const Q = R.length, S = N * N * Q;
  const kosten = new Float32Array(S).fill(1e9), von = new Int32Array(S).fill(-1);
  const id = (p) => Math.round((p[1] - Z0) / M) * N + Math.round((p[0] - X0) / M);
  const s = id(a), e = id(b);
  const heap = [], pr = [];
  const push = (k, c) => { let i = heap.length; heap.push(k); pr.push(c); while (i) { const p = (i - 1) >> 1; if (pr[p] <= c) break; heap[i] = heap[p]; pr[i] = pr[p]; i = p; } heap[i] = k; pr[i] = c; };
  const pop = () => { const k = heap[0], c = pr[0], lk = heap.pop(), lc = pr.pop(); const n = heap.length; if (n) { let i = 0; for (;;) { let q = 2 * i + 1; if (q >= n) break; if (q + 1 < n && pr[q + 1] < pr[q]) q++; if (pr[q] >= lc) break; heap[i] = heap[q]; pr[i] = pr[q]; i = q; } heap[i] = lk; pr[i] = lc; } return [k, c]; };
  for (let q = 0; q < Q; q++) { kosten[s * Q + q] = 0; push(s * Q + q, 0); }
  while (heap.length) {
    const [st, c] = pop();
    if (c > kosten[st]) continue;
    const k = (st / Q) | 0, r = st % Q;
    if (k === e) { const w = []; for (let t = st; t >= 0; t = von[t]) { const kk = (t / Q) | 0; w.push([X0 + (kk % N) * M, Z0 + ((kk / N) | 0) * M]); } return w.reverse(); }
    const i = k % N, j = (k / N) | 0;
    for (let q = 0; q < Q; q++) {
      const ii = i + R[q][0], jj = j + R[q][1];
      if (ii < 1 || jj < 1 || ii >= N - 1 || jj >= N - 1) continue;
      const kk = jj * N + ii, L = R[q][2];
      let w = Math.abs(R[q][3] - R[r][3]); if (w > Math.PI) w = 2 * Math.PI - w;
      if (w > 1.2) continue;
      const g = (H[k] - H[kk]) / L;
      const qx = (H[kk + 1] - H[kk - 1]) / (2 * M), qz = (H[kk + N] - H[kk - N]) / (2 * M);
      const quer = Math.abs(qx * -R[q][1] + qz * R[q][0]) * M / L;
      let f = 1 + (g > ziel ? 22 : 4) * ((g - ziel) / Math.max(0.25, ziel)) ** 2 + 5 * quer * quer + belegt[kk];
      if (g < 0.05) f += 8 + 120 * Math.max(0, 0.03 - g);
      const nc = c + L * f + w * w * 45;
      const ns = kk * Q + q;
      if (nc < kosten[ns]) { kosten[ns] = nc; von[ns] = st; push(ns, nc); }
    }
  }
  return null;
}

export function vereinfache(p, tol) {
  if (p.length < 3) return p;
  const [a, b] = [p[0], p[p.length - 1]]; const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
  let m = 0, k = 0;
  for (let i = 1; i < p.length - 1; i++) { const d = Math.abs((p[i][0] - a[0]) * dz - (p[i][1] - a[1]) * dx) / L; if (d > m) { m = d; k = i; } }
  if (m < tol) return [a, b];
  return vereinfache(p.slice(0, k + 1), tol).slice(0, -1).concat(vereinfache(p.slice(k), tol));
}

for (const e of ENTWURF) {
  let weg = [];
  for (let i = 0; i < e.pts.length - 1; i++) { const t = suche(e.pts[i], e.pts[i + 1], e.ziel); if (!t) { console.log(e.id, 'kein Weg', i); continue; } weg = weg.concat(i ? t.slice(1) : t); }
  // glätten
  let s = weg.map((p) => [...p]);
  for (let r = 0; r < 6; r++) s = s.map((p, i) => i && i < s.length - 1 ? [(s[i - 1][0] + 2 * p[0] + s[i + 1][0]) / 4, (s[i - 1][1] + 2 * p[1] + s[i + 1][1]) / 4] : p);
  const v = vereinfache(s, 6).map((p) => p.map(Math.round));
  let L = 0, mx = 0; for (let i = 1; i < s.length; i++) L += Math.hypot(s[i][0] - s[i - 1][0], s[i][1] - s[i - 1][1]);
  const a = nh.hoehe(...s[0]), b = nh.hoehe(...s[s.length - 1]);
  console.log(`${e.id} L=${L | 0} dh=${(a - b) | 0} mittel=${(100 * (a - b) / L).toFixed(0)}% (${a | 0}→${b | 0})`);
  console.log('  ' + JSON.stringify(v));
  for (const p of weg.slice(6, -6)) for (let dz = -3; dz <= 3; dz++) for (let dx = -3; dx <= 3; dx++) { const k = Math.round((p[1] - Z0) / M + dz) * N + Math.round((p[0] - X0) / M + dx); belegt[k] = Math.max(belegt[k], 3 - Math.hypot(dx, dz) * 0.6); }
}
