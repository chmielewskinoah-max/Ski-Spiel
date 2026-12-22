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
