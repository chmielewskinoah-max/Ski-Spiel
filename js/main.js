import * as THREE from '../lib/three.js';
import { Gelaende } from './welt/gelaende.js';
import { Netz } from './motor/netz.js';
import { sonnenrichtung, lichtkarte } from './motor/licht.js';
import { schneematerial } from './motor/schneematerial.js';
import { FARBEN } from './motor/dunst.js';
import { himmel } from './motor/himmel.js';
import { Verfolger, Flug } from './motor/kamera.js';
import { Steuerung } from './motor/steuerung.js';
import { Skifahrer } from './spiel/skifahrer.js';
import { Figur } from './spiel/figur.js';
import { menue, $ } from './ui/menue.js';
import { FLUEGE } from './data/orte.js';
import { pwa } from './pwa.js';
import { vollbild, bildinfo } from './viewport.js';
import { Spuren } from './spiel/spuren.js';

vollbild();
const zeigeInfo = () => { document.getElementById('bildinfo').textContent = bildinfo(); };
addEventListener('resize', zeigeInfo); setTimeout(zeigeInfo, 1500);
const GRAD = Math.PI / 180, winkel = (g) => Math.PI - g * GRAD;       // Himmelsrichtung → Blickwinkel
for (const t of ['gesturestart', 'contextmenu', 'dblclick']) document.addEventListener(t, (e) => e.preventDefault());

let modus = 'flug', spielt = false, offen = true, start = null, app = null;
const m = menue({
  ski(o) { start = o; blende(() => { modus = 'ski'; app.fahrer.starte(o.x, o.z, winkel(o.blick)); app.spuren.unterbrich(); app.verfolger.neu = true; losgehts(); m.meldung(matchMedia('(pointer: coarse)').matches ? 'Losfahren: links Daumen auflegen und nach oben schieben' : 'Losfahren: W oder Pfeil nach oben'); }); },
  flug(o) { blende(() => { modus = 'flug'; flugZu(o); losgehts(); }); },
  weiter() { losgehts(); },
  pause() { offen = true; app.st.aktiv = false; app.st.loslassen(); m.offen(true, spielt); update.menueOffen(); },
  steil(an) { app.material.uniforms.uSteil.value = an ? 1 : 0; },
});
const update = pwa({ darfNeuLaden: () => offen, status: (t) => { $('offline').textContent = t; } });

function losgehts() { offen = false; spielt = true; app.st.aktiv = true; m.modus(modus); m.offen(false, true); }
function flugZu(o) { app.flug.schaue(o.x, Math.max(o.y, app.g.boden(o.x, o.z) + 3), o.z, winkel(o.blick), o.neig * GRAD); }
let blendet = false;
function blende(f) { if (blendet) return; blendet = true; $('schwarz').classList.add('an'); setTimeout(() => { f(); let n = 0; const w = () => { if (++n > 4 && (app.netz.bereit || n > 150)) { $('schwarz').classList.remove('an'); blendet = false; } else requestAnimationFrame(w); }; w(); }, 360); }

