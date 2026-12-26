# Ski-Spiel

Offenes Skigebiet zum freien Erkunden, als Web-App für iPhone, iPad und PC.
**Stand:** Teil 1, Schritt 3 – der Berg in 3D zum Ausprobieren. Pisten, Lifte, Hütten und Wald folgen.

## Bedienung
| | iPhone / iPad | PC |
|---|---|---|
| Lenken | linker Daumen auflegen und schieben | A / D oder Pfeile |
| Losfahren, Anschieben im Flachen | Daumen nach oben schieben | W |
| Bremsen | Taste rechts halten | S oder Leertaste |
| Umschauen | rechts wischen | Maus ziehen |
| Fliegen | Daumen + ▲ ▼ | W A S D, E / Q, Umschalt = schneller |
| Menü | Pausetaste oben rechts | Esc |

## Am PC starten
`npm start`, dann `http://localhost:8000` öffnen (Node.js nötig).

## Aufbau
| Ordner | Inhalt |
|---|---|
| `js/data/` | alle Werte: Berg, Pisten, Lifte, Hütten, Wald, Startpunkte |
| `js/welt/` | Rechenregeln: Höhe, Pisten im Gelände, Wald, Schneezustand |
| `js/motor/` | Bild: Geländenetz, Licht, Himmel, Schnee, Kamera, Steuerung |
| `js/spiel/` | Skifahrer und Figur |
| `js/ui/` | Menü und Anzeigen |
| `data/gelaende/` | fertig berechnete Geländekacheln |
| `tools/` | Hilfsprogramme, gehören nicht zum Spiel |

## Neue Version veröffentlichen
1. `npm run veroeffentlichen 0.2.0` (setzt Version und Dateiliste)
2. committen und pushen – alle Geräte laden die neue Version von selbst

## Prüfen
`node tools/test-gleiten.mjs`, `node tools/test-app.mjs bedienung`, `node tools/test-app.mjs pwa`, `node tools/messen.mjs`

## Geplant
1. Teil 1 fertig: Pisten, Lifte, Hütten, Wald, Übersichtskarte
2. Später: richtiges Skifahren, Pistenoberflächen, Tiefschnee, dichte Wälder, detaillierte Lifte und Hütten, Pistenraupen, Schneemobile, Wetter und Tageszeit, Funpark, Dorf, andere Skifahrer, Firnstock mit Pendelbahn

Three.js liegt in `lib/` (MIT-Lizenz).
