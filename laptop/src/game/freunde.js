// Käfige und Freunde, aus der TV-Version übernommen (src/game/freunde.js, Stand 13.12.2026).
// Steht eine Figur am Käfig und drückt Aktion, geht er auf und der Freund hüpft heraus.
// Die Käfige stehen dort, wo das Level sie nennt, und zwar auf dem, was dort ist (Dach, Plattform, Insel, Bachbett).
import * as THREE from 'three';
import { addCylinder, groundHeightAt } from '../engine/collision.js';
import { baueKaefig, KAEFIG_RADIUS, KAEFIG_HOEHE } from './dinge.js';
import { baueFreund } from './tiere.js';
import { animiere } from './animation.js';

const REICHWEITE = KAEFIG_RADIUS + 1.3; // so nah muss die Figur an der Käfigmitte stehen
const AUF_DAUER = 0.7;                  // Sekunden, bis der Käfig verschwunden ist

export function createFreunde({ scene, welt, level, figuren, onBefreit }) {
  const daten = (figuren && figuren.freunde) || {};
  const st = welt.start.ente;

  const liste = (level.kaefige || []).map((k, nr) => {
    const cfg = daten[k.freund] || {};
    const y = groundHeightAt(welt.solids, k.x, k.z);
    const modell = baueFreund(k.freund, cfg);
    const kaefig = baueKaefig();
    kaefig.position.set(k.x, y, k.z);
    const blick = Math.atan2(st.x - k.x, st.z - k.z); // schaut zum Start
    kaefig.rotation.y = blick;
    scene.add(modell.wurzel, kaefig);
    const solid = addCylinder(welt.solids, k.x, k.z, KAEFIG_RADIUS, y + KAEFIG_HOEHE, y);
    return {
      nr, x: k.x, y, z: k.z, kennwort: k.freund, name: cfg.name || 'Freund', farbe: cfg.farbe || '#b5733f',
      modell, kaefig, solid, blick, offen: false, auf: 0, frei: 0,
      punkt: new THREE.Vector3(k.x, y, k.z),
    };
  });

  function setzeKaefig(k) {
    const t = Math.min(1, k.auf), g = Math.max(0.0001, 1 - t);
    k.kaefig.visible = t < 1;
    k.kaefig.position.y = k.y + t * 2.4;
    k.kaefig.rotation.y = k.blick + t * 4;
    k.kaefig.scale.setScalar(g);
  }

  const freunde = {
    liste,
    gesamt: liste.length,
    befreit: 0,
    hinweise: [null, null], // je Figur der Käfig, vor dem sie gerade steht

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
    zeige(an) { for (const k of liste) { k.modell.wurzel.visible = an; k.kaefig.visible = an && k.auf < 1; } },

    // Ein Logikschritt. aktive: [{ spieler }]
    step(dt, aktive) {
      freunde.hinweise[0] = freunde.hinweise[1] = null;
      for (let i = 0; i < aktive.length; i++) {
        const a = aktive[i], b = a.spieler.body;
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
      for (const k of liste) if (k.offen && k.auf < 1) { k.auf += dt / AUF_DAUER; setzeKaefig(k); }
    },

    // Einmal pro Bild. punkte: Positionen der Spielfiguren (die Freunde schauen zur nächsten).
    render(dt, zeit, punkte) {
      for (const k of liste) {
        const w = k.modell.wurzel;
        let y = k.y, ziel = k.blick, vy = 0, amBoden = true;
        if (!k.offen) {
          y += 0.14; // steht auf dem Käfigboden und schaut sich traurig um
          ziel = k.blick + Math.sin(zeit * 1.3 + k.nr * 2) * 0.5;
        } else {
          k.frei += dt;
          // erst ein großer Freudensprung, dann fröhliches Hüpfen auf der Stelle
          if (k.frei < 0.8) { y += Math.sin((k.frei / 0.8) * Math.PI) * 1.5; vy = Math.cos((k.frei / 0.8) * Math.PI) * 6; amBoden = false; }
          else {
            const h = Math.sin((k.frei - 0.8) * 5 + k.nr);
            y += Math.abs(h) * 0.28; vy = h > 0 ? 3 : -3; amBoden = Math.abs(h) < 0.25;
          }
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
        animiere(k.modell, { tempo: 0, amBoden, vy }, zeit + k.nr * 1.7, dt);
        if (!k.offen) k.modell.kopf.rotation.x += 0.2 * Math.min(1, dt * 14); // lässt den Kopf hängen
        if (k.modell.schwanz) k.modell.schwanz.rotation.z = Math.sin(zeit * (k.offen ? 14 : 2) + k.nr) * (k.offen ? 0.35 : 0.08);
      }
    },
  };

  freunde.zuruecksetzen();
  return freunde;
}
