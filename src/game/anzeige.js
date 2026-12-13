// Alles, was als Schrift über dem Spielbild liegt (HTML, nicht 3D).

const MAX_DRAW_CALLS = 150; // Budget aus AGENTS.md

// ?debug=1: FPS und Draw Calls oben links, zweimal pro Sekunde aktualisiert.
// Im geteilten Bild sind es die Draw Calls beider Hälften zusammen. Über dem Budget wird die Anzeige rot.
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
      el.classList.toggle('zuviel', werte.drawCalls > MAX_DRAW_CALLS);
      bilder = 0;
      seit = jetzt;
    },
  };
}

// Geteiltes Bild: helle Trennlinie in der Mitte, oben in jeder Hälfte klein der Name der Figur.
export function createSplitAnzeige(el) {
  const namen = el.querySelectorAll('.haelftenname');
  let gezeigt = 0;
  return {
    // staerke: 0 (ein Bild) bis 1 (ganz geteilt). Linie und Namen blenden damit ein und aus.
    // links, rechts: die Figuren der beiden Hälften (Spieler aus spieler.js) mit Name und Farbe des Skins
    zeige(staerke, links, rechts) {
      const s = Math.round(staerke * 50) / 50;
      if (s === gezeigt) return;
      if (gezeigt === 0 && links && rechts) {
        namen[0].textContent = links.name;
        namen[1].textContent = rechts.name;
        namen[0].style.setProperty('--farbe', links.farbe);
        namen[1].style.setProperty('--farbe', rechts.farbe);
      }
      gezeigt = s;
      el.style.opacity = s;
      el.hidden = s === 0;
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
  const hinweise = Array.from(document.querySelectorAll('.hinweis')); // einer je Figur
  const blasen = Array.from(document.querySelectorAll('.blase')).map((el) => ({
    el, name: el.querySelector('.wer'), text: el.querySelector('.was'), rest: 0, punkt: null, hoehe: 0,
  }));
  const v = new Vector3();

  // Setzt ein Element über einen Punkt der Welt. Liefert false, wenn der Punkt hinter der Kamera liegt.
  // teilung: das geteilte Bild aus engine/camera.js, solange es zu sehen ist, sonst null.
  // Geteilt erscheint das Element in der Hälfte der Figur, die dem Punkt am nächsten ist,
  // oder fest in "haelfte" (0 links, 1 rechts), wenn die angegeben ist.
  function haenge(el, punkt, hoehe, teilung, haelfte) {
    let cam = camera, anfang = 0, breite = 100, min = 12, max = 88;
    if (teilung) {
      const h = haelfte === undefined ? teilung.haelfteFuer(punkt) : haelfte, k = teilung.anteil;
      cam = teilung.kameras[h];
      anfang = h * 50; breite = 50;
      // der Rand wandert mit dem Übergang von "ganzes Bild" zu "nur diese Hälfte"
      min += (anfang + 16 - min) * k;
      max += (anfang + 34 - max) * k;
    }
    v.set(punkt.x, punkt.y + hoehe, punkt.z).project(cam);
    if (v.z > 1 || v.z < -1) return false;
    const links = Math.max(min, Math.min(max, anfang + (v.x * 0.5 + 0.5) * breite));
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
    // farbe: freiwillig, die Farbe der Figur als Punkt vor dem Namen
    sage(punkt, hoehe, name, text, sekunden, farbe) {
      // dieselbe Figur spricht in ihrer alten Blase weiter, sonst die Blase, die am ehesten frei ist
      let b = blasen.find((x) => x.rest > 0 && x.punkt === punkt);
      if (!b) b = blasen.reduce((a, x) => (x.rest < a.rest ? x : a), blasen[0]);
      b.punkt = punkt; b.hoehe = hoehe; b.rest = sekunden;
      b.name.textContent = name;
      b.name.classList.toggle('farbig', !!farbe);
      if (farbe) b.name.style.setProperty('--farbe', farbe);
      b.text.textContent = text;
    },

    leere() {
      for (const b of blasen) { b.rest = 0; b.el.hidden = true; }
      for (const el of hinweise) el.hidden = true;
    },

    // Einmal pro Bild. kaefige: je Figur der Käfig, vor dem sie steht (oder null), oder gar nichts.
    // Im geteilten Bild hängt jeder Hinweis in der Hälfte seiner Figur. Stehen beide am selben
    // Käfig, reicht ein Hinweis.
    update(dt, kaefige, hinweisHoehe, teilung) {
      for (const b of blasen) {
        if (b.rest <= 0) continue;
        b.rest -= dt;
        b.el.hidden = b.rest <= 0 || !haenge(b.el, b.punkt, b.hoehe, teilung);
      }
      for (let i = 0; i < hinweise.length; i++) {
        const k = kaefige ? kaefige[i] : null;
        const doppelt = !!k && i > 0 && k === kaefige[0];
        const haelfte = teilung ? (i === teilung.links ? 0 : 1) : undefined;
        hinweise[i].hidden = !k || doppelt || !haenge(hinweise[i], k, hinweisHoehe, teilung, haelfte);
      }
    },
  };
}
