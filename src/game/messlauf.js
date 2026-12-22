// Messlauf (?mess=1): sucht, was im geteilten Bild die Bildzeit kostet. Optimiert nichts.
// Gemessen wird der Standard des Geräts: am Fernseher 960x540 mit sparsamen Anzeigen, sonst
// 1280x720 mit vollen Anzeigen (?q= und ?anzeigen= wirken auch hier). Die Varianten (9) bis (11)
// schalten Anzeigen und Auflösung jeweils auf die andere Einstellung um.
// Emmi steht ohne Eingabe am Start, Hugo gut 20 m weiter, das Bild ist geteilt. ?level=w4 misst eine andere Welt.
// Nacheinander läuft jede Variante 5 Sekunden (davor 1 Sekunde Einschwingen, die nicht zählt),
// zum Schluss noch einmal "alles an" als Kontrolle. Dann steht eine große Tabelle auf dem
// Bildschirm, sortiert nach Gewinn gegenüber "alles an".
//
// Gemessen wird je Bild:
//   Bildzeit  Abstand zum vorigen Bild (Zeitstempel aus requestAnimationFrame)
//   Logik     before() und alle Logikschritte
//   Render    die Aufrufe von renderer.render (geteilt sind es zwei)
//   Skript    der ganze Bildaufruf, also Logik, Animation, Anzeigen und Render
// Bildzeit minus Skript ist die Zeit, in der die Seite auf Grafikchip und Bildschirm wartet.
import * as THREE from 'three';
import { figurenMaterial } from './bau.js';
import { setzeSparsam } from './anzeige.js';
import { BREITE, HOEHE, TV_BREITE, TV_HOEHE } from '../engine/renderer.js';

const ANLAUF = 5000;       // ms am Anfang: Bild teilt sich, Shader werden gebaut, der Browser läuft warm
const EINSCHWINGEN = 1000; // ms nach jedem Umschalten, zählen nicht mit
const DAUER = 5000;        // ms Messung je Variante
const STILL = { moveX: 0, moveY: 0, jump: false, action: false, camX: 0 };

const zahl = (v, stellen = 1) => v.toFixed(stellen).replace('.', ',');

function neu(art, klasse, text) {
  const el = document.createElement(art);
  if (klasse) el.className = klasse;
  if (text !== undefined) el.textContent = text;
  return el;
}

