// Verfolgerkamera: schaut von schräg hinten auf die Mitte aller Figuren, zoomt heraus,
// wenn sie sich voneinander entfernen, und lässt sich mit camX um die Figuren drehen.
// Dazu das dynamisch geteilte Bild für zwei Spieler (createSplitCamera). Regeln: AGENTS.md, "Kamera".
//
// Ein Punkt, dem die Kamera folgt, ist { x, y, z } und darf mehr mitbringen (Spieler.punkt):
//   bodenY   Höhe, auf der die Figur zuletzt stand: bei Sprüngen bleibt der Blick dort
//   vx, vz   Geschwindigkeit: die Kamera schaut etwas voraus und dreht sich hinter die Figur
//   tempo    das volle Lauftempo der Figur
//   steht, frei   0 bis 1: so weit darf sich die Kamera von selbst drehen. steht = 0 in der Luft, frei = 0 in einer ganzen Sprungpassage
//   kNah, kTief, kYaw   Ruhekamera, zum Beispiel beim Sitzen: näher heran (Faktor), flacher (Radiant), in diese Richtung drehen
import * as THREE from 'three';
import { strahl } from './collision.js';

let NAH = 10;              // Abstand, wenn alle beieinander stehen (Meter), je Level einstellbar (setzeKamera)
const FERN = 38;           // weiter zoomt die Kamera nicht heraus
const ZOOM_JE_METER = 1.6; // so viel weiter weg pro Meter, den die Figuren von ihrer Mitte entfernt sind
let NEIGUNG = 0.5;         // Blick von oben, in Radiant (rund 29 Grad), je Level einstellbar
const DREHTEMPO = 2.2;     // Radiant pro Sekunde bei vollem Ausschlag
const DREH_ANLAUF = 0.15;  // so lange schwillt das Drehtempo an und ab (Sekunden)

const MITDREHEN = 0.8;       // so schnell dreht sich die Kamera von selbst hinter die Figur (rad/s bei seitlichem Lauf)
const MITDREHEN_NACH = 1;    // erst so lange nach der letzten Kameraeingabe (Sekunden)
const MITDREHEN_BIS = 2.36;  // läuft die Figur auf die Kamera zu (mehr als 135 Grad zur Blickrichtung): nicht drehen
const VORAUS = 0.8;          // so weit liegt der Blickpunkt bei vollem Tempo vor der Figur (Meter)
const HOEHEN_BAND = 2;       // erst so weit über oder unter der letzten Bodenhöhe geht der Blick mit (Meter)

const SICHT_MIN = 2.5;       // näher rückt die Kamera nicht heran, auch wenn etwas im Weg steht (Meter)
const SICHT_RAND = 0.4;      // so weit bleibt sie vor dem Hindernis
const SICHT_ENG = 1.3;        // steckt sie dabei in einer Wand, zeichnet sie erst ab hier: sonst füllt die Rückseite von Kletterwänden das Bild
const SICHT_BREITE = 0.35;   // zwei weitere Strahlen so weit links und rechts neben der Kamera

export const TEILEN_AB = 14;   // Figuren weiter auseinander: das Bild teilt sich (Meter)
export const VEREINEN_AB = 12; // Figuren näher zusammen: das Bild wächst wieder zusammen
// Ruhige Kamera (Einstellung im Pausenmenü, Standard): Sie behält ihre Richtung, statt sich hinter die Figur zu drehen,
// folgt Bossen nur gemächlich und teilt das Bild später. Ausgeschaltet gelten die Werte oben.
let RUHIG = false;
export function setzeRuhig(an) { RUHIG = !!an; }
const TEILEN_RUHIG = 20, VEREINEN_RUHIG = 13;
const UEBERGANG = 0.4;         // so lange dauert das Teilen und das Zusammenwachsen (Sekunden)

// Kamera schräg hinter den Punkt (x, y, z) stellen. Sie schaut auf den Blickpunkt 1 m darüber.
// naehe < 1 rückt sie auf der Blicklinie heran (wenn etwas im Weg steht), der Blickwinkel bleibt.
function stelle(camera, x, y, z, yaw, abstand, naehe = 1, solids = null, neigung = NEIGUNG, eng = false) {
  const flach = Math.cos(neigung) * abstand * naehe;
  camera.position.set(
    x + Math.sin(yaw) * flach,
    y + 1 + (Math.sin(neigung) * abstand - 1) * naehe,
    z + Math.cos(yaw) * flach,
  );
  camera.lookAt(x, y + 1, z);
  // Am Hang liegt der Boden dicht unter der Kamera: dann näher zeichnen, sonst klafft unten im Bild ein Loch.
  let nah = Math.min(3, abstand * naehe * 0.3);
  if (eng && abstand * naehe < SICHT_MIN * 1.3) nah = Math.max(nah, SICHT_ENG);
  if (solids && solids.gelaende) nah = Math.max(0.3, Math.min(nah, (camera.position.y - solids.gelaende.hoehe(camera.position.x, camera.position.z)) * 0.8));
  setzeNah(camera, nah);
}

