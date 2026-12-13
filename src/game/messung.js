// Messung des Spielgefühls, nur mit ?debug=1 geladen. In der Konsole: __spiel.messen()
// Setzt Ente und Hase an feste Stellen, rechnet Logikschritte (60 pro Sekunde) mit fester Eingabe
// und misst Laufen, Springen, Kollision und Kamera. Danach stehen die Figuren wieder wie vorher.
// Die Orte gehören zu content/level1.json (Mühlenhof): Wiese bei (5, 6), Heuballen bei (-11.5, -14),
// Scheune bei (18, 0), Steg bei (0, -31), Wasser ab z = -30.
import * as THREE from 'three';
import { createFollowCamera } from '../engine/camera.js';

const DT = 1 / 60;
const AUS = { moveX: 0, moveY: 0, jump: false, action: false, camX: 0 };
const VOR = { ...AUS, moveY: 1 }; // bei Kameradrehung 0 heißt das: Richtung -z
const rund = (v, stellen = 3) => (typeof v === 'number' && isFinite(v) ? +v.toFixed(stellen) : v);
const tempoVon = (s) => Math.hypot(s.body.vx, s.body.vz);

function sichere(s) {
  const felder = {};
  for (const k in s) { const v = s[k]; if (typeof v !== 'object' && typeof v !== 'function') felder[k] = v; }
  return { felder, body: { ...s.body }, sicher: { ...s.sicher } };
}
function stelleWiederHer(s, alt) {
  Object.assign(s, alt.felder);
  Object.assign(s.body, alt.body);
  Object.assign(s.sicher, alt.sicher);
  s.ereignisse.length = 0;
}

// n Schritte rechnen. jeSchritt(i) darf false zurückgeben, dann ist Schluss. Gibt die Zahl der Schritte zurück.
function laufe(s, n, eingabe, yaw = 0, jeSchritt) {
  for (let i = 0; i < n; i++) {
    s.step(DT, eingabe, yaw);
    s.ereignisse.length = 0;
    if (jeSchritt && jeSchritt(i) === false) return i + 1;
  }
  return n;
}

function stelle(s, x, z, y = 0) {
  s.setze(x, y, z);
  s.blick = Math.PI; // schaut nach -z
  laufe(s, 6, AUS);
}

// ---------- Laufen ----------
function laufen(s) {
  const T = s.tempo, aus = {};
  stelle(s, 5, 6);
  aus.aufTempo = laufe(s, 300, VOR, 0, () => tempoVon(s) < 0.99 * T) * DT;
  laufe(s, 60, VOR);
  aus.bremsen = laufe(s, 300, AUS, 0, () => tempoVon(s) > 0.05) * DT;
  stelle(s, 5, 6);
  laufe(s, 60, VOR);
  aus.kehrtwende = laufe(s, 300, { ...AUS, moveY: -1 }, 0, () => s.body.vz < 0.99 * T) * DT;
  stelle(s, 5, 6);
  let gelandet = false;
  const n = laufe(s, 300, { ...VOR, jump: true }, 0, (i) => {
    if (i > 1 && s.body.grounded) { gelandet = true; return false; }
    return tempoVon(s) < 0.99 * T;
  });
  aus.aufTempoLuft = gelandet ? 'nicht erreicht' : n * DT;
  return aus;
}

