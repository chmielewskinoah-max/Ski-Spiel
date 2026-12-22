// Service Worker: macht das Spiel offline spielbar und tauscht bei einem Update immer das ganze Paket auf einmal.
// Die Liste wird von tools/veroeffentlichen.mjs geschrieben – nicht von Hand ändern.
const VERSION = '0.1.0';
const DATEIEN = {
 "index.html": "e17f4a526f0bce44",
 "manifest.json": "3c35120104955e1d",
 "css/stil.css": "fd3ba40dd30bcc7b",
 "js/data/ausbau.js": "038f7af439a1cf4f",
 "js/data/berg.js": "036d64fe2610fa4d",
 "js/data/huetten.js": "61eec22a22b8dae6",
 "js/data/lifte.js": "20e292d4b8e4d2c3",
 "js/data/orte.js": "67ccaca3cba80ccb",
 "js/data/pisten.js": "289b642198a32e42",
 "js/data/wald.js": "c1c032bcbd9c56fa",
 "js/main.js": "babc49368c7ab1f6",
 "js/motor/dunst.js": "707b402e1c020435",
 "js/motor/himmel.js": "f139d2b1170839ab",
 "js/motor/kamera.js": "e19df82f2ae9cf18",
 "js/motor/licht.js": "1db2cd859746ba26",
 "js/motor/netz-arbeiter.js": "da1901fa8d6114b6",
 "js/motor/netz-bau.js": "a992d31f88f8aa45",
 "js/motor/netz.js": "36a05deb8142d0fd",
 "js/motor/schneematerial.js": "60c74b1de3355d64",
 "js/motor/steuerung.js": "357ae21d6876774b",
 "js/pwa.js": "5f18073ec204af8a",
 "js/spiel/figur.js": "b17de0a0c10fdd09",
 "js/spiel/skifahrer.js": "52564e32d5c12e41",
 "js/ui/menue.js": "b5d7e86fcb075166",
 "js/version.js": "8825af35af38820c",
 "js/welt/gelaende.js": "88c5ecb49fcab906",
 "js/welt/hoehe.js": "3480ccffc114e836",
 "js/welt/kurve.js": "c7bb420d18ddd991",
 "js/welt/pisten.js": "5b9f76048b9346d7",
 "js/welt/rauschen.js": "77b33b98fe1cfaf3",
 "js/welt/schnee.js": "549f3159e1edff9f",
 "js/welt/wald.js": "f4830349a2379629",
 "lib/three.js": "2f3e4881dc0148d2",
 "icons/apple-touch-icon.png": "a82316c561844e21",
 "icons/icon-192.png": "19b98f5054346bbe",
 "icons/icon-512.png": "7b6b89518bc9a284",
 "data/gelaende/k_-1_-1.bin": "6d3d22bc44c26828",
 "data/gelaende/k_-1_-2.bin": "96f345862eda4828",
 "data/gelaende/k_-1_-3.bin": "9914386ca590d648",
 "data/gelaende/k_-1_-4.bin": "4a9284cf36e87cca",
 "data/gelaende/k_-1_0.bin": "f79d853faa5d9ac2",
 "data/gelaende/k_-1_1.bin": "3c3508401684fdfd",
 "data/gelaende/k_-1_2.bin": "cb23300482c5b4cb",
 "data/gelaende/k_-1_3.bin": "499ace5625b9b8ed",
 "data/gelaende/k_-2_-1.bin": "bf30aad61986d653",
 "data/gelaende/k_-2_-2.bin": "b5bf0b9eea0a5ba1",
 "data/gelaende/k_-2_-3.bin": "ec92de7c54a019d1",
 "data/gelaende/k_-2_-4.bin": "83cdb31afa82b9c8",
 "data/gelaende/k_-2_0.bin": "eab727d2eaf804e0",
 "data/gelaende/k_-2_1.bin": "e8bb337b0c7a3cc4",
 "data/gelaende/k_-2_2.bin": "0815f055239fd6de",
 "data/gelaende/k_-2_3.bin": "a4d638d894bae6bd",
 "data/gelaende/k_-3_-1.bin": "71c7b60c222c7c47",
 "data/gelaende/k_-3_-2.bin": "06a528b228d69324",
 "data/gelaende/k_-3_-3.bin": "b2b694e2599ecd6c",
 "data/gelaende/k_-3_-4.bin": "b92395f4aa8f2c76",
 "data/gelaende/k_-3_0.bin": "9e07ce536382440c",
 "data/gelaende/k_-3_1.bin": "82226f28c4c5732c",
 "data/gelaende/k_-3_2.bin": "0e0377e1ab2edbe3",
 "data/gelaende/k_-3_3.bin": "5b4ef84e07d52c2b",
 "data/gelaende/k_-4_-1.bin": "45d6d5c7179fe21a",
 "data/gelaende/k_-4_-2.bin": "0cfa0eb3e5232d3f",
 "data/gelaende/k_-4_-3.bin": "c39f5a4d57493807",
 "data/gelaende/k_-4_-4.bin": "a6ddc9b462b4afaf",
 "data/gelaende/k_-4_0.bin": "cacfeda98b6ed4ac",
 "data/gelaende/k_-4_1.bin": "c2a7945a503d1ef5",
 "data/gelaende/k_-4_2.bin": "169751fc1d33101d",
 "data/gelaende/k_-4_3.bin": "0d5416201f2a592c",
 "data/gelaende/k_0_-1.bin": "a96d3a267f3afd66",
 "data/gelaende/k_0_-2.bin": "cc02f49efb9a08f6",
 "data/gelaende/k_0_-3.bin": "86e12a38ecc0323a",
 "data/gelaende/k_0_-4.bin": "0064bab3e88784e0",
 "data/gelaende/k_0_0.bin": "3953af6b25e8fdb6",
 "data/gelaende/k_0_1.bin": "2f80d66cf13a1c25",
 "data/gelaende/k_0_2.bin": "784b3407354a4cf9",
 "data/gelaende/k_0_3.bin": "533cd26293edadf6",
 "data/gelaende/k_1_-1.bin": "e467556267fa94c0",
 "data/gelaende/k_1_-2.bin": "ba193fb98ceea6b9",
 "data/gelaende/k_1_-3.bin": "3e46e17dcfcd7691",
 "data/gelaende/k_1_-4.bin": "8d7c2e08f38c4265",
 "data/gelaende/k_1_0.bin": "37f9270fc9ddf860",
 "data/gelaende/k_1_1.bin": "a067dafa01d79f1f",
 "data/gelaende/k_1_2.bin": "787217917c0eec64",
 "data/gelaende/k_1_3.bin": "925347212d55f8c1",
 "data/gelaende/k_2_-1.bin": "430f6658e7e87fa8",
 "data/gelaende/k_2_-2.bin": "4c09d6006b6d6c7b",
 "data/gelaende/k_2_-3.bin": "843e387c3f3a1941",
 "data/gelaende/k_2_-4.bin": "228152e23599ea6e",
 "data/gelaende/k_2_0.bin": "50f8dec77b7775a2",
 "data/gelaende/k_2_1.bin": "ff00b8773f1c46b6",
 "data/gelaende/k_2_2.bin": "fd71ef4678c50806",
 "data/gelaende/k_2_3.bin": "3e574b1e89faa514",
 "data/gelaende/k_3_-1.bin": "f843d748cda82ff3",
 "data/gelaende/k_3_-2.bin": "c41959f63e079301",
 "data/gelaende/k_3_-3.bin": "0738b4c2e68f15bd",
 "data/gelaende/k_3_-4.bin": "c157e7bf5a7117ee",
 "data/gelaende/k_3_0.bin": "86c4875b60cb0e5e",
 "data/gelaende/k_3_1.bin": "4f554cad47714a38",
 "data/gelaende/k_3_2.bin": "fafc5403f457eae2",
 "data/gelaende/k_3_3.bin": "ab4543b4ede97061",
 "data/gelaende/kulisse.bin": "fbad120f0ad8a6f1"
};
// ENDE-LISTE
const CACHE = 'ski-spiel-' + VERSION, BASIS = new URL('./', self.location.href).href;

