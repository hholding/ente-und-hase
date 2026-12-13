// Einstieg: lädt die Inhalte aus content/, baut Welt und Figuren und startet die Spielschleife.
import * as THREE from 'three';
import { createRenderer } from './engine/renderer.js';
import { createLoop } from './engine/loop.js';
import { createInput } from './engine/input.js';
import { createFollowCamera } from './engine/camera.js';
import { groundHeightAt } from './engine/collision.js';
import { baueWelt } from './game/welt.js';
import { Spieler } from './game/spieler.js';
import { createDebug, zeigeMeldung } from './game/anzeige.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
const HIGH = params.get('q') === 'high';
// ?start=ente oder ?start=hase: allein spielen. Ohne Angabe: zu zweit.
const START = params.get('start');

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
  const [level, figurenDaten] = await Promise.all([
    ladeJson('content/level1.json'),
    ladeJson('content/figuren.json'),
  ]);

  const canvas = document.getElementById('spiel');
  const { renderer, size, onResize } = createRenderer(canvas, { high: HIGH });
  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(55, size.aspect, 0.1, 220);
  onResize((s) => { camera.aspect = s.aspect; camera.updateProjectionMatrix(); });

  const welt = baueWelt(level, scene);
  const input = createInput();
  const kamera = createFollowCamera(camera);

  const ente = new Spieler('ente', figurenDaten.ente, welt);
  const hase = new Spieler('hase', figurenDaten.hase, welt);

  // Wer spielt mit? Allein hört die eine Figur auf alle Eingabegeräte.
  let aktive;
  if (START === 'ente') aktive = [{ spieler: ente, eingabe: input.all }];
  else if (START === 'hase') aktive = [{ spieler: hase, eingabe: input.all }];
  else aktive = [{ spieler: ente, eingabe: input.players[0] }, { spieler: hase, eingabe: input.players[1] }];
  for (const a of aktive) scene.add(a.spieler.modell.wurzel, a.spieler.schatten);
  const kameraPunkte = aktive.map((a) => a.spieler.modell.wurzel.position);

  const debug = DEBUG ? createDebug(document.getElementById('debug'), renderer) : null;
  if (DEBUG) window.__spiel = { groundHeightAt, ente, hase, aktive, input, kamera, welt, renderer, scene, debug };

  const hilfe = document.getElementById('hilfe');
  hilfe.textContent = aktive.length === 1
    ? 'Laufen: WASD oder Pfeile · Springen: Leertaste oder Enter · Kamera: Q und R'
    : 'Ente: WASD + Leertaste · Hase: Pfeile + Enter · Kamera: Q und R';
  hilfe.hidden = false;
  setTimeout(() => hilfe.classList.add('weg'), 12000);

  let zeit = 0;
  const loop = createLoop({
    before() { input.update(); },
    step(dt) {
      for (const a of aktive) {
        a.spieler.step(dt, a.eingabe, kamera.yaw);
        a.spieler.ereignisse.length = 0;
      }
    },
    render(alpha, dt) {
      zeit += dt;
      let camX = 0;
      for (const a of aktive) {
        a.spieler.render(alpha, dt, zeit);
        camX += a.eingabe.camX;
      }
      kamera.update(dt, kameraPunkte, Math.max(-1, Math.min(1, camX)));
      renderer.render(scene, camera);
      if (debug) debug.bild(performance.now());
    },
  });

  document.getElementById('meldung').hidden = true;
  loop.start();
}

start().catch((fehler) => {
  console.error(fehler);
  zeigeMeldung('Ups, das Spiel konnte nicht starten.\n' + fehler.message);
});
