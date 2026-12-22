// Zeichnet den Pistenplan aus den echten Spieldaten: plan/pistenplan.png und plan/pistentabelle.md
import fs from 'node:fs';
import { createRequire } from 'node:module';
import { Naturhoehe } from '../js/welt/hoehe.js';
import { Pisten, vermesse } from '../js/welt/pisten.js';
import { waldAn } from '../js/welt/wald.js';
import { PISTEN } from '../js/data/pisten.js';
import { LIFTE } from '../js/data/lifte.js';
import { HUETTEN, TALORT } from '../js/data/huetten.js';
import { GEBIET, GIPFEL } from '../js/data/berg.js';
import { fbm } from '../js/welt/rauschen.js';
import { lade } from './laden.mjs';
import { png } from './bild.mjs';

const nh = await Naturhoehe.laden(lade);
const pisten = new Pisten(PISTEN, (x, z) => nh.hoehe(x, z));
const hoehe = (x, z) => pisten.hoehe(x, z);
const M = 2, X0 = GEBIET.x0, Z0 = GEBIET.z0, W = (GEBIET.x1 - X0) / M;

// ---------- Relief mit Wald und Höhenlinien
const H = new Float32Array((W + 1) ** 2);
for (let j = 0; j <= W; j++) for (let i = 0; i <= W; i++) H[j * (W + 1) + i] = hoehe(X0 + i * M, Z0 + j * M);
const rgb = new Uint8Array(W * W * 3);
for (let j = 0; j < W; j++) for (let i = 0; i < W; i++) {
  const k = j * (W + 1) + i, a = H[k], b = H[k + 1], c = H[k + W + 1], dx = (b - a) / M, dz = (c - a) / M;
  const l = 1 / Math.sqrt(1 + dx * dx + dz * dz), s = Math.min(1.1, 0.42 + 0.72 * Math.max(0, (dx * 0.5 + dz * 0.35 + 0.72) * l));
  const x = X0 + i * M, z = Z0 + j * M, steil = Math.hypot(dx, dz);
  let f = [246 * s, 250 * s, 255 * (0.18 + 0.82 * s)];
  if (steil > 1) { const t = Math.min(0.6, (steil - 1) * 1.5); f = f.map((v, q) => v * (1 - t) + [120, 116, 118][q] * s * t); }
  const w = waldAn(x, z, a, steil, pisten);
  if (w > 0.35) { const t = 0.78, n = 0.85 + 0.35 * fbm(x / 9, z / 9, 2); f = f.map((v, q) => v * (1 - t) + [58, 98, 74][q] * s * n * t); }
  const q = Math.floor(a / 20);
  if (Math.floor(b / 20) !== q || Math.floor(c / 20) !== q) { const hd = Math.floor(a / 100) !== Math.floor(b / 100) || Math.floor(a / 100) !== Math.floor(c / 100); f = f.map((v) => v * (hd ? 0.66 : 0.86)); }
  for (let e = 0; e < 3; e++) rgb[(j * W + i) * 3 + e] = Math.max(0, Math.min(255, f[e]));
}
fs.mkdirSync('.tmp', { recursive: true });
png('.tmp/relief.png', W, W, rgb);

