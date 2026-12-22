// Spielstände in localStorage: drei Plätze, dazu Einstellungen für dieses Gerät.
// Ein Spielstand: { eier: { hof: [1, 5], w1: [...] }, bosse: ['w1'], freunde: ['freund1'], gesehen: ['intro'], zeit, wann, letzte }
const SCHLUESSEL = 'entehase-stand-';
const EINSTELLUNGEN = 'entehase-einstellungen';
export const PLAETZE = 3;
export const EIER_JE_WELT = 12, EIER_HOF = 24, EIER_GESAMT = 120;

export const leererStand = () => ({ v: 1, eier: {}, bosse: [], freunde: [], gesehen: [], zeit: 0, wann: 0 });

function lies(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
function schreib(k, w) { try { localStorage.setItem(k, JSON.stringify(w)); return true; } catch (e) { return false; } }

export function createSpeicher() {
  const s = {
    platz: -1,
    stand: leererStand(),
    einstellungen: Object.assign({ musik: 0.7, sound: 0.9 }, lies(EINSTELLUNGEN) || {}),

    // Übersicht für das Menü: je Platz null oder { eier, bosse, zeit, wann }
    uebersicht() {
      return Array.from({ length: PLAETZE }, (_, i) => {
        const d = lies(SCHLUESSEL + (i + 1));
        return d && d.v ? { eier: zaehle(d), bosse: d.bosse.length, freunde: d.freunde.length, zeit: d.zeit, wann: d.wann, fertig: d.gesehen.includes('abspann') } : null;
      });
    },
    lade(i) {
      s.platz = i;
      s.stand = Object.assign(leererStand(), lies(SCHLUESSEL + (i + 1)) || {});
      return s.stand;
    },
    neu(i) { s.platz = i; s.stand = leererStand(); s.sichere(); return s.stand; },
    loesche(i) { try { localStorage.removeItem(SCHLUESSEL + (i + 1)); } catch (e) { /* egal */ } },
    sichere() {
      if (s.platz < 0) return;
      s.stand.wann = Date.now();
      schreib(SCHLUESSEL + (s.platz + 1), s.stand);
    },
    sichereEinstellungen() { schreib(EINSTELLUNGEN, s.einstellungen); },

    hatEi: (welt, nr) => (s.stand.eier[welt] || []).includes(nr),
    eierIn: (welt) => (s.stand.eier[welt] || []).length,
    gesamt: () => zaehle(s.stand),
    // true, wenn das Ei neu ist
    nimmEi(welt, nr) {
      const l = s.stand.eier[welt] || (s.stand.eier[welt] = []);
      if (l.includes(nr)) return false;
      l.push(nr); s.sichere();
      return true;
    },
    hat: (liste, was) => s.stand[liste].includes(was),
    merke(liste, was) { if (s.stand[liste].includes(was)) return false; s.stand[liste].push(was); s.sichere(); return true; },
  };
  return s;
}
function zaehle(d) { return Object.values(d.eier || {}).reduce((n, l) => n + l.length, 0); }
export function zeitText(sek) {
  const m = Math.floor(sek / 60), h = Math.floor(m / 60);
  return h ? h + ' Std. ' + (m % 60) + ' Min.' : m + ' Min.';
}
