// Das Spiel: Startbildschirm, Figurenwahl, Anfangsszene, Spielen (Käfige, Gegner, Herzen, Tafeln,
// Opa Buddel), Schluss-Szene und Schlussbild. Dieselbe Datei führt auch durch die Arena des
// Kikeriki-Kaisers: Welches von beiden läuft, bestimmt das Level (Mühlenhof: "kaefige", Arena: "boss").
// Startbildschirm, Figurenwahl und Handy-Steuerung laufen wie in der TV-Version (start.js, lobby.js, netz.js).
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
import { createStart } from './start.js';
import { createLobby } from './lobby.js';
import { KAEFIG_HOEHE } from './dinge.js';
import { createSicht } from '../engine/sicht.js';
import { createPartikel } from '../engine/partikel.js';
import { WIND } from '../engine/wind.js';
import { STIL } from '../engine/stil.js';

const blasenGeo = new THREE.SphereGeometry(0.085, 10, 8);
const platschGeo = new THREE.RingGeometry(0.5, 0.64, 32).rotateX(-Math.PI / 2);
const UEBERGABE = 'entehase-laptop-uebergabe';
const WECHSEL_HALTEN = 0.8; // so lange Aktion halten wechselt allein die Figur (für das Handy, das kein X hat)

// Nach einem Levelwechsel lädt die Seite neu. Wer mitspielt und wie die Figuren aussehen, steht so lange hier.
export function leseUebergabe(level) {
  let u = null;
  try {
    u = JSON.parse(sessionStorage.getItem(UEBERGABE) || 'null');
    sessionStorage.removeItem(UEBERGABE);
  } catch (e) { /* privates Fenster: dann eben mit Startbildschirm */ }
  return u && u.level === level && Date.now() - u.zeit < 60000 && Array.isArray(u.zuordnung) ? u : null;
}