// ---------- Beschriftung
const px = (x) => (x - X0) / M, pz = (z) => (z - Z0) / M;
const FARBE = { blau: '#1467d8', rot: '#d8202c', schwarz: '#16181d' };
const text = (x, y, t, o = {}) => `<text x="${x}" y="${y}" font-size="${o.g || 24}" font-weight="${o.f || 700}" fill="${o.c || '#182033'}" text-anchor="${o.a || 'middle'}" ${o.k ? 'font-style="italic"' : ''} letter-spacing="${o.s || 0}" ${o.r ? `transform="rotate(${o.r} ${x} ${y})"` : ''} paint-order="stroke" stroke="${o.h || '#fff'}" stroke-width="${o.w ?? 6}" stroke-linejoin="round">${t}</text>`;
let s = '';
// Höhenzahlen an 100-m-Linien
const zahl = [];
for (let y = 1400; y <= 2300; y += 100) for (const x of [-1330, -330, 1260]) for (let z = -1480; z < 1480; z += 4) if ((hoehe(x, z) - y) * (hoehe(x, z + 4) - y) < 0 && !zahl.some((q) => Math.hypot(q[0] - x, q[1] - z) < 90) && pisten.finde(x, z).d > 40) { zahl.push([x, z]); s += text(px(x), pz(z) + 5, y, { g: 15, f: 600, c: '#5b6272', w: 4 }); }
// Grate
for (const g of [['Klammwände', -900, -1455, 0], ['Mittelrücken', 40, 60, 86], ['Rossrücken', -1010, 420, 84], ['Hauptkamm', -470, -485, -4]]) s += text(px(g[1]), pz(g[2]), g[0], { g: 19, f: 600, c: '#6a5138', k: 1, r: g[3], w: 5 });
for (const g of [['S O N N T A L', -820, 1270, 32], ['K L A M M', 260, -1105, 26], ['Hochkarmulde', 440, -110, 20], ['Rosskar', -400, -190, 20]]) s += text(px(g[1]), pz(g[2]), g[0], { g: g[3], f: 600, c: '#2c5e8f', k: 1, w: 5 });
// Pisten
for (const P of [...pisten.liste].sort((a, b) => b.def.nr - a.def.nr)) {
  let l = '', r = '';
  for (let i = 0; i < P.n; i += 2) { const b = P.breite[i] / 2; l += `${px(P.x[i] + P.nx[i] * b).toFixed(1)},${pz(P.z[i] + P.nz[i] * b).toFixed(1)} `; r = `${px(P.x[i] - P.nx[i] * b).toFixed(1)},${pz(P.z[i] - P.nz[i] * b).toFixed(1)} ` + r; }
  s += `<polygon points="${l}${r}" fill="${FARBE[P.def.farbe]}" fill-opacity=".5" stroke="${FARBE[P.def.farbe]}" stroke-width="3" stroke-linejoin="round"/>`;
}
// Lifte
for (const l of LIFTE) {
  const [ax, az] = l.tal, [bx, bz] = l.berg, L = Math.hypot(bx - ax, bz - az);
  s += `<line x1="${px(ax)}" y1="${pz(az)}" x2="${px(bx)}" y2="${pz(bz)}" stroke="#fff" stroke-width="8"/><line x1="${px(ax)}" y1="${pz(az)}" x2="${px(bx)}" y2="${pz(bz)}" stroke="#6b21a8" stroke-width="4"/>`;
  for (let d = 60; d < L - 30; d += 110) s += `<circle cx="${px(ax + (bx - ax) * d / L)}" cy="${pz(az + (bz - az) * d / L)}" r="5" fill="#6b21a8"/>`;
  for (const [x, z] of [l.tal, l.berg]) s += `<rect x="${px(x) - 10}" y="${pz(z) - 10}" width="20" height="20" fill="#6b21a8" stroke="#fff" stroke-width="3"/>`;
  const t = { hochkarbahn: 0.62, sonnbahn: 0.42, rossbahn: 0.5, klammbahn: 0.5 }[l.id] ?? 0.5;
  let w = Math.atan2(bz - az, bx - ax) * 180 / Math.PI; if (w > 90 || w < -90) w += 180;
  const x = px(ax + (bx - ax) * t), y = pz(az + (bz - az) * t);
  s += `<g transform="rotate(${w} ${x} ${y})">${text(x, y - 11, l.name, { g: 21, c: '#6b21a8' })}</g>`;
}
// Pistennummern und Namen
const ORT = { kaiser: [0.36, 0.72], gratweg: [0.1, 0.62], nordwand: [0.32], klammwald: [0.5], sonnenhang: [0.2, 0.62], adler: [0.62], ross: [0.3, 0.72], sonnruecken: [0.45] };
const NAME = { kaiser: [0.6, 'end', -34, 0], gratweg: [0.7, 'end', -26, 24], nordwand: [0.3, 'end', -34, 4], klammwald: [0.62, 'start', 30, 6], sonnenhang: [0.45, 'start', 40, 6], adler: [0.7, 'start', 28, 4], ross: [0.38, 'end', -34, 6], sonnruecken: [0.66, 'start', 38, 6] };
let namen = '';
for (const P of pisten.liste) {
  for (const t of ORT[P.def.id] || [0.5]) { const i = Math.round(t * (P.n - 1)); s += `<circle cx="${px(P.x[i])}" cy="${pz(P.z[i])}" r="17" fill="${FARBE[P.def.farbe]}" stroke="#fff" stroke-width="3.5"/><text x="${px(P.x[i])}" y="${pz(P.z[i]) + 8}" font-size="22" font-weight="800" fill="#fff" text-anchor="middle">${P.def.nr}</text>`; }
  const q = NAME[P.def.id]; if (q) { const i = Math.round(q[0] * (P.n - 1)); namen += text(px(P.x[i]) + q[2], pz(P.z[i]) + q[3], P.def.name, { g: 25, c: FARBE[P.def.farbe], a: q[1], f: 800 }); }
}
// Ort und Hütten
for (const [x, z, d, b, t] of TALORT.haeuser) s += `<rect x="${px(x) - b / 2 / M}" y="${pz(z) - t / 2 / M}" width="${b / M}" height="${t / M}" fill="#7a4a2a" stroke="#fff" stroke-width="1.5" transform="rotate(${-d} ${px(x)} ${pz(z)})"/>`;
s += text(px(TALORT.x), pz(TALORT.z) + 66, 'Talort ' + TALORT.name + ' · ' + Math.round(hoehe(TALORT.x, TALORT.z)) + ' m', { g: 27, c: '#5b3216' });
for (const u of HUETTEN) {
  const x = px(u.x), y = pz(u.z);
  s += `<path d="M${x - 14} ${y + 11}v-13l14-12l14 12v13z" fill="#a8551c" stroke="#fff" stroke-width="3" stroke-linejoin="round"/>`;
  const links = ['murmelalm', 'waldschenke', 'sonnalm'].includes(u.id);
  namen += text(x + (links ? 20 : 20), y + (u.id === 'gipfelstube' ? 22 : u.id === 'klammhuette' ? -14 : 9), u.name, { g: 19, c: '#8a4312', a: 'start' });
}
// Gipfel (höchster Punkt in der Nähe)
for (const g of GIPFEL) {
  let b = [0]; for (let a = -70; a <= 70; a += 5) for (let c = -70; c <= 70; c += 5) { const h = hoehe(g.x + a, g.z + c); if (h > b[0]) b = [h, g.x + a, g.z + c]; }
  const x = px(b[1]), y = pz(b[2]);
  s += `<path d="M${x - 17} ${y + 12}L${x} ${y - 18}L${x + 17} ${y + 12}z" fill="#182033" stroke="#fff" stroke-width="3"/>`;
  namen += text(x, y - 54, g.name, { g: g.haupt ? 36 : 29, f: 800 }) + text(x, y - 27, Math.round(b[0]) + ' m', { g: 22 });
}
s += namen;

