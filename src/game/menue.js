import { passeEin } from './anzeige.js';
// Menüs über dem Spiel: Spielstände, Pause, Eier-Übersicht. Bedienbar mit Maus, Tastatur, Gamepad und Handy.
// zeige({ titel, zeile, reihe, eintraege: [{ text, klein, tu, wert: () => 0..1, stelle(richtung) }], inhalt: HTML, fuss, zurueck })
export function createMenue({ el, input, klang }) {
  let offen = null, fokus = 0, warX = 0, warY = 0, warJ = true, warA = true, knoepfe = [], seit = 0, wieder = 0;
  function markiere(i, still) {
    if (!knoepfe.length) return; fokus = (i + knoepfe.length) % knoepfe.length;
    knoepfe.forEach((b, j) => b.classList.toggle('fokus', j === fokus)); if (!still) klang.spiele('menue');
  }
  function regler(b, e) { const r = b.querySelector('.regler'), n = Math.round(e.wert() * 10); Array.from(r.children).forEach((x, i) => x.classList.toggle('an', i < n)); }
  function druecke(i) {
    const e = offen && offen.eintraege[i]; if (!e || e.aus) return;
    if (e.stelle) { e.stelle(e.wert() >= 1 ? -1 : 0.1); regler(knoepfe[i], e); klang.spiele('menue'); return; } // Klick auf einen Regler: eins lauter, am Ende wieder aus
    klang.spiele('menueja'); e.tu();
  }
  const M = {
    get offen() { return !!offen; },
    zeige(m) {
      offen = m; fokus = 0; warJ = warA = true; warX = warY = 0; seit = performance.now(); el.hidden = false; el.innerHTML = '';
      const h = document.createElement('h1'); h.textContent = m.titel; el.appendChild(h);
      if (m.zeile) { const p = document.createElement('p'); p.textContent = m.zeile; el.appendChild(p); }
      if (m.inhalt) { const d = document.createElement('div'); d.innerHTML = m.inhalt; el.appendChild(d); }
      const l = document.createElement('div'); l.className = 'liste' + (m.reihe ? ' reihe' : m.spalten ? ' spalten' : ''); el.appendChild(l);
      knoepfe = m.eintraege.map((e, i) => {
        const b = document.createElement('button'); b.tabIndex = -1; const t = document.createElement('span'); t.textContent = e.text; b.appendChild(t);
        if (e.klein) { const s = document.createElement('small'); s.textContent = e.klein; b.appendChild(s); }
        if (e.stelle) { const r = document.createElement('span'); r.className = 'regler'; r.innerHTML = '<i></i>'.repeat(10); b.appendChild(r); regler(b, e); }
        b.addEventListener('click', () => { b.blur(); markiere(i, true); druecke(i); }); b.addEventListener('pointerenter', () => markiere(i, true)); l.appendChild(b); return b;
      });
      if (m.fuss) { const f = document.createElement('div'); f.className = 'fuss'; f.textContent = m.fuss; el.appendChild(f); }
      markiere(m.start || 0, true); passeEin(el);
    },
    zu() { offen = null; el.hidden = true; el.innerHTML = ''; knoepfe = []; },
    zurueck() { if (offen && offen.zurueck) { klang.spiele('menuezu'); offen.zurueck(); } },
    // Einmal pro Bild, solange ein Menü offen ist
    update(jetzt) {
      if (!offen) return; const e = input.all, x = Math.abs(e.moveX) > 0.5 ? Math.sign(e.moveX) : 0, y = Math.abs(e.moveY) > 0.5 ? -Math.sign(e.moveY) : 0;
      const akt = offen.eintraege[fokus], halten = (x || y) && jetzt > wieder;
      if (x && (x !== warX || halten)) { wieder = jetzt + (x !== warX ? 380 : 130); if (offen.reihe || (offen.spalten && !(akt && akt.stelle))) markiere(fokus + x); else if (akt && akt.stelle) { akt.stelle(x * 0.1); regler(knoepfe[fokus], akt); klang.spiele('menue'); } }
      if (y && (y !== warY || halten)) { wieder = jetzt + (y !== warY ? 380 : 150); if (offen.spalten) { const n = knoepfe.length - 1; markiere(y > 0 ? (fokus === n ? 0 : Math.min(n, fokus + 2)) : fokus === 0 ? n : fokus === n ? n - 1 : Math.max(0, fokus - 2)); } else if (!offen.reihe) markiere(fokus + y); }
      warX = x; warY = y; if (jetzt - seit < 200) { warJ = e.jump; warA = e.action; return; }
      if (e.jumpDruck || (e.jump && !warJ)) { warJ = true; druecke(fokus); return; }
      if (e.actionDruck || (e.action && !warA) || e.pauseDruck) { warA = true; M.zurueck(); return; }
      warJ = e.jump; warA = e.action;
    },
  };
  return M;
}
