// Einstieg: lädt die Inhalte aus content/, baut Welt und Figuren und startet die Spielschleife.
import * as THREE from 'three';
import { createRenderer, BREITE, HOEHE, TV_BREITE, TV_HOEHE } from './engine/renderer.js';
import { createLoop } from './engine/loop.js';
import { createInput } from './engine/input.js';
import { createFollowCamera, createSplitCamera } from './engine/camera.js';
import { groundHeightAt } from './engine/collision.js';
import { createHost } from './engine/net.js';
import { createAudio } from './engine/audio.js';
import { baueWelt } from './game/welt.js';
import { Spieler } from './game/spieler.js';
import { createFreunde } from './game/freunde.js';
import { createGegner } from './game/gegner.js';
import { createLeben } from './game/leben.js';
import { createTafeln } from './game/tafeln.js';
import { createBoss } from './game/boss.js';
import { createSchwimmen } from './game/schwimmen.js';
import { KAEFIG_HOEHE } from './game/figuren.js';
import { tauscheModell, bewegeModelle } from './game/modelle.js';
import { leseStory } from './game/story.js';
import { createStart } from './game/start.js';
import { createAussehen } from './game/aussehen.js';
import { createLobby } from './game/lobby.js';
import { createAnzeige, createDebug, createSplitAnzeige, setzeSparsam, zeigeMeldung } from './game/anzeige.js';
import { createMesslauf } from './game/messlauf.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
// ?mess=1: Messlauf für das geteilte Bild (game/messlauf.js). Startet zu zweit, ohne Eingabe,
// ohne die 30er-Grenze, und zeigt nach knapp anderthalb Minuten eine Tabelle.
const MESS = params.get('mess') === '1';
// Zu zweit teilt sich das Bild, wenn die Figuren weit auseinander sind. ?split=0 schaltet das ab.
const SPLIT = params.get('split') !== '0' || MESS;
// ?start=ente, ?start=hase oder ?start=2 überspringt Startbildschirm und Figurenwahl.
const START = params.get('start');
// ?alles=1 schaltet zum Ausprobieren alle Skins und Accessoires frei (wird nicht gespeichert).
const ALLES_FREI = params.get('alles') === '1';
// Auf dem Fernseher fest 30 Bilder pro Sekunde (siehe AGENTS.md). ?fps=60 hebt die Grenze auf.
const TV = /Silk|AFT/.test(navigator.userAgent) || params.get('tv') === '1';
const MAX_FPS = TV && params.get('fps') !== '60' && !MESS ? 30 : 0;
// Außerhalb des Fernsehers: volle Fenstergröße mit Kantenglättung, solange der Grafikchip mitkommt (renderer.js).
// ?q=720 und ?q=540 stellen auch dort auf die feste Auflösung, ?q=high erzwingt die volle überall, auch wenn
// es ruckelt. Der Messlauf misst immer mit fester Auflösung.
const Q = params.get('q');
const HIGH = Q === 'high' || (!TV && !MESS && Q !== '720' && Q !== '540');
// Am Fernseher intern 960x540 und sparsame HTML-Anzeigen (Messlauf am Stick, 13.12.2026: 33,4 auf 23,5 ms).
// Zum Vergleichen: ?q=720 oder ?q=540 und ?anzeigen=voll oder ?anzeigen=sparsam, auf jedem Gerät.
const KLEIN = params.get('q') === '540' || (TV && params.get('q') !== '720' && !HIGH);
const SPARSAM = params.get('anzeigen') === 'sparsam' || (TV && params.get('anzeigen') !== 'voll');
// ?level=boss1 lädt content/boss1.json statt content/level1.json (zum Beispiel die Boss-Arena)
const LEVEL = /^[a-z0-9-]+$/.test(params.get('level') || '') ? params.get('level') : 'level1';