// ---------- Tabelle
const zeilen = [...pisten.liste].sort((a, b) => a.def.nr - b.def.nr).map((P) => ({ P, m: vermesse(P, hoehe) }));
const r5 = (v) => Math.round(v * 100) + ' %', r10 = (v) => (Math.round(v / 10) * 10).toLocaleString('de-DE') + ' m';
let md = '| Nr. | Piste | Farbe | Länge | Höhenunterschied | Ø Gefälle | steilstes Stück* | Breite | Charakter |\n|---|---|---|---|---|---|---|---|---|\n';
for (const { P, m } of zeilen) md += `| ${P.def.nr} | **${P.def.name}** | ${P.def.farbe} | ${r10(m.laenge)} | ${Math.round(m.hoehe)} m | ${r5(m.mittel)} | ${r5(m.steil)} | ${Math.round(Math.min(...P.breite))}–${Math.round(Math.max(...P.breite))} m | ${P.def.charakter} |\n`;
md += '\n\\* gemessen über 20 m im fertigen Gelände\n';
fs.writeFileSync('plan/pistentabelle.md', md);
console.log(md);

// ---------- Seite → Bild
const html = `<body style="margin:0;background:#eef2f7;font-family:'DejaVu Sans',Arial,sans-serif"><svg width="${W}" height="${W + 150}" font-family="inherit">
<image href="relief.png" width="${W}" height="${W}"/>${s}
<g transform="translate(${W - 74} 78)"><circle r="46" fill="#fff" fill-opacity=".88"/><path d="M0 -36L12 8L0 0L-12 8z" fill="#182033"/>${text(0, 36, 'N', { g: 26 })}</g>
<g transform="translate(0 ${W})"><rect width="${W}" height="150" fill="#fff"/>
${text(34, 52, 'Pistenplan Hochkar', { g: 38, a: 'start', f: 800 })}${text(34, 88, 'Entwurf · Kartenausschnitt 3 × 3 km · Höhenlinien alle 20 m', { g: 19, a: 'start', f: 500, c: '#56607a' })}
<line x1="34" y1="122" x2="284" y2="122" stroke="#182033" stroke-width="5"/>${text(296, 129, '500 m', { g: 19, a: 'start' })}
${[['blau', 'leicht'], ['rot', 'mittel'], ['schwarz', 'schwer']].map(([f, t], i) => `<rect x="700" y="${24 + i * 38}" width="56" height="22" rx="6" fill="${FARBE[f]}" fill-opacity=".6" stroke="${FARBE[f]}" stroke-width="3"/>${text(770, 43 + i * 38, `${f} – ${t}`, { g: 20, a: 'start', f: 500 })}`).join('')}
<line x1="960" y1="35" x2="1016" y2="35" stroke="#6b21a8" stroke-width="4"/><circle cx="988" cy="35" r="5" fill="#6b21a8"/>${text(1030, 43, 'Lift mit Stationen', { g: 20, a: 'start', f: 500 })}
<path d="M974 83v-11l14-12l14 12v11z" fill="#a8551c"/>${text(1030, 81, 'Hütte', { g: 20, a: 'start', f: 500 })}
<rect x="960" y="100" width="56" height="22" fill="#5b7d68"/>${text(1030, 119, 'Wald', { g: 20, a: 'start', f: 500 })}</g></svg>`;
fs.writeFileSync('.tmp/plan.html', html);
const { chromium } = createRequire('/opt/')('playwright');
const b = await chromium.launch(), p = await b.newPage({ viewport: { width: W, height: W + 150 } });
await p.goto('file://' + process.cwd() + '/.tmp/plan.html'); await p.screenshot({ path: 'plan/pistenplan.png' }); await b.close();