async function pruefsumme(b) { return [...new Uint8Array(await crypto.subtle.digest('SHA-256', b))].slice(0, 8).map((x) => x.toString(16).padStart(2, '0')).join(''); }

self.addEventListener('install', (e) => e.waitUntil((async () => {
  const neu = await caches.open(CACHE), alte = (await caches.keys()).filter((k) => k.startsWith('ski-spiel-') && k !== CACHE);
  const offen = Object.entries(DATEIEN);
  const hole = async ([pfad, summe]) => {
    const url = BASIS + pfad;
    // unveränderte Dateien aus dem alten Paket übernehmen
    for (const k of [CACHE, ...alte]) { const r = await (await caches.open(k)).match(url); if (r && await pruefsumme(await r.clone().arrayBuffer()) === summe) { await neu.put(url, r); return; } }
    const r = await fetch(url + '?v=' + summe, { cache: 'reload' });
    if (!r.ok) throw new Error('fehlt: ' + pfad);
    const b = await r.arrayBuffer();
    // stimmt der Inhalt nicht, ist die Veröffentlichung noch nicht überall angekommen: später neu versuchen
    if (await pruefsumme(b) !== summe) throw new Error('noch alt: ' + pfad);
    await neu.put(url, new Response(b, { headers: { 'content-type': r.headers.get('content-type') || 'application/octet-stream' } }));
  };
  await Promise.all(Array.from({ length: 6 }, async () => { while (offen.length) await hole(offen.shift()); }));
  await self.skipWaiting();
})()));

self.addEventListener('activate', (e) => e.waitUntil((async () => {
  for (const k of await caches.keys()) if (k.startsWith('ski-spiel-') && k !== CACHE) await caches.delete(k);
  await self.clients.claim();
})()));

self.addEventListener('fetch', (e) => {
  const u = new URL(e.request.url);
  if (e.request.method !== 'GET' || !u.href.startsWith(BASIS)) return;
  let pfad = u.href.slice(BASIS.length).split(/[?#]/)[0]; if (!pfad) pfad = 'index.html';
  if (!(pfad in DATEIEN)) return;
  e.respondWith(caches.open(CACHE).then((c) => c.match(BASIS + pfad)).then((r) => r || fetch(e.request)));
});
