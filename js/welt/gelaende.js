// DIE Höhe des Geländes. Figur, Kamera, sichtbarer Boden und später Bäume fragen alle hier.
// Zusammengesetzt aus: Berg (Kacheln) + Pisten + Kleinformen (Buckel, Windwehen).
import { Naturhoehe } from './hoehe.js';
import { Pisten } from './pisten.js';
import { rauschen, sanft } from './rauschen.js';
import { PISTEN } from '../data/pisten.js';
import { AUSBAU } from '../data/ausbau.js';

export class Gelaende {
  static async laden(lade) { return new Gelaende(await Naturhoehe.laden(lade)); }

  constructor(natur) {
    this.natur = natur;
    this.pisten = AUSBAU.pisten ? new Pisten(PISTEN, (x, z) => natur.hoehe(x, z)) : null;
  }

  /** Daten zum Weiterreichen an den Hintergrund-Arbeiter */
  paket() { return { ...this.natur }; }
  static ausPaket(p) { return new Gelaende(Object.assign(new Naturhoehe(), p)); }

  /** genaue Höhe an einer Stelle */
  hoehe(x, z) {
    const h = this.natur.hoehe(x, z);
    const frei = h + kleinform(x, z, h);
    return this.pisten ? this.pisten.hoehe(x, z, frei) : frei;
  }

  /** Höhe der gezeichneten Fläche rund um den Spieler: dieselben 1-m-Dreiecke wie im Bild */
  boden(x, z) {
    const i = Math.floor(x), j = Math.floor(z), u = x - i, v = z - j;
    const a = this.punkt(i, j), d = this.punkt(i + 1, j + 1);
    if (u > v) { const b = this.punkt(i + 1, j); return a + (b - a) * u + (d - b) * v; }
    const c = this.punkt(i, j + 1);
    return a + (d - c) * u + (c - a) * v;
  }

  punkt(i, j) {
    // kleiner Zwischenspeicher: rund um den Spieler werden dieselben Punkte ständig gebraucht
    const k = ((i & 63) << 6) | (j & 63), s = this.speicher ||= { i: new Int32Array(4096).fill(1e9), j: new Int32Array(4096), h: new Float64Array(4096) };
    if (s.i[k] !== i || s.j[k] !== j) { s.i[k] = i; s.j[k] = j; s.h[k] = this.hoehe(i, j); }
    return s.h[k];
  }

  /** Steigung (dh/dx, dh/dz), über e Meter gemittelt */
  steigung(x, z, e = 1.2) {
    return [(this.boden(x + e, z) - this.boden(x - e, z)) / (2 * e), (this.boden(x, z + e) - this.boden(x, z - e)) / (2 * e)];
  }
}

function kleinform(x, z, h) {
  const a = sanft(1415, 1560, h);
  // gedreht und gestreckt wie vom Westwind geformte Wehen
  const u = x * 0.94 + z * 0.34, v = z * 0.94 - x * 0.34;
  return (rauschen(u / 96 - 8, v / 71 + 4) * 3.2 + rauschen(u / 47 + 3, v / 31 - 7) * 1.7 + rauschen(x / 17.3 - 5, z / 15.1 + 2) * 0.5) * (0.12 + 0.88 * a) + rauschen(u / 7.7, v / 4.6) * 0.09;
}
