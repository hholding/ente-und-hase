// Sprechtext, der wartet: Er erscheint Wort für Wort. Der erste Druck zeigt den ganzen Satz, der zweite blättert weiter.
// Es zählt nur ein neuer Druck auf Springen oder Aktion (oder ein Klick), gedrückt halten überspringt nichts.
// Szenen (szenen.js) und einzelne wichtige Hinweise (app.dialog in main.js) benutzen dasselbe.
const TEMPO = 34; // Buchstaben pro Sekunde

export function createDialog(app) {
  let satz = '', stellen = [], t = 0, n = 0, war = true, offen = false;
  const D = {
    get offen() { return offen; }, get ganz() { return n >= stellen.length; },
    zeige(wer, text) { // wer: Kennwort einer Figur oder '' für den Erzähler
      satz = text || ''; offen = !!satz; t = 0; war = true; stellen = []; for (let i = 1; i <= satz.length; i++) if (i === satz.length || satz[i] === ' ') stellen.push(i); n = Math.min(1, stellen.length);
      app.anzeige.untertitel(wer ? app.name(wer) : '', satz, wer ? app.farbe(wer) : null, stellen[n - 1] || 0, D.ganz); if (satz) app.gesagt(wer, satz);
    },
    zu() { offen = false; satz = ''; app.anzeige.untertitel('', ''); },
    // Ein Logikschritt. true: weiter zum nächsten Satz
    step(dt) {
      const e = app.input.all, druck = (e.jumpDruck || e.actionDruck || ((e.jump || e.action) && !war)); war = e.jump || e.action; if (!offen) return true; t += dt; if (app.schnell) return true;
      if (druck && t > 0.12) { if (D.ganz) { app.klang.spiele('menue'); return true; } n = stellen.length; app.anzeige.untertitelBis(satz.length, true); return false; }
      const v = n; while (n < stellen.length && stellen[n] <= t * TEMPO) n++; if (n !== v) app.anzeige.untertitelBis(stellen[n - 1], D.ganz); return false;
    },
  };
  return D;
}
