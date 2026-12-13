// Das Spiel: Startauswahl, Anfangsszene, Spielen (Käfige, Gegner, Herzen, Tafeln, Opa Buddel),
// Schluss-Szene und Schlussbild. Dieselbe Datei führt auch durch die Arena des Kikeriki-Kaisers:
// Welches von beiden läuft, bestimmt das Level (Mühlenhof: "kaefige", Arena: "boss").
import * as THREE from 'three';
import { Spieler } from './spieler.js';
import { createFollowCamera, createSplitCamera } from '../engine/kamera.js';
import { createBlasen } from './blasen.js';
import { createLeben } from './leben.js';
import { createGegner } from './gegner.js';
import { createFreunde } from './freunde.js';
import { createTafeln } from './tafeln.js';
import { createBuddel, SAETZE } from './buddel.js';
import { createSzenen } from './szenen.js';
import { createBoss } from './boss.js';
import { KAEFIG_HOEHE } from './dinge.js';

const blasenGeo = new THREE.SphereGeometry(0.085, 10, 8);
const platschGeo = new THREE.RingGeometry(0.5, 0.64, 32).rotateX(-Math.PI / 2);

// wahl: 'ente', 'hase' oder 'beide' aus der Adresse (nach einem Levelwechsel), sonst null.
// gehe(level, wahl): lädt die Seite mit einem anderen Level neu.
export function createSpiel({ scene, camera, eingabe, welt, figuren, dialoge, licht, size, el, klang, wahl, gehe }) {
  const g = welt.gelaende, level = welt.level;
  const istBoss = !!level.boss;
  const alle = {
    ente: new Spieler('ente', figuren.ente, welt, scene),
    hase: new Spieler('hase', figuren.hase, welt, scene),
  };
  const liste = [alle.ente, alle.hase];
  const kamera = createFollowCamera(camera);
  const teilung = createSplitCamera(kamera, camera);
  const blasen = createBlasen(el.blasen, size);

  let zustand = 'start'; // 'start', 'intro', 'spiel', 'schluss', 'ende'
  let modus = 'beide';
  let getauscht = false; // zu zweit: false = Spieler 1 spielt Emmi, true = Spieler 1 spielt Hugo
  let aktive = [];       // { spieler, eingabe }
  let punkte = [];       // wohin die Kamera schaut
  let rundblick = 0, hinweisRest = 0, zeitJetzt = 0;
  let introGesehen = false, warWeiter = true, warTausch = false, soloTipp = false;
  let spaeter = [];      // { in, tu }: Dinge, die gleich passieren sollen

  const sage = (punkt, hoehe, name, text, sekunden, farbe) => { blasen.sage(punkt, hoehe, name, text, sekunden, farbe); klang.spiele('blase'); };
  function hinweis(text, sekunden) { el.hinweis.textContent = text; hinweisRest = sekunden; }
  const farbeVon = (s) => (s.art === 'ente' ? '#e0a21c' : '#e8833a');

  // --- Was in der Welt steht ---
  const tafeln = createTafeln({ scene, welt, level });
  const leben = createLeben({ scene, welt, level, anzeigeEl: el.hud });
  const gegner = createGegner({
    scene, welt, level,
    onBesiegt(h) {
      leben.lasseFallen(h.x, h.y, h.z);
      if (buddel && !h.fisch) spaeter.push({ in: 0.8, tu: () => buddel.melde('huhnBesiegt', punkte) });
    },
    onTreffer(s, h) { if (leben.schaden(s, h.fisch ? leben.regeln.hecht : leben.regeln.huhn)) ohnmacht(s); },
  });
  const freunde = createFreunde({
    scene, welt, level, figuren,
    onBefreit(k, spieler) {
      klang.spiele('kaefig');
      spaeter.push({ in: 0.35, tu: () => klang.spiele('jubel') });
      sage(k.punkt, k.modell.hoehe + 0.75, k.name, (dialoge.freunde && dialoge.freunde[k.kennwort]) || 'Danke!', 4.5, k.farbe);
      const saetze = dialoge[spieler.art] || [];
      if (saetze.length) spaeter.push({ in: 1.7, tu: () => sage(spieler.modell.wurzel.position, spieler.modell.hoehe + 0.45, spieler.name, saetze[Math.floor(Math.random() * saetze.length)], 2.8, farbeVon(spieler)) });
      zeigeZaehler();
      if (buddel) buddel.fortschritt();
      if (freunde.befreit >= freunde.gesamt) spaeter.push({ in: 3.4, tu: starteSchluss });
      else if (freunde.befreit === freunde.gesamt - 1 && !freunde.liste.find((x) => x.kennwort === 'freund4').offen) spaeter.push({ in: 6, tu: () => { if (buddel && zustand === 'spiel' && freunde.befreit < freunde.gesamt) buddel.melde('nurTilda', punkte); } });
    },
  });
  const buddel = istBoss ? null : createBuddel({ scene, welt, level, sage: blasen.sage, funke: hinweis, klang });
  const boss = createBoss({
    scene, welt, level, balkenEl: el.boss,
    onTreffer(s, menge) { if (leben.schaden(s, menge)) ohnmacht(s); },
    onHerz: (x, y, z) => leben.lasseFallen(x, y, z),
    onSage: (p, h, name, text, sek) => sage(p, h, name, text, sek, '#d64541'),
    onKlang: (n) => klang.spiele(n),
    onSieg() {
      klang.spiele('sieg');
      zeigeEnde(level.boss.siegTitel || 'Gewonnen!', level.boss.siegText || '');
    },
  });
  const szenen = istBoss ? null : createSzenen({
    scene, camera, welt, licht, alle, klang,
    text(name, satz) {
      el.szenentext.hidden = !satz;
      el.szenentext.querySelector('b').textContent = name ? name + ':' : '';
      el.szenentext.querySelector('span').textContent = satz;
    },
    weltSichtbar(an) { freunde.zeige(an); gegner.zeige(an); buddel.zeige(an); leben.zeigeHerzen(an); },
  });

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
    platscher.push({ m, t: 1 });
  }
  let naechsterPlatscher = 0;
  function platsch(x, z, verzug) {
    const p = platscher[naechsterPlatscher++ % platscher.length];
    p.t = -verzug;
    p.m.position.set(x, g.wasserY + 0.03, z);
  }

  function zeigeZaehler() {
    el.zaehler.hidden = istBoss || zustand !== 'spiel';
    el.zaehler.querySelector('b').textContent = freunde.befreit + ' / ' + freunde.gesamt;
  }
  function zeigeHud(an) {
    if (an) leben.zeige(); else leben.verstecke();
    el.zaehler.hidden = !an || istBoss;
    if (boss) boss.zeigeBalken(an);
    el.szene.hidden = !(zustand === 'intro' || zustand === 'schluss');
  }

  function ohnmacht(s) {
    klang.spiele('ohnmacht');
    spaeter.push({ in: 0.25, tu: () => sage(s.modell.wurzel.position, s.modell.hoehe + 0.45, s.name, 'Uff! Alle Herzen weg. Nochmal ab dem Start!', 3.2, farbeVon(s)) });
  }

  function setzeWelt() {
    freunde.zuruecksetzen(); gegner.zuruecksetzen();
    if (buddel) buddel.zuruecksetzen();
    if (szenen) szenen.zuruecksetzen();
    if (boss) boss.zuruecksetzen();
    blasen.schweige();
    spaeter = [];
    for (const s of liste) { s.ring.visible = false; s.huhnSchutz = 0; s.ereignisse.length = 0; }
  }

  function zurStartauswahl() {
    if (szenen && szenen.aktiv) szenen.beende(true);
    zustand = 'start';
    aktive = [];
    setzeWelt();
    for (const s of liste) { s.zuruecksetzen(); s.dabei = true; s.modell.wurzel.visible = true; s.blick = 0; }
    leben.zuruecksetzen([], liste);
    teilung.reset();
    el.start.hidden = false; el.ende.hidden = true;
    zeigeHud(false);
    hinweis('', 0);
    klang.musik(istBoss ? 'boss' : 'hof');
  }

  // wahl: 'ente', 'hase' oder 'beide'
  // Zu zweit: wer spielt wen? Steht auf dem Startbild und in der Tastenübersicht.
  function zeigeWer() {
    const a = getauscht ? alle.hase.name : alle.ente.name, b = getauscht ? alle.ente.name : alle.hase.name;
    el.wer.textContent = 'Zu zweit: Spieler 1 spielt ' + a + ', Spieler 2 spielt ' + b + '.';
    el.zeile1.textContent = 'Allein, zu zweit ' + a;
    el.zeile2.textContent = 'Zu zweit ' + b;
  }
  function tauscheWer() { getauscht = !getauscht; zeigeWer(); klang.spiele('wechsel'); }

  // w: 'ente', 'hase', 'beide' oder 'tausch' (beide, aber Spieler 1 spielt Hugo)
  function starte(w) {
    if (w === 'tausch') { getauscht = true; w = 'beide'; zeigeWer(); }
    modus = w;
    const zuZweit = w === 'beide';
    const erste = getauscht ? alle.hase : alle.ente, zweite = getauscht ? alle.ente : alle.hase;
    aktive = zuZweit
      ? [{ spieler: erste, eingabe: eingabe.players[0] }, { spieler: zweite, eingabe: eingabe.players[1] }]
      : [{ spieler: alle[w], eingabe: eingabe.all }];
    setzeWelt();
    leben.zuruecksetzen(aktive, liste);
    el.start.hidden = true; el.ende.hidden = true;
    if (document.activeElement && document.activeElement.blur) document.activeElement.blur();
    warWeiter = true;
    if (szenen && !introGesehen) {
      introGesehen = true;
      zustand = 'intro';
      zeigeHud(false);
      hinweis('Weiter: Leertaste oder E', 5);
      klang.musik(null);
      szenen.spiele('anfang', beginne);
    } else beginne();
  }

  function beginne() {
    const zuZweit = aktive.length === 2;
    for (const s of liste) {
      s.zuruecksetzen();
      s.dabei = aktive.some((a) => a.spieler === s);
      s.modell.wurzel.visible = s.dabei;
      s.modell.pose.rotation.set(0, 0, 0);
    }
    if (!zuZweit) { // wer allein loszieht, steht mitten auf dem Weg
      const s = aktive[0].spieler;
      s.setze(0, g.hoehe(0, s.startpunkt.z), s.startpunkt.z);
      s.warSprungtaste = true; s.warAktion = true;
      s.sicher.x = 0; s.sicher.y = s.body.y; s.sicher.z = s.body.z;
    }
    for (const a of aktive) a.spieler.render(1, 0, zeitJetzt);
    punkte = aktive.map((a) => a.spieler.modell.wurzel.position);
    kamera.yaw = 0;
    kamera.springe();
    teilung.reset();
    zustand = 'spiel';
    zeigeHud(true);
    zeigeZaehler();
    klang.musik(istBoss ? 'boss' : 'hof');
    hinweis(zuZweit
      ? aktive[0].spieler.name + ': W A S D, Leertaste, E, Kamera Q und R · ' + aktive[1].spieler.name + ': Pfeiltasten, Enter, Umschalt, Kamera Komma und Punkt'
      : 'Laufen: W A S D oder Pfeiltasten · Springen: Leertaste · Aktion: E · Kamera: Q und R · Figur wechseln: X', 10);
    if (buddel) spaeter.push({ in: 1.0, tu: () => buddel.sprich(SAETZE.hallo) });
    soloTipp = false;
  }

  // Allein unterwegs: zwischen Emmi und Hugo wechseln (Mila erreicht nur Hugo, Quentin nur Emmi)
  function tausche() {
    if (zustand !== 'spiel' || aktive.length !== 1) return;
    const a = aktive[0], alt = a.spieler, neu = alt === alle.ente ? alle.hase : alle.ente, b = alt.body;
    if (!b.grounded || alt.schwimmt) { hinweis('Wechseln geht nur mit festem Boden unter den Füßen.', 2.5); return; }
    neu.setze(b.x, b.y, b.z);
    neu.blick = alt.blick;
    neu.sicher.x = alt.sicher.x; neu.sicher.y = alt.sicher.y; neu.sicher.z = alt.sicher.z;
    neu.herzen = alt.herzen; neu.ohnmacht = 0; neu.huhnSchutz = alt.huhnSchutz || 0;
    neu.warSprungtaste = true; neu.warAktion = true; neu.stauchung = 0.35;
    alt.dabei = false; alt.modell.wurzel.visible = false; alt.ring.visible = false;
    neu.dabei = true; neu.modell.wurzel.visible = true;
    a.spieler = neu;
    modus = neu.art;
    neu.render(1, 0, zeitJetzt);
    punkte = [neu.modell.wurzel.position];
    leben.auffrischen();
    klang.spiele('wechsel');
  }

  function starteSchluss() {
    if (zustand !== 'spiel') return;
    zustand = 'schluss';
    spaeter = [];
    blasen.schweige();
    zeigeHud(false);
    hinweis('', 0);
    teilung.reset();
    klang.musik(null);
    szenen.spiele('schluss', () => zeigeEnde('Geschafft!', (dialoge.story && dialoge.story.schluss) || ''));
  }

  function zeigeEnde(titel, text) {
    zustand = 'ende';
    zeigeHud(false);
    hinweis('', 0);
    teilung.reset();
    el.ende.querySelector('h1').textContent = titel;
    el.ende.querySelector('p').textContent = text;
    el.weiter.hidden = istBoss;
    el.zurueck.hidden = !istBoss;
    el.nochmal.textContent = istBoss ? 'Nochmal gegen den Kaiser' : 'Nochmal spielen';
    el.ende.hidden = false;
    if (!istBoss) { klang.spiele('sieg'); klang.musik('hof'); }
    // Den ersten Knopf erst nach einem Moment anwählen, damit ein Tastendruck aus dem Spiel ihn nicht gleich auslöst
    setTimeout(() => { if (zustand === 'ende') (istBoss ? el.nochmal : el.weiter).focus(); }, 1500);
  }

  for (const knopf of el.start.querySelectorAll('button[data-wahl]')) knopf.addEventListener('click', () => starte(knopf.dataset.wahl));
  el.nochmal.addEventListener('click', () => starte(modus === 'beide' ? 'beide' : aktive.length === 1 ? aktive[0].spieler.art : modus));
  el.weiter.addEventListener('click', () => gehe('boss1', aktive.length === 2 ? (getauscht ? 'tausch' : 'beide') : aktive[0].spieler.art));
  el.wertausch.addEventListener('click', () => { tauscheWer(); el.wertausch.blur(); });
  el.zurueck.addEventListener('click', () => gehe(null, null));
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'KeyM') { hinweis(klang.umschalten() ? 'Ton an' : 'Ton aus', 1.5); return; }
    if (zustand === 'start') {
      if (e.code === 'Digit1' || e.code === 'Numpad1') starte('ente');
      else if (e.code === 'Digit2' || e.code === 'Numpad2') starte('hase');
      else if (e.code === 'Digit3' || e.code === 'Numpad3') starte('beide');
      else if (e.code === 'KeyT') tauscheWer();
    } else if (e.code === 'Escape') zurStartauswahl();
    else if (e.code === 'KeyX') tausche();
  });

  const zuZweit = () => zustand === 'spiel' && aktive.length === 2;

  // Kamera nie unter das Gelände rutschen lassen (Hügel am Rand)
  function hebe(cam) {
    const boden = g.hoehe(cam.position.x, cam.position.z) + 0.9;
    if (cam.position.y < boden) cam.position.y = boden;
  }

  function step(dt) {
    const weiterJetzt = eingabe.all.jump || eingabe.all.action;
    const weiter = weiterJetzt && !warWeiter;
    warWeiter = weiterJetzt;
    for (let i = spaeter.length - 1; i >= 0; i--) {
      const s = spaeter[i];
      if ((s.in -= dt) <= 0) { spaeter.splice(i, 1); s.tu(); }
    }
    if (zustand === 'start') return;
    if (zustand === 'intro') { szenen.step(dt, weiter); return; }

    const spielt = zustand === 'spiel';
    const eigene = zuZweit();
    for (let i = 0; i < aktive.length; i++) {
      const a = aktive[i];
      a.spieler.step(dt, spielt ? a.eingabe : null, eigene ? teilung.yawFuer(i) : kamera.yaw);
    }
    if (zustand === 'schluss') szenen.step(dt, weiter);
    if (!spielt) return;

    // Gamepad: Y wechselt allein die Figur
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    const tauschJetzt = !!(pads[0] && pads[0].buttons[3] && pads[0].buttons[3].pressed);
    if (tauschJetzt && !warTausch) tausche();
    warTausch = tauschJetzt;

    freunde.step(dt, aktive);
    gegner.step(dt, aktive);
    if (boss) boss.step(dt, aktive);
    if (leben.step(dt, aktive).length) klang.spiele('herz');
    if (buddel) {
      buddel.step(dt);
      for (const h of gegner.liste) {
        if (h.fisch || h.platt) continue;
        for (const a of aktive) if (Math.hypot(a.spieler.body.x - h.x, a.spieler.body.z - h.z) < 8) buddel.melde('huhnGesehen', punkte);
      }
      if (buddel.sekundenOhneFortschritt > 60 && freunde.befreit < freunde.gesamt && buddel.melde('festgehangen', punkte) && aktive.length === 1) soloTipp = true;
      if (soloTipp && buddel.sekundenOhneFortschritt > 70 && hinweisRest <= 0) { soloTipp = false; hinweis('Allein unterwegs? Mit X wechselst du zwischen Emmi und Hugo.', 6); }
    }
  }

  function render(dt, zeit, alpha = 1) {
    zeitJetzt = zeit;
    welt.update(dt, zeit);
    const szene = zustand === 'intro';
    if (!szene) for (const s of liste) if (s.dabei) s.render(zustand === 'start' ? 1 : alpha, dt, zeit);

    // Ereignisse der Figuren: Klang, Wasserringe, Herzen
    for (const s of liste) {
      for (const e of s.ereignisse) {
        if (e === 'platsch') { platsch(s.platschOrt.x, s.platschOrt.z, 0); platsch(s.platschOrt.x, s.platschOrt.z, 0.22); }
        else if (e === 'zurueck') {
          hinweis(s.name + ' kann nicht schwimmen. Über das tiefe Wasser kommt nur ' + alle.ente.name + '.', 4.5);
          if (leben.schaden(s, leben.regeln.wasser)) ohnmacht(s);
        }
        klang.spiele(e);
      }
      s.ereignisse.length = 0;
    }
    for (const p of platscher) {
      if (p.t >= 1) { p.m.visible = false; continue; }
      p.t += dt * 1.5;
      p.m.visible = p.t > 0 && p.t < 1;
      if (!p.m.visible) continue;
      p.m.scale.setScalar(0.5 + p.t * 2.4);
      p.m.material.opacity = 0.85 * (1 - p.t) * (1 - p.t);
    }

    freunde.render(dt, zeit, punkte);
    gegner.render(alpha, dt, zeit);
    leben.render(alpha, zeit);
    if (buddel) buddel.render(dt, zeit);
    if (boss) boss.render(dt, zeit);
    if (szenen) szenen.render(dt, zeit); // stellt in den Szenen auch Figuren und Kamera

    // Kamera
    if (zustand === 'start') {
      rundblick += dt * 0.07;
      const r = istBoss ? 22 : 31;
      camera.position.set(Math.sin(rundblick) * r, istBoss ? 7 : 9.5, (istBoss ? 0 : 3) + Math.cos(rundblick) * r);
      hebe(camera);
      camera.lookAt(0, istBoss ? 1.5 : 0.6, 0);
    } else if (zuZweit()) {
      for (const k of teilung.kameras) k.aspect = camera.aspect;
      teilung.update(dt, punkte, aktive[0].eingabe.camX, aktive[1].eingabe.camX, size.width, size.height, true);
      hebe(camera);
      if (teilung.anteil > 0) for (const k of teilung.kameras) hebe(k);
    } else if (zustand === 'spiel' || zustand === 'ende') {
      const dreh = zustand === 'ende' ? (istBoss ? 0 : 0.09) : aktive[0].eingabe.camX; // im Schlussbild des Hofs kreist die Kamera langsam
      kamera.update(dt, punkte, dreh);
      hebe(camera);
    }

    // Luftblasen: drei volle Blasen = volle Luft
    for (let i = 0; i < aktive.length; i++) {
      const s = aktive[i].spieler;
      if (!s.blasen.length) continue;
      const zeigen = zustand === 'spiel' && s.schwimmt && s.luft < s.luftMax - 0.05;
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

    // Tastenhinweis am Käfig und Text der Tafel, vor der jemand steht
    if (zustand === 'spiel') {
      for (let i = 0; i < aktive.length; i++) {
        const k = freunde.hinweise[i];
        if (k) blasen.taste(k.punkt, KAEFIG_HOEHE + 0.85, eingabe.hatGamepad(aktive.length === 2 ? i : 0) ? 'B' : aktive.length === 2 && i === 1 ? 'Umschalt' : 'E');
        const t = tafeln.bei(aktive[i].spieler);
        if (t) blasen.sage(t.punkt, 2.05, t.falsch ? 'Tafel (übermalt)' : 'Opa Buddels Tafel', t.text, 0.35, t.falsch ? '#e8833a' : '#8a5f38');
      }
    }

    // Trennlinie und Hinweis
    const anteil = zuZweit() ? teilung.anteil : 0;
    el.teiler.hidden = anteil <= 0;
    if (anteil > 0) el.teiler.style.opacity = anteil;
    if (hinweisRest > 0 && (hinweisRest -= dt) <= 0) el.hinweis.textContent = '';
  }

  // Nach dem Zeichnen: Sprechblasen an ihre Punkte setzen (passend zu den Kameras dieses Bildes)
  const ganz = { camera, x0: 0, breite: 1 }, halb = { camera, x0: 0, breite: 1 };
  function ansicht(p) {
    if (!(zuZweit() && teilung.anteil > 0)) { ganz.breite = size.width; return ganz; }
    const h = teilung.haelfteFuer(p), links = Math.floor(size.width / 2);
    halb.camera = teilung.kameras[h]; halb.x0 = h ? links : 0; halb.breite = h ? size.width - links : links;
    return halb;
  }
  function nachBild(dt) { blasen.update(dt, ansicht); }

  zeigeWer();
  zurStartauswahl();
  if (wahl === 'ente' || wahl === 'hase' || wahl === 'beide' || wahl === 'tausch') starte(wahl);

  return {
    step, render, nachBild, starte, zurStartauswahl, tausche, starteSchluss,
    haelften() { return zuZweit() && teilung.anteil > 0 ? teilung.kameras : null; },
    alle, kamera, teilung, freunde, gegner, leben, boss, buddel, szenen,
    get zustand() { return zustand; },
    get aktive() { return aktive; },
  };
}
