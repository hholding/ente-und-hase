// Einstieg der Laptop-Version. Stand: der Mühlenhof als Rundblick, dazu die Probebühne für die Figuren.
// URL-Schalter: ?debug=1 zeigt FPS, Draw Calls und Dreiecke. ?q=low ohne Schatten und Post-Processing.
// ?probe=figuren zeigt Emmi und Hugo auf der Probebühne.
import * as THREE from 'three';
import { createRenderer } from './engine/renderer.js';
import { createLoop } from './engine/loop.js';
import { createInput } from './engine/eingabe.js';
import { createLicht } from './engine/licht.js';
import { createProbe } from './game/probe.js';
import { createWelt } from './game/welt.js';
import { createHofblick } from './game/hofblick.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
const LOW = params.get('q') === 'low';
const PROBE = params.get('probe') === 'figuren';

const ladeEl = document.getElementById('laden');
const balken = document.getElementById('ladebalken');
const fortschritt = (anteil) => { if (balken) balken.style.width = Math.round(anteil * 100) + '%'; };
fortschritt(0.2);

const PROBE_FOV = new URLSearchParams(location.search).get('probe') === 'figuren' ? 38 : 46;
const canvas = document.getElementById('spiel');
const { renderer, size, zeichne, onResize } = createRenderer(canvas, { low: LOW });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(PROBE_FOV, size.aspect, 0.1, 600);
onResize((s) => { camera.aspect = s.aspect; camera.updateProjectionMatrix(); });
const eingabe = createInput();
const licht = createLicht(scene, renderer, { bereich: PROBE ? 8 : 36, karte: PROBE ? 2048 : 4096, low: LOW });
fortschritt(0.4);

const hinweisEl = document.getElementById('hinweis');
let buehne, welt = null;
if (PROBE) {
  buehne = createProbe({ scene, camera, licht, eingabe, hinweisEl });
} else {
  const antwort = await fetch('content/level1.json');
  if (!antwort.ok) throw new Error('content/level1.json konnte nicht geladen werden (' + antwort.status + ')');
  const level = await antwort.json();
  fortschritt(0.6);
  welt = createWelt({ scene, level, low: LOW });
  fortschritt(0.9);
  buehne = createHofblick({ scene, camera, licht, eingabe, welt, hinweisEl });
}
fortschritt(1);

// Anzeige für ?debug=1
const debugEl = document.getElementById('debug');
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
    buehne.render(dt, zeit);
    zeichne(scene, camera, null);
    if (DEBUG) zeigeDebug();
  },
});
loop.start();
requestAnimationFrame(() => { if (ladeEl) ladeEl.hidden = true; });

if (DEBUG) window.__laptop = { THREE, renderer, scene, camera, licht, buehne, eingabe, welt };
