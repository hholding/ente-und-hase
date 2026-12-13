// Renderer der Laptop-Version: volle Fenstergröße, Kantenglättung, weiche Schatten.
// ?q=low schaltet Schatten und Post-Processing ab (Notschalter aus laptop/AGENTS.md).
import * as THREE from 'three';

export function createRenderer(canvas, { low = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', stencil: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping; // hält die Farben kräftig, ohne dass Helles ausfrisst
  renderer.toneMappingExposure = 1.0;
  renderer.shadowMap.enabled = !low;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.info.autoReset = false; // beim geteilten Bild zählen beide Durchläufe zusammen
  const size = { width: 1, height: 1, aspect: 1 };
  const listeners = [];

  function resize() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, low ? 1 : 2));
    size.width = Math.max(1, canvas.clientWidth);
    size.height = Math.max(1, canvas.clientHeight);
    size.aspect = size.width / size.height;
    renderer.setSize(size.width, size.height, false);
    for (const fn of listeners) fn(size);
  }
  window.addEventListener('resize', resize);
  resize();

  // haelften: die zwei Kameras des geteilten Bildes (links, rechts), sonst leer.
  function zeichne(scene, camera, haelften) {
    renderer.info.reset();
    if (!haelften) { renderer.render(scene, camera); return; }
    const links = Math.floor(size.width / 2);
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, links, size.height);
    renderer.setScissor(0, 0, links, size.height);
    renderer.render(scene, haelften[0]);
    renderer.setViewport(links, 0, size.width - links, size.height);
    renderer.setScissor(links, 0, size.width - links, size.height);
    renderer.shadowMap.autoUpdate = false; // die Schatten der linken Hälfte gelten auch rechts
    renderer.render(scene, haelften[1]);
    renderer.shadowMap.autoUpdate = true;
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.width, size.height);
  }

  return { renderer, size, low, zeichne, onResize(fn) { listeners.push(fn); fn(size); } };
}
