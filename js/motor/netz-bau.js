// Ein Geländestück: 32 x 32 Felder. Zu jedem Punkt auch die Werte der nächstgröberen Stufe,
// damit der Übergang zwischen den Stufen fließend ist (kein Springen, keine Risse).
export const FELDER = 32;
const N = FELDER, R = N + 5;

export function baueStueck(g, x0, z0, s) {
  const c = s / N;
  const H = new Float64Array(R * R);
  let min = 1e9, max = -1e9;
  for (let j = 0; j < R; j++) for (let i = 0; i < R; i++) {
    const h = g.hoehe(x0 + (i - 2) * c, z0 + (j - 2) * c);
    H[j * R + i] = h;
    if (h < min) min = h; if (h > max) max = h;
  }
  const V = (N + 1) * (N + 1) + 4 * (N + 1);
  const h = new Float32Array(V * 2), n = new Int16Array(V * 4);
  const norm = (k, e) => {
    const dx = (H[k + e] - H[k - e]) / (2 * e * c), dz = (H[k + e * R] - H[k - e * R]) / (2 * e * c);
    const l = 1 / Math.sqrt(1 + dx * dx + dz * dz);
    return [-dx * l, -dz * l];
  };
  let v = 0;
  for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++, v++) {
    const k = (j + 2) * R + i + 2, a = i & 1, b = j & 1;
    h[v * 2] = H[k];
    const q = norm(k, 1);
    let p;
    if (!a && !b) { h[v * 2 + 1] = H[k]; p = norm(k, 2); } else {
      const o = a && b ? R + 1 : a ? 1 : R;
      h[v * 2 + 1] = (H[k - o] + H[k + o]) / 2;
      const m1 = norm(k - o, 1), m2 = norm(k + o, 1); p = [(m1[0] + m2[0]) / 2, (m1[1] + m2[1]) / 2];
    }
    n[v * 4] = q[0] * 32767; n[v * 4 + 1] = q[1] * 32767; n[v * 4 + 2] = p[0] * 32767; n[v * 4 + 3] = p[1] * 32767;
  }
  const kante = (f) => { for (let i = 0; i <= N; i++, v++) { const k = f(i); h[v * 2] = h[k * 2]; h[v * 2 + 1] = h[k * 2 + 1]; for (let q = 0; q < 4; q++) n[v * 4 + q] = n[k * 4 + q]; } };
  kante((i) => i); kante((i) => N * (N + 1) + i); kante((i) => i * (N + 1)); kante((i) => i * (N + 1) + N);
  return { h, n, min, max };
}
