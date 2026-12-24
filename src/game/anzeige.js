// Alles, was als Schrift über dem Spielbild liegt (HTML, nicht 3D).

const MAX_DRAW_CALLS = 150; // Budget aus AGENTS.md

// ---------- Sparsame Anzeigen ----------
// Am Fire TV Stick kostet HTML über dem Spielbild Bildzeit (Messlauf vom 13.12.2026: 5,6 ms von 33,4).
// Sparsam heißt:
// - Sprechblasen und Hinweise wandern nur per transform (eigene Ebene, kein Layout, kein Neuzeichnen).
// - Geschrieben wird nur, wenn sich ein Wert wirklich ändert. Steht alles still, fasst kein Bild das DOM an.
// - Das CSS (body.sparsam am Ende von anzeige.css) verzichtet auf Schatten, Filter und
//   halbtransparente Flächen und gibt jeder Anzeige eine eigene kleine Ebene.
// Standard am Fernseher (main.js), ?anzeigen=voll schaltet zurück, ?anzeigen=sparsam schaltet es überall an.
let sparsam = false;
const beimUmschalten = [];
export function setzeSparsam(an) {
  if (!!an === sparsam) return;
  sparsam = !!an;
  document.body.classList.toggle('sparsam', sparsam);
  for (const fn of beimUmschalten) fn();
}

// ---------- Textgröße ----------
// Drei Stufen (Pause, Einstellung "schrift"). Alle Schriften in anzeige.css rechnen mit --s.
export const SCHRIFT = ['Normal', 'Groß', 'Sehr groß'], FAKTOR = [1, 1.22, 1.45]; let schrift = 1;
export function setzeSchrift(stufe) {
  schrift = FAKTOR[stufe] || 1; const b = document.getElementById('buehne'); b.style.setProperty('--s', schrift); b.style.setProperty('--slobby', (1 + (schrift - 1) * 0.5).toFixed(3)); b.classList.toggle('gross', schrift > 1);
}
// Ein ganzer Bildschirm (Menü, Start) passt sich ein: Ist er mit der gewählten Schrift zu hoch oder zu breit, wird nur er so viel kleiner, bis nichts abgeschnitten ist
export function passeEin(el) {
  el.style.removeProperty('--s'); let s = schrift;
  const passt = () => { const r = el.getBoundingClientRect(), k = Array.from(el.children).filter((c) => !c.hidden); if (!k.length || !(r.height > 0)) return true; const oben = Math.min(...k.map((c) => c.getBoundingClientRect().top)), unten = Math.max(...k.map((c) => c.getBoundingClientRect().bottom)); return unten - oben <= r.height * 0.92 && k.every((c) => c.getBoundingClientRect().width <= r.width * 0.95 && c.scrollWidth <= c.clientWidth + 2); };
  while (s > 0.72 && !passt()) { s -= 0.05; el.style.setProperty('--s', s.toFixed(2)); }
  return s;
}

// Ein Kasten darf höchstens diesen Anteil der Bühne hoch werden (Pult der Figurenwahl: sonst verdeckt er die Figuren)
export function passeHoehe(el, anteil) {
  el.style.removeProperty('--s'); if (schrift === 1) return; const b = document.getElementById('buehne').clientHeight;
  for (let s = 1 + (schrift - 1) * 0.5; s > 1 && el.offsetHeight > b * anteil; ) { s = Math.max(1, s - 0.06); el.style.setProperty('--s', s.toFixed(2)); }
}

