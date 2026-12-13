// Einstieg der Laptop-Version. Stand: Grundgerüst und Probebühne für die Figuren.
// URL-Schalter: ?debug=1 zeigt FPS, Draw Calls und Dreiecke. ?q=low ohne Schatten und Post-Processing.
// ?probe=figuren zeigt Emmi und Hugo auf der Probebühne (solange der Hof noch nicht steht, ist das der Start).
import * as THREE from 'three';
import { createRenderer } from './engine/renderer.js';
import { createLoop } from './engine/loop.js';
import { createInput } from './engine/eingabe.js';
import { createLicht } from './engine/licht.js';
import { createProbe } from './game/probe.js';

const params = new URLSearchParams(location.search);
const DEBUG = params.get('debug') === '1';
const LOW = params.get('q') === 'low';

const ladeEl = document.getElementById('laden');
const balken = document.getElementById('ladebalken');
const fortschritt = (anteil) => { if (balken) balken.style.width = Math.round(anteil * 100) + '%'; };
fortschritt(0.2);

const canvas = document.getElementById('spiel');
const { renderer, size, zeichne, onResize } = createRenderer(canvas, { low: LOW });
const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(38, size.aspect, 0.1, 600);
onResize((s) => { camera.aspect = s.aspect; camera.updateProjectionMatrix(); });
const eingabe = createInput();
const licht = createLicht(scene, renderer, { bereich: 8, low: LOW });
fortschritt(0.6);

const buehne = createProbe({ scene, camera, licht, eingabe, hinweisEl: document.getElementById('hinweis') });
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

if (DEBUG) window.__laptop = { THREE, renderer, scene, camera, licht, buehne, eingabe };