// Wechsel in ein anderes Level (Knopf in der Schluss-Szene, zum Beispiel "Zum Kikeriki-Kaiser"):
// Ein Level wird beim Laden der Seite gebaut. Darum lädt die Seite mit ?level=... neu und nimmt in
// dieser Übergabe mit, wer welche Figur mit welchem Aussehen spielt (sessionStorage, nur dieser Tab).
const UEBERGABE = 'entehase-weiter';
function leseUebergabe() {
  let u = null;
  try {
    u = JSON.parse(sessionStorage.getItem(UEBERGABE) || 'null');
    sessionStorage.removeItem(UEBERGABE);
  } catch (e) { /* privates Fenster: dann eben mit Startbildschirm */ }
  return u && u.level === LEVEL && Date.now() - u.zeit < 60000 && Array.isArray(u.zuordnung) ? u : null;
}

if (HIGH) document.body.classList.add('q-high');
if (DEBUG) document.body.classList.add('debug-an');
if (SPARSAM) setzeSparsam(true);

async function ladeText(pfad) {
  const antwort = await fetch(pfad, { cache: 'no-cache' });
  if (!antwort.ok) throw new Error('Die Datei ' + pfad + ' fehlt (' + antwort.status + ').');
  return antwort.text();
}

async function ladeJson(pfad) {
  const text = await ladeText(pfad);
  try {
    return JSON.parse(text);
  } catch (fehler) {
    throw new Error('Tippfehler in ' + pfad + ':\n' + fehler.message);
  }
}

