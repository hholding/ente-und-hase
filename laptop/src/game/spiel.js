// Das Spiel auf dem Mühlenhof. Stand: Startauswahl, Laufen, Springen, Flattern, Schwimmen und Tauchen,
// Verfolgerkamera und geteiltes Bild zu zweit. Käfige, Freunde und Gegner kommen als Nächstes dazu.
import * as THREE from 'three';
import { Spieler } from './spieler.js';
import { createFollowCamera, createSplitCamera } from '../engine/kamera.js';

const HINWEIS_ALLEIN = 'Laufen: W A S D oder Pfeiltasten · Springen: Leertaste · Aktion: E · Kamera: Q und R';
const HINWEIS_ZU_ZWEIT = 'Emmi: W A S D, Leertaste, E, Kamera Q und R · Hugo: Pfeiltasten, Enter, Umschalt, Kamera Komma und Punkt';

const blasenGeo = new THREE.SphereGeometry(0.085, 10, 8);
const platschGeo = new THREE.RingGeometry(0.5, 0.64, 32).rotateX(-Math.PI / 2);

export function createSpiel({ scene, camera, eingabe, welt, figuren, size, el }) {
  const g = welt.gelaende;
  const alle = {
    ente: new Spieler('ente', figuren.ente, welt, scene),
    hase: new Spieler('hase', figuren.hase, welt, scene),
  };
  const liste = [alle.ente, alle.hase];
  const kamera = createFollowCamera(camera);
  const teilung = createSplitCamera(kamera, camera);

  let zustand = 'start'; // 'start': Auswahl mit Rundblick, 'spiel': es wird gespielt
  let aktive = [];       // { spieler, eingabe }
  let punkte = [];       // wohin die Kamera schaut
  let rundblick = 0;
  let hinweisRest = 0;

  // --- Luftblasen über der Figur, solange sie taucht oder wieder Luft holt ---
  const blasenMat = new THREE.MeshBasicMaterial({ color: '#eefaff', transparent: true, opacity: 0.92, depthTest: false });
  for (const s of liste) {
    s.blasen = [];
    if (!s.kannSchwimmen) continue;
    for (let i = 0; i < 3; i++) {
      const m = new THREE.Mesh(blasenGeo, blasenMat);
      m.visible = false; m.renderOrder = 5;
      scene.add(m);
      s.blasen.push(m);
    }
  }

  // --- Ringe auf dem Wasser, wenn jemand hineinplatscht ---
  const platscher = [];
  for (let i = 0; i < 6; i++) {
    const m = new THREE.Mesh(platschGeo, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, depthWrite: false }));
    m.visible = false; m.renderOrder = 2;
    scene.add(m);
    platscher.push({ m, t: 1, tempo: 1 });
  }
  let naechsterPlatscher = 0;
  function platsch(x, z, verzug) {
    const p = platscher[naechsterPlatscher++ % platscher.length];
    p.t = -verzug; p.tempo = 1.5;
    p.m.position.set(x, g.wasserY + 0.03, z);
  }

  function hinweis(text, sekunden) {
    el.hinweis.textContent = text;
    hinweisRest = sekunden;
  }

  function zurStartauswahl() {
    zustand = 'start';
    aktive = [];
    for (const s of liste) { s.zuruecksetzen(); s.dabei = true; s.modell.wurzel.visible = true; s.blick = 0; }
    teilung.reset();
    el.start.hidden = false;
    hinweis('', 0);
  }

  // wahl: 'ente', 'hase' oder 'beide'
  function starte(wahl) {
    const zuZweit = wahl === 'beide';
    aktive = zuZweit
      ? [{ spieler: alle.ente, eingabe: eingabe.players[0] }, { spieler: alle.hase, eingabe: eingabe.players[1] }]
      : [{ spieler: alle[wahl], eingabe: eingabe.all }];
    for (const s of liste) {
      s.zuruecksetzen();
      s.dabei = aktive.some((a) => a.spieler === s);
      s.modell.wurzel.visible = s.dabei;
    }
    if (!zuZweit) { // wer allein loszieht, steht mitten auf dem Weg
      const s = aktive[0].spieler;
      s.setze(0, g.hoehe(0, s.startpunkt.z), s.startpunkt.z);
      s.warSprungtaste = true; s.warAktion = true;
      s.sicher.x = 0; s.sicher.y = s.body.y; s.sicher.z = s.body.z;
    }
    for (const a of aktive) a.spieler.render(1, 0, 0);
    punkte = aktive.map((a) => a.spieler.modell.wurzel.position);
    kamera.yaw = 0;
    kamera.springe();
    teilung.reset();
    zustand = 'spiel';
    el.start.hidden = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    hinweis(zuZweit ? HINWEIS_ZU_ZWEIT : HINWEIS_ALLEIN, 12);
  }

  for (const knopf of el.start.querySelectorAll('button[data-wahl]')) {
    knopf.addEventListener('click', () => starte(knopf.dataset.wahl));
  }
  window.addEventListener('keydown', (e) => {
    if (zustand === 'start') {
      if (e.code === 'Digit1' || e.code === 'Numpad1') starte('ente');
      else if (e.code === 'Digit2' || e.code === 'Numpad2') starte('hase');
      else if (e.code === 'Digit3' || e.code === 'Numpad3') starte('beide');
    } else if (e.code === 'Escape') {
      zurStartauswahl();
    }
  });

  const zuZweit = () => zustand === 'spiel' && aktive.length === 2;

  // Kamera nie unter das Gelände rutschen lassen (Hügel am Rand)
  function hebe(cam) {
    const boden = g.hoehe(cam.position.x, cam.position.z) + 0.9;
    if (cam.position.y < boden) cam.position.y = boden;
  }

  function step(dt) {
    if (zustand !== 'spiel') return;
    const eigene = zuZweit();
    for (let i = 0; i < aktive.length; i++) {
      const a = aktive[i];
      a.spieler.step(dt, a.eingabe, eigene ? teilung.yawFuer(i) : kamera.yaw);
    }
  }

  function render(dt, zeit, alpha = 1) {
    welt.update(dt, zeit);
    for (const s of liste) if (s.dabei) s.render(zustand === 'spiel' ? alpha : 1, dt, zeit);

    // Ereignisse der Figuren
    for (const s of liste) {
      for (const e of s.ereignisse) {
        if (e === 'platsch') { platsch(s.platschOrt.x, s.platschOrt.z, 0); platsch(s.platschOrt.x, s.platschOrt.z, 0.22); }
        else if (e === 'zurueck') hinweis(s.name + ' kann nicht schwimmen. Über das tiefe Wasser kommt nur ' + (alle.ente.name) + '.', 4.5);
      }
      s.ereignisse.length = 0;
    }
    for (const p of platscher) {
      if (p.t >= 1) { p.m.visible = false; continue; }
      p.t += dt * p.tempo;
      p.m.visible = p.t > 0 && p.t < 1;
      if (!p.m.visible) continue;
      p.m.scale.setScalar(0.5 + p.t * 2.4);
      p.m.material.opacity = 0.85 * (1 - p.t) * (1 - p.t);
    }

    // Kamera
    if (zustand === 'start') {
      rundblick += dt * 0.07;
      camera.position.set(Math.sin(rundblick) * 31, 9.5, 3 + Math.cos(rundblick) * 31);
      hebe(camera);
      camera.lookAt(0, 0.6, 0);
    } else if (zuZweit()) {
      for (const k of teilung.kameras) k.aspect = camera.aspect;
      teilung.update(dt, punkte, aktive[0].eingabe.camX, aktive[1].eingabe.camX, size.width, size.height, true);
      hebe(camera);
      if (teilung.anteil > 0) for (const k of teilung.kameras) hebe(k);
    } else {
      kamera.update(dt, punkte, aktive[0].eingabe.camX);
      hebe(camera);
    }

    // Luftblasen: drei volle Blasen = volle Luft
    for (let i = 0; i < aktive.length; i++) {
      const s = aktive[i].spieler;
      if (!s.blasen.length) continue;
      const zeigen = s.schwimmt && s.luft < s.luftMax - 0.05;
      const yaw = zuZweit() ? teilung.yawFuer(i) : kamera.yaw;
      const p = s.modell.wurzel.position;
      const y = Math.max(p.y + s.modell.hoehe + 0.4, g.wasserY + 0.75);
      for (let b = 0; b < s.blasen.length; b++) {
        const m = s.blasen[b];
        m.visible = zeigen;
        if (!zeigen) continue;
        const seite = (b - 1) * 0.24;
        m.position.set(p.x + Math.cos(yaw) * seite, y + Math.sin(zeit * 5 + b) * 0.03, p.z - Math.sin(yaw) * seite);
        const voll = Math.max(0, Math.min(1, (s.luft / s.luftMax) * 3 - b));
        m.scale.setScalar(0.25 + voll * 0.75);
      }
    }
    for (const s of liste) if (!s.dabei || zustand !== 'spiel') for (const m of s.blasen) m.visible = false;

    // Trennlinie und Hinweis
    const anteil = zuZweit() ? teilung.anteil : 0;
    el.teiler.hidden = anteil <= 0;
    if (anteil > 0) el.teiler.style.opacity = anteil;
    if (hinweisRest > 0 && (hinweisRest -= dt) <= 0) el.hinweis.textContent = '';
  }

  zurStartauswahl();

  return {
    step, render, starte, zurStartauswahl,
    haelften() { return zuZweit() && teilung.anteil > 0 ? teilung.kameras : null; },
    alle, kamera, teilung,
    get zustand() { return zustand; },
  };
}