// Was ganz nah vor der Kamera steht (Busch, Ast, Schild), wird nicht gezeichnet, sonst verdeckt es die Figur.
export function setzeNah(camera, nah) { if (Math.abs(camera.near - nah) > 0.08) { camera.near = nah; camera.updateProjectionMatrix(); } }

// "kamera" aus der Level-Datei: { abstand: Meter, neigung: Grad }
// zonen: [{ x, z, b, t, neigung, abstand }] siehe createLage(), oder mit blick: Rechtecke, in denen die Kamera von selbst in Richtung blick schaut (Grad, 180 = Norden), z. B. in engen Räumen.
let ZONEN = [];
export function setzeKamera({ abstand = 10, neigung = 29, zonen = [] } = {}) { NAH = abstand; NEIGUNG = neigung * Math.PI / 180; ZONEN = zonen; }
function zuZone(yaw, p, dt) {
  for (const z of ZONEN) if (z.blick !== undefined && Math.abs(p.x - z.x) < z.b / 2 && Math.abs(p.z - z.z) < z.t / 2 && (z.y === undefined || Math.abs(p.y - z.y) < 3)) { const diff = kurz((z.blick + 180) * Math.PI / 180 - yaw), max = Math.min(2.6, Math.abs(diff) * 4) * dt; return Math.max(-max, Math.min(max, diff)); }
  return null;
}

// Zonen mit neigung (Grad) oder abstand (Meter): In Sprungpassagen schaut die Kamera steiler von oben, damit man die nächste Trittfläche und den Schatten sieht.
// Sie gleitet in gut einer Sekunde dorthin und dreht sich dabei nicht. Rückgabe von folge(): mehr Neigung (Radiant) und mehr Abstand (Meter)
function createLage() {
  const l = { tief: 0, weit: 0, neu: true };
  l.folge = function (punkte, dt) {
    let tief = 0, weit = 0;
    for (const p of punkte) for (const z of ZONEN) if ((z.neigung !== undefined || z.abstand !== undefined) && Math.abs(p.x - z.x) < z.b / 2 && Math.abs(p.z - z.z) < z.t / 2 && (z.y === undefined || Math.abs(p.y - z.y) < (z.h || 3))) { if (z.neigung !== undefined) tief += (z.neigung * Math.PI / 180 - NEIGUNG) / punkte.length; if (z.abstand !== undefined) weit += (z.abstand - NAH) / punkte.length; break; }
    const k = l.neu ? 1 : 1 - Math.exp(-dt * 2); l.neu = false; l.tief += (tief - l.tief) * k; l.weit += (weit - l.weit) * k; return l;
  };
  return l;
}

// Im Bosskampf: Die Kamera hält diesen Punkt { x, z } mit im Bild, sie dreht sich hinter die Figur mit Blick zum Boss.
let FOKUS = null;
export function setzeFokus(p) { FOKUS = p || null; }
const FOKUS_RUHE = 0.26, FOKUS_TEMPO = 3; // so weit darf der Boss neben der Bildmitte stehen (rad), höchstes Drehtempo (rad/s)
function zumFokus(yaw, p, dt) {
  const dx = p.x - FOKUS.x, dz = p.z - FOKUS.z, l = Math.hypot(dx, dz); if (l < 1.2) return 0;
  const diff = kurz(Math.atan2(dx, dz) - yaw), zuviel = Math.abs(diff) - (RUHIG ? 0.55 : FOKUS_RUHE); if (zuviel <= 0) return 0;
  const schritt = Math.min(zuviel, Math.min(RUHIG ? 1.1 : FOKUS_TEMPO, zuviel * 3.2) * Math.min(1, (l - 1) / 3) * dt);
  return diff < 0 ? -schritt : schritt;
}

