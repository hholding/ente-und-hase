// Die Menüs des Spiels: Spielstand wählen, Pause, Lautstärke, Eier-Übersicht (Darstellung: menue.js)
import { PLAETZE, EIER_GESAMT, EIER_HOF, EIER_JE_WELT, zeitText } from '../engine/speicher.js';

const FUSS = 'Stick oder Pfeile: auswählen · Springen: ja · Aktion: zurück';
const ORTE = [['hof', 'Mühlenhof'], ['w1', 'Sonnenblumenfeld'], ['w2', 'Riesen-Gemüsegarten'], ['w3', 'Korallenriff'], ['w4', 'Mango-Dschungel'], ['w5', 'Piratenbucht'], ['w6', 'Flüsterwald'], ['w7', 'Gipfel-Alm'], ['w8', 'Fuchsopolis']];

export function createMenues({ menue, speicher, klang, holeLevel }) {
  const M = {
    // Drei Spielstände. dann(platz, neu). zeile: ein Satz unter der Überschrift
    staende(dann, zurueck, zeile) {
      const u = speicher.uebersicht();
      menue.zeige({
        titel: 'Spielstand wählen', zeile, reihe: true, zurueck, fuss: FUSS,
        eintraege: u.map((s, i) => (s ? { text: 'Spiel ' + (i + 1) + (s.fertig ? ' ★' : ''), klein: s.eier + ' von ' + EIER_GESAMT + ' Eiern · ' + zeitText(s.zeit), tu: () => M.stand(i, s, dann, zurueck, zeile) } : { text: 'Spiel ' + (i + 1), klein: 'Neu anfangen', tu: () => dann(i, true) })),
      });
    },
    stand(i, s, dann, zurueck, zeile) {
      const wieder = () => M.staende(dann, zurueck, zeile);
      menue.zeige({ titel: 'Spiel ' + (i + 1), zeile: s.eier + ' goldene Eier, ' + s.bosse + ' von 8 Bossen besiegt, ' + zeitText(s.zeit) + ' gespielt', zurueck: wieder, fuss: FUSS, eintraege: [
        { text: 'Weiterspielen', tu: () => dann(i, false) },
        { text: 'Löschen und neu anfangen', tu: () => menue.zeige({ titel: 'Wirklich löschen?', zeile: 'Alle ' + s.eier + ' Eier von Spiel ' + (i + 1) + ' sind dann weg.', zurueck: wieder, fuss: FUSS, eintraege: [{ text: 'Nein, behalten', tu: wieder }, { text: 'Ja, löschen', tu: () => { speicher.loesche(i); wieder(); } }] }) },
        { text: 'Zurück', tu: wieder },
      ] });
      void PLAETZE;
    },
    regler() {
      const e = speicher.einstellungen, stelle = (k) => (d) => { e[k] = Math.max(0, Math.min(1, Math.round((d < -0.5 ? 0 : e[k] + d) * 10) / 10)); klang.laut(e.musik, e.sound); speicher.sichereEinstellungen(); };
      return [{ text: 'Musik', wert: () => e.musik, stelle: stelle('musik'), tu() {} }, { text: 'Geräusche', wert: () => e.sound, stelle: stelle('sound'), tu() {} }];
    },
    pause(d, start = 0) {
      const { hub, weiter, eier, zumHof, ende, figuren } = d, e = speicher.einstellungen;
      menue.zeige({ titel: 'Pause', zeile: speicher.gesamt() + ' von ' + EIER_GESAMT + ' goldenen Eiern · ' + zeitText(speicher.stand.zeit) + ' gespielt', zurueck: weiter, fuss: FUSS, start, eintraege: [
        { text: 'Weiter', tu: weiter }, { text: 'Goldene Eier ansehen', tu: eier }, ...M.regler(),
        { text: e.kamera === 'dreht' ? 'Kamera: dreht mit' : 'Kamera: ruhig', tu: () => { e.kamera = e.kamera === 'dreht' ? 'ruhig' : 'dreht'; speicher.sichereEinstellungen(); M.pause(d, 4); } },
        ...(hub ? [{ text: 'Figuren wechseln', tu: figuren }] : [{ text: 'Zurück zum Mühlenhof', tu: zumHof }]), { text: 'Speichern und beenden', tu: ende },
      ] });
    },
    // Alle Orte mit ihren Eiern. Ein Druck zeigt die Namen der Eier dieser Welt.
    eier(zurueck) {
      const da = ORTE.filter(([w], i) => i < 2 || speicher.eierIn(w) > 0 || speicher.hat('gesehen', 'szene:' + w));
      menue.zeige({ titel: 'Goldene Eier', zurueck, spalten: true, fuss: FUSS, eintraege: [...da.map(([w, n]) => ({ text: n, klein: speicher.eierIn(w) + ' / ' + (w === 'hof' ? EIER_HOF : EIER_JE_WELT) + (speicher.hat('bosse', w) ? ' · Boss besiegt' : ''), tu: () => M.welt(w, n, () => M.eier(zurueck)) })), { text: 'Zurück', tu: zurueck }] });
    },
    async welt(w, n, zurueck) {
      const namen = new Map(); try { for (const d of [w, w === 'hof' ? 'haus' : 'b' + w[1]]) for (const e of (await holeLevel(d)).eier || []) namen.set(e.nr, e.name); } catch (e) { /* Level fehlt noch */ }
      const max = w === 'hof' ? EIER_HOF : EIER_JE_WELT, z = Array.from({ length: max }, (_, i) => { const da = speicher.hatEi(w, i + 1); return '<div><i class="goldei' + (da ? '' : ' leer') + '"></i>' + (namen.get(i + 1) || '???') + '</div>'; }).join('');
      menue.zeige({ titel: n, inhalt: '<div class="namen"' + (max > 12 ? ' style="font-size:calc(var(--u)*2.3)"' : '') + '>' + z + '</div>', zurueck, fuss: '', eintraege: [{ text: 'Zurück', tu: zurueck }] });
    },
  };
  return M;
}
