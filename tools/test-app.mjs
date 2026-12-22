// Prüft im Browser: Laden, Touch, Menü, offline starten, automatisches Update.
import { createRequire } from 'node:module'; import fs from 'node:fs'; import { spawn, execSync } from 'node:child_process';
const { chromium, devices } = createRequire('/opt/')('playwright');
// Aufruf: node tools/test-app.mjs bedienung|pwa [Ordner für Bilder]
const teil = process.argv[2] || 'pwa', aus = process.argv[3] || '.tmp/test', kopie = '.tmp/kopie-' + teil, port = teil === 'pwa' ? '8012' : '8011'; fs.mkdirSync(aus, { recursive: true });
fs.rmSync(kopie, { recursive: true, force: true }); fs.mkdirSync(kopie, { recursive: true });
execSync(`cp -r index.html manifest.json sw.js css js lib icons data ${kopie}/`);
let srv; const an = () => new Promise((r) => { srv = spawn('node', ['tools/server.mjs', port, kopie]); srv.stdout.once('data', r); });
await an();
const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] });
const c = await b.newContext({ ...devices['iPhone 14 Pro Max landscape'], deviceScaleFactor: 1, viewport: { width: 852, height: 393 } }), p = await c.newPage(); const fehler = [];
p.on('framenavigated', () => console.log('      (Seite geladen)')); p.on('pageerror', (e) => fehler.push(e.message)); p.on('console', (m) => { if (m.type() === 'error') fehler.push(m.text()); });
const T0 = Date.now(), sag = (n, ok, z = '') => { console.log(((Date.now() - T0) / 1000).toFixed(0).padStart(3) + ' s', ok ? 'ok    ' : 'FEHLER', n, z); if (!ok) process.exitCode = 1; };
const bereit = () => p.waitForFunction('window.__bereit', null, { timeout: 60000, polling: 100 });
await p.goto('http://localhost:' + port + '/'); const t = Date.now(); await bereit(); sag('lädt', true, (Date.now() - t) / 1000 + ' s');
if (teil === 'bedienung') { await p.waitForTimeout(400); await p.screenshot({ path: aus + '/menue.png' }); }
await p.waitForFunction('document.getElementById("offline").textContent === "offline spielbar"', null, { timeout: 60000 }); sag('Paket gespeichert', true, await p.textContent('#version'));
if (teil === 'bedienung') {
await p.tap('#starts button:first-child'); await p.waitForFunction('!document.getElementById("hud").hidden && !document.getElementById("schwarz").classList.contains("an")', null, { timeout: 60000, polling: 100 });
const werte = () => p.evaluate(() => { const f = window.__app.fahrer; return { x: f.x, z: f.z, v: f.tempo, r: f.richtung }; });
const cdp = await c.newCDPSession(p), touch = (type, pts) => cdp.send('Input.dispatchTouchEvent', { type, touchPoints: pts });
const v0 = await werte(); await touch('touchStart', [{ x: 150, y: 260, id: 1 }]); await touch('touchMove', [{ x: 150, y: 205, id: 1 }]); await p.waitForTimeout(6000); await p.screenshot({ path: aus + '/fahrt.png' });
const v1 = await werte(); sag('fährt los (Daumen nach oben)', v1.v > 1, `${(v1.v * 3.6).toFixed(0)} km/h`);
await touch('touchMove', [{ x: 205, y: 260, id: 1 }]); await p.waitForTimeout(3000); const v2 = await werte(); sag('lenkt nach rechts', v2.r < v1.r - 0.1, (v2.r - v1.r).toFixed(2)); await touch('touchEnd', []);
await p.screenshot({ path: aus + '/kurve.png' });
const bx = await p.locator('#brems').boundingBox(); await touch('touchStart', [{ x: bx.x + 50, y: bx.y + 50, id: 2 }]); for (let i = 0; i < 50 && (await werte()).v > 0.5; i++) await p.waitForTimeout(400); const v3 = await werte(); sag('bremst', v3.v < 1.5, `${(v3.v * 3.6).toFixed(0)} km/h`); await touch('touchEnd', []);
await p.tap('#pause'); sag('Menü öffnet', await p.isVisible('#weiter')); await p.screenshot({ path: aus + '/pause.png' });
await p.tap('#steil'); await p.waitForTimeout(700); await p.screenshot({ path: aus + '/steil.png' });
} else {
// offline
srv.kill(); await p.evaluate(() => { window.__bereit = false; }); await p.reload(); await bereit(); sag('startet offline (Server aus)', true);
// Update
execSync(`echo '/* neu */' >> ${kopie}/css/stil.css && node tools/veroeffentlichen.mjs 9.9.9 ${kopie}`); await an();
await p.reload(); await p.waitForFunction('document.getElementById("version").textContent === "Version 9.9.9"', null, { timeout: 60000 }); sag('Update lädt von selbst', true, await p.textContent('#version'));
await bereit(); sag('alter Cache weg', (await p.evaluate(() => caches.keys())).join() === 'ski-spiel-9.9.9');
}
sag('keine Fehler', !fehler.filter((f) => !/ERR_|Failed to load|fetching the script/.test(f)).length, fehler.join(' | ').slice(0, 300));
srv.kill(); await b.close();
