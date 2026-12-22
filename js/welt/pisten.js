// Legt die Pisten ins Gelände: folgt der Bergform, gleicht nur sanft aus und kennt überall Breite, Querneigung usw.
import { kurve } from './kurve.js';
import { rauschen, sanft, klemme } from './rauschen.js';

const ZELLE = 32;
const MIN_GEFAELLE = 0.055;            // so viel fällt jede Piste mindestens (sonst bleibt man stehen)
export const SAUM = 26;                // so weit neben der Piste läuft die Anpassung aus

export class Pisten {
  /** @param natur (x, z) => Höhe ohne Pisten */
  constructor(daten, natur) {
    this.natur = natur;
    this.liste = [];
    this.netz = new Map();
    this._t = { h: 0, w: 0, d: 0, s: 0, piste: null };
    for (const p of daten) this.hinzu(p);
  }

  hinzu(def) {
    const roh = kurve(def.pts, 4);
    // gleichmäßig alle 4 m
    const pts = [];
    let rest = 0;
    for (let i = 0; i < roh.length - 1; i++) {
      const a = roh[i], b = roh[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
      while (rest < l) { const t = rest / l; pts.push(a.map((v, k) => v + (b[k] - v) * t)); rest += 4; }
      rest -= l;
    }
    pts.push(roh[roh.length - 1]);
    const n = pts.length, F = () => new Float32Array(n);
    const P = { def, nr: this.liste.length, n, x: F(), z: F(), y: F(), breite: F(), quer: F(), wald: F(), nx: F(), nz: F(), g: F(), c: F(), s: F(), laenge: 0 };
    for (let i = 0; i < n; i++) {
      const q = pts[i];
      P.x[i] = q[0]; P.z[i] = q[1]; P.breite[i] = Math.max(8, q[2]); P.quer[i] = q[3] / 100; P.wald[i] = klemme(q[5], 0, 1);
      if (i) P.s[i] = P.s[i - 1] + Math.hypot(q[0] - pts[i - 1][0], q[1] - pts[i - 1][1]);
      const a = pts[Math.max(0, i - 1)], b = pts[Math.min(n - 1, i + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
      P.nx[i] = -(b[1] - a[1]) / L; P.nz[i] = (b[0] - a[0]) / L;      // zeigt nach rechts (in Fahrtrichtung)
    }
    P.laenge = P.s[n - 1];

    // Bergform unter der Piste ablesen (mit den schon vorhandenen Pisten)
    const y0 = F(), quer0 = F(), gebunden = F();
    for (let i = 0; i < n; i++) {
      const b = P.breite[i] * 0.4;
      let m = 0, k = 0;
      for (const o of [-1, -0.5, 0, 0.5, 1]) { const h = this.hoehe(P.x[i] + P.nx[i] * b * o, P.z[i] + P.nz[i] * b * o); m += h; k += h * o; }
      y0[i] = m / 5; quer0[i] = k / (2.5 * b);
      gebunden[i] = this.finde(P.x[i], P.z[i]).w;
    }
    const glatt = (a, r) => { let v = Float32Array.from(a); for (let q = 0; q < 3; q++) { const w = F(); for (let i = 0; i < n; i++) { let s = 0, m = 0; const rr = Math.min(r, i, n - 1 - i); for (let k = -rr; k <= rr; k++) { s += v[i + k]; m++; } w[i] = s / m; } v = w; } return v; };
    const y = glatt(y0, 3);
    for (let i = 0; i < n; i++) {
      const welle = pts[i][4];
      // Kuppen und Mulden in unregelmäßigen Abständen
      if (welle > 0.02) y[i] += welle * (Math.sin(P.s[i] / 13 + 2.2 * rauschen(P.s[i] / 70, def.nr * 9.7)) * 0.7 + 0.45 * rauschen(P.s[i] / 26, def.nr * 3.1));
      y[i] += (y0[i] - y[i]) * sanft(0.4, 0.9, gebunden[i]);
    }
    // zu steile Stücke abflachen, Gegenanstiege ausgleichen: kleinste nötige Änderung
    const max = def.steil / 100;
    const fest = (i) => gebunden[i] > 0.8;
    for (let r = 0; r < 8000; r++) {
      let mehr = 0;
      for (let i = 0; i < n - 1; i++) {
        const ds = P.s[i + 1] - P.s[i] || 1, g = (y[i] - y[i + 1]) / ds;
        const f = g > max ? (g - max) * ds : g < MIN_GEFAELLE ? (g - MIN_GEFAELLE) * ds : 0;
        if (!f) continue;
        mehr = Math.max(mehr, Math.abs(f));
        const a = fest(i), b = fest(i + 1);
        if (a && b) continue;
        if (!a) y[i] -= b ? f : f * 0.5;
        if (!b) y[i + 1] += a ? f : f * 0.5;
      }
      if (mehr < 0.004) break;
    }
    const c0 = glatt(quer0, 5);
    P.y.set(glatt(y, 1));
    for (let i = 0; i < n; i++) if (fest(i)) P.y[i] = y0[i];
    for (let i = 0; i < n; i++) {
      const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1);
      P.g[i] = (P.y[b] - P.y[a]) / (P.s[b] - P.s[a] || 1);
      // die natürliche Querneigung bleibt zum Teil erhalten
      P.c[i] = klemme(c0[i] * 0.45, -0.16, 0.16) + P.quer[i];
      if (fest(i)) P.c[i] = quer0[i];
    }
    P.nahtlos = gebunden;
    this.liste.push(P);
    // Suchnetz
    for (let i = 0; i < n; i++) {
      const r = P.breite[i] / 2 + SAUM + 6;
      for (let cz = Math.floor((P.z[i] - r) / ZELLE); cz <= Math.floor((P.z[i] + r) / ZELLE); cz++) for (let cx = Math.floor((P.x[i] - r) / ZELLE); cx <= Math.floor((P.x[i] + r) / ZELLE); cx++) {
        const k = cx * 4096 + cz;
        let e = this.netz.get(k);
        if (!e) this.netz.set(k, e = []);
        const l = e[e.length - 1];
        if (l && l.P === P) l.i.push(i); else e.push({ P, i: [i] });
      }
    }
    return P;
  }

  /** Höhe mit Pisten; basis = natürliche Höhe, falls schon bekannt */
  hoehe(x, z, basis) {
    let h = basis === undefined ? this.natur(x, z) : basis;
    const e = this.netz.get(Math.floor(x / ZELLE) * 4096 + Math.floor(z / ZELLE));
    if (!e) return h;
    let frei = 1;
    for (const { P, i } of e) {
      let sw = 0, sh = 0, rand = 1e9;
      for (let q = 0; q < i.length; q++) {
        const k = i[q], dx = x - P.x[k], dz = z - P.z[k], d2 = dx * dx + dz * dz;
        const quer = dx * P.nx[k] + dz * P.nz[k], laengs = dx * P.nz[k] - dz * P.nx[k];
        const v = d2 + 9, w = 1 / (v * v * v);
        sw += w; sh += w * (P.y[k] + P.g[k] * laengs + P.c[k] * quer);
        const la = Math.max(0, Math.abs(laengs) - 2.2);
        const r = Math.sqrt(la * la + quer * quer) - P.breite[k] / 2;
        if (r < rand) rand = r;
      }
      const w = (1 - sanft(-3, SAUM, rand)) * frei;
      if (w <= 0) continue;
      h += (sh / sw - h) * w;
      frei *= 1 - w;
    }
    return h;
  }

  /** Welche Piste ist hier? { piste, w (1 = auf der Piste), d (Abstand zum Rand, negativ = innen), i (Abschnitt) } */
  finde(x, z) {
    const t = { piste: null, w: 0, d: 1e9, i: 0 };
    const e = this.netz.get(Math.floor(x / ZELLE) * 4096 + Math.floor(z / ZELLE));
    if (!e) return t;
    for (const { P, i } of e) for (const k of i) {
      const dx = x - P.x[k], dz = z - P.z[k];
      const quer = dx * P.nx[k] + dz * P.nz[k], la = Math.max(0, Math.abs(dx * P.nz[k] - dz * P.nx[k]) - 2.2);
      const r = Math.sqrt(la * la + quer * quer) - P.breite[k] / 2;
      if (r < t.d) { t.d = r; t.piste = P; t.i = k; }
    }
    t.w = 1 - sanft(-3, SAUM, t.d);
    return t;
  }
}

/** Kennzahlen einer Piste, gemessen im fertigen Gelände. fenster = Länge, über die das Gefälle gemittelt wird (m) */
export function vermesse(P, hoehe, fenster = 20) {
  const n = P.n, q = Math.round(fenster / 4);
  const h = Array.from({ length: n }, (_, i) => hoehe(P.x[i], P.z[i]));
  let steil = -1, flach = 9, wo = 0, wof = 0, auf = 0;
  const g = [];
  for (let i = 0; i + q < n; i++) {
    const v = (h[i] - h[i + q]) / (P.s[i + q] - P.s[i]);
    g.push(v);
    if (v > steil) { steil = v; wo = i; }
    if (v < flach) { flach = v; wof = i; }
  }
  for (let i = 1; i < n; i++) auf += Math.max(0, h[i] - h[i - 1]);
  return { laenge: P.laenge, oben: h[0], unten: h[n - 1], hoehe: h[0] - h[n - 1], mittel: (h[0] - h[n - 1]) / P.laenge, steil, flach, wo: [P.x[wo] | 0, P.z[wo] | 0], wof: [P.x[wof] | 0, P.z[wof] | 0], auf, h, g };
}
