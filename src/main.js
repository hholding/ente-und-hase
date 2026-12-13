// Einstieg: lädt die Inhalte aus content/, baut Welt und Figuren und startet die Spielschleife.
import * as THREE from 'three';
import { createRenderer } from './engine/renderer.js';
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
import { KAEFIG_HOEHE } from './game/figuren.js';
import { tauscheModell, bewegeModelle } from './game/modelle.js';
import { leseStory } from './game/story.js';
import { createStart } from './game/start.js';
import { createAnzeige, createDebug, createSplitAnzeige, zeigeMeldung } from './game/anzeige.js';
import { createMesslauf } from './game/messlauf.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
const HIGH = params.get('q') === 'high';
// Zu zweit teilt sich das Bild, wenn die Figuren weit auseinander sind. ?split=0 schaltet das ab.
// ?mess=1: Messlauf für das geteilte Bild (game/messlauf.js). Startet zu zweit, ohne Eingabe,
// ohne die 30er-Grenze, und zeigt nach etwa einer Minute eine Tabelle.
const MESS = params.get('mess') === '1';
const SPLIT = params.get('split') !== '0' || MESS;
// ?start=ente, ?start=hase oder ?start=2 überspringt den Startbildschirm.
const START = params.get('start');
// Auf dem Fernseher fest 30 Bilder pro Sekunde (siehe AGENTS.md). ?fps=60 hebt die Grenze auf.
const TV = /Silk|AFT/.test(navigator.userAgent) || params.get('tv') === '1';
const MAX_FPS = TV && params.get('fps') !== '60' && !MESS ? 30 : 0;
// ?level=boss1 lädt content/boss1.json statt content/level1.json (zum Beispiel die Boss-Arena)
const LEVEL = /^[a-z0-9-]+$/.test(params.get('level') || '') ? params.get('level') : 'level1';

