// Offline-Betrieb und automatische Updates.
// Neue Version gefunden → im Hintergrund vollständig laden → im Menü sofort, sonst beim nächsten Menü-Aufruf neu starten.
export function pwa({ darfNeuLaden, status }) {
  if (!('serviceWorker' in navigator)) return { menueOffen() {} };
  let neu = false, laedt = false;
  const hatte = !!navigator.serviceWorker.controller;
  const los = () => { if (neu && !laedt && darfNeuLaden()) { laedt = true; location.reload(); } };
  let erster = !hatte;
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (erster) { erster = false; return; } neu = true; los(); });
  navigator.serviceWorker.register('sw.js', { updateViaCache: 'none' }).then((reg) => {
    navigator.serviceWorker.ready.then(() => status('offline spielbar'));
    const pruefe = () => reg.update().catch(() => {});
    pruefe();
    document.addEventListener('visibilitychange', () => { if (!document.hidden) pruefe(); });
    addEventListener('online', pruefe); setInterval(pruefe, 10 * 60e3);
  }).catch(() => status(''));
  return { menueOffen: los };
}
