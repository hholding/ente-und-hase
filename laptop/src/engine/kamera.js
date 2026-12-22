// Kopie aus der TV-Version (src/engine/camera.js, Stand 13.12.2026), auf dem Laptop etwas näher an den Figuren.
// Verfolgerkamera: schaut von schräg hinten auf die Mitte aller Figuren, zoomt heraus,
// wenn sie sich voneinander entfernen, und lässt sich mit camX um die Figuren drehen.
// Dazu das dynamisch geteilte Bild für zwei Spieler (createSplitCamera). Regeln: AGENTS.md, "Kamera".
import * as THREE from 'three';

const NAH = 8.5;           // Abstand, wenn alle beieinander stehen (Meter)
const FERN = 38;           // weiter zoomt die Kamera nicht heraus
const ZOOM_JE_METER = 1.6; // so viel weiter weg pro Meter, den die Figuren von ihrer Mitte entfernt sind
const NEIGUNG = 0.42;      // Blick von oben, in Radiant (rund 24 Grad)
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

// Hält die Kamera vor Wänden: Steht etwas zwischen Figur und Kamera, schaut sie steiler von oben. Reicht das nicht,
// rückt sie davor, schnell heran und langsam zurück. Eine je Kamera (gemeinsam, linke und rechte Hälfte).
const STUFEN = [NEIGUNG, 0.68, 0.95, 1.2]; // mögliche Neigungen, von flach nach steil
const GENUG = 3.6;                         // so viel freier Abstand reicht, steiler muss es dann nicht werden
const ENG = 3.2;                           // weniger Platz als das: die Kamera weicht zur Seite aus
const WEICHTEMPO = 0.9;                    // Radiant pro Sekunde
const MINDEST = 1.3;                       // näher als so kommt die Kamera der Figur nie
export function createWaechter(sicht) {
  let neigung = NEIGUNG, anteil = 1, wahl = 0, halten = 0, dreht = 0;
  const richtung = (n, yaw) => { r[0] = Math.sin(yaw) * Math.cos(n); r[1] = Math.sin(n); r[2] = Math.cos(yaw) * Math.cos(n); };
  const r = [0, 0, 0];
  return {
    springe() { neigung = NEIGUNG; anteil = 1; wahl = 0; halten = -1; dreht = 0; },
    // Steht die Figur dicht vor einer Wand, dreht sich die Kamera langsam zur freieren Seite.
    // Gibt die Drehung für diesen Schritt zurück. Wer selbst dreht (camX), hat Vorrang.
    ausweichen(p, yaw, dt, camX) {
      if (!sicht || camX) { dreht = 0; return 0; }
      const platz = (n, w) => { richtung(n, w); return sicht.frei(p.x, p.y + 1, p.z, r[0], r[1], r[2], NAH); };
      const hier = platz(0.68, yaw);
      if (dreht && hier > 5.5) dreht = 0;
      else if (!dreht && hier < ENG) {
        let best = hier + 1;
        for (const w of [0.4, 0.8, 1.2, 1.6]) for (const s of [1, -1]) { const g = platz(0.68, yaw + w * s) - w; if (g > best) { best = g; dreht = s; } }
      }
      return dreht * WEICHTEMPO * dt;
    },
    // ziel: Blickpunkt am Boden, punkte: Figuren, die zu sehen sein sollen
    stelle(camera, x, y, z, yaw, abstand, dt, punkte) {
      if (!sicht) { stelle(camera, x, y, z, yaw, abstand); return; }
      const oy = y + 1;
      const gut = (n) => { // so viel vom Abstand bleibt bei dieser Neigung frei (0 bis 1)
        richtung(n, yaw);
        if (punkte.length > 1) {
          const kx = x + r[0] * abstand, ky = y + r[1] * abstand, kz = z + r[2] * abstand;
          if (sicht.drin(kx, ky, kz) !== null) return 0;
          let frei = 1;
          for (const p of punkte) if (!sicht.sieht(p.x, p.y + 0.8, p.z, kx, ky, kz)) frei -= 0.45;
          return frei;
        }
        return sicht.frei(x, oy, z, r[0], r[1], r[2], abstand) / abstand;
      };
      halten -= dt;
      const jetzt = gut(STUFEN[wahl]);
      if (halten <= 0 || jetzt < 0.6) {
        const ziel = punkte.length > 1 ? 0.9 : Math.min(0.9, GENUG / abstand);
        let best = -1, neu = wahl;
        for (let i = 0; i < STUFEN.length; i++) { const g = gut(STUFEN[i]); if (g > best + 0.08) { best = g; neu = i; } if (g > ziel) break; }
        if (neu !== wahl) { wahl = neu; if (halten > -1) halten = 0.7; }
      }
      const sofort = halten < -0.9 && dt === 0;
      neigung += (STUFEN[wahl] - neigung) * (sofort ? 1 : 1 - Math.exp(-dt * 5));
      richtung(neigung, yaw);
      let platz = sicht.frei(x, oy, z, r[0], r[1], r[2], abstand);
      // Zu eng für den Mindestabstand: sofort so steil, bis es passt. Lieber von oben als durch die Wand.
      while (platz < MINDEST && neigung < 1.5) { neigung = Math.min(1.5, neigung + 0.04); richtung(neigung, yaw); platz = sicht.frei(x, oy, z, r[0], r[1], r[2], abstand); }
      const frei = platz / abstand;
      anteil = frei < anteil ? Math.min(anteil, frei + (anteil - frei) * Math.exp(-dt * 30)) : anteil + (frei - anteil) * (1 - Math.exp(-dt * 2.5));
      if (anteil > frei) anteil = frei; // nie in der Wand, auch nicht für ein Bild
      const d = abstand * anteil, nah = 1 - anteil;
      // vom Blickpunkt aus gemessen: bei vollem Abstand genau die alte Stellung
      camera.position.set(x + r[0] * d, y + nah + r[1] * d, z + r[2] * d);
      const oben = sicht.drin(camera.position.x, camera.position.y, camera.position.z, punkte.length > 1 ? undefined : 0);
      if (oben !== null) camera.position.y = oben + 0.5;
      camera.lookAt(x, y + 1, z);
    },
  };
}

