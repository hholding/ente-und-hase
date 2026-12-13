// Alles, was als Schrift über dem Spielbild liegt (HTML, nicht 3D).

// ?debug=1: FPS und Draw Calls oben links, zweimal pro Sekunde aktualisiert.
export function createDebug(el, renderer) {
  let bilder = 0;
  let seit = performance.now();
  const werte = { fps: 0, drawCalls: 0, dreiecke: 0 };
  el.hidden = false;
  return {
    werte,
    bild(jetzt) {
      bilder++;
      if (jetzt - seit < 500) return;
      werte.fps = Math.round((bilder * 1000) / (jetzt - seit));
      werte.drawCalls = renderer.info.render.calls;
      werte.dreiecke = renderer.info.render.triangles;
      el.textContent = werte.fps + ' FPS · ' + werte.drawCalls + ' Draw Calls · ' + werte.dreiecke + ' Dreiecke';
      bilder = 0;
      seit = jetzt;
    },
  };
}

// Große Meldung mitten im Bild, zum Beispiel bei einem Tippfehler in einer content-Datei.
export function zeigeMeldung(text) {
  const el = document.getElementById('meldung');
  el.textContent = text;
  el.hidden = false;
}
