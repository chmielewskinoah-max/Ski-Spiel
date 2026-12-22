// Schiebt die Punkte einer Piste in kleinen Schritten seitlich, bis das Gelände möglichst wenig verändert werden muss
// und das Gefälle zur Farbe passt. Aufruf: node tools/piste-verfeinern.mjs [id …]   (schreibt js/data/pisten.js)
import fs from 'node:fs';
import { Naturhoehe } from '../js/welt/hoehe.js';
import { Pisten, vermesse } from '../js/welt/pisten.js';
import { PISTEN } from '../js/data/pisten.js';
import { lade } from './laden.mjs';

const nh = await Naturhoehe.laden(lade);
const natur = (x, z) => nh.hoehe(x, z);
const ids = process.argv.slice(2);
const ZIEL = { sonnenhang: 0.215, gratweg: 0.205, kaiser: 0.29, ross: 0.26, sonnruecken: 0.335, klammwald: 0.345, adler: 0.42, nordwand: 0.48 };
const GRENZE = { blau: 0.32, rot: 0.46, schwarz: 0.75 };
let samen = 7; const wuerfel = () => (samen = (samen * 16807) % 2147483647) / 2147483647;
const gauss = () => (wuerfel() + wuerfel() + wuerfel() - 1.5) * 1.4;
let text = fs.readFileSync('js/data/pisten.js', 'utf8');
const fertig = new Pisten([], natur);
for (const def of PISTEN) {
  if (ids.length && !ids.includes(def.id)) { fertig.hinzu(def); continue; }
  const start = def.pts.map((p) => [...p]);
  const note = (pts, zeig) => {
    const p = new Pisten([], natur);
    p.liste = fertig.liste.slice(); for (const [k, v] of fertig.netz) p.netz.set(k, v.slice());
    const P = p.hinzu({ ...def, pts });
    const h = (x, z) => p.hoehe(x, z);
    const m = vermesse(P, h);
    let abw = 0, max = 0, zuSteil = 0, eng = 0, nah = 0, krumm = 0;
    for (let i = 0; i < P.n; i++) {
      const d = Math.abs(m.h[i] - nh.hoehe(P.x[i], P.z[i])); max = Math.max(max, d);
      abw += Math.max(0, d - 2) ** 2;
      if (i + 6 < P.n) { const w = P.nx[i] * P.nx[i + 6] + P.nz[i] * P.nz[i + 6]; krumm += Math.max(0, 0.72 - w) ** 2 * 60; }   // Radius nicht unter ~32 m
      for (let q = i + 34; q < P.n; q += 3) { const e = Math.hypot(P.x[i] - P.x[q], P.z[i] - P.z[q]); if (e < 85) eng += ((85 - e) / 40) ** 2; }
      // nicht lange dicht neben einer anderen Piste (Kreuzungen und die Enden dürfen)
      if (P.s[i] > 200 && P.laenge - P.s[i] > 200) { const f = fertig.finde(P.x[i], P.z[i]); if (f.piste) nah += 0.5; }
    }
    for (const g of m.g) { zuSteil += Math.max(0, g - GRENZE[def.farbe]) ** 2 * 900 + Math.max(0, 0.05 - g) ** 2 * 9000; }
    let weg = 0; pts.forEach((q, i) => { weg += (Math.hypot(q[0] - start[i][0], q[1] - start[i][1]) / 45) ** 2; });
    const mittel = Math.max(0, m.mittel - ZIEL[def.id]);
    if (zeig) console.log(`  ${zeig}: ${m.laenge | 0} m, mittel ${(m.mittel * 100).toFixed(0)}%, steilst ${(m.steil * 100).toFixed(0)}%, flachst ${(m.flach * 100).toFixed(0)}%, Änderung max ${max.toFixed(0)} m`);
    return abw * 0.08 + zuSteil * 3 + eng * 2 + nah + krumm * 4 + weg * 0.8 + mittel ** 2 * 60000 + m.auf * 4;
  };
  let pts = def.pts.map((p) => [...p]), beste = note(pts, def.name + ' vorher');
  const bis = Date.now() + 9000;
  let r = 0;
  while (Date.now() < bis) {
    r++;
    const n = pts.map((p) => [...p]), i = 1 + Math.floor(wuerfel() * (pts.length - 2)), a = gauss() * 28, b = gauss() * 28, breit = wuerfel() * 2.2;
    for (let k = 1; k < n.length - 1; k++) { const w = Math.exp(-((k - i) ** 2) / (0.1 + breit * breit)); n[k][0] += a * w; n[k][1] += b * w; }
    const q = note(n);
    if (q < beste) { beste = q; pts = n; }
  }
  pts = pts.map((p) => [Math.round(p[0]), Math.round(p[1]), ...p.slice(2)]);
  note(pts, `nachher (${r} Versuche, Note ${beste.toFixed(1)})`);
  fertig.hinzu({ ...def, pts });
  const i = text.indexOf(`id: '${def.id}'`), a = text.indexOf('pts: [', i), b = text.indexOf(']],', a) + 3;
  const z = []; for (let k = 0; k < pts.length; k += 6) z.push('      ' + pts.slice(k, k + 6).map((p) => `[${p.join(', ')}]`).join(', '));
  text = text.slice(0, a) + 'pts: [\n' + z.join(',\n') + '],' + text.slice(b);
}
fs.writeFileSync('js/data/pisten.js', text);