// ?debug=1: FPS und Draw Calls oben links, zweimal pro Sekunde aktualisiert.
// Im geteilten Bild sind es die Draw Calls beider Hälften zusammen. Über dem Budget wird die Anzeige rot.
export function createDebug(el, renderer) {
  let bilder = 0;
  let seit = performance.now();
  const werte = { fps: 0, drawCalls: 0, dreiecke: 0 };
  el.hidden = false;
  const gl = renderer.getContext(), info = gl.getExtension('WEBGL_debug_renderer_info'), name = String(info ? gl.getParameter(info.UNMASKED_RENDERER_WEBGL) : gl.getParameter(gl.RENDERER)); // Welcher Grafikchip rechnet hier?
  const chip = werte.chip = ((/ANGLE \([^,]+, ([^(]+(?:\(TM\)[^(]*)?)/.exec(name) || [])[1] || name).trim();
  return {
    werte,
    bild(jetzt) {
      bilder++;
      if (jetzt - seit < 500) return;
      werte.fps = Math.round((bilder * 1000) / (jetzt - seit));
      werte.drawCalls = renderer.info.render.calls;
      werte.dreiecke = renderer.info.render.triangles;
      el.textContent = werte.fps + ' FPS · ' + werte.drawCalls + ' Draw Calls · ' + werte.dreiecke + ' Dreiecke · ' + chip;
      el.classList.toggle('zuviel', werte.drawCalls > MAX_DRAW_CALLS);
      bilder = 0;
      seit = jetzt;
    },
  };
}

// Geteiltes Bild: helle Trennlinie in der Mitte, oben in jeder Hälfte klein der Name der Figur.
export function createSplitAnzeige(el) {
  const namen = el.querySelectorAll('.haelftenname');
  const teile = Array.from(el.children); // Trennlinie und die zwei Namen
  let gezeigt = 0;
  // Sparsam blendet jedes Teil für sich (jedes hat seine eigene Ebene), sonst alle zusammen über
  // das Elternelement. Das bräuchte am Fernseher während des Übergangs eine Zwischenfläche.
  function blende(s) {
    if (sparsam) for (const t of teile) t.style.opacity = s;
    else el.style.opacity = s;
  }
  beimUmschalten.push(() => {
    el.style.opacity = '';
    for (const t of teile) t.style.opacity = '';
    blende(gezeigt);
  });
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
      blende(s);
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
  const $ = (id) => document.getElementById(id);
  const zaehler = $('zaehler'), zaehlerText = $('zaehlertext'), zaehlerOrt = $('zaehlerort'), zettel = $('merkzettel'), uhrEl = $('uhr');
  const banner = $('banner'), unter = $('untertitel'), balken = $('bossbalken'), blende = $('blende'), neuEl = $('neu'), rolleEl = $('rolle'); let rolleRest = 0;
  let unterText = '', zettelRest = 0, neuRest = 0, uhrWert = null, balkenWar = '';
  const bannerReihe = []; let bannerRest = 0;
  // Nur schreiben, wenn sich der Text wirklich ändert
  const setze = (el, t) => { if (el.textContent !== t) el.textContent = t; };
  // x, y, sichtbar: was zuletzt ins DOM geschrieben wurde (für "nur schreiben, wenn es sich ändert")
  const merker = () => ({ x: NaN, y: NaN, sichtbar: null });
  const hinweise = Array.from(document.querySelectorAll('.hinweis')).map((el) => ({ el, ...merker() })); // einer je Figur
  const blasen = Array.from(document.querySelectorAll('.blase')).map((el) => ({
    el, name: el.querySelector('.wer'), text: el.querySelector('.was'), rest: 0, punkt: null, hoehe: 0,
    wer: null, was: null, farbe: null, ...merker(),
  }));
  for (const h of hinweise) h.text = null;
  const v = new Vector3();

  // Größe der Bühne in Pixeln, für die Verschiebung per transform. Nur bei einer neuen Fenstergröße gemessen.
  const buehne = document.getElementById('buehne');
  let bw = 0, bh = 0;
  const messe = () => { bw = buehne.clientWidth; bh = buehne.clientHeight; };
  window.addEventListener('resize', messe);
  messe();

  // Beim Umschalten zwischen sparsam und bisher: alte Positionen vergessen. Was gerade zu sehen
  // ist, verschwindet für ein Bild und kommt beim nächsten update() an der richtigen Stelle wieder.
  beimUmschalten.push(() => {
    messe();
    for (const e of [...hinweise, ...blasen]) {
      e.x = e.y = NaN;
      e.sichtbar = false;
      e.el.hidden = true;
      e.el.style.left = e.el.style.top = e.el.style.transform = '';
    }
  });

  function zeige(e, sichtbar) {
    if (sparsam && e.sichtbar === sichtbar) return;
    e.sichtbar = sichtbar;
    e.el.hidden = !sichtbar;
  }

  // Die Tafel-Blase ruft sage() in jedem Logikschritt mit demselben Text auf
  function schreibe(b, feld, el, text) {
    if (sparsam && b[feld] === text) return;
    b[feld] = text;
    el.textContent = text;
  }

  // Setzt ein Element (e.el) über einen Punkt der Welt. Liefert false, wenn der Punkt hinter der Kamera liegt.
  // teilung: das geteilte Bild aus engine/camera.js, solange es zu sehen ist, sonst null.
  // Geteilt erscheint das Element in der Hälfte der Figur, die dem Punkt am nächsten ist,
  // oder fest in "haelfte" (0 links, 1 rechts), wenn die angegeben ist.
  function haenge(e, punkt, hoehe, teilung, haelfte) {
    // rand: So weit muss die Mitte vom Bildrand weg sein, damit die breiteste Blase ganz zu sehen ist (Prozent der Breite)
    const rand = Math.min(52 * schrift, 75) / 2 / 1.7778 + 1.4; let cam = camera, anfang = 0, breite = 100, min = schrift > 1 ? rand : 12, max = 100 - min;
    if (teilung) {
      const h = haelfte === undefined ? teilung.haelfteFuer(punkt) : haelfte, k = teilung.anteil;
      cam = teilung.kameras[h];
      anfang = h * 50; breite = 50;
      // der Rand wandert mit dem Übergang von "ganzes Bild" zu "nur diese Hälfte"
      min += (anfang + rand - min) * k;
      max += (anfang + 50 - rand - max) * k;
    }
    v.set(punkt.x, punkt.y + hoehe, punkt.z).project(cam);
    if (v.z > 1 || v.z < -1) return false;
    const links = Math.max(min, Math.min(max, anfang + (v.x * 0.5 + 0.5) * breite));
    const oben = Math.max(e.was ? 5 + schrift * (6 + 4 * Math.ceil(e.was.length / (32 * Math.min(1, 75 / 52 / schrift)))) : 5 + 9 * schrift, Math.min(92, /* lange Blasen wachsen nach oben, 5 % Rand bleiben frei */ (-v.y * 0.5 + 0.5) * 100));
    if (sparsam) {
      // Ganze Pixel: Steht die Figur still, ändert sich nichts und es wird nichts geschrieben.
      const x = Math.round((links * bw) / 100), y = Math.round((oben * bh) / 100);
      if (x !== e.x || y !== e.y) {
        e.x = x; e.y = y;
        e.el.style.transform = 'translate(' + x + 'px,' + y + 'px) translate(-50%,-100%)';
      }
    } else {
      e.el.style.left = links.toFixed(2) + '%';
      e.el.style.top = oben.toFixed(2) + '%';
    }
    return true;
  }

  return {
    zeigeZaehler(an) { zaehler.hidden = !an; },

    // Goldene Eier: so viele von so vielen, dazu wo
    setzeZaehler(n, gesamt, ort) { setze(zaehlerText, n + ' / ' + gesamt); setze(zaehlerOrt, ort || ''); },
    // Kleine Nachricht unter dem Zähler ("Sonnenkerne 3 / 8")
    zaehlt(name, n, gesamt) { setze(zettel, name + ' ' + n + ' / ' + gesamt); zettel.hidden = false; zettelRest = 2.5; },
    uhr(sek) { if (sek === uhrWert) return; uhrWert = sek; uhrEl.hidden = sek === null; if (sek !== null) { setze(uhrEl, String(sek)); uhrEl.classList.toggle('knapp', sek <= 5); } },
    // Wer man nach dem Tausch ist: klein am Rand, unter den Herzen. Ein neuer Tausch ersetzt den alten Text sofort
    rolle(name, zeile, farbe, rechts) { setze(rolleEl.children[0], name); setze(rolleEl.children[1], zeile); rolleEl.style.setProperty('--farbe', farbe || '#b8642c'); rolleEl.classList.toggle('rechts', !!rechts); rolleEl.hidden = false; rolleRest = 2.6; },
    // Große Nachricht. Mehrere kommen nacheinander.
    banner(titel, zeile = '', sek = 2.6, blau = false) { bannerReihe.push({ titel, zeile, sek, blau }); },
    // bis: so viele Buchstaben sind schon zu sehen (der Rest hält unsichtbar den Platz frei). warte: Das Zeichen "weiter" zeigen
    untertitel(wer, text, farbe, bis = text.length, warte = false) { unterText = text; unter.hidden = !text; if (!text) return; setze(unter.children[0], wer); unter.style.setProperty('--farbe', farbe || '#b8642c'); this.untertitelBis(bis, warte); },
    untertitelBis(bis, warte) { const s = unter.children[1].children; setze(s[0], unterText.slice(0, bis)); setze(s[1], unterText.slice(bis)); unter.classList.toggle('wartet', !!warte); },
    neues(text, sek = 5) { setze(neuEl, text); neuEl.hidden = false; neuRest = sek; },
    // Leben des Bosses. Ohne Namen verschwindet der Balken.
    boss(name, hp, max) {
      const s = name ? name + hp + '/' + max : ''; if (s === balkenWar) return; balkenWar = s; balken.hidden = !name; if (!name) return;
      setze(balken.children[0], name); balken.children[1].innerHTML = Array.from({ length: max }, (_, i) => '<i' + (i >= hp ? ' class="weg"' : '') + '></i>').join('');
    },
    blende(zu) { if (zu) { blende.hidden = false; void blende.offsetWidth; blende.classList.add('zu'); } else { blende.classList.remove('zu'); setTimeout(() => { if (!blende.classList.contains('zu')) blende.hidden = true; }, 350); } },
    blitz(sek) { blende.classList.add('hell', 'zu'); blende.hidden = false; setTimeout(() => { blende.classList.remove('zu'); setTimeout(() => { blende.hidden = true; blende.classList.remove('hell'); }, 350); }, sek * 1000); },

    // punkt: Objekt mit x, y, z, das sich bewegen darf (zum Beispiel modell.wurzel.position)
    // farbe: freiwillig, die Farbe der Figur als Punkt vor dem Namen
    sage(punkt, hoehe, name, text, sekunden, farbe) {
      // dieselbe Figur spricht in ihrer alten Blase weiter, sonst die Blase, die am ehesten frei ist
      let b = blasen.find((x) => x.rest > 0 && x.punkt === punkt);
      if (!b) b = blasen.reduce((a, x) => (x.rest < a.rest ? x : a), blasen[0]);
      b.punkt = punkt; b.hoehe = hoehe; b.rest = sekunden;
      schreibe(b, 'wer', b.name, name);
      if (!sparsam || b.farbe !== (farbe || '')) {
        b.farbe = farbe || '';
        b.name.classList.toggle('farbig', !!farbe);
        if (farbe) b.name.style.setProperty('--farbe', farbe);
      }
      schreibe(b, 'was', b.text, text);
    },

    leere() {
      for (const b of blasen) { b.rest = 0; zeige(b, false); }
      for (const h of hinweise) zeige(h, false);
      bannerReihe.length = 0; bannerRest = 0; banner.hidden = true; zettel.hidden = true; neuEl.hidden = true; unter.hidden = true; rolleEl.hidden = true; rolleRest = 0;
      uhrWert = null; uhrEl.hidden = true; balkenWar = ''; balken.hidden = true;
    },
    get bannerDa() { return bannerRest > 0 || bannerReihe.length > 0; },

    // Einmal pro Bild. liste: je Figur { p: Punkt, h: Höhe, text } oder null (was die Aktionstaste gerade tut).
    // Im geteilten Bild hängt jeder Hinweis in der Hälfte seiner Figur.
    update(dt, liste, teilung) {
      if (zettelRest > 0 && (zettelRest -= dt) <= 0) zettel.hidden = true;
      if (neuRest > 0 && (neuRest -= dt) <= 0) neuEl.hidden = true;
      if (rolleRest > 0 && (rolleRest -= dt) <= 0) rolleEl.hidden = true;
      if (bannerRest > 0 && (bannerRest -= dt) <= 0) banner.hidden = true;
      if (bannerRest <= 0 && bannerReihe.length) { const b = bannerReihe.shift(); setze(banner.children[0], b.titel); setze(banner.children[1], b.zeile); banner.classList.toggle('blau', b.blau); banner.hidden = false; bannerRest = b.sek; }
      for (const b of blasen) {
        if (b.rest <= 0) continue;
        b.rest -= dt;
        zeige(b, b.rest > 0 && haenge(b, b.punkt, b.hoehe, teilung));
      }
      for (let i = 0; i < hinweise.length; i++) {
        const h = liste ? liste[i] : null, e = hinweise[i];
        if (h && h.text !== e.text) { e.text = h.text; e.el.textContent = h.text; e.x = NaN; }
        zeige(e, !!h && haenge(e, h.p, h.h, teilung, teilung ? (i === teilung.links ? 0 : 1) : undefined));
      }
    },
  };
}
