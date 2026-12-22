// Läuft im Hintergrund: berechnet Geländestücke, damit das Bild nicht ruckelt.
import { Gelaende } from '../welt/gelaende.js';
import { baueStueck } from './netz-bau.js';

let g = null;
onmessage = (e) => {
  const d = e.data;
  if (d.paket) { g = Gelaende.ausPaket(d.paket); return; }
  const r = baueStueck(g, d.x, d.z, d.s);
  postMessage({ k: d.k, ...r }, [r.h.buffer, r.n.buffer]);
};
