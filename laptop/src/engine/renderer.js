// Renderer der Laptop-Version: volle Fenstergröße, Kantenglättung, weiche Schatten.
// ?q=low schaltet Schatten und Post-Processing ab (Notschalter aus laptop/AGENTS.md).
import * as THREE from 'three';
import { STIL } from './stil.js';
import { createNachbild } from './nachbild.js';

export function createRenderer(canvas, { low = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: !STIL.nachbild /* sonst glättet das Zwischenbild */, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // hält die Farben kräftig, ohne dass Helles ausfrisst
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.info.autoReset = false; // beim geteilten Bild zählen beide Durchläufe zusammen
  const nachbild = STIL.nachbild ? createNachbild(renderer) : null; // Bloom und Tiefenunschärfe
  const size = { width: 1, height: 1, aspect: 1 };
  let stufe = 1, langsam = 0, letztes = 0, bilder = 0; // automatisches Absenken der Auflösung
  const listeners = [];

  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 2) * stufe);
    size.width = Math.max(1, canvas.clientWidth);
    size.height = Math.max(1, canvas.clientHeight);
    size.aspect = size.width / size.height;
    renderer.setSize(size.width, size.height, false);
    if (nachbild) nachbild.setzeGroesse(canvas.width, canvas.height);
    for (const fn of listeners) fn(size);
  }
  window.addEventListener('resize', resize);
  resize();

  // Schafft das Gerät den neuen Look nicht mit 55 Bildern pro Sekunde (etwa ein Bildschirm mit doppelter Punktdichte),
  // sinkt die Auflösung nach drei langsamen Sekunden um eine Stufe. ?q=high hält sie fest.
  const fest = !nachbild || new URLSearchParams(location.search).get('q') === 'high';
  function passeAn() {
    const jetzt = performance.now();
    bilder++;
    if (jetzt - letztes < 1000) return;
    const fps = (bilder * 1000) / (jetzt - letztes), luecke = jetzt - letztes > 1500;
    letztes = jetzt; bilder = 0;
    langsam = !luecke && fps < 55 ? langsam + 1 : 0;
    if (langsam < 3 || stufe < 0.6 || document.hidden) return;
    langsam = 0; stufe *= 0.85;
    resize();
  }

  // haelften: die zwei Kameras des geteilten Bildes (links, rechts), sonst leer.
  // vorBild(kamera): kommt vor jedem Durchlauf dran, etwa um ferne Pflanzen auszudünnen.
  function zeichne(scene, camera, haelften, vorBild = null) {
    renderer.info.reset();
    if (!fest) passeAn();
    if (nachbild) {
      const b = canvas.width, l = Math.floor(b / 2);
      nachbild.zeichne(scene, haelften ? [{ kamera: haelften[0], x: 0, breite: l }, { kamera: haelften[1], x: l, breite: b - l }] : [{ kamera: camera, x: 0, breite: b }], vorBild);
      return;
    }
    if (vorBild) vorBild(haelften ? haelften[0] : camera);
    if (!haelften) { renderer.render(scene, camera); return; }
    const links = Math.floor(size.width / 2);
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, links, size.height);
    renderer.setScissor(0, 0, links, size.height);
    renderer.render(scene, haelften[0]);
    renderer.setViewport(links, 0, size.width - links, size.height);
    renderer.setScissor(links, 0, size.width - links, size.height);
    renderer.shadowMap.autoUpdate = false; // die Schatten der linken Hälfte gelten auch rechts
    if (vorBild) vorBild(haelften[1]);
    renderer.render(scene, haelften[1]);
    renderer.shadowMap.autoUpdate = true;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.width, size.height);
  }

  return { renderer, size, low, zeichne, nachbild, onResize(fn) { listeners.push(fn); fn(size); } };
}
