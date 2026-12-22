// Kleiner PNG-Schreiber und Schummerung, nur für die Werkzeuge.
import zlib from 'node:zlib';
import fs from 'node:fs';

export function png(datei, w, h, rgb) {
  const crcT = new Int32Array(256).map((_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c; });
  const crc = (b) => { let c = -1; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ -1) >>> 0; };
  const chunk = (t, d) => { const b = Buffer.alloc(12 + d.length); b.writeUInt32BE(d.length); b.write(t, 4); d.copy(b, 8); b.writeUInt32BE(crc(b.subarray(4, 8 + d.length)), 8 + d.length); return b; };
  const raw = Buffer.alloc((w * 3 + 1) * h);
  for (let y = 0; y < h; y++) Buffer.from(rgb.buffer, rgb.byteOffset + y * w * 3, w * 3).copy(raw, y * (w * 3 + 1) + 1);
  const ih = Buffer.alloc(13); ih.writeUInt32BE(w); ih.writeUInt32BE(h, 4); ih[8] = 8; ih[9] = 2;
  fs.writeFileSync(datei, Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ih), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))]));
}

/** Schummerung mit Höhenlinien aus einer Höhenfunktion */
export function schummerung(datei, hoehe, { x0, z0, x1, z1 }, m, linien = 20) {
  const w = Math.round((x1 - x0) / m), h = Math.round((z1 - z0) / m);
  const H = new Float32Array((w + 1) * (h + 1));
  for (let j = 0; j <= h; j++) for (let i = 0; i <= w; i++) H[j * (w + 1) + i] = hoehe(x0 + i * m, z0 + j * m);
  const o = new Uint8Array(w * h * 3);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const a = H[j * (w + 1) + i], b = H[j * (w + 1) + i + 1], c = H[(j + 1) * (w + 1) + i];
    const dx = (b - a) / m, dz = (c - a) / m;
    const l = 1 / Math.sqrt(1 + dx * dx + dz * dz);
    let s = Math.max(0, (dx * 0.55 + dz * 0.45 + 0.72) * l);
    s = 0.25 + 0.95 * s;
    let k = 1;
    if (linien) {
      const q = Math.floor(a / linien);
      if (Math.floor(b / linien) !== q || Math.floor(c / linien) !== q) k = Math.floor(a / 100) !== Math.floor(b / 100) || Math.floor(a / 100) !== Math.floor(c / 100) ? 0.62 : 0.85;
    }
    const p = (j * w + i) * 3;
    o[p] = Math.min(255, 215 * s * k); o[p + 1] = Math.min(255, 224 * s * k); o[p + 2] = Math.min(255, 238 * (0.12 + 0.88 * s) * k);
  }
  png(datei, w, h, o);
  return { w, h };
}
