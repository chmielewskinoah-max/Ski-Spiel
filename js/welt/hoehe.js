// Natürliche Höhe des Berges aus den Geländekacheln (data/gelaende), weich zwischen den Messpunkten.
// Eine neue Kachel anbauen = neue Datei dazulegen; bestehende bleiben unverändert.
import { fbm, rauschen, sanft, mische } from './rauschen.js';
import { KACHEL, GEBIET, WELT } from '../data/berg.js';

const M = 8, N = KACHEL / M, BASIS = 1000, STUFE = 0.05, KM = 16;

export class Naturhoehe {
  /** @param lade (pfad) => Promise<ArrayBuffer> */
  static async laden(lade) {
    const h = new Naturhoehe();
    const x0 = GEBIET.x0 - KACHEL, z0 = GEBIET.z0 - KACHEL, x1 = GEBIET.x1 + KACHEL, z1 = GEBIET.z1 + KACHEL;
    h.x0 = x0; h.z0 = z0; h.x1 = x1; h.z1 = z1;
    h.nx = (x1 - x0) / M + 1; h.nz = (z1 - z0) / M + 1;
    h.d = new Float32Array(h.nx * h.nz);
    const auf = [];
    for (let kz = z0 / KACHEL; kz < z1 / KACHEL; kz++) for (let kx = x0 / KACHEL; kx < x1 / KACHEL; kx++) {
      auf.push(lade(`data/gelaende/k_${kx}_${kz}.bin`).then((b) => {
        const a = new Uint16Array(b);
        const oi = (kx * KACHEL - x0) / M, oj = (kz * KACHEL - z0) / M;
        for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) h.d[(oj + j) * h.nx + oi + i] = BASIS + a[j * (N + 1) + i] * STUFE;
      }));
    }
    auf.push(lade('data/gelaende/kulisse.bin').then((b) => {
      const a = new Uint16Array(b);
      h.kn = Math.sqrt(a.length); h.k = new Float32Array(a.length);
      for (let i = 0; i < a.length; i++) h.k[i] = BASIS + a[i] * STUFE;
    }));
    await Promise.all(auf);
    return h;
  }

  /** Höhe ohne Pisten und ohne Kleinformen */
  hoehe(x, z) {
    const r = Math.min(x - this.x0, this.x1 - x, z - this.z0, this.z1 - z);
    if (r <= 16) return this.kulisse(x, z);
    const h = spline(this.d, this.nx, this.nz, (x - this.x0) / M, (z - this.z0) / M);
    if (r >= 200) return h;
    const t = (r - 16) / 184;
    return h * t + this.kulisse(x, z) * (1 - t);
  }

  kulisse(x, z) {
    const d = Math.max(WELT.x0 + 60 - x, x - WELT.x1 + 60, WELT.z0 + 60 - z, z - WELT.z1 + 60);
    let h = this.kulisseRoh(x, z);
    // schroffe Kleinformen: scharfe Rippen und Zacken in der Kulisse
    const e = Math.max(-1536 - z, z - 1536, Math.abs(x) - 1536) - 60;
    if (e > 0) {
      const s = Math.hypot(this.kulisseRoh(x + 14, z) - this.kulisseRoh(x - 14, z), this.kulisseRoh(x, z + 14) - this.kulisseRoh(x, z - 14)) / 28;
      const a = sanft(0.45, 0.95, s) * sanft(0, 240, e);
      if (a > 0) h += a * ((0.3 - Math.abs(rauschen(x / 120 + 3, z / 105 - 6))) * 46 + (0.3 - Math.abs(rauschen(x / 47 - 9, z / 52 + 1))) * 20);
    }
    // ganz außen schließen ferne Berge auch die Täler
    return d > 0 ? mische(h, 2050 + 900 * Math.abs(fbm(x / 1900 + 5, z / 1900 - 3, 4)), sanft(0, 1500, d)) : h;
  }

  kulisseRoh(x, z) { return spline(this.k, this.kn, this.kn, (x - WELT.x0) / KM, (z - WELT.z0) / KM); }
}

/** kubischer B-Spline: glatt, ohne Kanten zwischen den Messpunkten */
function spline(d, nx, nz, gx, gz) {
  gx = gx < 1 ? 1 : gx > nx - 2.001 ? nx - 2.001 : gx;
  gz = gz < 1 ? 1 : gz > nz - 2.001 ? nz - 2.001 : gz;
  const i = gx | 0, j = gz | 0, u = gx - i, v = gz - j;
  const a = 1 - u, u2 = u * u, u3 = u2 * u;
  const b = 1 - v, v2 = v * v, v3 = v2 * v;
  const x0 = a * a * a / 6, x1 = (3 * u3 - 6 * u2 + 4) / 6, x3 = u3 / 6, x2 = 1 - x0 - x1 - x3;
  const z0 = b * b * b / 6, z1 = (3 * v3 - 6 * v2 + 4) / 6, z3 = v3 / 6, z2 = 1 - z0 - z1 - z3;
  let k = (j - 1) * nx + i - 1;
  const r0 = d[k] * x0 + d[k + 1] * x1 + d[k + 2] * x2 + d[k + 3] * x3; k += nx;
  const r1 = d[k] * x0 + d[k + 1] * x1 + d[k + 2] * x2 + d[k + 3] * x3; k += nx;
  const r2 = d[k] * x0 + d[k + 1] * x1 + d[k + 2] * x2 + d[k + 3] * x3; k += nx;
  return r0 * z0 + r1 * z1 + r2 * z2 + (d[k] * x0 + d[k + 1] * x1 + d[k + 2] * x2 + d[k + 3] * x3) * z3;
}
