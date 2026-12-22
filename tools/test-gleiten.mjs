// Fährt ohne Bild von jedem Start mit kleinen Schwüngen ins Tal und prüft: kein Durchfallen, kein Hängenbleiben, Boden = Bild.
import { Gelaende } from '../js/welt/gelaende.js'; import { Skifahrer } from '../js/spiel/skifahrer.js'; import { baueStueck } from '../js/motor/netz-bau.js'; import { STARTS } from '../js/data/orte.js'; import { lade } from './laden.mjs';
const g = await Gelaende.laden(lade); let ok = true;
{ const s = baueStueck(g, 96, -448, 32); let f = 0; for (let j = 0; j <= 32; j++) for (let i = 0; i <= 32; i++) f = Math.max(f, Math.abs(s.h[(j * 33 + i) * 2] - g.boden(96 + i, -448 + j))); console.log('Abweichung Bild/Boden:', f.toFixed(5), 'm'); ok &&= f < 0.001; }
{ const t = performance.now(); for (let i = 0; i < 2e5; i++) g.hoehe((i * 7.3) % 1400, (i * 3.1) % 1400); console.log('Höhe berechnen:', ((performance.now() - t) / 200).toFixed(2), 'µs'); }
for (const s of STARTS) {
  const f = new Skifahrer(g); f.setze(s.x, s.z, Math.PI - s.blick * Math.PI / 180);
  let t = 0, max = 0, luft = 0, tief = 0, stand = 0; const h0 = f.y;
  for (; t < 260 && !f.draussen; t += 1 / 60) {
    let d = f.falllinie() + 0.55 * Math.sin(t * 0.9) - f.richtung; d = Math.atan2(Math.sin(d), Math.cos(d));
    f.bewege(1 / 60, { x: Math.max(-1, Math.min(1, -d * 1.6)), y: f.tempo < 3 ? 1 : 0, brems: f.tempo > 22 });
    max = Math.max(max, f.tempo); if (f.luft) luft += 1 / 60; tief = Math.max(tief, g.boden(f.x, f.z) - f.y); stand = f.tempo < 0.6 ? stand + 1 / 60 : 0; if (stand > 12) break;
  }
  if (!(f.y > 1000) || tief > 0.05) ok = false;
  console.log(`${s.name}: ${h0 | 0} → ${f.y | 0} m in ${t | 0} s, max ${(max * 3.6) | 0} km/h, Luft ${luft.toFixed(1)} s, Ende ${f.x | 0},${f.z | 0}${stand > 12 ? ' (steht)' : ''}${f.draussen ? ' (Rand)' : ''}, tiefstes Einsinken ${tief.toFixed(3)} m`);
}
{ // Kurve, Bremsen, Stand
  const f = new Skifahrer(g); f.setze(110, -405, f.richtung = 0); f.richtung = f.falllinie(); for (let i = 0; i < 600; i++) f.bewege(1 / 60, { x: 0, y: 0, brems: false }); const v = f.tempo; let n = 0; while (f.tempo > 0.5 && n++ < 1200) f.bewege(1 / 60, { x: 0, y: 0, brems: true }); console.log(`Bremsen von ${(v * 3.6) | 0} km/h: ${(n / 60).toFixed(1)} s`); ok &&= n < 1000; }
console.log(ok ? 'ALLES OK' : 'FEHLER'); process.exit(ok ? 0 : 1);