// spiel: der Zugriff aus main.js (window.__spiel). zeichne, size, setzeAufloesung: aus createRenderer.
// sparsam: ob die Anzeigen im Standard sparsam sind (anzeige.js).
// fortschritt: ein Element, das im Spiel sowieso zu sehen ist und den Stand anzeigt.
export function createMesslauf({ spiel, renderer, zeichne, size, setzeAufloesung, sparsam = false, buehne, fortschritt }) {
  const welt = spiel.L.welt, scene = welt.scene, camera = spiel.camera, teilung = spiel.teilung;
  const lambert = new THREE.MeshLambertMaterial({ vertexColors: true });
  const einzelKamera = camera.clone();
  const nebel = scene.fog;
  const volleGroesse = { breite: size.width, hoehe: size.height };
  let einzelbild = false;
  let getauscht = [];

  // Die jeweils andere Einstellung für (9) bis (11)
  const andere = volleGroesse.breite === TV_BREITE && volleGroesse.hoehe === TV_HOEHE
    ? { breite: BREITE, hoehe: HOEHE } : { breite: TV_BREITE, hoehe: TV_HOEHE };
  const andereName = andere.breite + 'x' + andere.hoehe;
  const anzeigenName = sparsam ? 'Anzeigen voll' : 'Anzeigen sparsam';
  const standardName = volleGroesse.breite + 'x' + volleGroesse.hoehe + ', Anzeigen ' + (sparsam ? 'sparsam' : 'voll');

  // namen: genaue Namen oder Anfänge mit Stern. Merkt sich, was vorher sichtbar war.
  let versteckt = [];
  const zeige = (namen, an) => {
    if (an) { for (const o of versteckt) o.visible = true; versteckt = []; return; }
    scene.traverse((o) => { if (o.visible && o.name && namen.some((n) => (n.endsWith('*') ? o.name.startsWith(n.slice(0, -1)) : o.name === n))) { o.visible = false; versteckt.push(o); } });
  };

  const varianten = [
    { nr: 1, name: 'alles an', an() {}, aus() {} },
    { nr: 2, name: 'ohne Gras', an() { zeige(['gras'], false); }, aus() { zeige(['gras'], true); } },
    {
      nr: 3, name: 'ohne Bäume, Büsche und Deko',
      an() { zeige(['deko-*'], false); },
      aus() { zeige(['deko-*'], true); },
    },
    {
      // Alle Figuren teilen sich ein Toon-Material: Ente, Hase, Freunde, Käfige, Hühner, Herzen.
      nr: 4, name: 'Lambert statt Toon',
      an() {
        getauscht = [];
        scene.traverse((o) => { if (o.material === figurenMaterial) { o.material = lambert; getauscht.push(o); } });
      },
      aus() { for (const o of getauscht) o.material = figurenMaterial; getauscht = []; },
    },
    {
      nr: 5, name: 'ohne Nebel und Himmel',
      an() { scene.fog = null; zeige(['himmel'], false); },
      aus() { scene.fog = nebel; zeige(['himmel'], true); },
    },
    {
      nr: 6, name: 'ohne HTML-Anzeigen',
      an() { document.body.classList.add('mess-ohne-html'); },
      aus() { document.body.classList.remove('mess-ohne-html'); },
    },
    {
      nr: 7, name: 'halbe Auflösung ' + Math.round(volleGroesse.breite / 2) + 'x' + Math.round(volleGroesse.hoehe / 2),
      an() { setzeAufloesung(volleGroesse.breite / 2, volleGroesse.hoehe / 2); },
      aus() { setzeAufloesung(volleGroesse.breite, volleGroesse.hoehe); },
    },
    {
      // Ein Durchlauf über das ganze Bild mit der Kamera der linken Hälfte
      nr: 8, name: 'ein Bild statt geteilt',
      an() { einzelKamera.aspect = size.aspect; einzelKamera.updateProjectionMatrix(); einzelbild = true; },
      aus() { einzelbild = false; },
    },
    // Die andere Einstellung für Anzeigen und Auflösung (am Stick bremsen Pixel und HTML-Anzeigen)
    { nr: 9, name: anzeigenName, an() { setzeSparsam(!sparsam); }, aus() { setzeSparsam(sparsam); } },
    {
      nr: 10, name: andereName,
      an() { setzeAufloesung(andere.breite, andere.hoehe); },
      aus() { setzeAufloesung(volleGroesse.breite, volleGroesse.hoehe); },
    },
    {
      nr: 11, name: (sparsam ? 'voll' : 'sparsam') + ' und ' + andereName,
      an() { setzeSparsam(!sparsam); setzeAufloesung(andere.breite, andere.hoehe); },
      aus() { setzeSparsam(sparsam); setzeAufloesung(volleGroesse.breite, volleGroesse.hoehe); },
    },
    // Zum Schluss noch einmal wie (1): zeigt, wie stark die Messung von selbst schwankt
    { nr: 0, name: 'alles an (Kontrolle)', an() {}, aus() {} },
  ];

  let phase = 'anlauf'; // 'anlauf' | 'einschwingen' | 'messen' | 'fertig'
  let nummer = -1;      // welche Variante gerade läuft
  let phaseSeit = -1;
  let bildzeit = 0, vorigesBild = -1, abstand = 0;
  let t0 = 0, logik = 0, render = 0;
  let summe = null;
  let blicke = null;    // Kamerarichtung je Figur, wird gesetzt, sobald das Bild geteilt ist
  let warGeteilt = true;
  const ergebnisse = [];
  const ANZAHL = varianten.length - 1; // ohne die Kontrolle
  const LANGSAM = 40; // ms: länger braucht ein Bild nur, wenn es mehr als zwei Takte eines 60-Hz-Bildschirms kostet

  function leereSumme() {
    summe = { bilder: 0, abstand: 0, laengstes: 0, langsam: 0, logik: 0, render: 0, skript: 0, drawCalls: 0, dreiecke: 0 };
  }

  function starte(n, jetzt) {
    if (nummer >= 0) varianten[nummer].aus();
    nummer = n;
    if (n >= varianten.length) { fertig(); return; }
    const v = varianten[n];
    v.an();
    if (fortschritt) {
      fortschritt.textContent = v.nr ? 'Messlauf ' + v.nr + ' von ' + ANZAHL + ' · ' + v.name : 'Messlauf Kontrolle · alles an';
      fortschritt.hidden = false;
    }
    phase = 'einschwingen';
    phaseSeit = jetzt;
  }

  function fertig() {
    phase = 'fertig';
    if (fortschritt) fortschritt.hidden = true;
    const basis = ergebnisse[0];
    const kontrolle = ergebnisse[ergebnisse.length - 1];
    for (const e of ergebnisse) e.gewinn = basis.bildzeit - e.bildzeit;
    const rauschen = Math.abs(kontrolle.gewinn);
    const sortiert = ergebnisse.slice(1, -1).sort((a, b) => b.gewinn - a.gewinn);

    let grafikchip = '';
    try {
      const gl = renderer.getContext();
      const info = gl.getExtension('WEBGL_debug_renderer_info');
      if (info) grafikchip = String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL));
    } catch (fehler) { /* dann eben ohne */ }

    const bericht = {
      ergebnisse, rauschen, warGeteilt, grafikchip,
      aufloesung: volleGroesse.breite + 'x' + volleGroesse.hoehe, sparsam,
    };
    window.__mess = bericht;
    console.log('Messlauf fertig', JSON.stringify(bericht));

    const tafel = neu('div');
    tafel.id = 'messtafel';
    const kopf = neu('div', 'messkopf');
    kopf.append(neu('h1', '', 'Messlauf geteiltes Bild'));
    const nochmal = neu('button', 'grossknopf', 'Nochmal messen');
    nochmal.addEventListener('click', () => location.reload());
    const zurueck = neu('button', 'grossknopf leise', 'Zum Spiel');
    zurueck.addEventListener('click', () => {
      const p = new URLSearchParams(location.search);
      p.delete('mess');
      location.search = p.toString();
    });
    kopf.append(nochmal, zurueck);
    tafel.append(kopf);

    const tabelle = neu('table');
    const kopfzeile = neu('tr');
    for (const [titel, einheit] of [['Variante', ''], ['Bildzeit', 'ms'], ['FPS', ''], ['längstes Bild', 'ms'],
      ['Logik', 'ms'], ['Render', 'ms'], ['Skript gesamt', 'ms'], ['Gewinn', 'ms']]) {
      const th = neu('th', '', titel);
      if (einheit) th.append(neu('small', '', ' ' + einheit));
      kopfzeile.append(th);
    }
    tabelle.append(kopfzeile);
    for (const e of [basis, ...sortiert, kontrolle]) {
      const tr = neu('tr', e === basis ? 'basis' : e === kontrolle ? 'kontrolle' : '');
      tr.append(neu('td', 'name', e === kontrolle ? 'Kontrolle: (1) nochmal' : '(' + e.nr + ') ' + e.name));
      tr.append(neu('td', '', zahl(e.bildzeit)));
      tr.append(neu('td', '', zahl(e.fps)));
      const laengstes = neu('td', '', zahl(e.laengstes));
      if (e.langsam > 0) laengstes.append(neu('small', '', ' ' + e.langsam + '×'));
      tr.append(laengstes);
      tr.append(neu('td', '', zahl(e.logik)));
      tr.append(neu('td', '', zahl(e.render)));
      tr.append(neu('td', '', zahl(e.skript)));
      if (e === basis) {
        tr.append(neu('td', 'gewinn', 'Vergleich'));
      } else {
        // Grün nur, wenn der Gewinn deutlich über dem liegt, was die Messung von selbst schwankt
        const deutlich = e !== kontrolle && e.gewinn > Math.max(0.5, rauschen * 2);
        const vorzeichen = Math.abs(e.gewinn) < 0.05 ? '' : e.gewinn > 0 ? '+' : '−';
        const td = neu('td', 'gewinn' + (deutlich ? ' deutlich' : ''), vorzeichen + zahl(Math.abs(e.gewinn)));
        td.append(neu('small', '', ' ' + Math.round((e.gewinn / basis.bildzeit) * 100) + ' %'));
        tr.append(td);
      }
      tabelle.append(tr);
    }
    tafel.append(tabelle);

    const zeilen = [
      'Kontrolle = (1) am Ende nochmal gemessen. Sie weicht um ' + zahl(rauschen) + ' ms ab, Gewinne in dieser Größe sind Messrauschen.',
      'Bildzeit minus Skript gesamt = Warten auf Grafikchip und Bildschirm. Skript gesamt = Logik, Animation, Anzeigen und Render.',
      'Kleine Zahl hinter dem längsten Bild: so viele Bilder der 5 Sekunden brauchten länger als ' + LANGSAM + ' ms.',
    ];
    if (basis.fps > 55) zeilen.push('Dieses Gerät schafft (1) schon mit ' + Math.round(basis.fps) + ' FPS. Schneller als der Bildschirm geht es nicht, hier zählt nur die Skriptzeit.');
    if (!warGeteilt) zeilen.push('Achtung: Das Bild war nicht geteilt (Level zu klein?), die Messung gilt für ein Bild.');
    zeilen.push(['Standard ' + standardName, basis.drawCalls + ' Draw Calls', basis.dreiecke.toLocaleString('de-DE') + ' Dreiecke',
      grafikchip, new Date().toLocaleString('de-DE')].filter(Boolean).join(' · '));
    const fuss = neu('div', 'messfuss');
    for (const z of zeilen) fuss.append(neu('div', '', z));
    tafel.append(fuss);
    buehne.append(tafel);
  }

  return {
    // Emmi an den Start, Hugo gut 20 m weiter auf möglichst gleiche Höhe, beide ohne Eingabe
    stelleAuf(aktive) {
      const s = welt.start.ente, h0 = welt.hoeheBei(s.x, s.z);
      let bester = null;
      for (let i = 0; i < 48; i++) {
        const w = (i / 24) * Math.PI * 2, r = i < 24 ? 21 : 26, x = s.x + Math.sin(w) * r, z = s.z + Math.cos(w) * r, h = welt.hoeheBei(x, z);
        if (h === -Infinity || h < -0.5) continue;
        const guete = Math.abs(h - h0) + (Math.abs(welt.hoeheBei(x + 1, z) - h) + Math.abs(welt.hoeheBei(x, z + 1) - h)) * 2;
        if (!bester || guete < bester.guete) bester = { x, z, h, guete };
      }
      const orte = [{ x: s.x, z: s.z, h: h0 }, bester || { x: s.x + 21, z: s.z, h: h0 }];
      blicke = [];
      aktive.forEach((a, i) => {
        const o = orte[i];
        a.eingabe = STILL;
        a.spieler.setze(o.x, o.h, o.z);
        a.spieler.sicher = { x: o.x, y: o.h, z: o.z };
        a.spieler.blick = Math.PI;
        blicke[i] = 0; // beide Kameras schauen nach Norden, in die Welt hinein
      });
      if (fortschritt) fortschritt.textContent = 'Messlauf startet, dauert knapp anderthalb Minuten';
    },

    // Als Erstes in before(): bildzeit ist der Zeitstempel aus requestAnimationFrame
    bildAnfang(jetzt) {
      t0 = performance.now();
      bildzeit = jetzt;
      abstand = vorigesBild < 0 ? 0 : jetzt - vorigesBild;
      vorigesBild = jetzt;
      if (phaseSeit < 0) phaseSeit = jetzt;
    },

    // Als Erstes in render(): die Logik dieses Bildes ist durch
    nachLogik() { logik = performance.now() - t0; },

    // Statt zeichne() aus dem Renderer: misst die Zeit in renderer.render
    zeichne(szene, kamera, haelften, fuerKamera) {
      let k = kamera, h = haelften;
      if (einzelbild && haelften) {
        einzelKamera.position.copy(haelften[0].position);
        einzelKamera.quaternion.copy(haelften[0].quaternion);
        k = einzelKamera;
        h = null;
      }
      const t = performance.now();
      zeichne(szene, k, h, fuerKamera);
      render = performance.now() - t;
      if (phase === 'messen' && nummer === 0 && !haelften) warGeteilt = false;
    },

    // Als Letztes in render(): Bild zählen und bei Bedarf zur nächsten Variante schalten
    bildEnde() {
      if (phase === 'fertig') return;
      const skript = performance.now() - t0;
      const seit = bildzeit - phaseSeit;
      if (phase === 'anlauf') {
        if (blicke && teilung.anteil >= 1) {
          blicke.forEach((yaw, i) => teilung.setzeYaw(i, yaw));
          blicke = null;
        }
        if (seit >= ANLAUF) starte(0, bildzeit);
      } else if (phase === 'einschwingen') {
        if (seit >= EINSCHWINGEN) { phase = 'messen'; phaseSeit = bildzeit; leereSumme(); }
      } else {
        summe.bilder++;
        summe.abstand += abstand;
        if (abstand > summe.laengstes) summe.laengstes = abstand;
        if (abstand > LANGSAM) summe.langsam++;
        summe.logik += logik;
        summe.render += render;
        summe.skript += skript;
        summe.drawCalls = renderer.info.render.calls;
        summe.dreiecke = renderer.info.render.triangles;
        if (seit >= DAUER) {
          const n = summe.bilder, v = varianten[nummer];
          ergebnisse.push({
            nr: v.nr, name: v.name, bilder: n,
            bildzeit: summe.abstand / n, fps: (1000 * n) / summe.abstand, laengstes: summe.laengstes, langsam: summe.langsam,
            logik: summe.logik / n, render: summe.render / n, skript: summe.skript / n,
            drawCalls: summe.drawCalls, dreiecke: summe.dreiecke,
          });
          starte(nummer + 1, bildzeit);
        }
      }
    },
  };
}
