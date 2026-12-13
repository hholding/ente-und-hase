// Renderer: intern fest 1280x720, per CSS auf Vollbild skaliert (siehe AGENTS.md).
// Mit ?q=high rendert der Laptop in voller Fenstergröße.
import * as THREE from 'three';

export const BREITE = 1280;
export const HOEHE = 720;

export function createRenderer(canvas, { high = false } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: high,
    powerPreference: 'high-performance',
    stencil: false,
  });
  // Wir setzen den Zähler selbst zurück, damit ?debug=1 beim geteilten Bild beide Durchläufe zusammenzählt.
  renderer.info.autoReset = false;
  const size = { width: BREITE, height: HOEHE, aspect: BREITE / HOEHE };
  const listeners = [];

  function setze(breite, hoehe) {
    size.width = breite;
    size.height = hoehe;
    renderer.setSize(size.width, size.height, false);
    size.aspect = size.width / size.height;
    for (const fn of listeners) fn(size);
  }

  function resize() {
    if (high) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      setze(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight));
    } else {
      renderer.setPixelRatio(1);
      setze(BREITE, HOEHE);
    }
  }

  if (high) window.addEventListener('resize', resize);
  resize();

  // Ein Bild zeichnen. haelften: die zwei Kameras des geteilten Bildes (links, rechts), sonst leer.
  // Geteilt sind es zwei Durchläufe im selben Canvas, jede Hälfte 640x720.
  function zeichne(scene, camera, haelften) {
    renderer.info.reset();
    if (!haelften) {
      renderer.render(scene, camera);
      return;
    }
    const links = Math.floor(size.width / 2);
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, links, size.height);
    renderer.setScissor(0, 0, links, size.height);
    renderer.render(scene, haelften[0]);
    renderer.setViewport(links, 0, size.width - links, size.height);
    renderer.setScissor(links, 0, size.width - links, size.height);
    renderer.render(scene, haelften[1]);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.width, size.height);
  }

  return {
    renderer,
    size,
    zeichne,
    // Interne Auflösung von Hand setzen. Nur für den Messlauf (?mess=1), das CSS skaliert weiter auf Vollbild.
    setzeAufloesung(breite, hoehe) { setze(Math.max(1, Math.round(breite)), Math.max(1, Math.round(hoehe))); },
    onResize(fn) { listeners.push(fn); fn(size); },
  };
}
