// Aussehen der Figuren: Skins (Farben) und Accessoires aus content/aussehen.json.
// Hier steht, was es gibt, was freigeschaltet ist und wie es an eine Figur kommt.
// Die Formen der Accessoires baut accessoires.js, die Datei aussehen.json wählt nur aus und sagt,
// was von Anfang an da ist und welcher Freund was freischaltet.
// Freischalten: Jeder befreite Freund schaltet die Einträge frei, die sein Kennwort tragen
// ("freund": "alle" = erst wenn alle Freunde aus figuren.json einmal befreit wurden).
// Das merkt sich dieses Gerät (der Fernseher) in localStorage.
import { faerbeFigur, setzeAccessoire } from './figuren.js';
import { baueAccessoire, ACCESSOIRES } from './accessoires.js';

const SPEICHER = 'entehase-frei';
const ARTEN = ['ente', 'hase'];
const SITZE = ['kopf', 'hals', 'ruecken'];

export function createAussehen(daten, figuren, { allesFrei = false } = {}) {
  const roh = daten && typeof daten === 'object' ? daten : {};
  const freundNamen = {};
  for (const k of Object.keys((figuren && figuren.freunde) || {})) freundNamen[k] = figuren.freunde[k].name || k;
  const alleFreunde = Object.keys(freundNamen);

  function pruefeEintrag(e, liste) {
    if (!e || typeof e.kennung !== 'string' || !e.kennung) return false;
    if (liste.some((x) => x.kennung === e.kennung)) { console.warn('aussehen.json: Die Kennung "' + e.kennung + '" gibt es doppelt, der zweite Eintrag wird übersprungen.'); return false; }
    if (!e.start && e.freund !== 'alle' && !freundNamen[e.freund]) console.warn('aussehen.json: "' + e.kennung + '" hat weder "start": true noch einen Freund aus figuren.json (oder "alle"), bleibt also gesperrt.');
    return true;
  }

  // Skins je Figur. Fehlt die Datei oder ein Start-Skin für eine Figur, gibt es einen aus den Farben in figuren.json.
  const skins = { ente: [], hase: [] };
  for (const e of Array.isArray(roh.skins) ? roh.skins : []) {
    if (!ARTEN.includes(e && e.figur)) { console.warn('aussehen.json: Ein Skin braucht "figur": "ente" oder "hase".', e); continue; }
    if (pruefeEintrag(e, skins.ente.concat(skins.hase))) skins[e.figur].push(e);
  }
  for (const art of ARTEN) {
    if (skins[art].some((s) => s.start)) continue;
    const f = (figuren && figuren[art]) || {};
    skins[art].unshift({ kennung: 'standard-' + art, name: 'Standard', figur: art, farbe: f.farbe, akzentfarbe: f.akzentfarbe, start: true });
  }

  // Accessoires: nur die, die in accessoires.js gebaut sind
  const accessoires = [];
  for (const e of Array.isArray(roh.accessoires) ? roh.accessoires : []) {
    if (!pruefeEintrag(e, accessoires)) continue;
    const gebaut = ACCESSOIRES[e.kennung];
    if (!gebaut) { console.warn('aussehen.json: Das Accessoire "' + e.kennung + '" ist in src/game/accessoires.js nicht gebaut. Dort gibt es: ' + Object.keys(ACCESSOIRES).join(', ')); continue; }
    if (e.sitz && !SITZE.includes(e.sitz)) console.warn('aussehen.json: Den Sitz "' + e.sitz + '" von "' + e.kennung + '" gibt es nicht. Möglich: ' + SITZE.join(', '));
    accessoires.push(Object.assign({}, e, {
      name: e.name || gebaut.name || e.kennung,
      sitz: SITZE.includes(e.sitz) ? e.sitz : gebaut.sitz,
    }));
  }

  // Welche Freunde wurden auf diesem Gerät schon einmal befreit?
  const befreit = new Set();
  try {
    const alt = JSON.parse(localStorage.getItem(SPEICHER) || '[]');
    if (Array.isArray(alt)) for (const k of alt) if (typeof k === 'string') befreit.add(k);
  } catch (e) { /* privat oder kaputt: von vorne */ }

  const passt = (e, art) => !e.figur || e.figur === 'beide' || e.figur === art;
  const alleBefreit = () => alleFreunde.length > 0 && alleFreunde.every((k) => befreit.has(k));
  const istFrei = (e) => allesFrei || !!e.start || (e.freund === 'alle' ? alleBefreit() : befreit.has(e.freund));
  const skinVon = (art, kennung) => skins[art].find((s) => s.kennung === kennung) || null;
  const accVon = (art, kennung) => accessoires.find((a) => a.kennung === kennung && passt(a, art)) || null;

  const aussehen = {
    skinsFuer: (art) => skins[art],
    accessoiresFuer: (art) => accessoires.filter((a) => passt(a, art)),
    istFrei,
    skinVon,
    accVon,

    // So bekommt man einen gesperrten Eintrag
    hinweis(e) {
      if (e.freund === 'alle') return 'Befreie alle Freunde, dann gehört "' + e.name + '" dir.';
      const name = freundNamen[e.freund];
      return name ? 'Befreie ' + name + ', dann gehört "' + e.name + '" dir.' : 'Noch gesperrt.';
    },

    // Aussehen, mit dem eine Figur beginnt: erster Start-Skin, kein Accessoire
    standard(art) {
      return { skin: skins[art].find(istFrei).kennung, acc: '' };
    },

    // Macht aus einem Wunsch (vom Handy, aus dem Speicher) ein gültiges Aussehen für diese Figur.
    // Was es nicht gibt oder noch gesperrt ist, bleibt beim bisherigen Wert.
    pruefe(art, wunsch, bisher) {
      const alt = bisher || aussehen.standard(art);
      const w = wunsch || {};
      const skin = skinVon(art, w.skin);
      const acc = w.acc === '' ? '' : accVon(art, w.acc);
      return {
        skin: skin && istFrei(skin) ? skin.kennung : alt.skin,
        acc: acc === '' ? '' : acc && istFrei(acc) ? acc.kennung : alt.acc,
      };
    },

    // Ein Freund ist frei: Liefert die Einträge, die er gerade neu freigeschaltet hat.
    schalteFrei(freund) {
      if (!freund || befreit.has(freund)) return [];
      const vorher = skins.ente.concat(skins.hase, accessoires).filter((e) => !istFrei(e));
      befreit.add(freund);
      try { localStorage.setItem(SPEICHER, JSON.stringify(Array.from(befreit))); } catch (e) { /* egal */ }
      return vorher.filter(istFrei);
    },

    // Für die Handys: Kennwörter der schon befreiten Freunde, oder ['*'] für alles
    frei: () => (allesFrei ? ['*'] : Array.from(befreit)),

    // Zieht einer Figur (Spieler aus spieler.js) Skin und Accessoire an. Tut nichts, wenn sie es schon trägt.
    wendeAn(spieler, look) {
      const art = spieler.art;
      const skin = skinVon(art, look && look.skin) || skinVon(art, aussehen.standard(art).skin);
      const acc = look && look.acc ? accVon(art, look.acc) : null;
      const m = spieler.modell;
      if (m.skinAn !== skin) {
        m.skinAn = skin;
        faerbeFigur(m, skin);
        if (skin.farbe) spieler.farbe = skin.farbe;
      }
      if (m.accAn !== acc) {
        m.accAn = acc;
        setzeAccessoire(m, acc ? baueAccessoire(acc.kennung) : null, acc ? acc.sitz : null);
      }
    },

    // Namen für die Anzeige, zum Beispiel "Sonnengelb · Strohhut"
    beschreibe(art, look) {
      const skin = skinVon(art, look && look.skin);
      const acc = look && look.acc ? accVon(art, look.acc) : null;
      return (skin ? skin.name : '') + (acc ? ' · ' + acc.name : '');
    },
  };
  return aussehen;
}
