// Abspann: Namen laufen nach oben, dahinter kreist die Kamera über dem sonnigen Mühlenhof. Text: content/abspann.json
import { EIER_GESAMT, zeitText } from '../engine/speicher.js';

export function createAbspann({ el, daten, speicher }) {
  let rolle = null, y = 0, hoch = 0, fertig = null, zuletzt = 0, warJ = true, offen = false, eile = 1;
  return {
    get offen() { return offen; },
    zeige(dann) {
      fertig = dann; offen = true; y = 0; warJ = true; zuletzt = performance.now(); el.hidden = false; el.innerHTML = '<div class="band"></div>'; rolle = document.createElement('div'); rolle.className = 'rolle'; el.appendChild(rolle);
      const werte = { eier: speicher.gesamt(), gesamt: EIER_GESAMT, zeit: zeitText(speicher.stand.zeit), fehlen: EIER_GESAMT - speicher.gesamt() };
      for (const z of daten.zeilen) { if (z.wenn === 'alle' && werte.fehlen > 0) continue; if (z.wenn === 'nichtalle' && werte.fehlen <= 0) continue; const n = document.createElement(z.titel ? 'h1' : z.rolle ? 'h2' : 'p'); n.textContent = (z.titel || z.rolle || z.text || '').replace(/\{(\w+)\}/g, (m, k) => werte[k]); rolle.appendChild(n); }
      hoch = rolle.offsetHeight + el.offsetHeight * 1.05;
    },
    zu() { offen = false; el.hidden = true; el.innerHTML = ''; },
    // Springen halten: schneller. Pause: Ende.
    update(e) {
      if (!offen) return; const jetzt = performance.now(), dt = Math.min(0.1, (jetzt - zuletzt) / 1000); zuletzt = jetzt; eile += ((e.jump ? 6 : 1) - eile) * Math.min(1, dt * 6);
      y += dt * el.offsetHeight * 0.075 * eile; rolle.style.transform = 'translate(-50%,' + -Math.round(y) + 'px)'; if (y > hoch || e.pauseDruck) { offen = false; fertig(); } warJ = e.jump; void warJ;
    },
    ende() { if (offen) { offen = false; fertig(); } },
  };
}