// ---------- Springen ----------
// modus: 'halten' (Taste bleibt unten), 'scheitel' (am höchsten Punkt loslassen),
// 'kurz' (nur 3 Schritte drücken), 'flattern' (am höchsten Punkt loslassen, gleich wieder drücken und halten)
function sprung(s, modus, anlauf) {
  if (anlauf) { stelle(s, 5, 10); laufe(s, 40, VOR); } else stelle(s, 5, 6);
  const y0 = s.body.y, z0 = s.body.z;
  let hoch = 0, runter = 0, hoehe = 0, gipfel = false, flatter = 0, los = 0;
  for (let i = 0; i < 900; i++) {
    let jump = true;
    if (modus === 'kurz') jump = i < 3;
    else if (modus === 'scheitel') jump = !gipfel;
    else if (modus === 'flattern' && gipfel) jump = ++los > 2;
    const vorher = s.body.y;
    s.step(DT, { ...AUS, moveY: anlauf ? 1 : 0, jump }, 0);
    s.ereignisse.length = 0;
    if (s.flattert) flatter++;
    hoehe = Math.max(hoehe, s.body.y - y0);
    if (!gipfel && i > 0 && s.body.y <= vorher) gipfel = true;
    if (gipfel) runter++; else hoch++;
    if (i > 1 && s.body.grounded) break;
  }
  return { hoehe, hoch: hoch * DT, runter: runter * DT, luft: (hoch + runter) * DT, flatter: flatter * DT, weite: z0 - s.body.z };
}

// ---------- Kollision ----------
function groessterRuck(s, n, eingabe, bisBoden) {
  let max = 0, px = s.body.x, pz = s.body.z;
  laufe(s, n, eingabe, 0, (i) => {
    max = Math.max(max, Math.hypot(s.body.x - px, s.body.z - pz));
    px = s.body.x; pz = s.body.z;
    return !(bisBoden && i > 1 && s.body.grounded);
  });
  return max;
}

function kollision(s) {
  const aus = {};
  // neben der Kante des Heuballens herunterfallen
  s.setze(-10.20, 2.0, -14);
  aus.ruckKante = groessterRuck(s, 120, AUS, true) * 100;
  // langsam vom Heuballen herunterlaufen (30 % Stick nach +x)
  stelle(s, -11.5, -14, 1.0);
  aus.ruckHeuballen = groessterRuck(s, 150, { ...AUS, moveX: 0.3 }, false) * 100;
  // gegen die Südwand der Scheune laufen
  stelle(s, 18, 6);
  laufe(s, 90, VOR);
  aus.tempoAnWand = tempoVon(s);
  // 0,3 m hoch auf den Steg und wieder herunter: Höhensprung der gezeichneten Figur pro Schritt
  const zeichneY = () => { s.render(1, DT, 0); return s.modell.wurzel.position.y; };
  stelle(s, 0, -27);
  let y = zeichneY(), max = 0;
  laufe(s, 40, VOR, 0, () => { const n = zeichneY(); max = Math.max(max, Math.abs(n - y)); y = n; });
  aus.stufeHoch = max * 100;
  stelle(s, 0, -29.5, 0.3);
  y = zeichneY(); max = 0;
  let luft = 0;
  laufe(s, 40, { ...AUS, moveY: -1 }, 0, () => {
    const n = zeichneY(); max = Math.max(max, Math.abs(n - y)); y = n;
    if (!s.body.grounded) luft++;
  });
  aus.stufeRunter = max * 100;
  aus.stufeRunterLuft = luft;
  // ins Wasser: Zeit, bis die Figur zurückgesetzt wird
  s.setze(5, 0, -32);
  let zurueck = false, n = 0;
  for (; n < 300 && !zurueck; n++) { s.step(DT, AUS, 0); zurueck = s.ereignisse.length > 0; s.ereignisse.length = 0; }
  aus.wasser = s.schwimmer ? 'schwimmt' : zurueck ? n * DT : 'nie';
  return aus;
}

// ---------- Kamera ----------
const KAMERA_NEU = createFollowCamera.length >= 2; // ab der Fassung mit Verdeckung und Mitdrehen
const KAMERA_OPT = { auto: true, verdeckung: true };

