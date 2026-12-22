// Wald als Daten. Bäume entstehen automatisch: unterhalb der Baumgrenze, nicht auf Pisten, Schneisen und zu steilem Fels.
export const WALD = {
  baumgrenze: 1800,        // Höhe, ab der es keine Bäume mehr gibt (m)
  uebergang: 90,           // so weit darunter wird der Wald schon lichter
  schwankung: 55,          // die Grenze verläuft unregelmäßig
  talrand: 1440,           // darunter (breites Tal) nur Wiesen und einzelne Bäume
  maxSteil: 0.95,          // steiler wächst nichts
  dichte: 0.62,            // 0 = kahl, 1 = alles Wald
};
/** offene Flächen im Wald: [x, z, Radius] */
export const LICHTUNGEN = [[-690, 110, 130], [390, 130, 170], [-560, 370, 85], [560, 420, 90], [20, 1150, 330], [730, -910, 80], [180, 860, 60], [-820, 480, 70], [790, 620, 60]];
