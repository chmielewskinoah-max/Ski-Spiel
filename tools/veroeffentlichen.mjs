// Vor jeder Veröffentlichung: Version setzen und Dateiliste in sw.js schreiben.
// Aufruf: node tools/veroeffentlichen.mjs 0.2.0   (danach committen und pushen)
import fs from 'node:fs'; import path from 'node:path'; import crypto from 'node:crypto';
const ordner = process.argv[3] || '.', version = process.argv[2];
if (!/^\d+\.\d+\.\d+$/.test(version || '')) { console.error('Bitte Version angeben, z. B. 0.2.0'); process.exit(1); }
const p = (d) => path.join(ordner, d);
fs.writeFileSync(p('js/version.js'), fs.readFileSync(p('js/version.js'), 'utf8').replace(/VERSION = '.*?'/, `VERSION = '${version}'`));
const liste = {}, gehe = (d) => { for (const f of fs.readdirSync(p(d), { withFileTypes: true })) { const n = d + '/' + f.name; if (f.isDirectory()) gehe(n); else if (!/\.txt$/.test(n)) dazu(n); } };
const dazu = (n) => { liste[n] = crypto.createHash('sha256').update(fs.readFileSync(p(n))).digest('hex').slice(0, 16); };
dazu('index.html'); dazu('manifest.json'); for (const d of ['css', 'js', 'lib', 'icons', 'data']) gehe(d);
const s = fs.readFileSync(p('sw.js'), 'utf8');
fs.writeFileSync(p('sw.js'), s.replace(/const VERSION = [\s\S]*?\/\/ ENDE-LISTE/, () => `const VERSION = '${version}';\nconst DATEIEN = ${JSON.stringify(liste, null, 1)};\n// ENDE-LISTE`));
console.log(`Version ${version}: ${Object.keys(liste).length} Dateien, ${(Object.keys(liste).reduce((a, n) => a + fs.statSync(p(n)).size, 0) / 1e6).toFixed(1)} MB`);
