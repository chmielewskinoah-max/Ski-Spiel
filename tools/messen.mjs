// Misst alle Pisten im fertigen Gelände. Aufruf: node tools/messen.mjs
import { Naturhoehe } from '../js/welt/hoehe.js';
import { Pisten, vermesse } from '../js/welt/pisten.js';
import { PISTEN } from '../js/data/pisten.js';
import { lade } from './laden.mjs';
const nh = await Naturhoehe.laden(lade);
const p = new Pisten(PISTEN, (x, z) => nh.hoehe(x, z));
const pr = (v) => (v * 100).toFixed(0).padStart(3) + '%';
for (const P of p.liste) {
  const m = vermesse(P, (x, z) => p.hoehe(x, z));
  let abtrag = 0; for (let i = 0; i < P.n; i++) abtrag = Math.max(abtrag, Math.abs(m.h[i] - nh.hoehe(P.x[i], P.z[i])));
  console.log(`${P.def.nr} ${P.def.name.padEnd(14)} ${P.def.farbe.padEnd(7)} ${m.laenge | 0} m, dh ${m.hoehe | 0} (${m.oben | 0}→${m.unten | 0}), mittel ${pr(m.mittel)}, steilst ${pr(m.steil)} bei ${m.wo}, flachst ${pr(m.flach)} bei ${m.wof}, Anstieg ${m.auf.toFixed(1)} m, max. Geländeänderung ${abtrag.toFixed(1)} m`);
  let z = '   '; for (let i = 0; i < m.g.length; i += 10) z += `${P.x[i] | 0},${P.z[i] | 0}:${(m.g[i] * 100).toFixed(0)}/${(m.h[i] - nh.hoehe(P.x[i], P.z[i])).toFixed(0)}  `; if (process.argv[2] === P.def.id || process.argv[2] === 'alle') console.log(z);
}
