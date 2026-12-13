// Hinweistafeln von Opa Buddel. Steht eine Figur davor, erscheint der Text als Sprechblase.
// "falsch": true = von Rotpelz übermalt (fuchsorange). Orte und Texte stehen im Level unter "tafeln".
import * as THREE from 'three';
import { groundHeightAt, addCylinder } from '../engine/collision.js';
import { baueTafel } from './dinge.js';

const LESE_ABSTAND = 2.6;

export function createTafeln({ scene, welt, level }) {
  const st = welt.start.ente;
  const liste = ((level && level.tafeln) || []).map((t) => {
    const x = +t.x || 0, z = +t.z || 0, y = groundHeightAt(welt.solids, x, z);
    const modell = baueTafel(!!t.falsch);
    modell.position.set(x, y, z);
    // Ohne "drehung" schaut das Schild zum Start
    modell.rotation.y = typeof t.drehung === 'number' ? (t.drehung * Math.PI) / 180 : Math.atan2(st.x - x, st.z - z);
    scene.add(modell);
    addCylinder(welt.solids, x, z, 0.14, y + 1.7, y - 1);
    return { x, y, z, modell, text: String(t.text || ''), falsch: !!t.falsch, punkt: new THREE.Vector3(x, y, z) };
  });
  return {
    liste,
    // In der Figurenwahl stehen die Tafeln den Podesten im Weg
    zeige(an) { for (const t of liste) t.modell.visible = an; },
    // Die Tafel, vor der diese Figur gerade steht (oder null)
    bei(spieler) {
      const b = spieler.body;
      let beste = null, abstand = LESE_ABSTAND;
      for (const t of liste) {
        const d = Math.hypot(b.x - t.x, b.z - t.z);
        if (d < abstand && Math.abs(b.y - t.y) < 1.5) { beste = t; abstand = d; }
      }
      return beste;
    },
  };
}