// sicht: aus createSicht (sicht.js), ohne sie gibt es keine Wände
export function createFollowCamera(camera, sicht = null) {
  const waechter = createWaechter(sicht);
  const ziel = new THREE.Vector3();
  const mitte = new THREE.Vector3();
  const cam = { yaw: 0, abstand: NAH, ziel };
  let erstesMal = true;

  // punkte: Array von { x, y, z }. camX: -1 bis 1.
  // maxStreuung deckelt den Zoom: weiter als bei diesem Abstand zur Mitte zoomt die Kamera nicht heraus.
  cam.update = function (dt, punkte, camX, maxStreuung = Infinity) {
    cam.yaw -= camX * DREHTEMPO * dt;
    if (punkte.length === 1) cam.yaw += waechter.ausweichen(punkte[0], cam.yaw, dt, camX);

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
      waechter.springe();
      ziel.copy(mitte);
      cam.abstand = wunsch;
      erstesMal = false;
    } else {
      folge(ziel, mitte, dt);
      cam.abstand += (wunsch - cam.abstand) * (1 - Math.exp(-dt * 2.5));
    }

    waechter.stelle(camera, ziel.x, ziel.y, ziel.z, cam.yaw, cam.abstand, dt, punkte);
  };

  cam.springe = function () { erstesMal = true; };

  return cam;
}

// Dynamisch geteiltes Bild für zwei Figuren, wie in den LEGO-Spielen.
// gemeinsam: die Verfolgerkamera von oben, camera: ihre THREE-Kamera.
// Unter 12 m Abstand gibt es ein Bild, über 14 m zwei Hälften mit je einer eigenen Kamera.
// teil.anteil läuft dabei in 0,4 s von 0 (ein Bild) nach 1 (ganz geteilt) und wieder zurück.
// Solange anteil > 0 ist, zeichnet das Spiel die zwei Kameras teil.kameras (links, rechts).
export function createSplitCamera(gemeinsam, camera, sicht = null) {
  const waechter = [createWaechter(sicht), createWaechter(sicht)], einer = [null];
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
    if (teil.geteilt && s === 1) for (let h = 0; h < 2; h++) { const i = h === 0 ? teil.links : 1 - teil.links; yaws[i] += waechter[h].ausweichen(punkte[i], yaws[i], dt, i ? dreh1 : dreh0); }
    gemeinsam.update(dt, punkte, (dreh0 + dreh1) / 2, darfTeilen ? VEREINEN_AB / 2 : Infinity);

    const a = punkte[0], b = punkte[1];
    const abstand = Math.hypot(a.x - b.x, a.y - b.y, a.z - b.z);
    if (!teil.geteilt && darfTeilen && abstand > TEILEN_AB) {
      teil.geteilt = true;
      if (s === 0) {
        yaws[0] = yaws[1] = gemeinsam.yaw;
        for (const w of waechter) w.springe();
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
      einer[0] = punkte[i];
      waechter[h].stelle(
        kameras[h],
        g.ziel.x + (z.x - g.ziel.x) * k,
        g.ziel.y + (z.y - g.ziel.y) * k,
        g.ziel.z + (z.z - g.ziel.z) * k,
        g.yaw + (yaws[i] - g.yaw) * k,
        g.abstand + (NAH - g.abstand) * k,
        dt, einer,
      );
      const w = h === 0 ? breiteLinks : breite - breiteLinks;
      const rand = h === 0 ? 0 : breiteLinks;
      kameras[h].setViewOffset(breite, hoehe, rand + ((breite - w) / 2 - rand) * k, 0, w, hoehe);
    }
  };

  return teil;
}
