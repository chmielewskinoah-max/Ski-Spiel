# Notizen: Entscheidungen

## Grundsätze (mit Noah abgestimmt)
- Arbeitsname „Ski-Spiel“; Namen von Berg, Ort und Pisten stehen in `js/data/` und sind frei änderbar.
- Veröffentlichung über GitHub Pages, vorerst direkt vom Arbeits-Branch.
- Touch: links Joystick zum Lenken, rechts große Bremstaste, daneben wischen = umschauen.
- Das enge Tal (Klamm) ist die einsame Rückseite: eine Hütte, ein Lift zurück nach oben.
- Kein Zaun am Rand: das Gelände steigt an, notfalls setzt das Spiel auf die nächste Piste zurück.

## Berg
- Der Berg entsteht aus Graten und Tälern in `js/data/berg.js`. `npm run berg` spannt daraus eine Fläche und
  rechnet Erosion nach. Das Ergebnis liegt fertig als Kacheln (512 m) in `data/gelaende/`; das Spiel rechnet nichts davon selbst.
- Anbauen heißt: neue Kacheldateien dazulegen.

## Pisten
- `js/data/pisten.js` enthält nur Werte. `js/welt/pisten.js` legt sie ins Gelände und ändert es so wenig wie möglich.
- Reihenfolge in der Datei = Vorrang an Kreuzungen. Blau steht oben, damit Kreuzungen auf blauen Pisten flach bleiben.
- `node tools/piste-verfeinern.mjs <id>` schiebt eine Piste seitlich, bis sie sich natürlich in den Hang legt.
- `node tools/messen.mjs` misst Gefälle im fertigen Gelände, `node tools/plan-zeichnen.mjs` zeichnet den Plan neu.

## Wünsche für später (von Noah)
- Gemütliche Waldabschnitte: schmale Piste zwischen hohen, dichten Bäumen. Vorgesehen vor allem auf Klammwald (4) und im unteren Gratweg (2).
- Ein sehr hoher Berg, zu dem eine einzelne große Pendelbahn führt: frei gespannt über ein Tal, ohne Stützen dazwischen.
  Vorschlag (noch nicht entschieden): vom Hochkar nach Norden über die Klamm.
  Entschieden: Der **Firnstock** steht als Kulisse im Norden und wird später befahrbar.

## 3D-Berg (Schritt 3)
- Rund um die Kamera 1-m-Felder, nach außen immer gröber. Übergänge werden fließend überblendet. `Gelaende.boden()` rechnet mit denselben Dreiecken wie das Bild.
- Bergschatten werden beim Start einmal berechnet (`js/motor/licht.js`). Sonnenstand dort änderbar.
- `js/data/ausbau.js` schaltet die Pisten im Gelände ein (`pisten: true` in Schritt 4).
- Auflösung und Feinheit passen sich an, wenn es unter 52 Bilder/s fällt.
- Updates: Der Service Worker lädt erst das ganze neue Paket mit Prüfsummen und schaltet dann um. Im Menü lädt die Seite sofort neu, beim Fahren erst beim nächsten Menü.
- Das Gelände wurde nach dem Pistenplan schroffer. In Schritt 4 müssen alle Pisten neu verfeinert und gemessen werden.

## Version 0.2.0 (Rückmeldung vom iPhone: 60 Bilder/s, Grundform gefällt)
- **Balken unten**: iOS-Fehler WebKit 301108. Die Seite (html) muss im normalen Fluss liegen und genau bildschirmhoch sein, dann vergrößert iOS das Fenster selbst (`js/viewport.js`). Im Menü steht in der App „Bild B × H“, bei einer Lücke „(unten fehlen …)“. Am echten Gerät noch zu bestätigen.
- **Berge ruhiger**: weniger und größere Formen, kaum kleine Rinnen, mehr zusammenhängende Schnee- und Felsflächen. Nicht wieder kleinteiliger machen.
- **Skispuren** (`js/spiel/spuren.js`): Bandbreite = wie quer der Ski zur Fahrt steht. Rund 1,5 km bleiben liegen.
- **Rutschen**: Kanten greifen nur begrenzt, je steiler desto weniger (`griff` in `js/spiel/skifahrer.js`).
- **Haltung**: Körper lotrecht statt senkrecht zum Hang, Ski kanten in den Berg, Knie beugen sich passend. Im Stand und beim Anhalten stellen sich die Ski quer; los geht es erst mit einer Eingabe.
