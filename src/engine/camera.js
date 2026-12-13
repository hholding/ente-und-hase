// Verfolgerkamera: schaut von schräg hinten auf die Mitte aller Figuren, zoomt heraus,
// wenn sie sich voneinander entfernen, und lässt sich mit camX um die Figuren drehen.
// Dazu das dynamisch geteilte Bild für zwei Spieler (createSplitCamera). Regeln: AGENTS.md, "Kamera".
import * as THREE from 'three';

const NAH = 10;            // Abstand, wenn alle beieinander stehen (Meter)
const FERN = 38;           // weiter zoomt die Kamera nicht heraus
const ZOOM_JE_METER = 1.6; // so viel weiter weg pro Meter, den die Figuren von ihrer Mitte entfernt sind
const NEIGUNG = 0.5;       // Blick von oben, in Radiant (rund 29 Grad)
const DREHTEMPO = 2.2;     // Radiant pro Sekunde bei vollem Ausschlag

export const TEILEN_AB = 14;   // Figuren weiter auseinander: das Bild teilt sich (Meter)
export const VEREINEN_AB = 12; // Figuren näher zusammen: das Bild wächst wieder zusammen
const UEBERGANG = 0.4;         // so lange dauert das Teilen und das Zusammenwachsen (Sekunden)

// Kamera schräg hinter den Punkt (x, y, z) stellen.
function stelle(camera, x, y, z, yaw, abstand) {
  const flach = Math.cos(NEIGUNG) * abstand;
  camera.position.set(
    x + Math.sin(yaw) * flach,
    y + Math.sin(NEIGUNG) * abstand,
    z + Math.cos(yaw) * flach,
  );
  camera.lookAt(x, y + 1, z);
}

// Blickpunkt weich hinter einem Punkt herziehen.
function folge(ziel, p, dt) {
  const k = 1 - Math.exp(-dt * 6);
  ziel.x += (p.x - ziel.x) * k;
  ziel.z += (p.z - ziel.z) * k;
  ziel.y += (p.y - ziel.y) * (1 - Math.exp(-dt * 3)); // Höhe träger, damit Sprünge nicht wackeln
}

// Winkel auf den kürzesten Weg bringen (-Pi bis Pi)
function kurz(winkel) { return Math.atan2(Math.sin(winkel), Math.cos(winkel)); }

export function createFollowCamera(camera) {
  const ziel = new THREE.Vector3();
  const mitte = new THREE.Vector3();
  const cam = { yaw: 0, abstand: NAH, ziel };
  let erstesMal = true;

  // punkte: Array von { x, y, z }. camX: -1 bis 1.
  // maxStreuung deckelt den Zoom: weiter als bei diesem Abstand zur Mitte zoomt die Kamera nicht heraus.
  cam.update = function (dt, punkte, camX, maxStreuung = Infinity) {
    cam.yaw -= camX * DREHTEMPO * dt;

    mitte.set(0, 0, 0);
    for (const p of punkte) { mitte.x += p.x; mitte.y += p.y; mitte.z += p.z; }
    mitte.multiplyScalar(1 / punkte.length);
    let streuung = 0;
    for (const p of punkte) {
      const d = Math.hypot(p.x - mitte.x, p.y - mitte.y, p.z - mitte.z);
      if (d > streuung) streuung = d;
    }
    const wunsch = Math.min(FERN, NAH + Math.min(streuung, maxStreuung) * ZOOM_JE_METER);

    if (erstesMal) {
      ziel.copy(mitte);
      cam.abstand = wunsch;
      erstesMal = false;
    } else {
      folge(ziel, mitte, dt);
      cam.abstand += (wunsch - cam.abstand) * (1 - Math.exp(-dt * 2.5));
    }

    stelle(camera, ziel.x, ziel.y, ziel.z, cam.yaw, cam.abstand);
  };

  cam.springe = function () { erstesMal = true; };

  return cam;
}

// Dynamisch geteiltes Bild für zwei Figuren, wie in den LEGO-Spielen.
// gemeinsam: die Verfolgerkamera von oben, camera: ihre THREE-Kamera.
// Unter 12 m Abstand gibt es ein Bild, über 14 m zwei Hälften mit je einer eigenen Kamera.
// teil.anteil läuft dabei in 0,4 s von 0 (ein Bild) nach 1 (ganz geteilt) und wieder zurück.
// Solange anteil > 0 ist, zeichnet das Spiel die zwei Kameras teil.kameras (links, rechts).
export function createSplitCamera(gemeinsam, camera) {
  const kameras = [camera.clone(), camera.clone()];
  const ziele = [new THREE.Vector3(), new THREE.Vector3()]; // Blickpunkt je Figur
  const yaws = [0, 0];                                      // Drehung der eigenen Kamera je Figur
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

  // punkte: die Positionen der zwei Figuren. camX0, camX1: ihre Kameraeingaben (-1 bis 1).
  // breite, hoehe: Größe des ganzen Bildes in Pixeln.
  // darfTeilen: false lässt ein geteiltes Bild zusammenwachsen, egal wie weit die Figuren
  // auseinander sind (Schluss-Szene). Dann gilt auch der Zoom-Deckel nicht.
  teil.update = function (dt, punkte, camX0, camX1, breite, hoehe, darfTeilen = true) {
    figuren = punkte;
    // Geteilt dreht jede Figur nur ihre eigene Kamera, die gemeinsame läuft in der Mitte mit.
    // Im gemeinsamen Bild drehen beide dieselbe.
    let dreh0 = camX0, dreh1 = camX1;
    if (!teil.geteilt) dreh0 = dreh1 = Math.max(-1, Math.min(1, camX0 + camX1));
    yaws[0] -= dreh0 * DREHTEMPO * dt;
    yaws[1] -= dreh1 * DREHTEMPO * dt;
    gemeinsam.update(dt, punkte, (dreh0 + dreh1) / 2, darfTeilen ? VEREINEN_AB / 2 : Infinity);

    const a = punkte[0], b = punkte[1];
    const abstand = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    if (!teil.geteilt && darfTeilen && abstand > TEILEN_AB) {
      teil.geteilt = true;
      if (s === 0) {
        yaws[0] = yaws[1] = gemeinsam.yaw;
        ziele[0].set(a.x, a.y, a.z);
        ziele[1].set(b.x, b.y, b.z);
        // Links ist, wer im gemeinsamen Bild gerade links steht. Das gilt, bis das Bild wieder eins ist.
        camera.updateMatrixWorld();
        teil.links = bildX(b) < bildX(a) ? 1 : 0;
      }
    } else if (teil.geteilt && (abstand < VEREINEN_AB || !darfTeilen)) {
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
      const z = ziele[i];
      folge(z, punkte[i], dt);
      stelle(
        kameras[h],
        g.ziel.x + (z.x - g.ziel.x) * k,
        g.ziel.y + (z.y - g.ziel.y) * k,
        g.ziel.z + (z.z - g.ziel.z) * k,
        g.yaw + (yaws[i] - g.yaw) * k,
        g.abstand + (NAH - g.abstand) * k,
      );
      const w = h === 0 ? breiteLinks : breite - breiteLinks;
      const rand = h === 0 ? 0 : breiteLinks;
      kameras[h].setViewOffset(breite, hoehe, rand + ((breite - w) / 2 - rand) * k, 0, w, hoehe);
    }
  };

  return teil;
}
