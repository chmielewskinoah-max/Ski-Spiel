// Wo wächst Wald? Eine einzige Regel für Karte, Boden und Bäume.
import { WALD, LICHTUNGEN } from '../data/wald.js';
import { LIFTE } from '../data/lifte.js';
import { HUETTEN, TALORT } from '../data/huetten.js';
import { fbm, sanft } from './rauschen.js';

/** Abstand zur Lifttrasse minus halbe Schneisenbreite (negativ = in der Schneise) */
export function liftAbstand(x, z) {
  let d = 1e9;
  for (const l of LIFTE) {
    const [ax, az] = l.tal, vx = l.berg[0] - ax, vz = l.berg[1] - az;
    const t = Math.max(0, Math.min(1, ((x - ax) * vx + (z - az) * vz) / (vx * vx + vz * vz)));
    d = Math.min(d, Math.hypot(x - ax - vx * t, z - az - vz * t) - l.schneise / 2);
  }
  return d;
}

/** Wald 0..1. h = Höhe, steil = Steigung (0..), pisten = Pisten-Objekt oder null */
export function waldAn(x, z, h, steil, pisten) {
  const grenze = WALD.baumgrenze + WALD.schwankung * fbm(x / 260 + 4, z / 260 - 9, 3) * 1.6;
  if (h > grenze + 10) return 0;
  let w = sanft(grenze, grenze - WALD.uebergang, h);
  // unregelmäßige Lücken; im breiten Talboden nur Wiesen
  w *= sanft(0.5 - WALD.dichte, 0.72 - WALD.dichte, fbm(x / 210 - 3, z / 210 + 6, 4));
  if (z > 700) w *= sanft(WALD.talrand, WALD.talrand + 28, h);
  w *= 1 - sanft(WALD.maxSteil - 0.15, WALD.maxSteil, steil);
  for (const [lx, lz, r] of LICHTUNGEN) w *= sanft(r * 0.75, r, Math.hypot(x - lx, z - lz));
  if (w <= 0 && !pisten) return 0;
  if (pisten) {
    const f = pisten.finde(x, z);
    if (f.piste) {
      const rand = f.piste.wald[f.i];
      if (f.d < 3) return 0;
      // hoher Waldrand: Bäume stehen dicht an der Piste, auch wo sonst eine Lücke wäre
      if (rand > 0.45 && h < grenze) w = Math.max(w, rand * (1 - sanft(18, 34, f.d)));
      w *= sanft(3 + (1 - rand) * 12, 7 + (1 - rand) * 20, f.d);
    }
  }
  if (w <= 0) return 0;
  w *= sanft(0, 5, liftAbstand(x, z));
  for (const u of HUETTEN) w *= sanft(16, 26, Math.hypot(x - u.x, z - u.z));
  void TALORT;
  return w;
}
