// Hinweistafeln von Opa Buddel: Holzschild mit Maulwurfsgesicht. Steht eine Figur davor,
// erscheint der Text als Sprechblase. "falsch": true = von Rotpelz übermalt (fuchsorange).
// Orte und Texte stehen in content/level1.json unter "tafeln" (siehe docs/datenformat.md).
import * as THREE from 'three';
import { part, merge } from '../engine/geo.js';
import { groundHeightAt } from '../engine/collision.js';
import { glatt } from './bauten.js';
import { zahl } from './welt.js';

const LESE_ABSTAND = 2.4;

function schild(x, y, z, drehung, falsch) {
  const brett = falsch ? '#e8833a' : '#c08a52';
  const teile = [
    part(new THREE.BoxGeometry(0.14, 1.2, 0.14), '#7a5230', { pos: [0, 0.6, 0] }),
    part(new THREE.BoxGeometry(1.2, 0.7, 0.1), brett, { pos: [0, 1.25, 0.06] }),
    part(new THREE.BoxGeometry(1.3, 0.08, 0.14), '#7a5230', { pos: [0, 1.62, 0.06] }),
    // Maulwurfsgesicht: dunkler Kopf, rosa Nase, Brillengläser
    glatt(new THREE.SphereGeometry(0.17, 12, 8), '#5a4a42', { pos: [-0.36, 1.28, 0.12], scale: [1, 0.9, 0.4] }),
    glatt(new THREE.SphereGeometry(0.05, 8, 6), '#f4a7b9', { pos: [-0.36, 1.24, 0.19] }),
    glatt(new THREE.SphereGeometry(0.05, 8, 6), '#e9eef2', { pos: [-0.42, 1.33, 0.18] }),
    glatt(new THREE.SphereGeometry(0.05, 8, 6), '#e9eef2', { pos: [-0.3, 1.33, 0.18] }),
    // drei "Schriftzeilen" angedeutet
    part(new THREE.BoxGeometry(0.55, 0.05, 0.02), '#5a3a22', { pos: [0.18, 1.4, 0.12] }),
    part(new THREE.BoxGeometry(0.5, 0.05, 0.02), '#5a3a22', { pos: [0.16, 1.27, 0.12] }),
    part(new THREE.BoxGeometry(0.42, 0.05, 0.02), '#5a3a22', { pos: [0.12, 1.14, 0.12] }),
  ];
  const g = merge(teile);
  g.applyMatrix4(new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), drehung), new THREE.Vector3(1, 1, 1)));
  return g;
}

export function createTafeln({ scene, welt, level, material }) {
  const liste = ((level && level.tafeln) || []).map((t) => {
    const x = zahl(t.x, 0), z = zahl(t.z, 0);
    const boden = groundHeightAt(welt.solids, x, z);
    const y = boden === -Infinity ? 0 : boden;
    // Ohne "drehung" schaut das Schild zum Start
    const st = welt.start.ente;
    const drehung = typeof t.drehung === 'number' ? (t.drehung * Math.PI) / 180 : Math.atan2(st.x - x, st.z - z);
    return { x, y, z, drehung, text: String(t.text || ''), falsch: !!t.falsch, punkt: new THREE.Vector3(x, y, z) };
  });
  if (liste.length) {
    const mesh = new THREE.Mesh(merge(liste.map((t) => schild(t.x, t.y, t.z, t.drehung, t.falsch))), material);
    mesh.name = 'tafeln';
    scene.add(mesh);
  }
  return {
    // Die Tafel, vor der gerade eine Figur steht (oder null)
    naechste(aktive) {
      let beste = null, abstand = LESE_ABSTAND;
      for (const a of aktive) {
        const b = a.spieler.body;
        for (const t of liste) {
          const d = Math.hypot(b.x - t.x, b.z - t.z);
          if (d < abstand && Math.abs(b.y - t.y) < 1.5) { beste = t; abstand = d; }
        }
      }
      return beste;
    },
  };
}
