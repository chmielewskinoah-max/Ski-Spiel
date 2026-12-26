// Service Worker: macht das Spiel offline spielbar und tauscht bei einem Update immer das ganze Paket auf einmal.
// Die Liste wird von tools/veroeffentlichen.mjs geschrieben – nicht von Hand ändern.
const VERSION = '0.2.0';
const DATEIEN = {
 "index.html": "ace078a701d4ca61",
 "manifest.json": "3c35120104955e1d",
 "css/stil.css": "d8f23a980f667721",
 "js/data/ausbau.js": "038f7af439a1cf4f",
 "js/data/berg.js": "036d64fe2610fa4d",
 "js/data/huetten.js": "61eec22a22b8dae6",
 "js/data/lifte.js": "20e292d4b8e4d2c3",
 "js/data/orte.js": "67ccaca3cba80ccb",
 "js/data/pisten.js": "289b642198a32e42",
 "js/data/wald.js": "c1c032bcbd9c56fa",
 "js/main.js": "875cddd4b7d876b0",
 "js/motor/dunst.js": "707b402e1c020435",
 "js/motor/himmel.js": "f139d2b1170839ab",
 "js/motor/kamera.js": "5700cf72914d6902",
 "js/motor/licht.js": "1db2cd859746ba26",
 "js/motor/netz-arbeiter.js": "da1901fa8d6114b6",
 "js/motor/netz-bau.js": "a992d31f88f8aa45",
 "js/motor/netz.js": "36a05deb8142d0fd",
 "js/motor/schneematerial.js": "923cc7f8b752912e",
 "js/motor/steuerung.js": "357ae21d6876774b",
 "js/pwa.js": "df03763428082d17",
 "js/spiel/figur.js": "a3d7180e561dfceb",
 "js/spiel/skifahrer.js": "d45eecd0bbb7970e",
 "js/spiel/spuren.js": "fe4839528faeef32",
 "js/ui/menue.js": "b5d7e86fcb075166",
 "js/version.js": "2aa01eaca2f0a7f6",
 "js/viewport.js": "9bad09fe15bba717",
 "js/welt/gelaende.js": "88c5ecb49fcab906",
 "js/welt/hoehe.js": "0c003b665d8d3901",
 "js/welt/kurve.js": "c7bb420d18ddd991",
 "js/welt/pisten.js": "5b9f76048b9346d7",
 "js/welt/rauschen.js": "77b33b98fe1cfaf3",
 "js/welt/schnee.js": "549f3159e1edff9f",
 "js/welt/wald.js": "f4830349a2379629",
 "lib/three.js": "2f3e4881dc0148d2",
 "icons/apple-touch-icon.png": "a82316c561844e21",
 "icons/icon-192.png": "19b98f5054346bbe",
 "icons/icon-512.png": "7b6b89518bc9a284",
 "data/gelaende/k_-1_-1.bin": "941679f4480ea527",
 "data/gelaende/k_-1_-2.bin": "f9f891e20dd76f2f",
 "data/gelaende/k_-1_-3.bin": "3bea09e57748c5d5",
 "data/gelaende/k_-1_-4.bin": "cc9c5d0a11c94e9a",
 "data/gelaende/k_-1_0.bin": "4d9979d82d10dfe5",
 "data/gelaende/k_-1_1.bin": "38cde08e2b459119",
 "data/gelaende/k_-1_2.bin": "863655cc8ae12ca5",
 "data/gelaende/k_-1_3.bin": "86ca52ac963f1660",
 "data/gelaende/k_-2_-1.bin": "4723f95393fc642f",
 "data/gelaende/k_-2_-2.bin": "ad6b4e7421114767",
 "data/gelaende/k_-2_-3.bin": "80b0878738afe59e",
 "data/gelaende/k_-2_-4.bin": "71cc45b39a8c33eb",
 "data/gelaende/k_-2_0.bin": "970938c64a8701d2",
 "data/gelaende/k_-2_1.bin": "2e479b7cf29938fa",
 "data/gelaende/k_-2_2.bin": "ef529a78c8a0112f",
 "data/gelaende/k_-2_3.bin": "03567317fc332614",
 "data/gelaende/k_-3_-1.bin": "d50a104049680100",
 "data/gelaende/k_-3_-2.bin": "51737e3837e057fe",
 "data/gelaende/k_-3_-3.bin": "525591876f5e8563",
 "data/gelaende/k_-3_-4.bin": "77275cb7e7d2b1dd",
 "data/gelaende/k_-3_0.bin": "01a9672344fb5008",
 "data/gelaende/k_-3_1.bin": "78df376cf4dcb486",
 "data/gelaende/k_-3_2.bin": "2c5bff188b4b5c04",
 "data/gelaende/k_-3_3.bin": "6b25905764fe8a2e",
 "data/gelaende/k_-4_-1.bin": "994b1490d85e350e",
 "data/gelaende/k_-4_-2.bin": "db54ac0b6fb5a39e",
 "data/gelaende/k_-4_-3.bin": "814c8e5a57aac60c",
 "data/gelaende/k_-4_-4.bin": "2c6f15ef9ca295d0",
 "data/gelaende/k_-4_0.bin": "c62ff8966ba57006",
 "data/gelaende/k_-4_1.bin": "a2696ca9c16ffedd",
 "data/gelaende/k_-4_2.bin": "e0559579e6b779c1",
 "data/gelaende/k_-4_3.bin": "63b30c64f9fbe3a6",
 "data/gelaende/k_0_-1.bin": "31f94915a1a96e59",
 "data/gelaende/k_0_-2.bin": "d267ae0bf1830b72",
 "data/gelaende/k_0_-3.bin": "c955e273e95bf097",
 "data/gelaende/k_0_-4.bin": "e8d6c08bf1b8bd4b",
 "data/gelaende/k_0_0.bin": "5c7d5de71c3daa15",
 "data/gelaende/k_0_1.bin": "bc4f7a5e7967fc3f",
 "data/gelaende/k_0_2.bin": "37ca7b741a8a9acd",
 "data/gelaende/k_0_3.bin": "8c4e9f0e96a7dd5f",
 "data/gelaende/k_1_-1.bin": "7eb67b1922d118bc",
 "data/gelaende/k_1_-2.bin": "1ac0c08c5b03be53",
 "data/gelaende/k_1_-3.bin": "683e6725b5babf86",
 "data/gelaende/k_1_-4.bin": "bb31110e554526b8",
 "data/gelaende/k_1_0.bin": "fc024f65769fdbf6",
 "data/gelaende/k_1_1.bin": "055cae8d5bdd7907",
 "data/gelaende/k_1_2.bin": "7fdbd6150d88d0e2",
 "data/gelaende/k_1_3.bin": "a3075f3a962e9810",
 "data/gelaende/k_2_-1.bin": "fe2187e17991c3e1",
 "data/gelaende/k_2_-2.bin": "dc6632d618123fbd",
 "data/gelaende/k_2_-3.bin": "acdd0c861f21319c",
 "data/gelaende/k_2_-4.bin": "92c2b33acb6e1eec",
 "data/gelaende/k_2_0.bin": "deab94bd2f004fbd",
 "data/gelaende/k_2_1.bin": "fa0caeff0c351d51",
 "data/gelaende/k_2_2.bin": "1877589e57b80ec9",
 "data/gelaende/k_2_3.bin": "7429ff7d6a42b4c5",
 "data/gelaende/k_3_-1.bin": "4f5116c69e2826ee",
 "data/gelaende/k_3_-2.bin": "2461345cc6d8a5c7",
 "data/gelaende/k_3_-3.bin": "2f241bac112ed6dd",
 "data/gelaende/k_3_-4.bin": "7cb888504d48550b",
 "data/gelaende/k_3_0.bin": "a0f8a5f31daf2cf4",
 "data/gelaende/k_3_1.bin": "323d9a0b39557f33",
 "data/gelaende/k_3_2.bin": "0da23fbbfad43d7e",
 "data/gelaende/k_3_3.bin": "4afdaabb4c822a01",
 "data/gelaende/kulisse.bin": "2fdc43ffbd7f1537"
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
