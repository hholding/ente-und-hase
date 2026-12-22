// Renderer: mit fester Auflösung intern 1280x720, am Fernseher 960x540, per CSS auf Vollbild skaliert
// (siehe AGENTS.md). Mit high (außerhalb des Fernsehers der Normalfall, main.js) rendert er in voller
// Fenstergröße mit Kantenglättung. Schafft der Grafikchip das nicht flüssig, sinkt die Auflösung von selbst.
import * as THREE from 'three';

export const BREITE = 1280;
export const HOEHE = 720;

// Schutz für schwache Grafikchips bei voller Auflösung: Dauert ein Bild im Mittel länger als
// LANGSAM_MS (weniger als rund 52 Bilder pro Sekunde), sinkt die Auflösung um eine Stufe,
// höchstens bis zur Pixelzahl von 1280x720. Hoch geht sie erst wieder, wenn das Fenster seine Größe ändert.
const LANGSAM_MS = 19;
const MESSFENSTER_MS = 2000;  // so lange wird gemittelt
const RUHE_MS = 3000;         // nach dem Start und nach jeder Änderung erst einmal abwarten (Laden, Shader)
const STUFE = 0.8;            // Faktor je Kante pro Stufe
// Am Fernseher: 960x540 wird auf 1920x1080 genau verdoppelt (main.js wählt, ?q=720 schaltet zurück)
export const TV_BREITE = 960;
export const TV_HOEHE = 540;

// high: volle Fenstergröße mit Kantenglättung. schutz: Auflösung senken, wenn es ruckelt (nur mit high).
export function createRenderer(canvas, { high = false, schutz = false, glatt = high, breite = BREITE, hoehe = HOEHE } = {}) {
  const renderer = new THREE.WebGLRenderer({
    canvas,
    antialias: glatt, // die Stufe "hoch" glättet selbst (src/hoch/nachbild.js)
    powerPreference: 'high-performance',
    stencil: false,
  });
  // Wir setzen den Zähler selbst zurück, damit ?debug=1 beim geteilten Bild beide Durchläufe zusammenzählt.
  renderer.info.autoReset = false;
  const size = { width: breite, height: hoehe, aspect: breite / hoehe };
  const listeners = [];

  function setze(b, h) {
    size.width = b;
    size.height = h;
    renderer.setSize(size.width, size.height, false);
    size.aspect = size.width / size.height;
    for (const fn of listeners) fn(size);
  }

  let anteil = 1;      // Anteil der vollen Auflösung je Kante (1 = voll)
  let ruheBis = 0, summe = 0, bilder = 0, letztesBild = 0;

  function stelleEin() {
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2) * anteil);
    setze(Math.max(1, canvas.clientWidth), Math.max(1, canvas.clientHeight));
    ruheBis = performance.now() + RUHE_MS;
    summe = 0; bilder = 0;
  }

  // Einmal pro Bild (nur mit schutz): Bildzeit mitteln und notfalls eine Stufe heruntergehen.
  function pruefeTempo(jetzt) {
    const ms = jetzt - letztesBild;
    letztesBild = jetzt;
    // Pausen (Tab im Hintergrund, Laden) zählen nicht
    if (jetzt < ruheBis || ms > 100 || document.visibilityState !== 'visible') { summe = 0; bilder = 0; return; }
    summe += ms; bilder++;
    if (summe < MESSFENSTER_MS) return;
    const mittel = summe / bilder;
    summe = 0; bilder = 0;
    if (mittel <= LANGSAM_MS) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const kleinster = Math.min(1, Math.sqrt((BREITE * HOEHE) / (size.width * dpr * size.height * dpr)));
    if (anteil <= kleinster) return;
    anteil = Math.max(kleinster, anteil * STUFE);
    stelleEin();
  }

  function resize() {
    if (high) {
      anteil = 1;
      stelleEin();
    } else {
      renderer.setPixelRatio(1);
      setze(breite, hoehe);
    }
  }

  if (high) window.addEventListener('resize', resize);
  resize();

  // Ein Bild zeichnen. haelften: die zwei Kameras des geteilten Bildes (links, rechts), sonst leer.
  // Geteilt sind es zwei Durchläufe im selben Canvas, jede Hälfte halb so breit (640x720, am Fernseher 480x540).
  // vorKamera(kamera): wird vor jedem Durchlauf gerufen (der Himmel sitzt um die Kamera).
  let maler = null; // Stufe "hoch": src/hoch/index.js zeichnet, mit Nachbild
  function zeichne(scene, camera, haelften, vorKamera) {
    if (high && schutz) pruefeTempo(performance.now());
    renderer.info.reset();
    if (maler) { maler(scene, camera, haelften, vorKamera); return; }
    if (!haelften) {
      if (vorKamera) vorKamera(camera);
      renderer.render(scene, camera);
      return;
    }
    const links = Math.floor(size.width / 2);
    renderer.setScissorTest(true);
    renderer.setViewport(0, 0, links, size.height);
    renderer.setScissor(0, 0, links, size.height);
    if (vorKamera) vorKamera(haelften[0]);
    renderer.render(scene, haelften[0]);
    renderer.setViewport(links, 0, size.width - links, size.height);
    renderer.setScissor(links, 0, size.width - links, size.height);
    if (vorKamera) vorKamera(haelften[1]);
    renderer.render(scene, haelften[1]);
    renderer.setScissorTest(false);
    renderer.setViewport(0, 0, size.width, size.height);
  }

  return {
    renderer,
    size,
    zeichne,
    setzeMaler(fn) { maler = fn; },
    // Interne Auflösung von Hand setzen. Nur für den Messlauf (?mess=1), das CSS skaliert weiter auf Vollbild.
    setzeAufloesung(b, h) { setze(Math.max(1, Math.round(b)), Math.max(1, Math.round(h))); },
    onResize(fn) { listeners.push(fn); fn(size); },
  };
}