// Ruhekamera (kNah, kTief, kYaw am Punkt der Figur): Mittelwert über die Figuren, denen die Kamera folgt
function ruhe(punkte, feld, sonst) { let s = 0; for (const p of punkte) s += p[feld] === undefined ? sonst : p[feld]; return s / punkte.length; }
function zurRuhe(yaw, punkte, dt) { for (const p of punkte) if (p.kYaw !== undefined) return kurz(p.kYaw - yaw) * Math.min(1, dt * 2.2); return null; }

const darf = (wert) => (wert === undefined ? 1 : wert);

// Winkel auf den kürzesten Weg bringen (-Pi bis Pi)
function kurz(winkel) { return Math.atan2(Math.sin(winkel), Math.cos(winkel)); }

// Blickpunkt für eine Figur: läuft mit ihr mit, schaut in Laufrichtung voraus
// und bleibt bei Sprüngen auf der Höhe, auf der sie zuletzt stand.
function createBlick() {
  const b = { x: 0, y: 0, z: 0, vorX: 0, vorZ: 0, neu: true };
  b.folge = function (p, dt) {
    let hoehe = p.bodenY === undefined ? p.y : p.bodenY;
    if (p.y > hoehe + HOEHEN_BAND) hoehe = p.y - HOEHEN_BAND;
    else if (p.y < hoehe - HOEHEN_BAND) hoehe = p.y + HOEHEN_BAND;
    if (b.neu) {
      b.neu = false;
      b.x = p.x; b.y = hoehe; b.z = p.z; b.vorX = 0; b.vorZ = 0;
      return;
    }
    const vx = p.vx || 0, vz = p.vz || 0;
    const je = VORAUS / (p.tempo || 6);
    let zielX = vx * je, zielZ = vz * je;
    const l = Math.hypot(zielX, zielZ);
    if (l > VORAUS) { zielX *= VORAUS / l; zielZ *= VORAUS / l; }
    const kv = 1 - Math.exp(-dt * 3);
    b.vorX += (zielX - b.vorX) * kv;
    b.vorZ += (zielZ - b.vorZ) * kv;
    // mit der Figur mitlaufen (sonst hinge der Blick hinterher), den Rest weich nachziehen
    const k = 1 - Math.exp(-dt * 6);
    b.x += vx * dt; b.z += vz * dt;
    b.x += (p.x + b.vorX - b.x) * k;
    b.z += (p.z + b.vorZ - b.z) * k;
    b.y += (hoehe - b.y) * (1 - Math.exp(-dt * 4));
  };
  return b;
}

// Drehen per Taste oder Stick: das Tempo schwillt in 0,15 s an und ab.
function createDreher() {
  const d = { tempo: 0, ruhe: MITDREHEN_NACH }; // ruhe: Sekunden seit der letzten Kameraeingabe
  // Gibt zurück, um wie viel sich die Kamera in diesem Bild dreht.
  d.schritt = function (camX, dt) {
    const max = dt / DREH_ANLAUF, diff = camX - d.tempo;
    d.tempo += diff > max ? max : diff < -max ? -max : diff;
    d.ruhe = Math.abs(camX) > 0.05 || Math.abs(d.tempo) > 0.05 ? 0 : d.ruhe + dt;
    return d.tempo * DREHTEMPO * dt;
  };
  return d;
}

// Um wie viel sich eine Kamera (Richtung yaw) in diesem Bild von selbst hinter die Figur p dreht.
// Am stärksten, wenn die Figur quer durchs Bild läuft. Gar nicht, wenn sie auf die Kamera zuläuft.
function mitdrehen(yaw, p, dt) {
  if (FOKUS) return zumFokus(yaw, p, dt) * darf(p.steht);
  if (p.kYaw !== undefined) return zurRuhe(yaw, [p], dt);
  if (ZONEN.length) { const z = zuZone(yaw, p, dt); if (z !== null) return z * darf(p.frei); }
  if (RUHIG) return 0; // Zonen und Ruhekamera gelten weiter
  const vx = p.vx || 0, vz = p.vz || 0, v = Math.hypot(vx, vz);
  if (v < 0.5) return 0;
  const diff = kurz(Math.atan2(-vx, -vz) - yaw); // 0 = die Figur läuft genau von der Kamera weg
  const a = Math.abs(diff);
  if (a >= MITDREHEN_BIS) return 0;
  let staerke = Math.sin(a);
  if (a > Math.PI / 2) staerke *= (MITDREHEN_BIS - a) / (MITDREHEN_BIS - Math.PI / 2);
  const schritt = Math.min(a, staerke * MITDREHEN * Math.min(1, v / (p.tempo || 6)) * dt) * darf(p.frei);
  return diff < 0 ? -schritt : schritt;
}