async function starte() {
  let da = 0;
  const lade = async (p) => { const r = await fetch(p); if (!r.ok) throw new Error(p); const b = await r.arrayBuffer(); m.laden(++da / 65 * 0.6); return b; };
  const g = await Gelaende.laden(lade);
  const kamera = new THREE.PerspectiveCamera(60, 1, 0.3, 14000), szene = new THREE.Scene();
  const renderer = new THREE.WebGLRenderer({ canvas: $('bild'), antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 0.66;
  const L = sonnenrichtung(), licht = lichtkarte(g.natur, L), material = schneematerial(L, licht); m.laden(0.7);
  himmel(szene, L);
  const sonne = new THREE.DirectionalLight(FARBEN.sonne, 1.1); sonne.position.copy(L); szene.add(sonne, new THREE.HemisphereLight(0x9dbcf0, 0xdfe6f2, 1.5));
  const netz = new Netz(szene, material, g), fahrer = new Skifahrer(g), figur = new Figur(szene, L, g), spuren = new Spuren(szene, g, L, licht, material.uniforms.uWelt.value);
  app = { g, kamera, szene, renderer, material, netz, fahrer, figur, spuren, verfolger: new Verfolger(kamera, g), flug: new Flug(kamera, g),
    st: new Steuerung($('flaeche'), { joy: $('joy'), brems: $('brems'), rauf: $('rauf'), runter: $('runter') }) };

  // Auflösung: startet hoch und passt sich an, damit es flüssig bleibt
  let pr = Math.min(devicePixelRatio || 1, 2), breite = 0, hoehe = 0;
  const groesse = () => { breite = $('flaeche').clientWidth; hoehe = $('flaeche').clientHeight; renderer.setPixelRatio(pr); renderer.setSize(breite, hoehe, false); kamera.aspect = breite / hoehe; kamera.updateProjectionMatrix(); };
  new ResizeObserver(groesse).observe($('flaeche')); groesse();
  $('bild').addEventListener('webglcontextlost', () => location.reload());

  flugZu(FLUEGE[0]);
  let letzt = performance.now(), fertig = false, bilder = 0, seit = letzt, langsam = 0, schnell = 0, uhr = 0;
  const bild = (jetzt) => {
    requestAnimationFrame(bild);
    if (document.hidden) { letzt = seit = jetzt; bilder = 0; return; }
    const dt = Math.min(0.05, Math.max(0.001, (jetzt - letzt) / 1000)); letzt = jetzt;
    const e = app.st.lies();
    if (!offen && !blendet) {
      if (modus === 'ski') {
        fahrer.bewege(dt, e); if (!fahrer.draussen) spuren.aktualisiere(fahrer);
        if (fahrer.draussen) blende(() => { const [x, z] = fahrer.sicher; fahrer.starte(x, z, Math.atan2(-x, -z)); spuren.unterbrich(); app.verfolger.neu = true; m.meldung('Hier endet das Skigebiet – zurück auf den Berg'); });
      } else app.flug.aktualisiere(dt, e);
    } else if (offen && !spielt) { app.flug.w -= dt * 0.006; app.flug.aktualisiere(dt, { x: 0, y: 0, hoch: 0, blickX: 0, blickY: 0 }); }
    if (window.__foto) { window.__foto(app); } else if (modus === 'ski' && spielt) app.verfolger.aktualisiere(offen ? 0.0001 : dt, fahrer, e);
    else if (spielt) app.flug.aktualisiere(0.0001, { x: 0, y: 0, hoch: 0, blickX: 0, blickY: 0 });
    figur.sichtbar = modus === 'ski' && spielt;
    if (modus === 'ski') figur.stelle(fahrer, g, dt);
    // auf breiten Bildschirmen etwas mehr Weitblick
    const fov = modus === 'ski' && spielt ? app.verfolger.fov : 58, f = window.__foto ? window.__foto.fov || 58 : fov;
    if (Math.abs(kamera.fov - f) > 0.05) { kamera.fov = f; kamera.updateProjectionMatrix(); }
    kamera.updateMatrixWorld();
    netz.aktualisiere(kamera, !fertig || blendet);
    // beim Fotografieren (Werkzeug) nur zeichnen, wenn alles geladen ist
    if (!window.__foto || (netz.bereit && window.__foto.offen)) { renderer.render(szene, kamera); if (window.__foto) window.__foto.offen = false; }
    if (!fertig) {
      m.laden(0.7 + 0.3 * (1 - Math.min(1, netz.fehlt / 150)));
      if (netz.bereit && netz.gezeigt) { fertig = true; m.bereit(); window.__bereit = true; }
    }
    // Anzeigen viermal pro Sekunde
    bilder++; uhr += dt;
    if (uhr > 0.12 && !offen) {
      uhr = 0;
      const p = modus === 'ski' ? fahrer : app.flug.p, [a, b] = g.steigung(p.x, p.z, 4);
      m.werte({ tempo: Math.round(fahrer.tempo * 3.6), hoehe: Math.round(p.y), gefaelle: Math.round(Math.hypot(a, b) * 100) });
    }
    if (jetzt - seit > 1000) {
      const fps = bilder * 1000 / (jetzt - seit); bilder = 0; seit = jetzt; app.fps = fps;
      $('fps').textContent = Math.round(fps) + ' Bilder/s';
      if (fertig && !window.__foto) {
        if (fps < 52) { langsam++; schnell = 0; } else { langsam = 0; schnell = fps > 58 ? schnell + 1 : 0; }
        if (langsam >= 3 && pr > 1) { pr = Math.max(1, pr - 0.25); langsam = 0; groesse(); } else if (langsam >= 4 && netz.faktor > 1.15) { netz.faktor -= 0.15; langsam = 0; }
      }
    }
  };
  window.__app = app;
  requestAnimationFrame(bild);
}
starte().catch((e) => { console.error(e); m.fehler('Das Spiel konnte nicht geladen werden. Bitte prüfe die Internetverbindung und öffne es noch einmal.'); });
