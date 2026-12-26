// Vollbild in der App vom Home-Bildschirm (iOS-Fehler WebKit 301108):
// iOS gibt der App anfangs ein Fenster, das um die Statusleiste zu kurz ist – unten bleibt ein Balken.
// Ist die Seite (html) genau so hoch wie der Bildschirm, vergrößert iOS das Fenster kurz darauf selbst.
// Die Regel dazu steht in css/stil.css, hier kommt nur die genaue Höhe her.
const app = () => navigator.standalone === true || document.documentElement.classList.contains('ios-app');

export function vollbild() {
  const messen = () => {
    if (!app()) return;
    document.documentElement.classList.add('ios-app');
    const lang = Math.max(screen.width, screen.height), kurz = Math.min(screen.width, screen.height);
    // nur wenn das Spiel die ganze Breite hat (nicht im geteilten iPad-Bildschirm)
    const h = Math.abs(innerWidth - lang) <= 2 ? kurz : Math.abs(innerWidth - kurz) <= 2 ? lang : 0;
    if (scrollX || scrollY) scrollTo(0, 0);
    document.documentElement.style.setProperty('--app-h', h ? h + 'px' : '100%');
  };
  messen();
  for (const t of ['resize', 'orientationchange', 'pageshow']) addEventListener(t, messen);
  // nach dem Drehen meldet iOS die Maße verzögert
  addEventListener('orientationchange', () => { setTimeout(messen, 350); setTimeout(messen, 1200); });
  setTimeout(messen, 1200); setTimeout(messen, 3000);
}

/** kleine Anzeige im Menü: greift das Vollbild? */
export function bildinfo() {
  if (!app()) return '';
  const quer = innerWidth > innerHeight, h = quer ? Math.min(screen.width, screen.height) : Math.max(screen.width, screen.height), fehlt = h - innerHeight;
  return `Bild ${innerWidth} × ${innerHeight}` + (fehlt > 2 ? ` (unten fehlen ${fehlt})` : '');
}
