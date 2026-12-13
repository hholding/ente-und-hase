// Ente und Hase aus einfachen Formen. Jede Figur: ein zusammengefasster Körper (ein Draw Call)
// plus zwei bewegliche Teile (Flügel oder Ohren). Vorne ist +z, der Ursprung liegt bei den Füßen.
import * as THREE from 'three';
import { part, merge, toene } from '../engine/geo.js';

const material = new THREE.MeshToonMaterial({ vertexColors: true });
const AUGE = '#2b2b2b';
const ico = (r, detail = 1) => new THREE.IcosahedronGeometry(r, detail);

function rahmen() {
  const wurzel = new THREE.Group(); // Position und Blickrichtung
  const pose = new THREE.Group();   // Wippen, Neigen, Stauchen
  wurzel.add(pose);
  return { wurzel, pose };
}

export function baueEnte(cfg = {}) {
  const farbe = cfg.farbe || '#f2c14e', akzent = cfg.akzentfarbe || '#e8833a';
  const { wurzel, pose } = rahmen();
  const koerper = new THREE.Mesh(merge([
    part(ico(0.34), farbe, { pos: [0, 0.4, -0.04], scale: [1, 0.85, 1.25] }),
    part(ico(0.24), farbe, { pos: [0, 0.8, 0.2] }),
    part(new THREE.ConeGeometry(0.11, 0.24, 5), akzent, { pos: [0, 0.76, 0.48], rot: [Math.PI / 2, 0, 0], scale: [1.2, 1, 0.6] }),
    part(ico(0.045, 0), AUGE, { pos: [0.12, 0.87, 0.38] }),
    part(ico(0.045, 0), AUGE, { pos: [-0.12, 0.87, 0.38] }),
    part(new THREE.BoxGeometry(0.16, 0.06, 0.26), akzent, { pos: [0.14, 0.03, 0.08] }),
    part(new THREE.BoxGeometry(0.16, 0.06, 0.26), akzent, { pos: [-0.14, 0.03, 0.08] }),
    part(new THREE.ConeGeometry(0.12, 0.26, 4), farbe, { pos: [0, 0.52, -0.46], rot: [-0.9, 0, 0] }),
  ]), material);
  pose.add(koerper);

  // Flügel: Drehpunkt an der Schulter, damit sie beim Flattern nach außen schwingen
  const fluegelGeo = part(ico(0.22, 0), toene(farbe, 0.88), { pos: [0, -0.17, 0], scale: [0.3, 0.9, 1.1] });
  const links = new THREE.Mesh(fluegelGeo, material);
  const rechts = new THREE.Mesh(fluegelGeo, material);
  links.position.set(0.33, 0.57, -0.04);
  rechts.position.set(-0.33, 0.57, -0.04);
  pose.add(links, rechts);

  return { wurzel, pose, art: 'ente', fluegel: [links, rechts], kopfHoehe: 1.15 };
}

export function baueHase(cfg = {}) {
  const farbe = cfg.farbe || '#f3ead8', akzent = cfg.akzentfarbe || '#f4a7b9';
  const { wurzel, pose } = rahmen();
  const koerper = new THREE.Mesh(merge([
    part(ico(0.3), farbe, { pos: [0, 0.4, 0], scale: [1, 1.15, 0.95] }),
    part(ico(0.25), farbe, { pos: [0, 0.88, 0.08] }),
    part(ico(0.05, 0), akzent, { pos: [0, 0.86, 0.33] }),
    part(ico(0.045, 0), AUGE, { pos: [0.11, 0.95, 0.27] }),
    part(ico(0.045, 0), AUGE, { pos: [-0.11, 0.95, 0.27] }),
    part(new THREE.BoxGeometry(0.15, 0.08, 0.3), farbe, { pos: [0.14, 0.04, 0.1] }),
    part(new THREE.BoxGeometry(0.15, 0.08, 0.3), farbe, { pos: [-0.14, 0.04, 0.1] }),
    part(ico(0.11, 0), '#ffffff', { pos: [0, 0.34, -0.31] }),
  ]), material);
  pose.add(koerper);

  // Ohren: Drehpunkt unten am Kopf, damit sie beim Laufen nach hinten wehen
  const ohrGeo = merge([
    part(new THREE.CylinderGeometry(0.055, 0.075, 0.52, 6), farbe, { pos: [0, 0.26, 0] }),
    part(new THREE.BoxGeometry(0.07, 0.36, 0.02), akzent, { pos: [0, 0.27, 0.068] }),
  ]);
  const links = new THREE.Mesh(ohrGeo, material);
  const rechts = new THREE.Mesh(ohrGeo, material);
  links.position.set(0.1, 1.05, 0.04);
  rechts.position.set(-0.1, 1.05, 0.04);
  pose.add(links, rechts);

  return { wurzel, pose, art: 'hase', ohren: [links, rechts], kopfHoehe: 1.7 };
}

// Runder Fake-Schatten statt Echtzeit-Schatten.
const schattenGeo = new THREE.CircleGeometry(0.45, 14).rotateX(-Math.PI / 2);
const schattenMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
export function baueSchatten() {
  const s = new THREE.Mesh(schattenGeo, schattenMat);
  s.renderOrder = 1;
  return s;
}