if (HIGH) document.body.classList.add('q-high');
if (DEBUG) document.body.classList.add('debug-an');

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
  const [level, figurenDaten, dialoge, storyText] = await Promise.all([
    ladeJson('content/' + LEVEL + '.json'),
    ladeJson('content/figuren.json'),
    ladeJson('content/dialoge.json'),
    ladeText('content/story.md').catch(() => ''),
  ]);
  const story = leseStory(storyText);

  const canvas = document.getElementById('spiel');
  const { renderer, size, onResize, zeichne, setzeAufloesung } = createRenderer(canvas, { high: HIGH });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, size.aspect, 0.1, 220);
  onResize((s) => { camera.aspect = s.aspect; camera.updateProjectionMatrix(); });

  const welt = baueWelt(level, scene);
  const input = createInput();
  const host = createHost(input);
  const kamera = createFollowCamera(camera);
  const teilung = createSplitCamera(kamera, camera);
  const teilAnzeige = createSplitAnzeige(document.getElementById('teilung'));
  const anzeige = createAnzeige(camera, THREE.Vector3);
  const audio = createAudio(level.klang);

  const ente = new Spieler('ente', figurenDaten.ente, welt);
  const hase = new Spieler('hase', figurenDaten.hase, welt);
  const alle = [ente, hase];
  for (const s of alle) scene.add(s.modell.wurzel, s.schatten);
  // Liegt in figuren.json ein "modell" (assets/ente.glb), ersetzt es die einfachen Formen
  tauscheModell(ente.modell, figurenDaten.ente, 1.0);
  tauscheModell(hase.modell, figurenDaten.hase, 1.5);
  const freunde = createFreunde({ scene, welt, figuren: figurenDaten, onBefreit });
  // Herzen: Treffer und Wasser kosten welche, besiegte Hühner lassen eins fallen (leben.js)
  const leben = createLeben({ scene, welt, level, anzeigeEl: document.getElementById('herzanzeige') });
  const gegner = createGegner({
    scene, welt, level,
    onBesiegt: (huhn) => leben.lasseFallen(huhn.x, huhn.y, huhn.z),
    onTreffer: (spieler) => { if (leben.schaden(spieler, leben.regeln.huhn)) ohnmacht(spieler); },
  });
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
  let zustand = 'start'; // 'start' | 'spiel' | 'ende'
  let modus = '2';
  let aktive = [];       // wer mitspielt: { spieler, eingabe }
  let kameraPunkte = [];
  let warSprung = true;
  const spaeter = [];    // kleine Warteschlange: { in: Sekunden, tu: Funktion }
  // Geteiltes Bild gibt es nur zu zweit, nie im Solo-Modus und nie auf dem Startbildschirm.
  const zuZweit = () => SPLIT && zustand !== 'start' && aktive.length === 2;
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

  const startschirm = createStart({
    figuren: figurenDaten,
    anfangstext: story.anfang,
    host,
    input,
    istTv: TV,
    onStart: starteSpiel,
  });

  function starteSpiel(neuerModus) {
    modus = neuerModus;
    // Allein hört die eine Figur auf alle Eingabegeräte.
    if (modus === 'ente') aktive = [{ spieler: ente, eingabe: input.all }];
    else if (modus === 'hase') aktive = [{ spieler: hase, eingabe: input.all }];
    else aktive = [{ spieler: ente, eingabe: input.players[0] }, { spieler: hase, eingabe: input.players[1] }];
    for (const s of alle) {
      const dabei = aktive.some((a) => a.spieler === s);
      s.zuruecksetzen();
      s.modell.wurzel.visible = dabei;
      s.schatten.visible = dabei;
      s.dabei = dabei;
    }
    leben.zuruecksetzen(aktive);
    kameraPunkte = aktive.map((a) => a.spieler.modell.wurzel.position);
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
    host.setRollen(startschirm.rollenFuer(modus));
    startschirm.zeige(false);
    ende.hidden = true;
    raumecke.textContent = 'Handy dazu? Raum ' + host.code;
    raumecke.hidden = false;
    if (!TV && !host.verbunden(0)) {
      hilfe.textContent = aktive.length === 1
        ? 'Laufen: WASD oder Pfeile · Springen: Leertaste oder Enter · Aktion: E · Kamera: Q und R'
        : 'Ente: WASD, Leertaste, E · Hase: Pfeile, Enter, Umschalt · Kamera: Q/R und Komma/Punkt';
      hilfe.classList.remove('weg');
      hilfe.hidden = false;
      setTimeout(() => hilfe.classList.add('weg'), 10000);
    }
    zustand = 'spiel';
    audio.musikAn();
    if (window.__spiel) window.__spiel.aktive = aktive;
  }

  function zeigeStart() {
    zustand = 'start';
    aktive = [];
    for (const s of alle) { s.zuruecksetzen(); s.modell.wurzel.visible = true; s.dabei = true; }
    kamera.springe();
    teilung.reset();
    raumecke.hidden = true;
    hilfe.hidden = true;
    ende.hidden = true;
    anzeige.zeigeZaehler(false);
    leben.verstecke();
    if (boss) boss.zeigeBalken(false);
    startschirm.zeige(true);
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
      spaeter.push({ in: 3.2, tu: () => anzeige.sage(spieler.modell.wurzel.position, spieler.modell.kopfHoehe + 0.3, spieler.name, String(satz), 2.5) });
    }
    if (freunde.befreit >= freunde.gesamt) spaeter.push({ in: 4.5, tu: zeigeEnde });
  }

  // Keine Herzen mehr: Die Figur steht schon wieder am Start (leben.js), hier nur Spruch und Klang.
  function ohnmacht(spieler) {
    audio.spiele('autsch');
    spaeter.push({ in: 0.2, tu: () => anzeige.sage(spieler.modell.wurzel.position, spieler.modell.kopfHoehe + 0.3, spieler.name, 'Uff! Alle Herzen weg. Nochmal ab dem Start!', 3) });
  }

  function zeigeEnde() {
    if (boss) boss.zeigeBalken(false);
    zustand = 'ende';
    warSprung = true;
    hilfe.hidden = true;
    ende.hidden = false;
    audio.spiele('jubel');
  }

  function nochmal() {
    if (zustand === 'ende') starteSpiel(modus);
  }

  const debug = DEBUG ? createDebug(document.getElementById('debug'), renderer) : null;
  if (DEBUG) window.__spiel = { groundHeightAt, audio, ente, hase, aktive, input, host, kamera, teilung, welt, freunde, gegner, leben, tafeln, boss, renderer, scene, debug, starteSpiel, zeigeStart, zustand: () => zustand };

  const mess = MESS ? createMesslauf({
    scene, camera, renderer, zeichne, size, setzeAufloesung, teilung, level, welt,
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
      input.update();
      host.update(jetzt);
      if (zustand === 'start') {
        startschirm.update();
        if ((bild++ & 31) === 0) startschirm.auffrischen();
      } else if (zustand === 'ende') {
        if (input.all.jump && !warSprung) nochmal();
        warSprung = input.all.jump;
      }
    },
    step(dt) {
      if (zustand === 'spiel') {
        // Jede Figur läuft nach der Kamera, die sie gerade zeigt (geteilt: nach ihrer eigenen).
        const eigene = zuZweit();
        for (let i = 0; i < aktive.length; i++) {
          const a = aktive[i];
          a.spieler.step(dt, a.eingabe, eigene ? teilung.yawFuer(i) : kamera.yaw);
          const e = a.spieler.ereignisse;
          for (let k = 0; k < e.length; k++) {
            audio.spiele(e[k]); // 'sprung', 'landen', 'flattern', 'zurueck', 'stampfen', 'autsch'
            // ins Wasser oder in den Abgrund gefallen: kostet Herzen
            if (e[k] === 'zurueck' && leben.schaden(a.spieler, leben.regeln.wasser)) ohnmacht(a.spieler);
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
        // Start und Schluss: Figuren stehen still, offene Käfige laufen zu Ende
        for (const s of alle) if (s.dabei) { s.step(dt, null, 0); s.ereignisse.length = 0; }
        freunde.step(dt, []);
        gegner.step(dt, []);
      }
    },
    render(alpha, dt) {
      if (mess) mess.nachLogik();
      zeit += dt;
      for (let i = spaeter.length - 1; i >= 0; i--) {
        spaeter[i].in -= dt;
        if (spaeter[i].in <= 0) spaeter.splice(i, 1)[0].tu();
      }
      for (const s of alle) if (s.dabei) s.render(alpha, dt, zeit);
      bewegeModelle(dt, alle); // Animationen der .glb-Modelle (nur mit ?modelle=1)
      const dreh = zustand === 'ende' ? 0.1 : 0; // in der Schluss-Szene kreist die Kamera langsam
      if (zustand === 'start') {
        kamera.update(dt, rundblick, 0.06);
      } else if (zuZweit()) {
        // In der Schluss-Szene wächst ein geteiltes Bild wieder zusammen.
        const spielt = zustand === 'spiel';
        teilung.update(dt, kameraPunkte, spielt ? aktive[0].eingabe.camX : dreh / 2, spielt ? aktive[1].eingabe.camX : dreh / 2,
          size.width, size.height, spielt);
      } else {
        let camX = dreh;
        if (zustand === 'spiel') for (const a of aktive) camX += a.eingabe.camX;
        kamera.update(dt, kameraPunkte, Math.max(-1, Math.min(1, camX)));
      }
      welt.bild(zeit, camera.position);
      freunde.render(dt, zeit, kameraPunkte);
      gegner.render(dt, zeit);
      leben.render(zeit);
      if (boss) boss.render(dt, zeit);
      const geteilt = zuZweit() && teilung.anteil > 0;
      male(scene, camera, geteilt ? teilung.kameras : null);
      // Nach dem Zeichnen, damit Sprechblasen und Hinweis zu den Kameras dieses Bildes passen
      anzeige.update(dt, zustand === 'spiel' ? freunde.hinweise : null, KAEFIG_HOEHE + 1.1, geteilt ? teilung : null);
      teilAnzeige.zeige(
        geteilt ? teilung.anteil : 0,
        geteilt ? aktive[teilung.links].spieler.name : '',
        geteilt ? aktive[1 - teilung.links].spieler.name : '',
      );
      if (debug) debug.bild(performance.now());
      if (mess) mess.bildEnde();
    },
  });

  document.getElementById('meldung').hidden = true;
  if (mess) {
    starteSpiel('2');
    hilfe.hidden = true; // die Tastaturhilfe gibt es am Fernseher nicht, sie würde die Messung verändern
    mess.stelleAuf(aktive);
  } else if (START === 'ente' || START === 'hase' || START === '2') starteSpiel(START);
  else zeigeStart();
  loop.start();
}

start().catch((fehler) => {
  console.error(fehler);
  zeigeMeldung('Ups, das Spiel konnte nicht starten.\n' + fehler.message);
});