function drinnen(solids, x, y, z) {
  for (const s of solids) {
    if (s.off || s.luftig || y > s.top || y < s.bottom) continue;
    if (s.r !== undefined) {
      if (s.r >= 1.3 && Math.hypot(x - s.x, z - s.z) <= s.r) return true; // Bäume, Steine, Käfige zählen nicht
    } else if (x >= s.minX && x <= s.maxX && z >= s.minZ && z <= s.maxZ) return true;
  }
  return false;
}
function sichtFrei(solids, von, x, y, z) {
  for (let i = 1; i < 200; i++) {
    const t = i / 200;
    if (drinnen(solids, von.x + (x - von.x) * t, von.y + (y - von.y) * t, von.z + (z - von.z) * t)) return false;
  }
  return true;
}

function kamera(s, spiel) {
  const aus = {};
  const solids = spiel.welt.solids;
  const punkt = () => s.punkt || s.modell.wurzel.position;
  function neu() {
    const c = new THREE.PerspectiveCamera(55, 16 / 9, 0.1, 220);
    const k = createFollowCamera(c, solids);
    k.bild = (camX = 0) => {
      s.render(1, DT, 0);
      if (KAMERA_NEU) k.update(DT, [punkt()], camX, KAMERA_OPT); else k.update(DT, [punkt()], camX);
    };
    k.c = c;
    return k;
  }

  // Mitgehen beim Sprung aus dem Stand (Taste am höchsten Punkt losgelassen)
  let k = neu();
  stelle(s, 5, 6);
  for (let i = 0; i < 60; i++) k.bild();
  const y0 = k.ziel.y, f0 = s.body.y;
  let mit = 0, hoehe = 0, gipfel = false;
  for (let i = 0; i < 200; i++) {
    const vorher = s.body.y;
    s.step(DT, { ...AUS, jump: !gipfel }, 0);
    s.ereignisse.length = 0;
    if (i > 0 && s.body.y <= vorher) gipfel = true;
    k.bild();
    mit = Math.max(mit, Math.abs(k.ziel.y - y0));
    hoehe = Math.max(hoehe, s.body.y - f0);
    if (i > 1 && s.body.grounded) break;
  }
  aus.mitgehen = mit;
  aus.mitgehenSprung = hoehe;

  // Blickpunkt vor oder hinter der Figur beim Geradeauslaufen (+ = voraus)
  k = neu();
  stelle(s, 5, 10);
  for (let i = 0; i < 30; i++) k.bild();
  for (let i = 0; i < 120; i++) { s.step(DT, VOR, k.yaw); s.ereignisse.length = 0; k.bild(); }
  const v = tempoVon(s) || 1, p = punkt();
  aus.vorausschau = ((k.ziel.x - p.x) * s.body.vx + (k.ziel.z - p.z) * s.body.vz) / v;

  // Figur hinter der Scheune: sieht die Kamera sie?
  k = neu();
  stelle(s, 18, -5.5);
  k.yaw = 0;
  for (let i = 0; i < 180; i++) k.bild();
  const b = s.body;
  aus.sichtScheune = sichtFrei(solids, k.c.position, b.x, b.y + 0.5, b.z) && sichtFrei(solids, k.c.position, b.x, b.y + 0.95, b.z)
    ? 'sichtbar' : 'verdeckt';
  aus.abstandScheune = k.c.position.distanceTo(new THREE.Vector3(b.x, b.y + 1, b.z));

  // 3 s seitlich laufen ohne Kameraeingabe: so weit dreht die Kamera von selbst mit
  k = neu();
  stelle(s, 0, -5);
  for (let i = 0; i < 30; i++) k.bild();
  const yaw0 = k.yaw;
  for (let i = 0; i < 180; i++) { s.step(DT, { ...AUS, moveX: 1 }, k.yaw); s.ereignisse.length = 0; k.bild(); }
  aus.mitdrehen = Math.abs(k.yaw - yaw0);

  // Kameradrehung per Taste: Zeit, bis das volle Drehtempo erreicht ist
  k = neu();
  stelle(s, 5, 6);
  for (let i = 0; i < 30; i++) k.bild();
  const raten = [];
  for (let i = 0; i < 60; i++) { const y = k.yaw; k.bild(1); raten.push(Math.abs(k.yaw - y) / DT); }
  aus.drehtempo = raten[59];
  aus.drehAnlauf = raten.findIndex((r) => r >= 0.99 * raten[59]) * DT;
  return aus;
}

