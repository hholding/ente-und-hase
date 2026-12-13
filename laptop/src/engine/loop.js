// Kopie aus der TV-Version (src/engine/loop.js, Stand 13.12.2026). Auf dem Laptop ohne Bildgrenze.
// Spielschleife: Logik läuft in festen Schritten (60 pro Sekunde), das Rendern ist davon
// entkoppelt. Auf dem Fire TV Stick (30 Bilder) laufen also zwei Logikschritte pro Bild.
// before(bildzeit): einmal pro Bild vor der Logik (Eingabe lesen), bildzeit ist der Zeitstempel
// des Bildes aus requestAnimationFrame. step(dt): ein Logikschritt.
// render(alpha, sekundenSeitLetztemBild): ein Bild zeichnen.
// maxFps: 30 auf dem Fernseher, damit das Bild gleichmäßig läuft (0 = keine Grenze).
export function createLoop({ before, step, render, hz = 60, maxSteps = 5, maxFps = 0 }) {
  const dt = 1 / hz;
  let acc = 0;
  let last = 0;
  let running = false;
  // 4 ms Luft, damit bei 60 Hz genau jedes zweite Bild gezeichnet wird
  const minAbstand = maxFps > 0 ? 1000 / maxFps - 4 : 0;

  function frame(now) {
    if (!running) return;
    requestAnimationFrame(frame);
    if (now - last < minAbstand) return;
    let elapsed = (now - last) / 1000;
    last = now;
    if (elapsed < 0) elapsed = 0;
    if (elapsed > 0.25) elapsed = 0.25; // Tab war im Hintergrund
    acc += elapsed;
    if (before) before(now);
    let n = 0;
    while (acc >= dt && n < maxSteps) {
      step(dt);
      acc -= dt;
      n++;
    }
    if (acc >= dt) acc = 0; // Gerät kommt nicht hinterher: Rest verwerfen statt aufstauen
    // alpha: wie weit wir zwischen dem letzten und dem nächsten Logikschritt sind (0 bis 1)
    render(acc / dt, elapsed);
  }

  return {
    dt,
    start() {
      if (running) return;
      running = true;
      last = performance.now();
      requestAnimationFrame(frame);
    },
    stop() { running = false; },
  };
}
