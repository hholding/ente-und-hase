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
  const size = { width: BREITE, height: HOEHE, aspect: BREITE / HOEHE };
  const listeners = [];

  function resize() {
    if (high) {
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      size.width = Math.max(1, canvas.clientWidth);
      size.height = Math.max(1, canvas.clientHeight);
    } else {
      renderer.setPixelRatio(1);
      size.width = BREITE;
      size.height = HOEHE;
    }
    renderer.setSize(size.width, size.height, false);
    size.aspect = size.width / size.height;
    for (const fn of listeners) fn(size);
  }

  if (high) window.addEventListener('resize', resize);
  resize();

  return {
    renderer,
    size,
    onResize(fn) { listeners.push(fn); fn(size); },
  };
}
