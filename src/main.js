// Einstieg: lädt die Inhalte aus content/, baut Welt und Figuren und startet die Spielschleife.
import * as THREE from 'three';
import { createRenderer } from './engine/renderer.js';
import { createLoop } from './engine/loop.js';
import { createInput } from './engine/input.js';
import { createFollowCamera } from './engine/camera.js';
import { groundHeightAt } from './engine/collision.js';
import { createHost } from './engine/net.js';
import { baueWelt } from './game/welt.js';
import { Spieler } from './game/spieler.js';
import { leseStory } from './game/story.js';
import { createStart } from './game/start.js';
import { createDebug, zeigeMeldung } from './game/anzeige.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
const HIGH = params.get('q') === 'high';
// ?start=ente, ?start=hase oder ?start=2 überspringt den Startbildschirm.
const START = params.get('start');
// Auf dem Fernseher fest 30 Bilder pro Sekunde (siehe AGENTS.md). ?fps=60 hebt die Grenze auf.
const TV = /Silk|AFT/.test(navigator.userAgent) || params.get('tv') === '1';
const MAX_FPS = TV && params.get('fps') !== '60' ? 30 : 0;

if (HIGH) document.body.classList.add('q-high');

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
  const [level, figurenDaten, storyText] = await Promise.all([
    ladeJson('content/level1.json'),
    ladeJson('content/figuren.json'),
    ladeText('content/story.md').catch(() => ''),
  ]);
  const story = leseStory(storyText);

  const canvas = document.getElementById('spiel');
  const { renderer, size, onResize } = createRenderer(canvas, { high: HIGH });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, size.aspect, 0.1, 220);
  onResize((s) => { camera.aspect = s.aspect; camera.updateProjectionMatrix(); });

  const welt = baueWelt(level, scene);
  const input = createInput();
  const host = createHost(input);
  const kamera = createFollowCamera(camera);

  const ente = new Spieler('ente', figurenDaten.ente, welt);
  const hase = new Spieler('hase', figurenDaten.hase, welt);
  const alle = [ente, hase];
  for (const s of alle) scene.add(s.modell.wurzel, s.schatten);

  // ---------- Spielzustand ----------
  let zustand = 'start'; // 'start' | 'spiel'
  let aktive = [];       // wer mitspielt: { spieler, eingabe }
  let kameraPunkte = [];
  // Auf dem Startbildschirm kreist die Kamera langsam über der Welt
  const rundblick = [{ x: -13, y: 0, z: 2 }, { x: 13, y: 0, z: 2 }];

  const raumecke = document.getElementById('raumecke');
  const hilfe = document.getElementById('hilfe');

  const startschirm = createStart({
    figuren: figurenDaten,
    anfangstext: story.anfang,
    host,
    input,
    istTv: TV,
    onStart: starteSpiel,
  });

  function starteSpiel(modus) {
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
    kameraPunkte = aktive.map((a) => a.spieler.modell.wurzel.position);
    kamera.yaw = 0;
    kamera.springe();
    host.setRollen(startschirm.rollenFuer(modus));
    startschirm.zeige(false);
    raumecke.textContent = 'Handy dazu? Raum ' + host.code;
    raumecke.hidden = false;
    if (!TV && !host.verbunden(0)) {
      hilfe.textContent = aktive.length === 1
        ? 'Laufen: WASD oder Pfeile · Springen: Leertaste oder Enter · Kamera: Q und R'
        : 'Ente: WASD + Leertaste · Hase: Pfeile + Enter · Kamera: Q und R';
      hilfe.classList.remove('weg');
      hilfe.hidden = false;
      setTimeout(() => hilfe.classList.add('weg'), 10000);
    }
    zustand = 'spiel';
    if (window.__spiel) window.__spiel.aktive = aktive;
  }

  function zeigeStart() {
    zustand = 'start';
    aktive = [];
    for (const s of alle) { s.zuruecksetzen(); s.modell.wurzel.visible = true; s.dabei = true; }
    kamera.springe();
    raumecke.hidden = true;
    hilfe.hidden = true;
    startschirm.zeige(true);
  }

  const debug = DEBUG ? createDebug(document.getElementById('debug'), renderer) : null;
  if (DEBUG) window.__spiel = { groundHeightAt, ente, hase, aktive, input, host, kamera, welt, renderer, scene, debug, starteSpiel, zeigeStart, zustand: () => zustand };

  let zeit = 0;
  let bild = 0;
  const loop = createLoop({
    maxFps: MAX_FPS,
    before() {
      const jetzt = performance.now();
      input.update();
      host.update(jetzt);
      if (zustand === 'start') {
        startschirm.update();
        if ((bild++ & 31) === 0) startschirm.auffrischen();
      }
    },
    step(dt) {
      if (zustand === 'spiel') {
        for (const a of aktive) {
          a.spieler.step(dt, a.eingabe, kamera.yaw);
          a.spieler.ereignisse.length = 0;
        }
      } else {
        for (const s of alle) { s.step(dt, null, 0); s.ereignisse.length = 0; }
      }
    },
    render(alpha, dt) {
      zeit += dt;
      for (const s of alle) if (s.dabei) s.render(alpha, dt, zeit);
      if (zustand === 'spiel') {
        let camX = 0;
        for (const a of aktive) camX += a.eingabe.camX;
        kamera.update(dt, kameraPunkte, Math.max(-1, Math.min(1, camX)));
      } else {
        kamera.update(dt, rundblick, 0.06);
      }
      renderer.render(scene, camera);
      if (debug) debug.bild(performance.now());
    },
  });

  document.getElementById('meldung').hidden = true;
  if (START === 'ente' || START === 'hase' || START === '2') starteSpiel(START);
  else zeigeStart();
  loop.start();
}

start().catch((fehler) => {
  console.error(fehler);
  zeigeMeldung('Ups, das Spiel konnte nicht starten.\n' + fehler.message);
});
