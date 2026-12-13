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

// Anzeige im Spiel: Zähler oben, Sprechblasen, Hinweis am Käfig.
// Sprechblasen und Hinweis hängen an einem Punkt in der 3D-Welt und wandern mit.
export function createAnzeige(camera, Vector3) {
  const zaehler = document.getElementById('zaehler');
  const zaehlerText = document.getElementById('zaehlertext');
  const zaehlerPunkte = document.getElementById('zaehlerpunkte');
  const hinweis = document.getElementById('hinweis');
  const blasen = Array.from(document.querySelectorAll('.blase')).map((el) => ({
    el, name: el.querySelector('.wer'), text: el.querySelector('.was'), rest: 0, punkt: null, hoehe: 0,
  }));
  const v = new Vector3();

  // Setzt ein Element über einen Punkt der Welt. Liefert false, wenn der Punkt hinter der Kamera liegt.
  function haenge(el, punkt, hoehe) {
    v.set(punkt.x, punkt.y + hoehe, punkt.z).project(camera);
    if (v.z > 1 || v.z < -1) return false;
    const links = Math.max(12, Math.min(88, (v.x * 0.5 + 0.5) * 100));
    const oben = Math.max(14, Math.min(92, (-v.y * 0.5 + 0.5) * 100));
    el.style.left = links.toFixed(2) + '%';
    el.style.top = oben.toFixed(2) + '%';
    return true;
  }

  return {
    zeigeZaehler(an) { zaehler.hidden = !an; },

    setzeZaehler(befreit, gesamt) {
      zaehlerText.textContent = 'Freunde ' + befreit + ' / ' + gesamt;
      zaehlerPunkte.textContent = '●'.repeat(befreit) + '○'.repeat(Math.max(0, gesamt - befreit));
    },

    // punkt: Objekt mit x, y, z, das sich bewegen darf (zum Beispiel modell.wurzel.position)
    sage(punkt, hoehe, name, text, sekunden) {
      // dieselbe Figur spricht in ihrer alten Blase weiter, sonst die Blase, die am ehesten frei ist
      let b = blasen.find((x) => x.rest > 0 && x.punkt === punkt);
      if (!b) b = blasen.reduce((a, x) => (x.rest < a.rest ? x : a), blasen[0]);
      b.punkt = punkt; b.hoehe = hoehe; b.rest = sekunden;
      b.name.textContent = name;
      b.text.textContent = text;
    },

    leere() {
      for (const b of blasen) { b.rest = 0; b.el.hidden = true; }
      hinweis.hidden = true;
    },

    // Einmal pro Bild. hinweisPunkt: Käfig, vor dem jemand steht (oder null).
    update(dt, hinweisPunkt, hinweisHoehe) {
      for (const b of blasen) {
        if (b.rest <= 0) continue;
        b.rest -= dt;
        b.el.hidden = b.rest <= 0 || !haenge(b.el, b.punkt, b.hoehe);
      }
      hinweis.hidden = !hinweisPunkt || !haenge(hinweis, hinweisPunkt, hinweisHoehe);
    },
  };
}
