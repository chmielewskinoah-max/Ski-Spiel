// Menü und Anzeigen. Kennt nur Knöpfe und Texte, nicht die Spiellogik.
import { VERSION } from '../version.js';
import { STARTS, FLUEGE } from '../data/orte.js';
export const $ = (id) => document.getElementById(id);

export function menue(aktion) {
  $('version').textContent = 'Version ' + VERSION;
  const knoepfe = (ziel, liste, f) => { for (const o of liste) { const b = document.createElement('button'); b.textContent = o.name; b.onclick = () => f(o); $(ziel).append(b); } };
  knoepfe('starts', STARTS, aktion.ski); knoepfe('fluege', FLUEGE, aktion.flug);
  $('weiter').onclick = aktion.weiter; $('pause').onclick = aktion.pause;
  $('steil').onclick = () => { const an = $('steil').getAttribute('aria-pressed') !== 'true'; $('steil').setAttribute('aria-pressed', an); $('legende').hidden = !an; aktion.steil(an); };
  $('fpsknopf').onclick = () => { const an = $('fpsknopf').getAttribute('aria-pressed') !== 'true'; $('fpsknopf').setAttribute('aria-pressed', an); $('fps').hidden = !an; };
  addEventListener('keydown', (e) => { if (e.code === 'Escape' && !$('hud').hidden) aktion.pause(); });
  return {
    laden(t) { $('fort').style.width = t * 100 + '%'; },
    bereit() { $('laden').hidden = true; $('auswahl').hidden = false; },
    fehler(t) { $('ladetext').textContent = t; },
    offen(an, spielt) { $('menue').hidden = !an; $('hud').hidden = an; $('weiter').hidden = !spielt; $('fps').hidden = $('fpsknopf').getAttribute('aria-pressed') !== 'true'; },
    modus(m) { $('tasten-ski').hidden = m !== 'ski'; $('tasten-flug').hidden = m !== 'flug'; $('werte').querySelector('.gross').hidden = m !== 'ski'; $('weiter').textContent = m === 'ski' ? 'Weiterfahren' : 'Weiterfliegen'; },
    werte(w) { for (const k in w) { const t = String(w[k]); if ($(k).textContent !== t) $(k).textContent = t; } },
    meldung(t) { $('meldung').textContent = t; $('meldung').hidden = false; clearTimeout(this.t); this.t = setTimeout(() => { $('meldung').hidden = true; }, 3200); },
  };
}
