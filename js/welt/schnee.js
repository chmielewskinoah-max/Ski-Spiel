// Schneezustand pro Ort. Vorerst fest – später: präpariert, zerfahren, tief, eisig …
// Fahrgefühl und Aussehen fragen nur hier nach, dann muss später sonst nichts geändert werden.
const FEST = Object.freeze({ art: 'praepariert', tiefe: 0, glaette: 1 });

/** @returns {{art: string, tiefe: number, glaette: number}} tiefe in m, glaette 0..1 */
export function schneeAn(x, z) { void x; void z; return FEST; }
