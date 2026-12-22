// Gleichmäßiges Zufallsrauschen (Gradientenrauschen) ohne sichtbares Raster. Immer gleich bei gleicher Stelle.

function hash(i, j) {
  let h = Math.imul(i, 374761393) ^ Math.imul(j, 668265263) ^ 0x5bd1e995;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return (h ^ (h >>> 16)) >>> 0;
}

const GX = new Float64Array(64);
const GZ = new Float64Array(64);
for (let i = 0; i < 64; i++) { GX[i] = Math.cos((i + 0.5) * Math.PI / 32); GZ[i] = Math.sin((i + 0.5) * Math.PI / 32); }

/** Zufallszahl 0..1 zu zwei ganzen Zahlen */
export const zufall = (i, j) => hash(i, j) / 4294967296;

/** Gradientenrauschen, etwa -1..1 */
export function rauschen(x, z) {
  const i = Math.floor(x), j = Math.floor(z);
  const fx = x - i, fz = z - j;
  const u = fx * fx * fx * (fx * (fx * 6 - 15) + 10);
  const v = fz * fz * fz * (fz * (fz * 6 - 15) + 10);
  const a = hash(i, j) & 63, b = hash(i + 1, j) & 63, c = hash(i, j + 1) & 63, d = hash(i + 1, j + 1) & 63;
  const na = GX[a] * fx + GZ[a] * fz;
  const nb = GX[b] * (fx - 1) + GZ[b] * fz;
  const nc = GX[c] * fx + GZ[c] * (fz - 1);
  const nd = GX[d] * (fx - 1) + GZ[d] * (fz - 1);
  return (na + (nb - na) * u + (nc - na) * v + (na - nb - nc + nd) * u * v) * 1.5;
}

/** Mehrere Größen übereinander; jede Stufe ist gedreht, damit sich keine Muster decken. */
export function fbm(x, z, stufen = 4) {
  let s = 0, a = 1, n = 0;
  for (let o = 0; o < stufen; o++) {
    s += rauschen(x, z) * a;
    n += a;
    a *= 0.5;
    const t = x * 1.62 - z * 1.21 + 17.3;
    z = x * 1.21 + z * 1.62 - 9.1;
    x = t;
  }
  return s / n;
}

export const sanft = (a, b, x) => {
  const t = Math.min(1, Math.max(0, (x - a) / (b - a)));
  return t * t * (3 - 2 * t);
};
export const mische = (a, b, t) => a + (b - a) * t;
export const klemme = (x, a, b) => (x < a ? a : x > b ? b : x);
