// Lifte als Daten: Talstation (tal) → Bergstation (berg). Neuer Lift = neuer Eintrag; Schneise und Bauplatz entstehen von selbst.
// art: gondel | sessel – bestimmt später das Modell. schneise = Breite ohne Bäume (m)
export const LIFTE = [
  { id: 'hochkarbahn', name: 'Hochkarbahn', art: 'gondel', tal: [-215, 1120], berg: [62, -392], schneise: 26, pisten: ['kaiser', 'gratweg', 'nordwand'] },
  { id: 'sonnbahn', name: 'Sonnbahn', art: 'sessel', tal: [300, 1068], berg: [1078, 88], schneise: 22, pisten: ['sonnenhang', 'sonnruecken'] },
  { id: 'rossbahn', name: 'Rossbahn', art: 'sessel', tal: [-600, 396], berg: [-1058, -520], schneise: 20, pisten: ['adler', 'ross'] },
  { id: 'klammbahn', name: 'Klammbahn', art: 'sessel', tal: [786, -884], berg: [380, -312], schneise: 20, pisten: ['kaiser', 'klammwald'] },
];
