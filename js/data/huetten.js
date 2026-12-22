// Hütten und Talort. dreh = Blickrichtung in Grad (0 = nach Süden, 90 = nach Osten). Größe [Breite, Tiefe, Höhe] in m.
export const HUETTEN = [
  { id: 'gipfelstube', name: 'Gipfelstube', x: 190, z: -384, dreh: 10, mass: [16, 11, 7] },
  { id: 'murmelalm', name: 'Murmelalm', x: -650, z: 84, dreh: 60, mass: [18, 12, 7] },
  { id: 'sonnalm', name: 'Sonnalm', x: 422, z: 164, dreh: 20, mass: [20, 13, 8] },
  { id: 'rosshuette', name: 'Rosshütte', x: -914, z: 228, dreh: 40, mass: [14, 10, 6] },
  { id: 'klammhuette', name: 'Klammhütte', x: 682, z: -936, dreh: 200, mass: [15, 10, 7] },
  { id: 'waldschenke', name: 'Waldschenke', x: 140, z: 846, dreh: 0, mass: [17, 11, 7] },
];

export const TALORT = {
  name: 'Sonntal', x: 20, z: 1175,
  // Häuser: [x, z, Drehung, Breite, Tiefe, Höhe]
  haeuser: [
    [-150, 1160, 10, 22, 14, 11], [-105, 1185, -8, 16, 12, 9], [-60, 1150, 0, 18, 13, 10], [-20, 1195, 12, 15, 11, 9], [30, 1155, -5, 24, 15, 13], [75, 1190, 5, 16, 12, 9],
    [120, 1155, 15, 17, 12, 10], [165, 1195, -10, 15, 11, 8], [215, 1160, 0, 20, 13, 11], [-90, 1235, 0, 14, 11, 8], [0, 1240, 20, 15, 11, 8], [95, 1238, -12, 14, 10, 8], [190, 1245, 6, 16, 11, 9]],
  kirche: { x: 60, z: 1222, dreh: 0 },
};
