// Käfige und Freunde. Positionen aus content/level1.json, Aussehen aus figuren.json.
// Steht eine Figur am Käfig und drückt Aktion, geht er auf und der Freund hüpft heraus.
import * as THREE from 'three';
import { addCylinder } from '../engine/collision.js';
import { tauscheModell } from './modelle.js';
import { baueFreund, baueKaefigGeometrie, baueSchatten, figurenMaterial, KAEFIG_RADIUS, KAEFIG_HOEHE } from './figuren.js';

const REICHWEITE = KAEFIG_RADIUS + 1.3; // so nah muss die Figur an der Käfigmitte stehen
const AUF_DAUER = 0.7;                  // Sekunden, bis der Käfig verschwunden ist

export function createFreunde({ scene, welt, figuren, onBefreit }) {
  const daten = (figuren && figuren.freunde) || {};
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sk = new THREE.Vector3();
  const hoch = new THREE.Vector3(0, 1, 0);

  const liste = welt.kaefige.map((k) => {
    const cfg = daten[k.freund] || {};
    const modell = baueFreund(cfg);
    tauscheModell(modell, cfg, 1.1); // eigenes .glb aus figuren.json, falls eingetragen
    const schatten = baueSchatten();
    schatten.scale.setScalar(modell.groesse);
    scene.add(modell.wurzel, schatten);
    return {
      nr: k.nr, x: k.x, y: k.y, z: k.z,
      kennwort: k.freund,
      name: cfg.name || 'Freund',
      modell, schatten,
      solid: addCylinder(welt.solids, k.x, k.z, KAEFIG_RADIUS, k.y + KAEFIG_HOEHE, k.y),
      offen: false, auf: 0, frei: 0,
      blick: Math.atan2(welt.start.ente.x - k.x, welt.start.ente.z - k.z), // schaut zum Start
    };
  });

  for (const k of liste) k.solid.luftig = true; // durch die Stäbe sieht man durch: die Kamera rückt nicht heran

  const kaefige = new THREE.InstancedMesh(baueKaefigGeometrie(), figurenMaterial, Math.max(1, liste.length));
  kaefige.count = liste.length;
  kaefige.name = 'kaefige';
  kaefige.frustumCulled = false; // die Käfige stehen überall verteilt
  scene.add(kaefige);

  function setzeKaefig(k) {
    const t = Math.min(1, k.auf);
    const g = Math.max(0.0001, 1 - t);
    m.compose(pos.set(k.x, k.y + t * 2.4, k.z), q.setFromAxisAngle(hoch, t * 4), sk.set(g, g, g));
    kaefige.setMatrixAt(k.nr, m);
    kaefige.instanceMatrix.needsUpdate = true;
  }

  const freunde = {
    liste,
    gesamt: liste.length,
    befreit: 0,
    hinweise: [null, null], // je Figur der Käfig, vor dem sie gerade steht (für "Aktion drücken")

    zuruecksetzen() {
      freunde.befreit = 0;
      freunde.hinweise[0] = freunde.hinweise[1] = null;
      for (const k of liste) {
        k.offen = false; k.auf = 0; k.frei = 0;
        k.solid.off = false;
        k.modell.wurzel.rotation.y = k.blick;
        setzeKaefig(k);
      }
    },

    // Ein Logikschritt. aktive: [{ spieler }]
    step(dt, aktive) {
      freunde.hinweise[0] = freunde.hinweise[1] = null;
      for (let i = 0; i < aktive.length; i++) {
        const a = aktive[i];
        const b = a.spieler.body;
        let nah = null, abstand = REICHWEITE;
        for (const k of liste) {
          if (k.offen) continue;
          const d = Math.hypot(b.x - k.x, b.z - k.z), dy = b.y - k.y;
          if (d < abstand && dy > -1.2 && dy < KAEFIG_HOEHE + 0.6) { nah = k; abstand = d; }
        }
        if (!nah) continue;
        freunde.hinweise[i] = nah;
        if (a.spieler.aktionGedrueckt) {
          nah.offen = true;
          nah.solid.off = true;
          freunde.befreit++;
          freunde.hinweise[i] = null;
          if (onBefreit) onBefreit(nah, a.spieler);
        }
      }
      for (const k of liste) {
        if (k.offen && k.auf < 1) { k.auf += dt / AUF_DAUER; setzeKaefig(k); }
      }
    },

    // Einmal pro Bild. punkte: Positionen der Spielfiguren (die Freunde schauen zur nächsten).
    render(dt, zeit, punkte) {
      for (const k of liste) {
        const w = k.modell.wurzel;
        let y = k.y, ziel = k.blick;
        if (!k.offen) {
          // im Käfig: steht auf dem Käfigboden und schaut sich traurig um
          y += 0.1;
          ziel = k.blick + Math.sin(zeit * 1.3 + k.nr * 2) * 0.5;
          k.modell.pose.position.y = 0;
          k.modell.pose.rotation.x = 0.12;
        } else {
          k.frei += dt;
          // erst ein großer Freudensprung, dann fröhliches Hüpfen auf der Stelle
          const sprung = k.frei < 0.8 ? Math.sin((k.frei / 0.8) * Math.PI) * 1.5 : 0;
          const huepfen = k.frei >= 0.8 ? Math.abs(Math.sin((k.frei - 0.8) * 5 + k.nr)) * 0.28 : 0;
          k.modell.pose.position.y = (sprung + huepfen) / k.modell.groesse;
          k.modell.pose.rotation.x = 0;
          let naechster = null, best = Infinity;
          for (const p of punkte) {
            const d = (p.x - k.x) * (p.x - k.x) + (p.z - k.z) * (p.z - k.z);
            if (d < best) { best = d; naechster = p; }
          }
          if (naechster && best > 0.05) ziel = Math.atan2(naechster.x - k.x, naechster.z - k.z);
          if (k.frei < 0.8) ziel += k.frei * 12; // Drehung im Sprung
        }
        let diff = ziel - w.rotation.y;
        diff = Math.atan2(Math.sin(diff), Math.cos(diff));
        w.rotation.y += diff * Math.min(1, dt * 8);
        w.position.set(k.x, y, k.z);
        k.schatten.position.set(k.x, k.y + (k.offen ? 0.03 : 0.12), k.z);
      }
    },
  };

  freunde.zuruecksetzen();
  return freunde;
}
