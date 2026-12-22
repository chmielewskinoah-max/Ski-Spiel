// Bildschirmfotos aus festen Blickwinkeln. Aufruf: node tools/foto.mjs <ordner> [name …]
import { createRequire } from 'node:module'; import fs from 'node:fs';
const { chromium } = createRequire('/opt/')('playwright');
const [,, ordner, ...nur] = process.argv; fs.mkdirSync(ordner, { recursive: true });
export const BLICKE = {
  oben: [0, 5200, 60, 0, 1500, 0], uebersicht: [-1250, 2750, 2500, 100, 1700, -300], sonntal: [-150, 1460, 1420, 100, 1850, -400], sonntal2: [1100, 1500, 1300, -300, 1800, -300],
  klamm: [1130, 1590, -790, 100, 1750, -900], klamm2: [-700, 1800, -1050, 400, 1650, -900], hochkarS: [110, 2085, -425, 300, 1650, 1200], hochkarN: [110, 2085, -425, 100, 2150, -2400], hochkarW: [110, 2085, -425, -1050, 1960, -520],
  rosskopf: [-1030, 1985, -510, 100, 1950, -300], sonnkogel: [1050, 1975, 60, 100, 1950, -400], seite: [1700, 2300, 900, 0, 1800, -200], ost: [-2300, 2500, 300, 0, 1750, -200], mulde: [560, 1880, 120, 100, 2020, -450] };
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const p = await b.newPage({ viewport: { width: 960, height: 480 }, deviceScaleFactor: +process.env.SKALA || 1 });
p.on('console', (m) => { if (['error', 'warning'].includes(m.type()) && !/GPU stall|GL Driver/.test(m.text())) console.log(m.type(), m.text().slice(0, 900)); }); p.on('pageerror', (e) => console.log('FEHLER', e.message));
await p.addInitScript(() => { window.__foto = (a) => { const v = window.__blick; if (!v) return; a.kamera.position.set(v[0], v[1], v[2]); a.kamera.up.set(0, 1, 0); a.kamera.lookAt(v[3], v[4], v[5]); }; });
await p.goto(process.env.URL || 'http://localhost:8000/'); await p.waitForFunction('window.__bereit', null, { timeout: 60000, polling: 100 });
await p.addStyleTag({ content: '#menue,#hud{display:none!important}' });
for (const [n, v] of Object.entries(BLICKE)) {
  if (nur.length && !nur.includes(n)) continue;
  await p.evaluate((v) => { const g = window.__app.g; v = [...v]; v[1] = Math.max(v[1], g.boden(v[0], v[2]) + 2.2); window.__blick = v; window.__foto.fov = v[1] > 5000 ? 38 : 62; window.__foto.offen = false; setTimeout(() => { window.__foto.offen = true; }, 60); }, v);
  await p.waitForTimeout(90); await p.waitForFunction('window.__foto.offen === false', null, { timeout: 30000, polling: 50 });
  await p.screenshot({ path: `${ordner}/${n}.jpg`, quality: 85 });
}
console.log(await p.evaluate(() => { const i = window.__app.renderer.info; return `Stücke ${window.__app.netz.gezeigt}/${window.__app.netz.stuecke.size}, Dreiecke ${i.render.triangles}, Aufrufe ${i.render.calls}`; }));
await b.close();
