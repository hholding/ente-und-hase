// Einstieg der Laptop-Version: der Mühlenhof und, mit ?level=boss1, die Arena des Kikeriki-Kaisers.
// URL-Schalter: ?debug=1 zeigt FPS, Draw Calls und Dreiecke. ?q=low ohne Schatten und Post-Processing.
// ?probe=figuren zeigt Emmi und Hugo auf der Probebühne. ?level=boss1 lädt die Boss-Arena,
// ?spieler=ente|hase|beide|tausch überspringt dort die Auswahl (so kommt man vom Mühlenhof herüber).
import * as THREE from 'three';
import { createRenderer } from './engine/renderer.js';
import { createLoop } from './engine/loop.js';
import { createInput } from './engine/eingabe.js';
import { createLicht } from './engine/licht.js';
import { createKlang } from './engine/klang.js';
import { createProbe } from './game/probe.js';
import { createWelt } from './game/welt.js';
import { createArena } from './game/arena.js';
import { createSpiel } from './game/spiel.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
const LOW = params.get('q') === 'low';
const PROBE = params.get('probe') === 'figuren';
const LEVEL = params.get('level') === 'boss1' ? 'boss1' : 'level1';

const ladeEl = document.getElementById('laden');
const balken = document.getElementById('ladebalken');
const fortschritt = (anteil) => { if (balken) balken.style.width = Math.round(anteil * 100) + '%'; };
fortschritt(0.2);

async function lade(pfad) {
  const antwort = await fetch(pfad);
  if (!antwort.ok) throw new Error(pfad + ' konnte nicht geladen werden (' + antwort.status + ')');
  return antwort.json();
}

// Ein Level wird beim Laden der Seite gebaut. Zum Wechseln lädt die Seite neu, wie in der TV-Version.
function gehe(level, wahl) {
  const p = new URLSearchParams();
  if (level) p.set('level', level);
  if (wahl) p.set('spieler', wahl);
  if (DEBUG) p.set('debug', '1');
  if (LOW) p.set('q', 'low');
  const anhang = p.toString();
  location.href = location.pathname + (anhang ? '?' + anhang : '');
}

const canvas = document.getElementById('spiel');
const { renderer, size, zeichne, onResize } = createRenderer(canvas, { low: LOW });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(PROBE ? 38 : 46, size.aspect, 0.1, 600);
onResize((s) => { camera.aspect = s.aspect; camera.updateProjectionMatrix(); });
const eingabe = createInput();
const licht = createLicht(scene, renderer, { bereich: PROBE ? 8 : LEVEL === 'boss1' ? 30 : 36, karte: PROBE ? 2048 : 4096, low: LOW });
fortschritt(0.4);

const id = (name) => document.getElementById(name);
let buehne, welt = null;
if (PROBE) {
  buehne = createProbe({ scene, camera, licht, eingabe, hinweisEl: id('hinweis') });
} else {
  const [level, figuren, dialoge] = await Promise.all([lade('content/' + LEVEL + '.json'), lade('content/figuren.json'), lade('content/dialoge.json')]);
  fortschritt(0.6);
  const istBoss = !!level.boss;
  welt = istBoss ? createArena({ scene, level }) : createWelt({ scene, level, low: LOW });
  fortschritt(0.85);
  if (istBoss) {
    id('startfrage').textContent = 'Wer tritt gegen den Kikeriki-Kaiser an?';
    id('startstory').textContent = 'Der Kikeriki-Kaiser bewacht das erste goldene Ei. Spring über seine Kräh-Wellen. Steckt sein Schnabel im Boden, spring ihm auf den Kopf.';
    id('startstand').hidden = true;
    id('startlink').textContent = 'Zurück: Mühlenhof';
    id('startlink').addEventListener('click', () => gehe(null, null));
  } else {
    id('startstory').textContent = (dialoge.story && dialoge.story.anfang) || '';
    id('startlink').addEventListener('click', () => gehe('boss1', null));
  }
  buehne = createSpiel({
    scene, camera, eingabe, welt, figuren, dialoge, licht, size, gehe,
    klang: createKlang(),
    wahl: istBoss ? params.get('spieler') : null,
    el: {
      hinweis: id('hinweis'), start: id('start'), teiler: id('teiler'), hud: id('herzen'), zaehler: id('zaehler'), boss: id('bossbalken'),
      blasen: id('blasen'), szene: id('szene'), szenentext: id('szenentext'), ende: id('ende'),
      weiter: id('weiter'), nochmal: id('nochmal'), zurueck: id('zurueck'),
      wer: id('wertext'), wertausch: id('wertausch'), zeile1: id('zeile1'), zeile2: id('zeile2'),
    },
  });
}
fortschritt(1);

// Anzeige für ?debug=1
const debugEl = id('debug');
let bilder = 0, seit = performance.now(), fps = 0;
function zeigeDebug() {
  bilder++;
  const jetzt = performance.now();
  if (jetzt - seit >= 500) { fps = Math.round((bilder * 1000) / (jetzt - seit)); bilder = 0; seit = jetzt; }
  const i = renderer.info.render;
  debugEl.textContent = fps + ' FPS · ' + i.calls + ' Draw Calls · ' + i.triangles + ' Dreiecke';
  debugEl.classList.toggle('rot', fps > 0 && fps < 50);
}
if (DEBUG) debugEl.hidden = false;

let zeit = 0;
const loop = createLoop({
  before() { eingabe.update(); },
  step(dt) { buehne.step(dt); },
  render(alpha, dt) {
    zeit += dt;
    buehne.render(dt, zeit, alpha);
    zeichne(scene, camera, buehne.haelften ? buehne.haelften() : null);
    if (buehne.nachBild) buehne.nachBild(dt);
    if (DEBUG) zeigeDebug();
  },
});
loop.start();
requestAnimationFrame(() => { if (ladeEl) ladeEl.hidden = true; });

if (DEBUG) window.__laptop = { THREE, renderer, scene, camera, licht, buehne, eingabe, welt };
