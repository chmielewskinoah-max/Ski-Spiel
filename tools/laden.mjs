import fs from 'node:fs/promises';
/** Datei als ArrayBuffer (für die Werkzeuge in Node) */
export const lade = async (p) => { const b = await fs.readFile(new URL('../' + p, import.meta.url)); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength); };