// Verdeckung: Strahlen vom Blickpunkt zur Kamera (und knapp links und rechts daneben) gegen die
// festen Körper der Welt. Steht etwas im Weg, rückt die Kamera davor: schnell heran, langsam zurück.
// sicht.naehe ist der Anteil der vollen Entfernung (1 = nichts im Weg).
// sicht.eng: Das Hindernis ist näher als der kleinste Abstand, die Kamera steckt also darin.
function createSicht() {
  const s = { naehe: 1, eng: false };
  s.update = function (solids, x, y, z, yaw, abstand, dt, minimum, neigung = NEIGUNG) {
    const flach = Math.cos(neigung) * abstand, hoch = Math.sin(neigung) * abstand;
    const sx = Math.sin(yaw), cz = Math.cos(yaw);
    const kx = x + sx * flach, kz = z + cz * flach;
    let frei = 1;
    for (let seite = -1; seite <= 1; seite++) {
      const t = strahl(solids, x, y + 1, z, kx + cz * seite * SICHT_BREITE, y + hoch, kz - sx * seite * SICHT_BREITE);
      if (t < frei) frei = t;
    }
    s.eng = false;
    if (frei < 1) {
      const laenge = Math.hypot(flach, hoch - 1);
      s.eng = frei * laenge < minimum;
      frei = Math.min(1, Math.max(minimum / laenge, frei - SICHT_RAND / laenge));
    }
    s.naehe += (frei - s.naehe) * (1 - Math.exp(-dt * (frei < s.naehe ? 25 : 2)));
    return s.naehe;
  };
  return s;
}

// solids: die festen Körper der Welt (für die Verdeckung), darf fehlen.
export function createFollowCamera(camera, solids) {
  const ziel = new THREE.Vector3();
  const blicke = []; // je Figur ein Blickpunkt, die Kamera schaut auf ihre Mitte
  const dreher = createDreher();
  const sicht = createSicht();
  const lage = createLage(), cam = { yaw: 0, abstand: NAH, naehe: 1, ziel, blicke };
  let erstesMal = true;
  let anzahl = 0;

  // punkte: Array von Punkten (siehe oben). camX: -1 bis 1.
  // opt.maxStreuung deckelt den Zoom: weiter als bei diesem Abstand zur Mitte zoomt die Kamera nicht heraus.
  // opt.auto: bei einer einzelnen Figur dreht sich die Kamera von selbst hinter sie.
  // opt.verdeckung: die Kamera rückt heran, wenn etwas zwischen ihr und dem Blickpunkt steht.
  cam.update = function (dt, punkte, camX, opt) {
    const maxStreuung = opt && opt.maxStreuung !== undefined ? opt.maxStreuung : Infinity;
    cam.yaw -= dreher.schritt(camX, dt);
    if (opt && (FOKUS || ZONEN.length) && punkte.length === 2 && dreher.ruhe >= MITDREHEN_NACH) { const m = { x: (punkte[0].x + punkte[1].x) / 2, y: (punkte[0].y + punkte[1].y) / 2, z: (punkte[0].z + punkte[1].z) / 2 }, q = (feld) => Math.min(darf(punkte[0][feld]), darf(punkte[1][feld])); cam.yaw += FOKUS ? zumFokus(cam.yaw, m, dt) * q('steht') : (zuZone(cam.yaw, m, dt) || 0) * q('frei'); }
    if (opt && punkte.length === 2 && dreher.ruhe >= MITDREHEN_NACH) cam.yaw += zurRuhe(cam.yaw, punkte, dt) || 0;
    if (opt && opt.auto && punkte.length === 1 && dreher.ruhe >= MITDREHEN_NACH) cam.yaw += mitdrehen(cam.yaw, punkte[0], dt);

    const n = punkte.length;
    while (blicke.length < n) blicke.push(createBlick());
    if (erstesMal || n !== anzahl) for (const b of blicke) b.neu = true;
    anzahl = n;
    let mx = 0, my = 0, mz = 0;
    ziel.set(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const p = punkte[i], b = blicke[i];
      b.folge(p, dt);
      ziel.x += b.x / n; ziel.y += b.y / n; ziel.z += b.z / n;
      mx += p.x / n; my += p.y / n; mz += p.z / n;
    }
    let streuung = 0;
    for (const p of punkte) {
      const d = Math.hypot(p.x - mx, p.y - my, p.z - mz);
      if (d > streuung) streuung = d;
    }
    if (erstesMal) lage.neu = true; lage.folge(punkte, dt);
    const wunsch = Math.min(FERN, NAH * ruhe(punkte, 'kNah', 1) + lage.weit + Math.min(streuung, maxStreuung) * ZOOM_JE_METER), neigung = NEIGUNG + lage.tief + ruhe(punkte, 'kTief', 0); cam.tief = lage.tief;

    if (erstesMal) {
      cam.abstand = wunsch;
      sicht.naehe = 1;
      erstesMal = false;
    } else {
      cam.abstand += (wunsch - cam.abstand) * (1 - Math.exp(-dt * 2.5));
    }

    // Im weit herausgezoomten Bild für zwei rückt die Kamera nur so weit heran wie im nahen Bild auch.
    if (solids && opt && opt.verdeckung) {
      cam.naehe = sicht.update(solids, ziel.x, ziel.y, ziel.z, cam.yaw, cam.abstand, dt, SICHT_MIN + Math.max(0, cam.abstand - NAH), neigung);
    } else {
      cam.naehe = sicht.naehe = 1; sicht.eng = false;
    }
    stelle(camera, ziel.x, ziel.y, ziel.z, cam.yaw, cam.abstand, cam.naehe, solids, neigung, sicht.eng);
  };

  cam.springe = function () { erstesMal = true; };

  return cam;
}