// wahl: 'ente', 'hase', 'beide' oder 'tausch' aus der Adresse (?spieler=..., überspringt Start und Figurenwahl).
// uebergabe: aus leseUebergabe(). gehe(level): lädt die Seite mit einem anderen Level neu.
export function createSpiel({ scene, camera, renderer, eingabe, host, aussehen, welt, figuren, dialoge, licht, size, el, klang, wahl, uebergabe, gehe, levelName }) {
  const g = welt.gelaende, level = welt.level;
  const istBoss = !!level.boss;
  const alle = {
    ente: new Spieler('ente', figuren.ente, welt, scene),
    hase: new Spieler('hase', figuren.hase, welt, scene),
  };
  const liste = [alle.ente, alle.hase];
  for (const s of liste) aussehen.wendeAn(s, aussehen.standard(s.art));
  const sicht = createSicht(welt.solids);
  const kamera = createFollowCamera(camera, sicht);
  const teilung = createSplitCamera(kamera, camera, sicht);
  const partikel = STIL.schick ? createPartikel(scene, renderer) : null;
  const blasen = createBlasen(el.blasen, size);

  let zustand = 'start'; // 'start', 'lobby', 'intro', 'spiel', 'schluss', 'ende'
  let zuordnung = [];    // Ergebnis der Figurenwahl: je Mitspieler { platz, figur, look }
  let aktive = [];       // wer mitspielt: { spieler, eingabe, platz }
  let punkte = [];       // wohin die Kamera schaut
  let rundblick = 0, hinweisRest = 0, zeitJetzt = 0, bild = 0;
  let introGesehen = !!uebergabe, warWeiter = true, soloTipp = false, aktionHalt = 0, wechselt = false;
  let wartetBis = 0, erwartet = []; // nach einem Levelwechsel: kurz warten, bis die Handys wieder da sind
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
      if (partikel) { partikel.funken(h.x, h.y + 0.6, h.z, 14, '#ffe9a0', 0.9); if (h.fisch) partikel.spritzer(h.x, g.wasserY, h.z, 16, 0.9); else partikel.staub(h.x, h.y, h.z, 10, 0.9); }
      if (buddel && !h.fisch) spaeter.push({ in: 0.8, tu: () => buddel.melde('huhnBesiegt', punkte) });
    },
    onTreffer(s, h) { if (leben.schaden(s, h.fisch ? leben.regeln.hecht : leben.regeln.huhn)) ohnmacht(s); },
  });
  const freunde = createFreunde({
    scene, welt, level, figuren,
    onBefreit(k, spieler) {
      klang.spiele('kaefig');
      if (partikel) { partikel.funken(k.x, k.y + 1.1, k.z, 34, '#ffd24a', 1.25); partikel.staub(k.x, k.y, k.z, 12, 0.8); }
      spaeter.push({ in: 0.35, tu: () => klang.spiele('jubel') });
      sage(k.punkt, k.modell.hoehe + 0.75, k.name, (dialoge.freunde && dialoge.freunde[k.kennwort]) || 'Danke!', 4.5, k.farbe);
      const saetze = dialoge[spieler.art] || [];
      if (saetze.length) spaeter.push({ in: 1.7, tu: () => sage(spieler.modell.wurzel.position, spieler.modell.hoehe + 0.45, spieler.name, saetze[Math.floor(Math.random() * saetze.length)], 2.8, farbeVon(spieler)) });
      zeigeZaehler();
      if (buddel) buddel.fortschritt();
      // Jeder Freund schaltet Aussehen für die Figurenwahl frei (aussehen.json), das Gerät merkt es sich
      const neu = aussehen.schalteFrei(k.kennwort);
      if (neu.length) {
        host.standGeaendert();
        spaeter.push({ in: 2.4, tu: () => { if (zustand === 'spiel') hinweis('🎁 Neu in der Figurenwahl: ' + neu.map((e) => e.name).join(', '), 5); } });
      }
      if (freunde.befreit >= freunde.gesamt) spaeter.push({ in: 3.4, tu: starteSchluss });
      else if (freunde.befreit === freunde.gesamt - 1 && !freunde.liste.find((x) => x.kennwort === 'freund4').offen) spaeter.push({ in: 6, tu: () => { if (buddel && zustand === 'spiel' && freunde.befreit < freunde.gesamt) buddel.melde('nurTilda', punkte); } });
    },
  });
  const buddel = istBoss ? null : createBuddel({ scene, welt, level, sage: blasen.sage, funke: hinweis, klang });
  let boss = null; // createBoss meldet schon beim Bauen einen Klang, da gibt es den Boss noch nicht
  boss = createBoss({
    scene, welt, level, balkenEl: el.boss,
    onTreffer(s, menge) { if (leben.schaden(s, menge)) ohnmacht(s); },
    onHerz: (x, y, z) => leben.lasseFallen(x, y, z),
    onSage: (p, h, name, text, sek) => sage(p, h, name, text, sek, '#d64541'),
    onKlang(n) {
      klang.spiele(n);
      if (!partikel || !boss) return;
      const p = boss.punkt;
      if (n === 'rums') partikel.staub(p.x + Math.sin(boss.blick) * 2, p.y, p.z + Math.cos(boss.blick) * 2, 26, 1.6);
      else if (n === 'bosstreffer') partikel.funken(p.x, p.y + 2.4, p.z, 40, '#ffd24a', 1.6);
      else if (n === 'welle') partikel.staub(p.x, p.y, p.z, 14, 1.2);
    },
    onSieg() {
      klang.spiele('sieg');
      zeigeEnde(level.boss.siegTitel || 'Gewonnen!', level.boss.siegText || '');
    },
  });
  // Käfige, Gegner, Opa Buddel und Herzen zeigen oder verstecken (Szenen, Figurenwahl)
  function weltSichtbar(an) { freunde.zeige(an); gegner.zeige(an); tafeln.zeige(an); if (buddel) buddel.zeige(an); leben.zeigeHerzen(an); }
  const szenen = istBoss ? null : createSzenen({
    scene, camera, welt, licht, alle, klang,
    text(name, satz) {
      el.szenentext.hidden = !satz;
      el.szenentext.querySelector('b').textContent = name ? name + ':' : '';
      el.szenentext.querySelector('span').textContent = satz;
    },
    weltSichtbar,
  });

  // --- Startbildschirm und Figurenwahl ---
  const startschirm = createStart({
    anfangstext: istBoss
      ? 'Der Kikeriki-Kaiser bewacht das erste goldene Ei. Spring über seine Kräh-Wellen. Steckt sein Schnabel im Boden, spring ihm auf den Kopf.'
      : (dialoge.story && dialoge.story.anfang) || '',
    host, input: eingabe, istTv: false, onStart: zeigeLobby,
  });
  const lobby = createLobby({
    el: el.lobby, figuren, aussehen, host, input: eingabe, scene, camera, welt, spieler: alle,
    onStart: starteSpiel, onZurueck: zeigeStart,
  });

  // --- Handys ---
  // Was das Handy zeigt: Auf dem Startbild und in der Figurenwahl die Auswahl, sonst Stick und Knöpfe.
  const phase = () => (zustand === 'start' || zustand === 'lobby' || zustand === 'ende' ? zustand : 'spiel');
  // Welche Figur steuert das Handy auf Platz i? Allein hören alle Handys auf dieselbe Figur.
  function rolleFuer(i) {
    if (!aktive.length) return null;
    const a = aktive.find((x) => x.platz === i) || aktive[0];
    return { figur: a.spieler.art, name: a.spieler.name, farbe: a.spieler.farbe };
  }
  host.standFuer = (i) => Object.assign(lobby.standFuer(i), {
    phase: phase(),
    rolle: phase() === 'spiel' || phase() === 'ende' ? rolleFuer(i) : null,
  });
  host.onHallo = (i, w, neuesGeraet) => lobby.hallo(i, w, neuesGeraet);
  host.onWahl = (i, d) => {
    if (zustand === 'start') zeigeLobby(startschirm.anzahl());
    if (zustand === 'lobby') lobby.wunsch(i, d);
    else lobby.bestaetige(i, d.n);
  };
  let handysBisher = 0;
  host.onChange = () => {
    const handys = host.plaetze.filter((p) => p.conn).length;
    el.raumecke.textContent = 'Handy dazu? Raum ' + host.code;
    lobby.geraeteGeaendert();
    // Ein Handy kommt dazu, während der Startbildschirm steht: gleich weiter in die Figurenwahl
    if (zustand === 'start' && handys > handysBisher) zeigeLobby(startschirm.anzahl());
    else startschirm.auffrischen();
    handysBisher = handys;
  };
  // Spielt diese Figur mit dem Handy? Nach einem Levelwechsel zählen auch die Handys, die sich gerade wieder verbinden.
  const hatHandy = (a) => (aktive.length === 2 ? host.verbunden(a.platz) || erwartet.includes(a.platz) : host.verbunden(0) || host.verbunden(1) || erwartet.length > 0);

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

  // --- Staub, Tropfen und Funken zu den Ereignissen einer Figur (nur im neuen Look) ---
  // Auf Wegen staubt es hell, auf der Wiese fliegen dazu ein paar Halme, im Schnee stiebt es weiß.
  function wirble(s, e) {
    const b = s.body, tief = g.wasserTiefe(b.x, b.z), nass = tief > 0.05 && b.y < g.wasserY + 0.1;
    if (e === 'platsch') { partikel.spritzer(s.platschOrt.x, g.wasserY, s.platschOrt.z, 30, 1.15); return; }
    if (e === 'paddeln') { partikel.spritzer(b.x - Math.sin(s.blick) * 0.35, g.wasserY, b.z - Math.cos(s.blick) * 0.35, 4, 0.45); return; }
    if (e === 'flattern') { partikel.federn(b.x, b.y + 0.4, b.z, 4, s.farbe); return; }
    if (e === 'autsch') { partikel.funken(b.x, b.y + 0.9, b.z, 10, '#ff8a5c', 0.8); return; }
    if (nass) { if (e === 'schritt' || e === 'landen' || e === 'wende') partikel.spritzer(b.x, g.wasserY, b.z, e === 'schritt' ? 5 : 14, e === 'schritt' ? 0.5 : 0.8); return; }
    const boden = g.farbeBei ? g.farbeBei(b.x, b.z) : null;
    const schnee = boden && boden.b > 0.5, wiese = boden && !schnee && boden.g > boden.r * 1.3 && b.y < g.hoehe(b.x, b.z) + 0.1;
    const farbe = schnee ? '#ffffff' : wiese ? '#e4ecc0' : '#f0e2bd';
    if (e === 'landen') { partikel.staub(b.x, b.y, b.z, 12, 0.4 + s.landeWucht * 0.6, farbe); if (wiese) partikel.federn(b.x, b.y, b.z, 4, '#8fd062'); }
    else if (e === 'sprung') partikel.staub(b.x, b.y, b.z, 6, 0.4, farbe);
    else if (e === 'wende') partikel.staub(b.x + Math.sin(s.blick) * 0.3, b.y, b.z + Math.cos(s.blick) * 0.3, 9, 0.6, farbe);
    else if (e === 'schritt') partikel.staub(b.x - Math.sin(s.blick) * 0.25, b.y, b.z - Math.cos(s.blick) * 0.25, wiese ? 1 : 2, 0.22, farbe);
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
    el.raumecke.hidden = !an;
    if (an) el.raumecke.textContent = 'Handy dazu? Raum ' + host.code;
  }
  function zeigeMeldung(text) { el.meldung.textContent = text; el.meldung.hidden = !text; }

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
    if (partikel) partikel.leere();
    spaeter = [];
    for (const s of liste) { s.ring.visible = false; s.huhnSchutz = 0; s.ereignisse.length = 0; }
  }

  // Alles wegräumen, was nur im Spiel zu sehen ist (für Startbildschirm und Figurenwahl)
  function raeumeAuf() {
    if (szenen && szenen.aktiv) szenen.beende(true);
    aktive = [];
    host.reservierung = 0; // in der Figurenwahl rückt ein wartendes Handy sofort nach
    setzeWelt();
    for (const s of liste) { s.zuruecksetzen(); s.dabei = true; s.modell.wurzel.visible = true; s.blick = 0; }
    leben.zuruecksetzen([], liste);
    teilung.reset();
    el.ende.hidden = true;
    zeigeHud(false);
    el.szene.hidden = true;
    hinweis('', 0);
    wartetBis = 0; zeigeMeldung('');
    klang.musik(istBoss ? 'boss' : 'hof');
  }

  function zeigeStart() {
    zustand = 'start';
    raeumeAuf();
    weltSichtbar(true);
    lobby.schliesse();
    startschirm.zeige(true);
    host.standGeaendert();
  }

  // Figurenwahl. anzahl: 1 oder 2 Spieler (vom Startbildschirm), weglassen = wie zuletzt.
  function zeigeLobby(anzahl) {
    zustand = 'lobby';
    raeumeAuf();
    weltSichtbar(false); // freie Bühne für die beiden Podeste
    startschirm.zeige(false);
    lobby.oeffne(anzahl);
    klang.entsperre();
  }

  // Figurenwahl ohne Lobby (für ?spieler=...): Spieler 1 die Ente, Spieler 2 der Hase, erstes Aussehen
  function standardZuordnung(wer) {
    const eintrag = (platz, art) => ({ platz, figur: art, look: aussehen.standard(art) });
    if (wer === 'ente' || wer === 'hase') return [eintrag(0, wer)];
    return wer === 'tausch' ? [eintrag(0, 'hase'), eintrag(1, 'ente')] : [eintrag(0, 'ente'), eintrag(1, 'hase')];
  }

  // neueZuordnung: je Mitspieler { platz, figur, look }, kommt aus der Figurenwahl.
  // Die Fähigkeit hängt an der Figur: Wer den Hasen wählt, springt hoch, egal auf welchem Platz.
  function starteSpiel(neueZuordnung) {
    zuordnung = neueZuordnung;
    // Allein hört die eine Figur auf alle Eingabegeräte, zu zweit jede auf die ihres Platzes.
    aktive = zuordnung.map((z) => ({
      spieler: alle[z.figur],
      eingabe: zuordnung.length === 1 ? eingabe.all : eingabe.players[z.platz],
      platz: z.platz,
    }));
    for (const z of zuordnung) aussehen.wendeAn(alle[z.figur], z.look);
    lobby.schliesse();
    startschirm.zeige(false);
    setzeWelt();
    weltSichtbar(true);
    leben.zuruecksetzen(aktive, liste);
    el.ende.hidden = true;
    host.reservierung = 20000; // im Spiel behält jedes Handy seinen Platz, auch wenn es kurz weg ist
    warWeiter = true;
    if (szenen && !introGesehen) {
      introGesehen = true;
      zustand = 'intro';
      zeigeHud(false);
      hinweis(hatHandy(aktive[0]) ? 'Weiter: Springen' : 'Weiter: Leertaste oder E', 5);
      klang.musik(null);
      szenen.spiele('anfang', beginne);
    } else beginne();
    host.standGeaendert();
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
    // Tasten nur zeigen, wenn jemand ohne Handy spielt
    const tasten = ['W A S D, Leertaste, E, Kamera Q und R', 'Pfeiltasten, Enter, Umschalt, Kamera Komma und Punkt'];
    if (zuZweit) {
      const ohne = aktive.filter((a) => !hatHandy(a));
      hinweis(ohne.map((a) => a.spieler.name + ': ' + tasten[a.platz]).join(' · '), ohne.length ? 10 : 0);
    } else if (hatHandy(aktive[0])) hinweis('Figur wechseln: Aktion lange halten', 8);
    else hinweis('Laufen: W A S D oder Pfeiltasten · Springen: Leertaste · Aktion: E · Kamera: Q und R · Figur wechseln: X', 10);
    if (buddel) spaeter.push({ in: 1.0, tu: () => buddel.sprich(SAETZE.hallo) });
    soloTipp = false; aktionHalt = 0;
    host.standGeaendert();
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
    neu.render(1, 0, zeitJetzt);
    punkte = [neu.modell.wurzel.position];
    leben.auffrischen();
    klang.spiele('wechsel');
    host.standGeaendert(); // das Handy zeigt, wen es jetzt spielt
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

  // --- Schlussbild: mit Maus, Tasten, Gamepad oder Handy bedienbar ---
  // Stick oder Pfeiltasten wandern durch die Knöpfe, Springen drückt den gewählten, Aktion = Figuren wechseln.
  let endKnoepfe = [], endFokus = 0, endeSeit = 0, warStick = true, warJa = true, warZur = true;
  function zeigeFokus() { endKnoepfe.forEach((b, i) => b.classList.toggle('fokus', i === endFokus)); }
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
    endKnoepfe = [el.weiter, el.nochmal, el.zurueck, el.wechseln].filter((b) => !b.hidden);
    endFokus = 0; endeSeit = performance.now();
    warStick = true; warJa = true; warZur = true;
    zeigeFokus();
    el.ende.hidden = false;
    if (!istBoss) { klang.spiele('sieg'); klang.musik('hof'); }
    host.standGeaendert();
  }
  function nochmal() { if (zustand === 'ende') starteSpiel(zuordnung); } // dieselben Figuren noch einmal
  function wechsleFiguren() { if (zustand === 'ende') zeigeLobby(zuordnung.length === 2 ? 2 : 1); }

  // In das andere Level wechseln: Die Seite lädt neu, der Raumcode bleibt, die Handys verbinden sich
  // von selbst wieder und bekommen ihren Platz zurück (netz.js).
  function wechsleLevel(ziel, text) {
    if (zustand !== 'ende' || wechselt) return;
    wechselt = true;
    try {
      sessionStorage.setItem(UEBERGABE, JSON.stringify({
        level: ziel || 'level1', von: levelName, zuordnung,
        handys: [0, 1].map((i) => host.verbunden(i)), zeit: Date.now(),
      }));
    } catch (e) { /* ohne Speicher beginnt das Level mit dem Startbildschirm */ }
    el.ende.hidden = true;
    zeigeMeldung(text + ' …');
    gehe(ziel);
  }

  // Nach einem Levelwechsel: dieselben Figuren mit demselben Aussehen, ohne Startbildschirm und Figurenwahl.
  // Waren Handys dabei, wartet das Spiel kurz, bis sie wieder verbunden sind.
  function starteNachUebergabe() {
    const z = uebergabe.zuordnung
      .filter((e) => e && (e.platz === 0 || e.platz === 1) && alle[e.figur])
      .slice(0, 2)
      .map((e) => ({ platz: e.platz, figur: e.figur, look: aussehen.pruefe(e.figur, e.look) }));
    if (!z.length || (z.length === 2 && (z[0].figur === z[1].figur || z[0].platz === z[1].platz))) return false;
    lobby.uebernimm(z, uebergabe.handys);
    erwartet = [0, 1].filter((i) => uebergabe.handys && uebergabe.handys[i]);
    starteSpiel(z);
    if (erwartet.length) {
      wartetBis = performance.now() + 10000;
      zeigeMeldung('Gleich geht es weiter.\nDie Handys verbinden sich wieder …');
    }
    return true;
  }

  el.nochmal.addEventListener('click', (e) => { e.currentTarget.blur(); nochmal(); });
  el.wechseln.addEventListener('click', (e) => { e.currentTarget.blur(); wechsleFiguren(); });
  el.weiter.addEventListener('click', (e) => { e.currentTarget.blur(); wechsleLevel('boss1', 'Zum Kikeriki-Kaiser'); });
  el.zurueck.addEventListener('click', (e) => { e.currentTarget.blur(); wechsleLevel(null, 'Zurück zum Mühlenhof'); });
  window.addEventListener('keydown', (e) => {
    if (e.repeat) return;
    if (e.code === 'KeyM') { hinweis(klang.umschalten() ? 'Ton an' : 'Ton aus', 1.5); return; }
    if (e.code === 'Escape') { if (zustand !== 'start') zeigeStart(); } else if (e.code === 'KeyX') tausche();
  });

  const zuZweit = () => zustand === 'spiel' && aktive.length === 2;

  // Kamera nie unter das Gelände rutschen lassen (Hügel am Rand)
  function hebe(cam) {
    const boden = g.hoehe(cam.position.x, cam.position.z) + 0.9;
    if (cam.position.y < boden) cam.position.y = boden;
  }

  // Einmal pro Bild vor der Logik: Handys, Menüs (Start, Figurenwahl, Schlussbild)
  function vorher(jetzt) {
    host.update(jetzt);
    if (zustand === 'start') {
      startschirm.update();
      if ((bild++ & 31) === 0) startschirm.auffrischen();
    } else if (zustand === 'lobby') {
      lobby.update(jetzt);
    } else if (zustand === 'ende') {
      // Die erste Sekunde zählt noch nichts, damit niemand den Schluss versehentlich wegdrückt.
      const a = eingabe.all;
      const stick = Math.abs(a.moveX) > 0.5 ? Math.sign(a.moveX) : Math.abs(a.moveY) > 0.5 ? -Math.sign(a.moveY) : 0;
      const offen = jetzt - endeSeit > 1000;
      if (stick && !warStick) { endFokus = (endFokus + stick + endKnoepfe.length) % endKnoepfe.length; zeigeFokus(); }
      if (offen && (a.jumpDruck || (a.jump && !warJa))) endKnoepfe[endFokus].click();
      else if (offen && (a.actionDruck || (a.action && !warZur))) wechsleFiguren();
      warStick = stick !== 0; warJa = a.jump; warZur = a.action;
    }
    if (wartetBis && (jetzt > wartetBis || erwartet.every((i) => host.verbunden(i)))) { wartetBis = 0; erwartet = []; zeigeMeldung(''); }
    // Menüs lesen die Eingabe einmal pro Bild: Die gemerkten Drücke sind damit verbraucht,
    // auch der, der das Spiel gerade gestartet hat.
    if (zustand === 'start' || zustand === 'lobby' || zustand === 'ende') eingabe.verbraucht();
  }

  function step(dt) {
    const a = eingabe.all;
    const weiterJetzt = a.jump || a.action;
    const weiter = a.jumpDruck || a.actionDruck || (weiterJetzt && !warWeiter);
    warWeiter = weiterJetzt;
    for (let i = spaeter.length - 1; i >= 0; i--) {
      const s = spaeter[i];
      if (!s) continue; // ein Eintrag davor hat die Liste geleert (Schluss-Szene)
      if ((s.in -= dt) <= 0) { spaeter.splice(i, 1); s.tu(); }
    }
    if (zustand === 'start' || zustand === 'lobby') return;
    if (zustand === 'intro') { szenen.step(dt, weiter); return; }
    if (wartetBis) return; // die Handys verbinden sich gerade wieder

    const spielt = zustand === 'spiel';
    const eigene = zuZweit();
    for (let i = 0; i < aktive.length; i++) {
      const sp = aktive[i];
      sp.spieler.step(dt, spielt ? sp.eingabe : null, eigene ? teilung.yawFuer(i) : kamera.yaw);
    }
    if (zustand === 'schluss') szenen.step(dt, weiter);
    if (!spielt) return;

    freunde.step(dt, aktive);
    gegner.step(dt, aktive);
    if (boss) boss.step(dt, aktive);
    for (const s of leben.step(dt, aktive)) {
      klang.spiele('herz');
      if (partikel) partikel.funken(s.body.x, s.body.y + 0.8, s.body.z, 14, '#ff6f86', 0.8);
    }

    // Allein: Gamepad Y oder Aktion lange halten wechselt die Figur (am Handy gibt es kein X)
    if (aktive.length === 1) {
      const pads = navigator.getGamepads ? navigator.getGamepads() : [];
      let y = false;
      for (const p of pads) if (p && p.connected && p.buttons[3] && p.buttons[3].pressed) y = true;
      const s = aktive[0].spieler;
      if (y && aktionHalt >= 0) { aktionHalt = -1; tausche(); }
      else if (a.action && aktionHalt >= 0 && s.body.grounded && !s.schwimmt && !freunde.hinweise[0]) {
        aktionHalt += dt;
        if (aktionHalt >= WECHSEL_HALTEN) { aktionHalt = -1; tausche(); }
      } else if (!a.action && !y) aktionHalt = 0;
    }

    if (buddel) {
      buddel.step(dt);
      for (const h of gegner.liste) {
        if (h.fisch || h.platt) continue;
        for (const sp of aktive) if (Math.hypot(sp.spieler.body.x - h.x, sp.spieler.body.z - h.z) < 8) buddel.melde('huhnGesehen', punkte);
      }
      if (buddel.sekundenOhneFortschritt > 60 && freunde.befreit < freunde.gesamt && buddel.melde('festgehangen', punkte) && aktive.length === 1) soloTipp = true;
      if (soloTipp && buddel.sekundenOhneFortschritt > 70 && hinweisRest <= 0) {
        soloTipp = false;
        hinweis(hatHandy(aktive[0]) ? 'Allein unterwegs? Halte Aktion lange, dann wechselst du zwischen Emmi und Hugo.' : 'Allein unterwegs? Mit X wechselst du zwischen Emmi und Hugo.', 6);
      }
    }
  }

  function render(dt, zeit, alpha = 1) {
    zeitJetzt = zeit;
    welt.update(dt, zeit);
    const szene = zustand === 'intro';
    const menue = zustand === 'start' || zustand === 'lobby';
    if (zustand === 'lobby') lobby.stelle(dt);
    if (!szene) for (const s of liste) if (s.dabei) s.render(menue ? 1 : alpha, dt, zeit);

    // Ereignisse der Figuren: Klang, Wasserringe, Herzen
    for (const s of liste) {
      for (const e of s.ereignisse) {
        if (partikel) wirble(s, e);
        if (e === 'platsch') { platsch(s.platschOrt.x, s.platschOrt.z, 0); platsch(s.platschOrt.x, s.platschOrt.z, 0.22); }
        else if (e === 'zurueck') {
          hinweis(s.name + ' kann nicht schwimmen. Über das tiefe Wasser kommt nur ' + alle.ente.name + '.', 4.5);
          if (leben.schaden(s, leben.regeln.wasser)) ohnmacht(s);
        }
        if (e !== 'schritt' && e !== 'paddeln' && e !== 'wende') klang.spiele(e);
      }
      s.ereignisse.length = 0;
    }
    if (partikel) partikel.update(dt);
    // Gras weicht den Füßen aus, Laub zwischen Kamera und Figur wird durchsichtig
    for (let i = 0; i < 2; i++) {
      const s = liste[i], an = s.dabei && s.modell.wurzel.visible && zustand !== 'start' && zustand !== 'lobby';
      if (an) WIND.figuren.value[i].copy(s.modell.wurzel.position); else if (!s.dabei || zustand === 'start' || zustand === 'lobby') WIND.figuren.value[i].set(0, -99, 0);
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
    } else if (zustand === 'lobby') {
      lobby.kamera(zeit);
    } else if (zuZweit()) {
      for (const k of teilung.kameras) k.aspect = camera.aspect;
      teilung.update(dt, punkte, aktive[0].eingabe.camX, aktive[1].eingabe.camX, size.width, size.height, true);
      hebe(camera);
      if (teilung.anteil > 0) for (const k of teilung.kameras) hebe(k);
    } else if (zustand === 'spiel' || zustand === 'ende') {
      // im Schlussbild des Hofs kreist die Kamera langsam; zu zweit drehen beide an derselben Kamera
      let dreh = zustand === 'ende' ? (istBoss ? 0 : 0.09) : 0;
      if (zustand === 'spiel') for (const sp of aktive) dreh += sp.eingabe.camX;
      kamera.update(dt, punkte, Math.max(-1, Math.min(1, dreh)));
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
        const sp = aktive[i], k = freunde.hinweise[i];
        if (k) {
          const platz = aktive.length === 2 ? sp.platz : 0;
          blasen.taste(k.punkt, KAEFIG_HOEHE + 0.85, hatHandy(sp) ? 'Aktion' : eingabe.hatGamepad(platz) ? 'B' : platz === 1 ? 'Umschalt' : 'E');
        }
        const t = tafeln.bei(sp.spieler);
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
  function nachBild(dt) {
    blasen.update(dt, ansicht);
    if (zustand === 'lobby') lobby.schilder();
  }

  zeigeStart();
  if (!(uebergabe && starteNachUebergabe()) && ['ente', 'hase', 'beide', 'tausch'].includes(wahl)) starteSpiel(standardZuordnung(wahl));

  return {
    vorher, step, render, nachBild, starteSpiel, standardZuordnung, zeigeStart, zeigeLobby, tausche, starteSchluss,
    haelften() { return zuZweit() && teilung.anteil > 0 ? teilung.kameras : null; },
    alle, kamera, teilung, freunde, gegner, leben, boss, buddel, szenen, lobby, host, aussehen,
    get zustand() { return zustand; },
    get aktive() { return aktive; },
    get wartet() { return wartetBis > 0; },
  };
}