// ---------- Eingabe ----------
// Taste zwischen zwei Bildern gedrückt und wieder losgelassen: kommt der Sprung an?
function eingabe(spiel) {
  const input = spiel.input;
  window.dispatchEvent(new KeyboardEvent('keydown', { code: 'Space', key: ' ' }));
  window.dispatchEvent(new KeyboardEvent('keyup', { code: 'Space', key: ' ' }));
  input.update();
  const e = input.players[0];
  const an = !!(e.jump || e.jumpDruck);
  if (input.verbraucht) input.verbraucht();
  return an ? 'kommt an' : 'verloren';
}

// ---------- Bild ----------
// Zeichnet mitten zwischen zwei Logikschritten (alpha 0,5) und schaut, ob Huhn und Blickrichtung
// dort auch auf halbem Weg stehen ("gleitet") oder schon am Ende des Schritts ("springt").
function bild(spiel) {
  const aus = { huhn: 'kein Huhn', blick: '' };
  const c = spiel.renderer.domElement;
  aus.aufloesung = c.width + 'x' + c.height;
  const halb = (anteil) => (Math.abs(anteil - 0.5) < 0.05 ? 'gleitet' : 'springt');
  const g = spiel.gegner, h = g.liste.find((k) => !k.platt && k.weg > 0.01);
  if (h) {
    const vorX = h.x, vorZ = h.z;
    g.step(DT, []);
    if (g.render.length >= 3) g.render(0.5, 0, 0); else g.render(0, 0);
    const w = h.modell.wurzel.position, weg = Math.hypot(h.x - vorX, h.z - vorZ);
    aus.huhn = weg > 0 ? halb(Math.hypot(w.x - vorX, w.z - vorZ) / weg) : 'steht';
  }
  const s = spiel.ente;
  stelle(s, 5, 6);
  laufe(s, 60, VOR);
  const zeigt = () => s.blick + (s.blickVersatz || 0);
  const vorher = zeigt();
  laufe(s, 1, { ...AUS, moveX: 1 });
  s.render(0.5, 0, 0);
  const kurz = (a) => Math.atan2(Math.sin(a), Math.cos(a));
  const dreh = kurz(zeigt() - vorher);
  aus.blick = Math.abs(dreh) > 0.001 ? halb(kurz(s.modell.wurzel.rotation.y - vorher) / dreh) : 'dreht nicht';
  return aus;
}