// Dynamisch geteiltes Bild für zwei Figuren, wie in den LEGO-Spielen.
// gemeinsam: die Verfolgerkamera von oben, camera: ihre THREE-Kamera.
// Unter 12 m Abstand gibt es ein Bild, über 14 m zwei Hälften mit je einer eigenen Kamera.
// teil.anteil läuft dabei in 0,4 s von 0 (ein Bild) nach 1 (ganz geteilt) und wieder zurück.
// Solange anteil > 0 ist, zeichnet das Spiel die zwei Kameras teil.kameras (links, rechts).
export function createSplitCamera(gemeinsam, camera, solids) {
  const kameras = [camera.clone(), camera.clone()];
  const yaws = [0, 0];                                      // Drehung der eigenen Kamera je Figur
  const dreher = [createDreher(), createDreher()];
  const sicht = [createSicht(), createSicht()], lage = [createLage(), createLage()];
  const v = new THREE.Vector3();
  let figuren = null; // die Positionen aus dem letzten update
  let s = 0; // Fortschritt des Übergangs, 0 bis 1, noch ohne weiches An- und Abbremsen

  const teil = {
    kameras,
    geteilt: false, // wohin es gerade geht: true = teilen, false = zusammenwachsen
    anteil: 0,
    links: 0,       // welche Figur (0 oder 1) die linke Hälfte hat
  };

  teil.reset = function () { teil.geteilt = false; teil.anteil = 0; s = 0; };

  // In diese Richtung schaut die Kamera, nach der Figur i läuft.
  teil.yawFuer = function (i) {
    return gemeinsam.yaw + (yaws[i] - gemeinsam.yaw) * teil.anteil;
  };

  // Die eigene Kamera der Figur i fest in eine Richtung drehen. Nur für den Messlauf (?mess=1),
  // und nur sinnvoll, solange das Bild geteilt ist (beim Teilen werden die Richtungen neu gesetzt).
  teil.setzeYaw = function (i, yaw) { yaws[i] = yaw; };

  // In welcher Hälfte (0 links, 1 rechts) etwas steht, das am Punkt p hängt, zum Beispiel
  // eine Sprechblase: in der Hälfte der Figur, die näher dran ist.
  teil.haelfteFuer = function (p) {
    const d = (f) => (f.x - p.x) * (f.x - p.x) + (f.y - p.y) * (f.y - p.y) + (f.z - p.z) * (f.z - p.z);
    const naeher = d(figuren[1]) < d(figuren[0]) ? 1 : 0;
    return naeher === teil.links ? 0 : 1;
  };

  function bildX(p) {
    return v.set(p.x, p.y, p.z).project(camera).x;
  }

  // punkte: die zwei Figuren (Punkte wie oben). camX0, camX1: ihre Kameraeingaben (-1 bis 1).
  // breite, hoehe: Größe des ganzen Bildes in Pixeln.
  // darfTeilen: false lässt ein geteiltes Bild zusammenwachsen, egal wie weit die Figuren
  // auseinander sind (Schluss-Szene). Dann gilt auch der Zoom-Deckel nicht.
  teil.update = function (dt, punkte, camX0, camX1, breite, hoehe, darfTeilen = true) {
    figuren = punkte;
    // Geteilt dreht jede Figur nur ihre eigene Kamera, die gemeinsame läuft in der Mitte mit.
    // Im gemeinsamen Bild drehen beide dieselbe.
    let dreh0 = camX0, dreh1 = camX1;
    if (!teil.geteilt) dreh0 = dreh1 = Math.max(-1, Math.min(1, camX0 + camX1));
    yaws[0] -= dreher[0].schritt(dreh0, dt);
    yaws[1] -= dreher[1].schritt(dreh1, dt);
    // Nur im geteilten Bild dreht sich die eigene Kamera von selbst hinter ihre Figur.
    if (teil.geteilt) {
      for (let i = 0; i < 2; i++) if (dreher[i].ruhe >= MITDREHEN_NACH) yaws[i] += mitdrehen(yaws[i], punkte[i], dt);
    }
    gemeinsam.update(dt, punkte, (dreh0 + dreh1) / 2, { maxStreuung: darfTeilen ? (RUHIG ? TEILEN_RUHIG : VEREINEN_AB) / 2 : Infinity, verdeckung: true });

    const a = punkte[0], b = punkte[1];
    const abstand = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    if (!teil.geteilt && darfTeilen && abstand > (RUHIG ? TEILEN_RUHIG : TEILEN_AB)) {
      teil.geteilt = true;
      if (s === 0) {
        yaws[0] = yaws[1] = gemeinsam.yaw;
        sicht[0].naehe = sicht[1].naehe = gemeinsam.naehe;
        // Links ist, wer im gemeinsamen Bild gerade links steht. Das gilt, bis das Bild wieder eins ist.
        camera.updateMatrixWorld();
        teil.links = bildX(b) < bildX(a) ? 1 : 0;
      }
    } else if (teil.geteilt && (abstand < (RUHIG ? VEREINEN_RUHIG : VEREINEN_AB) || !darfTeilen)) {
      teil.geteilt = false;
      // Die gemeinsame Kamera schaut aus der Mitte zwischen den beiden eigenen Blickrichtungen.
      const d = kurz(yaws[1] - yaws[0]);
      yaws[1] = yaws[0] + d;
      gemeinsam.yaw = yaws[0] + d / 2;
    }

    s = Math.max(0, Math.min(1, s + (teil.geteilt ? dt : -dt) / UEBERGANG));
    const k = teil.anteil = s * s * (3 - 2 * s);
    if (s === 0) return;

    // Jede Hälfte zeigt am Anfang genau ihre Hälfte des gemeinsamen Bildes (Bildausschnitt per
    // setViewOffset) und gleitet von dort zur eigenen Kamera. So gibt es keinen harten Schnitt.
    const g = gemeinsam;
    const breiteLinks = Math.floor(breite / 2);
    for (let h = 0; h < 2; h++) {
      const i = h === 0 ? teil.links : 1 - teil.links;
      const z = g.blicke[i]; // der Blickpunkt dieser Figur, den die gemeinsame Kamera schon mitführt
      const x = g.ziel.x + (z.x - g.ziel.x) * k;
      const y = g.ziel.y + (z.y - g.ziel.y) * k;
      const zz = g.ziel.z + (z.z - g.ziel.z) * k;
      const yaw = g.yaw + (yaws[i] - g.yaw) * k;
      const l = lage[i].folge([punkte[i]], dt);
      const weit = g.abstand + (NAH * ruhe([punkte[i]], 'kNah', 1) + l.weit - g.abstand) * k, neigung = NEIGUNG + (g.tief || 0) * (1 - k) + l.tief * k + ruhe(punkte, 'kTief', 0) * (1 - k) + ruhe([punkte[i]], 'kTief', 0) * k;
      const eigene = solids ? sicht[i].update(solids, x, y, zz, yaw, weit, dt, SICHT_MIN, neigung) : 1;
      stelle(kameras[h], x, y, zz, yaw, weit, g.naehe + (eigene - g.naehe) * k, solids, neigung, sicht[i].eng);
      const w = h === 0 ? breiteLinks : breite - breiteLinks;
      const rand = h === 0 ? 0 : breiteLinks;
      kameras[h].setViewOffset(breite, hoehe, rand + ((breite - w) / 2 - rand) * k, 0, w, hoehe);
    }
  };

  return teil;
}