async function start() {
  const [level, figurenDaten, dialoge, storyText, aussehenDaten] = await Promise.all([
    ladeJson('content/' + LEVEL + '.json'),
    ladeJson('content/figuren.json'),
    ladeJson('content/dialoge.json'),
    ladeText('content/story.md').catch(() => ''),
    // Fehlt die Datei, gibt es nur das Aussehen aus figuren.json. Ein Tippfehler wird gemeldet.
    ladeJson('content/aussehen.json').catch((fehler) => { if (/Tippfehler/.test(fehler.message)) throw fehler; return {}; }),
  ]);
  const story = leseStory(storyText);
  const uebergabe = leseUebergabe();

  const canvas = document.getElementById('spiel');
  const { renderer, size, onResize, zeichne, setzeAufloesung } = createRenderer(canvas, { high: HIGH, schutz: Q !== 'high', breite: KLEIN ? TV_BREITE : BREITE, hoehe: KLEIN ? TV_HOEHE : HOEHE });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, size.aspect, 0.1, 220);
  onResize((s) => { camera.aspect = s.aspect; camera.updateProjectionMatrix(); });

  const welt = baueWelt(level, scene);
  const input = createInput();
  const host = createHost(input);
  const kamera = createFollowCamera(camera, welt.solids);
  const teilung = createSplitCamera(kamera, camera, welt.solids);
  const teilAnzeige = createSplitAnzeige(document.getElementById('teilung'));
  const anzeige = createAnzeige(camera, THREE.Vector3);
  const audio = createAudio(level.klang);

  const ente = new Spieler('ente', figurenDaten.ente, welt);
  const hase = new Spieler('hase', figurenDaten.hase, welt);
  const alle = [ente, hase];
  const figur = { ente, hase };
  for (const s of alle) scene.add(s.modell.wurzel, s.schatten);
  // Skins und Accessoires (content/aussehen.json). Jede Figur beginnt mit ihrem ersten Start-Skin.
  const aussehen = createAussehen(aussehenDaten, figurenDaten, { allesFrei: ALLES_FREI });
  for (const s of alle) aussehen.wendeAn(s, aussehen.standard(s.art));
  // Liegt in figuren.json ein "modell" (assets/ente.glb), ersetzt es die einfachen Formen
  tauscheModell(ente.modell, figurenDaten.ente, 1.0);
  tauscheModell(hase.modell, figurenDaten.hase, 1.5);
  const freunde = createFreunde({ scene, welt, figuren: figurenDaten, onBefreit });
  // Herzen: Treffer und Wasser kosten welche, besiegte Hühner lassen eins fallen (leben.js)
  const leben = createLeben({ scene, welt, level, anzeigeEl: document.getElementById('herzanzeige') });
  const gegner = createGegner({
    scene, welt, level,
    onBesiegt: (huhn) => leben.lasseFallen(huhn.x, huhn.y, huhn.z),
    onTreffer: (spieler, g) => { if (leben.schaden(spieler, g && g.fisch ? leben.regeln.hecht : leben.regeln.huhn)) ohnmacht(spieler); },
  });
  // Die Ente schwimmt und taucht im Teich, statt unterzugehen (schwimmen.js)
  const schwimmen = createSchwimmen({ scene, level });
  // Wer nicht schwimmen kann, platscht ins Wasser und taucht am letzten sicheren Platz wieder auf (spieler.js)
  for (const s of alle) { s.wasser = schwimmen.zone; s.schwimmer = schwimmen.kann(s); }
  const tafeln = createTafeln({ scene, welt, level, material: welt.material });
  // Boss (nur wenn das Level einen hat, siehe boss.js). Wer das goldene Ei einsammelt, hat gewonnen.
  const boss = createBoss({
    scene, welt, level,
    onTreffer: (spieler, menge) => { if (leben.schaden(spieler, menge)) ohnmacht(spieler); },
    onHerz: (x, y, z) => leben.lasseFallen(x, y, z),
    onSage: (punkt, hoehe, name, text, sekunden) => anzeige.sage(punkt, hoehe, name, text, sekunden),
    onSieg: () => { audio.spiele('jubel'); spaeter.push({ in: 0.8, tu: zeigeEnde }); },
  });

  // ---------- Spielzustand ----------
  let zustand = 'start'; // 'start' | 'lobby' | 'spiel' | 'ende'
  let zuordnung = [];    // Ergebnis der Figurenwahl: je Mitspieler { platz, figur, look }
  let aktive = [];       // wer mitspielt: { spieler, eingabe, platz }
  let kameraPunkte = [];
  let warSprung = true, warAktion = true;
  const spaeter = [];    // kleine Warteschlange: { in: Sekunden, tu: Funktion }
  // Geteiltes Bild gibt es nur zu zweit, nie im Solo-Modus, nie auf dem Startbildschirm oder in der Figurenwahl.
  const zuZweit = () => SPLIT && (zustand === 'spiel' || zustand === 'ende') && aktive.length === 2;
  // Auf dem Startbildschirm kreist die Kamera langsam über der Welt
  const rundblick = [{ x: -13, y: 0, z: 2 }, { x: 13, y: 0, z: 2 }];

  const raumecke = document.getElementById('raumecke');
  const hilfe = document.getElementById('hilfe');
  const ende = document.getElementById('ende');
  document.getElementById('schlusstext').textContent = story.schluss || 'Alle Freunde sind wieder frei!';
  // In einer Boss-Arena steht im Schluss der Text aus dem Level ("boss": "siegTitel", "siegText")
  if (level.boss) {
    ende.querySelector('h1').textContent = level.boss.siegTitel || 'Gewonnen!';
    document.getElementById('schlusstext').textContent = level.boss.siegText || '';
  }
  document.getElementById('nochmal').addEventListener('click', (e) => { e.currentTarget.blur(); nochmal(); });
  document.getElementById('wechseln').addEventListener('click', (e) => { e.currentTarget.blur(); wechsleFiguren(); });
  // Nächstes Level: "weiter": { "level": "boss1", "knopf": "Zum Kikeriki-Kaiser" } in der Level-Datei.
  // Wer so in ein Level gekommen ist, bekommt dort einen Knopf zurück.
  const gueltig = (name) => typeof name === 'string' && /^[a-z0-9-]+$/.test(name) && name !== LEVEL;
  const weiterEl = document.getElementById('weiter');
  const zurueckEl = document.getElementById('zurueckLevel');
  const weiter = level.weiter && gueltig(level.weiter.level) ? level.weiter : null;
  const zurueckNach = uebergabe && gueltig(uebergabe.von) && !(weiter && weiter.level === uebergabe.von) ? uebergabe.von : null;
  if (weiter) {
    weiterEl.textContent = weiter.knopf || 'Weiter';
    weiterEl.hidden = false;
    weiterEl.addEventListener('click', () => wechsleLevel(weiter.level, weiterEl.textContent));
  }
  if (zurueckNach) {
    zurueckEl.textContent = 'Zurück: ' + (uebergabe.vonName || zurueckNach);
    zurueckEl.hidden = false;
    zurueckEl.addEventListener('click', () => wechsleLevel(zurueckNach, zurueckEl.textContent));
  }
  ende.classList.toggle('mehr', !!(weiter || zurueckNach));
  // Mit Stick und Springen bedienbar: Der Stick wandert durch die Knöpfe, Springen drückt den gewählten.
  const endKnoepfe = Array.from(ende.querySelectorAll('button')).filter((b) => !b.hidden);
  let endFokus = 0, warStick = true, endeSeit = 0, wechselt = false;
  function zeigeFokus() { endKnoepfe.forEach((b, i) => b.classList.toggle('fokus', i === endFokus)); }
  const neuEl = document.getElementById('neu');
  let neuRest = 0; // so lange steht die Meldung "Neu in der Figurenwahl" noch (Sekunden)

  const startschirm = createStart({
    anfangstext: story.anfang,
    host,
    input,
    istTv: TV,
    onStart: zeigeLobby,
  });
  const lobby = createLobby({
    el: document.getElementById('lobby'),
    figuren: figurenDaten,
    aussehen, host, input, scene, camera, welt,
    spieler: figur,
    istTv: TV,
    onStart: starteSpiel,
    onZurueck: zeigeStart,
  });

  // ---------- Handys ----------
  // Welche Figur steuert das Handy auf Platz i? Allein hören alle Handys auf dieselbe Figur.
  function rolleFuer(i) {
    if (!aktive.length) return null;
    const a = aktive.find((x) => x.platz === i) || aktive[0];
    return { figur: a.spieler.art, name: a.spieler.name, farbe: a.spieler.farbe };
  }
  host.standFuer = (i) => Object.assign(lobby.standFuer(i), {
    phase: zustand,
    rolle: zustand === 'spiel' || zustand === 'ende' ? rolleFuer(i) : null,
  });
  host.onHallo = (i, wahl, neuesGeraet) => lobby.hallo(i, wahl, neuesGeraet);
  host.onWahl = (i, d) => {
    if (zustand === 'start') zeigeLobby(startschirm.anzahl());
    if (zustand === 'lobby') lobby.wunsch(i, d);
    else lobby.bestaetige(i, d.n);
  };
  let handysBisher = 0;
  host.onChange = () => {
    const handys = host.plaetze.filter((p) => p.conn).length;
    lobby.geraeteGeaendert();
    // Ein Handy kommt dazu, während der Startbildschirm steht: gleich weiter in die Figurenwahl
    if (zustand === 'start' && handys > handysBisher) zeigeLobby(startschirm.anzahl());
    else startschirm.auffrischen();
    handysBisher = handys;
  };

  // Figurenwahl ohne Lobby (für ?start=...): Spieler 1 die Ente, Spieler 2 der Hase, erstes Aussehen
  function standardZuordnung(wer) {
    const eintrag = (platz, art) => ({ platz, figur: art, look: aussehen.standard(art) });
    if (wer === 'ente' || wer === 'hase') return [eintrag(0, wer)];
    return [eintrag(0, 'ente'), eintrag(1, 'hase')];
  }

  // neueZuordnung: je Mitspieler { platz, figur, look }, kommt aus der Figurenwahl.
  // Die Fähigkeit hängt an der Figur: Wer den Hasen wählt, springt hoch, egal auf welchem Platz.
  function starteSpiel(neueZuordnung) {
    zuordnung = neueZuordnung;
    // Allein hört die eine Figur auf alle Eingabegeräte, zu zweit jede auf die ihres Platzes.
    aktive = zuordnung.map((z) => ({
      spieler: figur[z.figur],
      eingabe: zuordnung.length === 1 ? input.all : input.players[z.platz],
      platz: z.platz,
    }));
    for (const z of zuordnung) aussehen.wendeAn(figur[z.figur], z.look);
    lobby.schliesse();
    neuEl.hidden = true;
    for (const s of alle) {
      const dabei = aktive.some((a) => a.spieler === s);
      s.zuruecksetzen();
      s.modell.wurzel.visible = dabei;
      s.schatten.visible = dabei;
      s.dabei = dabei;
    }
    leben.zuruecksetzen(aktive);
    kameraPunkte = aktive.map((a) => a.spieler.punkt);
    kamera.yaw = 0;
    kamera.springe();
    teilung.reset();
    freunde.zuruecksetzen();
    gegner.zuruecksetzen();
    for (const s of alle) s.huhnSchutz = 0;
    spaeter.length = 0;
    anzeige.leere();
    anzeige.setzeZaehler(0, freunde.gesamt);
    anzeige.zeigeZaehler(freunde.gesamt > 0);
    if (boss) { boss.zuruecksetzen(); boss.zeigeBalken(true); }
    startschirm.zeige(false);
    ende.hidden = true;
    raumecke.textContent = 'Handy dazu? Raum ' + host.code;
    raumecke.hidden = false;
    if (!TV && aktive.some((a) => !host.verbunden(a.platz))) {
      const tasten = ['WASD, Leertaste, E', 'Pfeile, Enter, Umschalt'];
      hilfe.textContent = aktive.length === 1
        ? 'Laufen: WASD oder Pfeile · Springen: Leertaste oder Enter · Aktion: E · Kamera: Q und R'
        : aktive.map((a) => a.spieler.name + ': ' + tasten[a.platz]).join(' · ') + ' · Kamera: Q/R und Komma/Punkt';
      hilfe.classList.remove('weg');
      hilfe.hidden = false;
      setTimeout(() => hilfe.classList.add('weg'), 10000);
    }
    zustand = 'spiel';
    host.reservierung = 20000; // im Spiel behält jedes Handy seinen Platz, auch wenn es kurz weg ist
    host.standGeaendert();
    audio.musikAn();
    if (window.__spiel) window.__spiel.aktive = aktive;
  }

  // Alles wegräumen, was nur im Spiel zu sehen ist (für Startbildschirm und Figurenwahl)
  function raeumeAuf() {
    aktive = [];
    host.reservierung = 0; // in der Figurenwahl rückt ein wartendes Handy sofort nach
    if (window.__spiel) window.__spiel.aktive = aktive;
    for (const s of alle) { s.zuruecksetzen(); s.modell.wurzel.visible = true; s.dabei = true; }
    kameraPunkte = alle.map((s) => s.modell.wurzel.position);
    spaeter.length = 0;
    teilung.reset();
    raumecke.hidden = true;
    hilfe.hidden = true;
    ende.hidden = true;
    neuEl.hidden = true;
    anzeige.leere();
    anzeige.zeigeZaehler(false);
    leben.verstecke();
    if (boss) boss.zeigeBalken(false);
  }

  function zeigeStart() {
    zustand = 'start';
    raeumeAuf();
    lobby.schliesse();
    kamera.springe();
    startschirm.zeige(true);
    host.standGeaendert();
  }

  // Figurenwahl. anzahl: 1 oder 2 Spieler (vom Startbildschirm), weglassen = wie zuletzt.
  function zeigeLobby(anzahl) {
    zustand = 'lobby';
    raeumeAuf();
    startschirm.zeige(false);
    lobby.oeffne(anzahl);
    audio.entsperre();
  }

  function satzVon(kennwort) {
    const s = dialoge.freunde && dialoge.freunde[kennwort];
    if (typeof s === 'string') return s;
    if (s && typeof s === 'object') return s.satz || s.text || 'Danke!';
    return 'Danke!';
  }

  // Ein Käfig ist aufgegangen: Zähler, Sprechblase des Freundes, danach ein Satz der Figur.
  function onBefreit(kaefig, spieler) {
    anzeige.setzeZaehler(freunde.befreit, freunde.gesamt);
    audio.spiele('kaefig');
    spaeter.push({ in: 0.4, tu: () => audio.spiele('jubel') });
    anzeige.sage(kaefig.modell.wurzel.position, kaefig.modell.kopfHoehe + 0.5, kaefig.name, satzVon(kaefig.kennwort), 3);
    const saetze = dialoge[spieler.art];
    if (Array.isArray(saetze) && saetze.length) {
      const satz = saetze[Math.floor(Math.random() * saetze.length)];
      spaeter.push({ in: 3.2, tu: () => anzeige.sage(spieler.modell.wurzel.position, spieler.modell.kopfHoehe + 0.3, spieler.name, String(satz), 2.5, spieler.farbe) });
    }
    // Jeder Freund schaltet Aussehen für die Figurenwahl frei (aussehen.json), das Gerät merkt es sich
    const neu = aussehen.schalteFrei(kaefig.kennwort);
    if (neu.length) {
      host.standGeaendert();
      spaeter.push({ in: 1, tu: () => {
        neuEl.textContent = '🎁 Neu in der Figurenwahl: ' + neu.map((e) => e.name).join(', ');
        neuEl.hidden = false;
        neuRest = 4.5;
      } });
    }
    if (freunde.befreit >= freunde.gesamt) spaeter.push({ in: 4.5, tu: zeigeEnde });
  }

  // Keine Herzen mehr: Die Figur steht schon wieder am Start (leben.js), hier nur Spruch und Klang.
  function ohnmacht(spieler) {
    audio.spiele('autsch');
    spaeter.push({ in: 0.2, tu: () => anzeige.sage(spieler.modell.wurzel.position, spieler.modell.kopfHoehe + 0.3, spieler.name, 'Uff! Alle Herzen weg. Nochmal ab dem Start!', 3, spieler.farbe) });
  }

  function zeigeEnde() {
    if (boss) boss.zeigeBalken(false);
    zustand = 'ende';
    warSprung = true; warAktion = true; warStick = true;
    endFokus = 0; endeSeit = performance.now();
    zeigeFokus();
    host.standGeaendert();
    hilfe.hidden = true;
    ende.hidden = false;
    audio.spiele('jubel');
  }

  function nochmal() {
    if (zustand === 'ende') starteSpiel(zuordnung); // dieselben Figuren noch einmal
  }

  // Aus der Schluss-Szene zurück in die Figurenwahl, mit so vielen Spielern wie eben
  function wechsleFiguren() {
    if (zustand === 'ende') zeigeLobby(zuordnung.length === 2 ? 2 : 1);
  }

  // In ein anderes Level wechseln: Die Seite lädt neu (siehe UEBERGABE oben), der Raumcode bleibt,
  // die Handys verbinden sich von selbst wieder und bekommen ihren Platz zurück (net.js).
  function wechsleLevel(ziel, text) {
    if (zustand !== 'ende' || wechselt) return;
    wechselt = true;
    try {
      sessionStorage.setItem(UEBERGABE, JSON.stringify({
        level: ziel, von: LEVEL, vonName: level.name || '', zuordnung,
        handys: [0, 1].map((i) => host.verbunden(i)), zeit: Date.now(),
      }));
    } catch (e) { /* ohne Speicher beginnt das Level mit dem Startbildschirm */ }
    zeigeMeldung((text || 'Weiter') + ' …');
    const p = new URLSearchParams(location.search);
    if (ziel === 'level1') p.delete('level'); else p.set('level', ziel);
    p.delete('start');
    const zusatz = p.toString();
    location.href = location.pathname + (zusatz ? '?' + zusatz : '');
  }

  // Nach einem Levelwechsel: dieselben Figuren mit demselben Aussehen, ohne Startbildschirm und Figurenwahl.
  // Waren Handys dabei, wartet das Spiel kurz, bis sie wieder verbunden sind (wartetBis).
  let wartetBis = 0, erwartet = [];
  function starteNachUebergabe() {
    const z = uebergabe.zuordnung
      .filter((e) => e && (e.platz === 0 || e.platz === 1) && figur[e.figur])
      .slice(0, 2)
      .map((e) => ({ platz: e.platz, figur: e.figur, look: aussehen.pruefe(e.figur, e.look) }));
    if (!z.length || (z.length === 2 && (z[0].figur === z[1].figur || z[0].platz === z[1].platz))) return false;
    lobby.uebernimm(z, uebergabe.handys);
    starteSpiel(z);
    erwartet = [0, 1].filter((i) => uebergabe.handys && uebergabe.handys[i]);
    if (erwartet.length) {
      wartetBis = performance.now() + 10000;
      zeigeMeldung('Gleich geht es weiter.\nDie Handys verbinden sich wieder …');
    }
    return true;
  }

  const debug = DEBUG ? createDebug(document.getElementById('debug'), renderer) : null;
  if (DEBUG) {
    window.__spiel = { groundHeightAt, audio, ente, hase, aktive, input, host, kamera, teilung, welt, freunde, gegner, leben, tafeln, boss, renderer, scene, debug, starteSpiel, zeigeStart, zeigeLobby, zeigeEnde, wartet: () => wartetBis > 0, lobby, aussehen, zustand: () => zustand };
    // __spiel.messen() misst Laufen, Springen, Kollision und Kamera (src/game/messung.js)
    import('./game/messung.js').then((m) => { window.__spiel.messen = () => m.messe(window.__spiel); });
  }

  const mess = MESS ? createMesslauf({
    scene, camera, renderer, zeichne, size, setzeAufloesung, teilung, level, welt, sparsam: SPARSAM,
    buehne: document.getElementById('buehne'), fortschritt: raumecke,
  }) : null;
  const male = mess ? mess.zeichne : zeichne; // im Messlauf mit Stoppuhr um renderer.render

  let zeit = 0;
  let bild = 0;
  const loop = createLoop({
    maxFps: MAX_FPS,
    before(bildzeit) {
      if (mess) mess.bildAnfang(bildzeit);
      const jetzt = performance.now();
      const imMenue = zustand !== 'spiel';
      input.update();
      host.update(jetzt);
      if (zustand === 'start') {
        startschirm.update();
        if ((bild++ & 31) === 0) startschirm.auffrischen();
      } else if (zustand === 'lobby') {
        lobby.update(jetzt);
      } else if (zustand === 'ende') {
        // Stick (oder Pfeiltasten) wandert durch die Knöpfe, Springen drückt den gewählten.
        // Die erste Sekunde zählt noch nichts, damit niemand den Schluss versehentlich wegdrückt.
        const a = input.all;
        const stick = Math.abs(a.moveX) > 0.5 ? Math.sign(a.moveX) : Math.abs(a.moveY) > 0.5 ? -Math.sign(a.moveY) : 0;
        const offen = jetzt - endeSeit > 1000;
        if (stick && !warStick) {
          endFokus = (endFokus + stick + endKnoepfe.length) % endKnoepfe.length;
          zeigeFokus();
        }
        if (offen && (a.jumpDruck || (a.jump && !warSprung))) endKnoepfe[endFokus].click();
        else if (offen && (a.actionDruck || (a.action && !warAktion))) wechsleFiguren();
        warStick = stick !== 0;
        warSprung = a.jump;
        warAktion = a.action;
      }
      if (wartetBis && (jetzt > wartetBis || erwartet.every((i) => host.verbunden(i)))) {
        wartetBis = 0;
        document.getElementById('meldung').hidden = true;
      }
      // Menüs lesen die Eingabe einmal pro Bild: Die gemerkten Drücke sind damit verbraucht,
      // auch der, der das Spiel gerade gestartet hat.
      if (imMenue) input.verbraucht();
    },
    step(dt) {
      if (zustand === 'spiel' && !wartetBis) {
        // Jede Figur läuft nach der Kamera, die sie gerade zeigt (geteilt: nach ihrer eigenen).
        const eigene = zuZweit();
        for (let i = 0; i < aktive.length; i++) {
          const a = aktive[i];
          a.spieler.step(dt, a.eingabe, eigene ? teilung.yawFuer(i) : kamera.yaw);
          schwimmen.step(a.spieler, a.eingabe, dt);
          const e = a.spieler.ereignisse;
          for (let k = 0; k < e.length; k++) {
            audio.spiele(e[k]); // 'sprung', 'landen', 'flattern', 'wende', 'platsch', 'zurueck', 'stampfen', 'autsch'
            if (e[k] === 'platsch') {
              // Schwimmer tauchen dort ein, wo sie gerade sind. Die anderen sind schon zurückgesetzt: dort, wo sie untergingen.
              const sp = a.spieler, o = sp.schwimmt ? sp.body : sp.platschOrt;
              leben.platsche(o.x, sp.schwimmt ? schwimmen.zone.y : o.y, o.z);
            }
            // ins Wasser oder in den Abgrund gefallen: kostet Herzen
            if (e[k] === 'zurueck' && !a.spieler.geschuetzt && leben.schaden(a.spieler, leben.regeln.wasser)) ohnmacht(a.spieler);
          }
          e.length = 0;
        }
        freunde.step(dt, aktive);
        gegner.step(dt, aktive);
        if (boss) boss.step(dt, aktive);
        for (const s of leben.step(dt, aktive)) audio.spiele('herz');
        const tafel = tafeln.naechste(aktive);
        if (tafel) anzeige.sage(tafel.punkt, 2.0, 'Tafel', tafel.text, 0.3);
      } else {
        // Start und Schluss: Figuren stehen still, offene Käfige laufen zu Ende.
        // In der Figurenwahl stehen sie auf ihren Podesten (lobby.stelle).
        if (zustand !== 'lobby') for (const s of alle) if (s.dabei) { s.step(dt, null, 0); schwimmen.step(s, null, dt); s.ereignisse.length = 0; }
        freunde.step(dt, []);
        gegner.step(dt, []);
      }
      input.verbraucht(); // gemerkte Drücke gelten für genau einen Logikschritt
    },
    render(alpha, dt) {
      if (mess) mess.nachLogik();
      zeit += dt;
      for (let i = spaeter.length - 1; i >= 0; i--) {
        spaeter[i].in -= dt;
        if (spaeter[i].in <= 0) spaeter.splice(i, 1)[0].tu();
      }
      if (zustand === 'lobby') lobby.stelle(dt);
      if (neuRest > 0 && (neuRest -= dt) <= 0) neuEl.hidden = true;
      for (const s of alle) if (s.dabei) s.render(alpha, dt, zeit);
      schwimmen.render(alle, dt, zeit);
      bewegeModelle(dt, alle); // Animationen der .glb-Modelle (nur mit ?modelle=1)
      const dreh = zustand === 'ende' ? 0.1 : 0; // in der Schluss-Szene kreist die Kamera langsam
      if (zustand === 'start') {
        kamera.update(dt, rundblick, 0.06);
      } else if (zustand === 'lobby') {
        lobby.kamera(zeit);
      } else if (zuZweit()) {
        // In der Schluss-Szene wächst ein geteiltes Bild wieder zusammen.
        const spielt = zustand === 'spiel';
        teilung.update(dt, kameraPunkte, spielt ? aktive[0].eingabe.camX : dreh / 2, spielt ? aktive[1].eingabe.camX : dreh / 2,
          size.width, size.height, spielt);
      } else {
        let camX = dreh;
        if (zustand === 'spiel') for (const a of aktive) camX += a.eingabe.camX;
        // Allein dreht sich die Kamera von selbst hinter die Figur. Steht etwas im Weg, rückt sie heran.
        kamera.update(dt, kameraPunkte, Math.max(-1, Math.min(1, camX)), { auto: zustand === 'spiel', verdeckung: true });
      }
      welt.bild(zeit, camera.position);
      freunde.render(dt, zeit, kameraPunkte);
      gegner.render(alpha, dt, zeit);
      leben.render(alpha, zeit);
      if (boss) boss.render(dt, zeit);
      const geteilt = zuZweit() && teilung.anteil > 0;
      male(scene, camera, geteilt ? teilung.kameras : null);
      // Nach dem Zeichnen, damit Sprechblasen und Hinweis zu den Kameras dieses Bildes passen
      anzeige.update(dt, zustand === 'spiel' ? freunde.hinweise : null, KAEFIG_HOEHE + 1.1, geteilt ? teilung : null);
      teilAnzeige.zeige(
        geteilt ? teilung.anteil : 0,
        geteilt ? aktive[teilung.links].spieler : null,
        geteilt ? aktive[1 - teilung.links].spieler : null,
      );
      if (zustand === 'lobby') lobby.schilder();
      if (debug) debug.bild(performance.now());
      if (mess) mess.bildEnde();
    },
  });

  document.getElementById('meldung').hidden = true;
  if (mess) {
    starteSpiel(standardZuordnung('2'));
    hilfe.hidden = true; // die Tastaturhilfe gibt es am Fernseher nicht, sie würde die Messung verändern
    mess.stelleAuf(aktive);
  } else if (uebergabe && starteNachUebergabe()) {
    // läuft schon: dieselben Figuren wie im Level davor
  } else if (START === 'ente' || START === 'hase' || START === '2') starteSpiel(standardZuordnung(START));
  else if (START === 'lobby') zeigeLobby(1);
  else zeigeStart();
  loop.start();
}

start().catch((fehler) => {
  console.error(fehler);
  zeigeMeldung('Ups, das Spiel konnte nicht starten.\n' + fehler.message);
});