export function messe(spiel) {
  const zeilen = [];
  const zeile = (was, einheit, ente, hase) => zeilen.push({ was, ente: rund(ente), hase: rund(hase), einheit });
  const alt = [sichere(spiel.ente), sichere(spiel.hase)];
  try {
    const figuren = [spiel.ente, spiel.hase];
    const l = figuren.map(laufen);
    zeile('Laufen: Zeit bis volles Tempo', 's', l[0].aufTempo, l[1].aufTempo);
    zeile('Laufen: Bremsen bis zum Stand', 's', l[0].bremsen, l[1].bremsen);
    zeile('Laufen: Kehrtwende bis volles Tempo zurück', 's', l[0].kehrtwende, l[1].kehrtwende);
    zeile('Luft: Zeit bis volles Tempo', 's', l[0].aufTempoLuft, l[1].aufTempoLuft);

    const halten = figuren.map((s) => sprung(s, 'halten'));
    const scheitel = figuren.map((s) => sprung(s, 'scheitel'));
    const kurz = figuren.map((s) => sprung(s, 'kurz'));
    const flatter = sprung(spiel.ente, 'flattern');
    zeile('Sprung: Höhe (Taste gehalten)', 'm', halten[0].hoehe, halten[1].hoehe);
    zeile('Sprung: Dauer hoch', 's', scheitel[0].hoch, scheitel[1].hoch);
    zeile('Sprung: Dauer runter (am Scheitel losgelassen)', 's', scheitel[0].runter, scheitel[1].runter);
    zeile('Sprung: Dauer runter (Taste gehalten)', 's', halten[0].runter, halten[1].runter);
    zeile('Sprung: Schweben bei nur gehaltener Taste', 's', halten[0].flatter, halten[1].flatter);
    zeile('Sprung: Höhe bei kurzem Druck (3 Schritte)', 'm', kurz[0].hoehe, kurz[1].hoehe);
    zeile('Flattern: Dauer bei neu gedrückter Taste', 's', flatter.flatter, '');
    const weit = figuren.map((s) => sprung(s, 'scheitel', true));
    zeile('Sprungweite aus vollem Lauf', 'm', weit[0].weite, weit[1].weite);
    zeile('Sprungweite mit Flattern', 'm', sprung(spiel.ente, 'flattern', true).weite, '');

    const k = figuren.map(kollision);
    zeile('Kollision: erlaubter Positionssprung (1,5 x Tempo x dt)', 'cm', 150 * spiel.ente.tempo * DT, 150 * spiel.hase.tempo * DT);
    zeile('Kollision: Ruck beim Fallen neben der Kante', 'cm', k[0].ruckKante, k[1].ruckKante);
    zeile('Kollision: größter Schritt beim langsamen Herunterlaufen', 'cm', k[0].ruckHeuballen, k[1].ruckHeuballen);
    zeile('Kollision: Tempo beim Laufen gegen die Scheune', 'm/s', k[0].tempoAnWand, k[1].tempoAnWand);
    zeile('Stufe 0,3 m hoch: Höhensprung der Figur pro Schritt', 'cm', k[0].stufeHoch, k[1].stufeHoch);
    zeile('Stufe 0,3 m runter: Höhensprung der Figur pro Schritt', 'cm', k[0].stufeRunter, k[1].stufeRunter);
    zeile('Stufe 0,3 m runter: Schritte in der Luft', '', k[0].stufeRunterLuft, k[1].stufeRunterLuft);
    zeile('Wasser: Zeit bis zum Zurücksetzen', 's', k[0].wasser, k[1].wasser);

    const c = figuren.map((s) => kamera(s, spiel));
    zeile('Kamera: Mitgehen beim Sprung', 'm', c[0].mitgehen, c[1].mitgehen);
    zeile('Kamera: Sprunghöhe dabei', 'm', c[0].mitgehenSprung, c[1].mitgehenSprung);
    zeile('Kamera: Blickpunkt vor der Figur (+) oder dahinter (-)', 'm', c[0].vorausschau, c[1].vorausschau);
    zeile('Kamera: Figur bei (18, 0, -5.5) hinter der Scheune', '', c[0].sichtScheune, c[1].sichtScheune);
    zeile('Kamera: Abstand dabei', 'm', c[0].abstandScheune, c[1].abstandScheune);
    zeile('Kamera: Mitdrehen nach 3 s seitlichem Lauf', 'rad', c[0].mitdrehen, c[1].mitdrehen);
    zeile('Kamera: Drehtempo per Taste', 'rad/s', c[0].drehtempo, '');
    zeile('Kamera: Zeit bis volles Drehtempo', 's', c[0].drehAnlauf, '');

    zeile('Eingabe: Tastendruck zwischen zwei Bildern', '', eingabe(spiel), '');

    const b = bild(spiel);
    zeile('Bild: Renderauflösung', '', b.aufloesung, '');
    zeile('Bild: Huhn zwischen zwei Logikschritten', '', b.huhn, '');
    zeile('Bild: Blickrichtung zwischen zwei Logikschritten', '', b.blick, '');
  } finally {
    stelleWiederHer(spiel.ente, alt[0]);
    stelleWiederHer(spiel.hase, alt[1]);
  }
  if (console.table) console.table(zeilen);
  return zeilen;
}
