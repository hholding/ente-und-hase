// Die Gegner: zehn Arten aus der Konzeptmappe, dazu Kugelfisch, Krabbe, Schneemann und Blechhecht.
// Level-Datei: "gegner": [{ "art": "blechhuhn", "x", "z", "bis": [x, z] oder "r": Umkreis, ... }].
// Alle bestehen aus Stapel-Teilen (stapel.js): Jede Art kostet nur ein paar Draw Calls, egal wie viele es sind.
// Regeln: Draufspringen besiegt die meisten. Stachliges und Eis braucht ein Wurfei. Berühren kostet Herzen.
import * as THREE from 'three';
import { groundHeightAt } from '../engine/collision.js';
import { male, ton } from './maler.js';
import { HOLZ_DUNKEL } from './stile.js';

const PI = Math.PI, BLECH = '#cfd4da', GOLD = '#e8b84a';
const kurz = (w) => Math.atan2(Math.sin(w), Math.cos(w));

// Dunkle Knopfaugen mit Glanz und grimmigen Brauen (kein Weiß um die Augen, Michelles Regel)
function augen(m, y, z, ab, g, braue = '#3a2a22', boese = 0.45) {
  for (const s of [-1, 1]) {
    m.kugel(g, '#241712', [s * ab, y, z], [0.85, 1.15, 0.5]); m.kugel(g * 0.32, '#ffffff', [s * ab + g * 0.25, y + g * 0.45, z + g * 0.42]);
    m.kasten(g * 2.3, g * 0.55, g * 0.7, braue, [s * ab * 1.05, y + g * 1.45, z + g * 0.15], [0, 0, s * boese]);
  }
}

const FORMEN = {
  huhn: (m) => {
    m.kugel(0.36, BLECH, [0, 0.52, -0.02], [1, 0.95, 1.12], 0.72); m.kugel(0.24, BLECH, [0, 0.93, 0.13]); m.ring(0.355, 0.022, ton(BLECH, 0.7), [0, 0.52, -0.02], [0, 0, 0], [1, 0.95, 1]);
    for (let i = 0; i < 3; i++) m.kugel(0.085, '#dc4a40', [0, 1.17 - Math.abs(i - 1) * 0.03, 0.03 + i * 0.1], [0.6, 1.2, 1]); m.kugel(0.07, '#dc4a40', [0, 0.77, 0.36], [0.7, 1.3, 0.6]);
    m.kegel(0.075, 0.19, '#f5a623', [0, 0.92, 0.43], [PI / 2, 0, 0]); augen(m, 0.99, 0.33, 0.1, 0.045, '#4a4f58');
    for (const s of [-1, 1]) m.kugel(0.18, ton(BLECH, 0.88), [s * 0.36, 0.55, -0.06], [0.35, 0.8, 1.1]); m.kugel(0.13, ton(BLECH, 0.9), [0, 0.68, -0.42], [0.8, 1.2, 0.7]);
    for (const [x, y, z] of [[0.2, 0.7, 0.2], [-0.2, 0.7, 0.2], [0.26, 0.36, 0.18], [-0.26, 0.36, 0.18]]) m.kugel(0.025, '#8d949c', [x, y, z]);
  },
  huhnbein: (m) => { m.rund(0.035, 0.04, 0.24, '#f5a623', [0, -0.12, 0]); m.kugel(0.1, '#f5a623', [0, -0.25, 0.05], [0.9, 0.4, 1.35]); },
  schluessel: (m) => { m.rund(0.035, 0.035, 0.24, GOLD, [0, 0, -0.1], [PI / 2, 0, 0]); for (const s of [-1, 1]) m.ring(0.1, 0.035, GOLD, [s * 0.11, 0, -0.25]); },
  rakete: (m) => { // Spitze nach +z
    m.teil(new THREE.ConeGeometry(0.42, 1.25, 16), '#f08a34', { pos: [0, 0, 0.3], rot: [PI / 2, 0, 0] }); m.kugel(0.42, '#f08a34', [0, 0, -0.32], [1, 1, 0.5]);
    for (const z of [0.05, 0.35, 0.62]) m.ring(0.42 * (1 - (z + 0.32) / 1.28), 0.02, '#d4701f', [0, 0, z]);
    m.rund(0.36, 0.4, 0.2, '#b8433a', [0, 0, -0.5], [PI / 2, 0, 0]); for (let i = 0; i < 3; i++) { const w = i * 2.09 + PI; m.kasten(0.05, 0.4, 0.5, '#9aa3b2', [Math.sin(w) * 0.48, Math.cos(w) * 0.48, -0.42], [0, 0, -w]); }
    for (let i = 0; i < 5; i++) { const w = i * 1.26; m.teil(new THREE.SphereGeometry(0.16, 7, 5), '#5fae48', { pos: [Math.sin(w) * 0.13, Math.cos(w) * 0.13, -0.78], scale: [0.6, 0.6, 1.9] }); }
    for (const s of [-1, 1]) { m.kugel(0.07, '#241712', [s * 0.26, 0.16, 0.12], [0.7, 1.1, 1]); m.kugel(0.022, '#ffffff', [s * 0.31, 0.2, 0.15]); m.kasten(0.05, 0.05, 0.2, '#8a3f1a', [s * 0.27, 0.28, 0.12], [0.5, 0, 0]); }
  },
  feuer: (m) => { m.kegel(0.26, 0.8, '#ffb52e', [0, 0, -0.4], [-PI / 2, 0, 0]); m.kegel(0.15, 0.55, '#fff2a8', [0, 0, -0.27], [-PI / 2, 0, 0]); },
  kanone: (m) => { m.rund(0.8, 0.95, 0.4, HOLZ_DUNKEL, [0, 0.2, 0]); m.rund(0.62, 0.62, 1.0, '#e07b3a', [0, 0.95, 0], [PI / 2, 0, 0]); m.ring(0.6, 0.11, '#fff1dc', [0, 0.95, 0.5]); m.rund(0.46, 0.46, 0.03, '#2a2030', [0, 0.95, 0.52], [PI / 2, 0, 0]); m.kugel(0.6, '#e07b3a', [0, 0.95, -0.5], [1, 1, 0.5]); for (const s of [-1, 1]) m.kegel(0.18, 0.4, '#e07b3a', [s * 0.38, 1.6, -0.1]); },
  schnecke: (m) => { m.kugel(0.3, '#f2d27a', [0, 0.2, 0.1], [0.85, 0.62, 2.0], 0.8); m.kugel(0.22, '#f2d27a', [0, 0.46, 0.55], [0.85, 1.1, 0.8]); for (const s of [-1, 1]) { m.rund(0.03, 0.04, 0.34, '#f2d27a', [s * 0.1, 0.78, 0.55], [0, 0, -s * 0.16]); m.kugel(0.08, '#f2d27a', [s * 0.13, 0.97, 0.55]); m.kugel(0.05, '#241712', [s * 0.13, 0.98, 0.61], [1, 1.1, 0.6]); m.kugel(0.016, '#ffffff', [s * 0.13 + 0.015, 1.0, 0.65]); m.kasten(0.15, 0.03, 0.06, '#a8803a', [s * 0.13, 1.06, 0.6], [0, 0, s * 0.4]); } for (let i = 0; i < 5; i++) m.kugel(0.045, '#e09a50', [Math.sin(i * 2) * 0.2, 0.3, 0.1 + i * 0.1 - 0.2]); },
  haus: (m) => { m.kugel(0.46, '#a9b3c2', [0, 0.46, 0], [0.7, 1, 1], 0.7); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.ring(0.36 - i * 0.11, 0.045, i % 2 ? '#dfe5ee' : '#7c8798', [s * (0.2 + i * 0.05), 0.46, 0], [0, PI / 2, 0]); m.ring(0.47, 0.03, '#7c8798', [0, 0.46, 0], [0, PI / 2, 0]); for (let i = 0; i < 6; i++) { const w = i; m.kugel(0.03, '#eef2f8', [0, 0.46 + Math.sin(w) * 0.47, Math.cos(w) * 0.47]); } },
  ballen: (m) => { m.rundkasten(1.9, 1.7, 1.5, 0.16, '#ecc85a', [0, 0.95, 0], undefined, 0.78); for (const y of [0.55, 1.3]) m.rundkasten(1.94, 0.1, 1.54, 0.03, '#a77f3a', [0, y, 0]); m.rundkasten(0.1, 1.74, 1.54, 0.03, '#a77f3a', [-0.62, 0.95, 0]); augen(m, 1.12, 0.77, 0.32, 0.13, '#9a7228', 0.4); m.kasten(0.34, 0.07, 0.06, '#9a7228', [0, 0.78, 0.77]); for (let i = 0; i < 40; i++) { const x = Math.sin(i * 7.1) * 0.95, z = Math.cos(i * 3.7) * 0.75; m.kasten(0.03, 0.26, 0.03, i % 2 ? '#fbe08a' : '#d8ae44', [x, 1.8, z], [Math.sin(i) * 0.7, 0, Math.cos(i * 2) * 0.7]); } for (const s of [-1, 1]) m.kugel(0.17, '#f5a623', [s * 0.45, 0.07, 0.55], [1.2, 0.5, 1.4]); },
  topf: (m) => { m.rund(0.52, 0.38, 0.6, '#d2754a', [0, 0.3, 0], undefined, 0.75); m.rund(0.58, 0.56, 0.18, '#e08a5c', [0, 0.6, 0]); m.rund(0.46, 0.46, 0.04, '#5f4029', [0, 0.68, 0]); for (const s of [-1, 1]) m.teil(new THREE.SphereGeometry(0.34, 8, 6), '#5fae48', { pos: [s * 0.36, 0.86, 0], rot: [0, 0, s * 0.5], scale: [1, 0.16, 0.5] }); },
  stiel: (m) => { m.rund(0.06, 0.075, 1, '#5fae48', [0, 0.5, 0]); },
  tulpe: (m) => { for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2; m.teil(new THREE.SphereGeometry(0.3, 10, 7), i % 2 ? '#e8493c' : '#f26a4a', { pos: [Math.sin(w) * 0.2, 0.3, Math.cos(w) * 0.2], rot: [Math.cos(w) * 0.16, 0, -Math.sin(w) * 0.16], scale: [0.85, 1.35, 0.85] }); m.kegel(0.09, 0.2, '#fff3da', [Math.sin(w + 0.5) * 0.26, 0.72, Math.cos(w + 0.5) * 0.26]); } m.kugel(0.3, '#8f2430', [0, 0.36, 0], [1, 1.1, 1]); augen(m, 0.4, 0.46, 0.16, 0.075, '#8f2430', 0.45); },
  erbse: (m) => { m.kugel(0.3, '#7cc04a', [0, 0.72, 0], [0.9, 1.5, 0.85], 0.75); for (let i = 0; i < 3; i++) m.kugel(0.15, '#a4dc6a', [0, 0.46 + i * 0.27, 0.16], [0.9, 0.9, 0.6]); m.rund(0.09, 0.11, 0.12, '#5c9a3c', [0, 1.18, 0]); m.balken([0, 1.22, 0], [0.12, 1.4, 0], 0.05, '#7a5230', 0.05, true); augen(m, 0.86, 0.26, 0.1, 0.05, '#3f6f28'); for (const s of [-1, 1]) m.balken([s * 0.24, 0.7, 0], [s * 0.4, 0.5, 0.08], 0.06, '#5c9a3c', 0.06, true); },
  schuh: (m) => { m.rund(0.045, 0.045, 0.26, '#5c9a3c', [0, -0.11, 0]); m.kugel(0.13, '#7a4a2c', [0, -0.26, 0.05], [0.85, 0.6, 1.4]); },
  funke: (m) => { m.brocken(0.1, '#fff2a8', [0, 0, 0]); m.brocken(0.06, '#ff9a3a', [0.08, 0.06, 0]); },
  kraehe: (m) => { m.kugel(0.34, '#3d3a58', [0, 0.72, -0.02], [0.95, 1, 1.15], 0.75); m.kugel(0.25, '#454264', [0, 1.13, 0.14]); m.kegel(0.09, 0.36, '#f5a623', [0, 1.1, 0.5], [PI / 2 + 0.12, 0, 0]); augen(m, 1.2, 0.34, 0.1, 0.045, '#1d1b30'); for (let i = 0; i < 3; i++) m.kegel(0.05, 0.24, '#454264', [0, 1.4 - i * 0.05, 0.06 - i * 0.08], [-0.5 - i * 0.3, 0, 0]); m.kasten(0.3, 0.08, 0.44, '#33304c', [0, 0.72, -0.5], [0.3, 0, 0]); for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2; m.kugel(0.34, i % 2 ? '#c2cbe0' : '#b2bdd6', [Math.sin(w) * 0.42, 0.22, Math.cos(w) * 0.42], [1, 0.72, 1], 0.86); } m.kugel(0.46, '#ccd5e8', [0, 0.26, 0], [1.1, 0.6, 1.1]); },
  fluegel: (m) => { m.kugel(0.3, '#33304c', [0.26, 0, 0], [1, 0.2, 0.7]); for (let i = 0; i < 3; i++) m.kugel(0.13, '#2b2842', [0.5, -0.02, -0.14 + i * 0.12], [1.2, 0.25, 0.4]); },
  hagel: (m) => { m.brocken(0.22, '#bfe8ff', [0, 0, 0]); },
  geist: (m) => { m.kugel(0.42, '#fbf3e6', [0, 0.85, 0], [1, 1.25, 0.9], '#e2d6c4'); for (let i = 0; i < 12; i++) { const w = i * 2.4, y = 0.45 + (i / 12) * 0.95, r = 0.34 * Math.sqrt(1 - Math.pow((y - 0.85) / 0.7, 2)) + 0.06; m.kugel(0.15, i % 2 ? '#fffaf0' : '#f3e9da', [Math.sin(w) * r, y, Math.cos(w) * r]); } for (let i = 0; i < 4; i++) m.kugel(0.1 - i * 0.015, '#f3e9da', [Math.sin(i * 2) * 0.16, 0.26 - i * 0.07, Math.cos(i * 2) * 0.12]); augen(m, 1.0, 0.4, 0.14, 0.065, '#cdbfa8', 0.2); },
  geisthand: (m) => { m.kugel(0.15, '#fffaf0', [0, 0, 0], [0.9, 1.1, 0.8]); m.kugel(0.08, '#f3e9da', [0, 0.14, 0]); },
  kastanie: (m) => { m.kugel(0.42, '#9a4f2c', [0, 0, 0], undefined, 0.75); for (let i = 0; i < 26; i++) { const y = 1 - (i + 0.5) / 13, r = Math.sqrt(1 - y * y), w = i * 2.4, x = Math.sin(w) * r, z = Math.cos(w) * r; if (z > 0.72 && Math.abs(x) < 0.55 && Math.abs(y) < 0.6) continue; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z)), g = new THREE.ConeGeometry(0.075, 0.28, 6); g.applyQuaternion(q); m.teil(g, '#f0cf8a', { pos: [x * 0.5, y * 0.5, z * 0.5] }); } augen(m, 0.06, 0.38, 0.15, 0.065, '#5a2a14'); },
  frostling: (m) => { m.kugel(0.24, '#e8eef8', [0, 0.38, 0], [1, 1.05, 0.9], 0.82); m.kugel(0.24, '#2e3246', [0, 0.72, 0.02], [1, 0.8, 0.95]); for (let i = 0; i < 9; i++) { const w = i / 9 * PI * 2; m.kugel(0.085, '#ffffff', [Math.sin(w) * 0.23, 0.56, Math.cos(w) * 0.21]); } m.teil(new THREE.SphereGeometry(0.34, 7, 4, 0, PI * 2, 0, PI / 2), '#8fd4f8', { pos: [0, 0.78, 0], scale: [1, 1.05, 1], unten: '#5fb0e4', flach: true }); m.ring(0.33, 0.05, '#bfe8ff', [0, 0.79, 0], [PI / 2, 0, 0]); for (let i = 0; i < 3; i++) m.kasten(0.03, 0.2, 0.02, '#ffffff', [0, 0.94, 0.29], [-0.5, 0, i * PI / 3]); for (const s of [-1, 1]) { m.kugel(0.045, '#bfe8ff', [s * 0.09, 0.69, 0.24], [1, 1.2, 0.5]); m.kugel(0.1, '#4a9ae0', [s * 0.3, 0.36, 0.08]); m.kasten(0.13, 0.03, 0.04, '#9ad4f4', [s * 0.09, 0.755, 0.25], [0, 0, s * 0.4]); } },
  frostfuss: (m) => { m.kugel(0.12, '#4a9ae0', [0, -0.06, 0.03], [0.9, 0.8, 1.3]); },
  schneeball: (m) => { m.kugel(0.24, '#ffffff', [0, 0, 0], undefined, '#cfe0f4'); },
  kugelfisch: (m) => { m.kugel(0.5, '#ffb84a', [0, 0, 0], undefined, '#fff1cc'); for (let i = 0; i < 22; i++) { const y = 1 - (i + 0.5) / 11, r = Math.sqrt(1 - y * y), w = i * 2.4, x = Math.sin(w) * r, z = Math.cos(w) * r; if (z > 0.78) continue; const q = new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), new THREE.Vector3(x, y, z)), g = new THREE.ConeGeometry(0.06, 0.24, 5); g.applyQuaternion(q); m.teil(g, '#7d6248', { pos: [x * 0.56, y * 0.56, z * 0.56] }); } augen(m, 0.12, 0.44, 0.2, 0.07, '#a8641e'); m.kugel(0.08, '#f28a5a', [0, -0.1, 0.5], [1.2, 0.8, 0.6]); m.kasten(0.05, 0.34, 0.3, '#f28a3a', [0, 0, -0.6]); for (const s of [-1, 1]) m.kugel(0.17, '#f28a3a', [s * 0.52, -0.05, 0.05], [0.9, 0.6, 0.3]); },
  krabbe: (m) => { m.kugel(0.45, '#e8543c', [0, 0.36, 0], [1.2, 0.68, 0.9], 0.78); for (const s of [-1, 1]) { m.rund(0.035, 0.04, 0.24, '#e8543c', [s * 0.17, 0.74, 0.2]); m.kugel(0.085, '#e8543c', [s * 0.17, 0.88, 0.2]); m.kugel(0.055, '#241712', [s * 0.17, 0.89, 0.26], [1, 1.1, 0.6]); m.kugel(0.018, '#ffffff', [s * 0.17 + 0.02, 0.92, 0.3]); for (let i = 0; i < 3; i++) m.balken([s * 0.42, 0.28, -0.2 + i * 0.18], [s * 0.72, 0.02, -0.28 + i * 0.24], 0.07, '#c8402c', 0.07, true); } for (let i = 0; i < 5; i++) m.kugel(0.05, '#f5866a', [Math.sin(i * 2.4) * 0.3, 0.62, Math.cos(i * 2.4) * 0.2 - 0.05]); },
  schere: (m) => { m.balken([0, 0, 0], [0, 0.05, 0.26], 0.1, '#c8402c', 0.1, true); m.kugel(0.2, '#e8543c', [0.05, 0.08, 0.42], [0.55, 0.7, 1.1]); m.kugel(0.13, '#f5866a', [-0.1, 0.08, 0.46], [0.45, 0.6, 1.1]); },
  hecht: (m) => { m.kugel(0.3, '#b9c8cc', [0, 0.1, 0], [0.75, 0.85, 2.5], 0.8); m.kugel(0.24, '#5f8a9e', [0, 0.24, -0.05], [0.65, 0.55, 2.5]); m.kegel(0.2, 0.5, '#c8d4d8', [0, 0.08, 0.86], [PI / 2, 0, 0]); for (const s of [-1, 1]) { m.kugel(0.07, '#241712', [s * 0.17, 0.24, 0.48], [0.6, 1.1, 1]); m.kugel(0.022, '#ffffff', [s * 0.21, 0.28, 0.5]); m.kasten(0.05, 0.05, 0.2, '#3f6070', [s * 0.17, 0.35, 0.48], [0.4, 0, 0]); m.kegel(0.09, 0.26, '#e0703a', [s * 0.27, 0.02, 0.2], [0, 0, -s * 2]); } m.kegel(0.16, 0.36, '#e0703a', [0, 0.46, -0.25], [-0.6, 0, 0]); for (const s of [-1, 1]) m.kegel(0.15, 0.4, '#e0703a', [0, 0.1 + s * 0.17, -0.86], [s > 0 ? -0.8 : -2.3, 0, 0]); },
};

export function createGegner(k) {
  const { stapel, solids, welt } = k, liste = [], schuesse = [];
  const form = (n) => { stapel.form('g-' + n, () => male(FORMEN[n])); return 'g-' + n; };
  const teil = (n, eltern, x = 0, y = 0, z = 0) => { const o = stapel.neu(form(n), eltern); o.position.set(x, y, z); return o; };
  const boden = (x, z, y) => groundHeightAt(solids, x, z, y === undefined ? Infinity : y);
  // Am Start, vor jeder Tür und bei Tafeln, Freunden und Körben lassen Gegner einen in Ruhe (level.friede: weitere [x, z, r])
  const FRIEDE = [[welt.start.ente.x, welt.start.ente.z], ...(welt.level.dinge || []).filter((d) => d.raus).map((d) => d.raus), ...(welt.level.dinge || []).filter((d) => d.typ === 'tafel' || d.typ === 'figur' || d.typ === 'korb').map((d) => [d.x, d.z, 2.7]), ...(welt.level.friede || [])], friedlich = (b) => FRIEDE.some(([x, z, r]) => Math.hypot(b.x - x, b.z - z) < (r || 3.4));
  const naechste = (g, weit) => { let n = null, d0 = weit; for (const f of k.figuren) { if (!f.dabei || f.wartet || f.modus === 'szene' || f.unsichtbar || (!k.boss && friedlich(f.body))) continue; const d = Math.hypot(f.body.x - g.x, f.body.z - g.z); if (d < d0 && Math.abs(f.body.y - g.y) < (g.sichtHoch || 5)) { d0 = d; n = f; } } return n; };

  // Geschosse der Gegner: fliegen im Bogen (schwer > 0) oder geradeaus
  function schiesse(art, x, y, z, vx, vy, vz, schwer, opt = {}) { const n = teil(art, null, x, y, z); stapel.bewege(n); stapel.setze(n, x, y, z, 0, true); schuesse.push({ n, art, x, y, z, vx, vy, vz, schwer, t: 0, r: opt.r || 0.3, schaden: opt.schaden || 10, leben: opt.leben || 5, puff: opt.puff || 'schnee', friert: opt.friert, tief: opt.tief }); }

  function basis(d, r, h) {
    const g = { d, art: d.art, x: d.x, z: d.z, y: 0, x0: d.x, z0: d.z, r, h, w: (d.dreh || 0) * PI / 180, an: true, t: Math.abs(d.x * 3.7 + d.z) % 3, node: stapel.bewege(new THREE.Object3D()), tot: 0, stampfbar: true, eiHilft: true, wirbelHilft: true, fern: 0, schaden: d.schaden || 10 };
    g.node.userData.form = null; k.scene.add(g.node); g.y = d.y !== undefined ? d.y : boden(d.x, d.z); g.y0 = g.y; stapel.setze(g.node, g.x, g.y, g.z, g.w, true);
    g.setze = () => stapel.setze(g.node, g.x, g.y, g.z, g.w);
    liste.push(g);
    return g;
  }
  // Laufen zwischen zwei Punkten oder im Umkreis; gibt zurück, ob die Figur sich bewegt hat
  function geh(g, dt, tempo, ziel, drehTempo = 5) {
    const dx = ziel[0] - g.x, dz = ziel[1] - g.z, l = Math.hypot(dx, dz);
    if (l < 0.15) return false;
    g.w += Math.max(-drehTempo * dt, Math.min(drehTempo * dt, kurz(Math.atan2(dx, dz) - g.w)));
    if (Math.abs(kurz(Math.atan2(dx, dz) - g.w)) > 1.2) return true;
    const nx = g.x + Math.sin(g.w) * tempo * dt, nz = g.z + Math.cos(g.w) * tempo * dt, b = boden(nx, nz, g.y + 0.7), wa = welt.wasserAn(nx, nz);
    if (b < g.y - 0.8 || (wa && b < wa.y - 0.5 && !welt.unterwasser)) return false; // nicht über Kanten
    g.x = nx; g.z = nz; if (b > g.y - 1) g.y = b;
    return true;
  }
  function weg(g, dt, tempo) {
    if (!g.ziel || !geh(g, dt, tempo, g.ziel) || (g.wegZeit = (g.wegZeit || 0) + dt) > 14) {
      g.wegZeit = 0;
      if (g.d.bis) { g.hin = !g.hin; g.ziel = g.hin ? g.d.bis : [g.x0, g.z0]; }
      else { const r = g.d.r || 3, w = Math.random() * 6.283, q = Math.sqrt(Math.random()) * r; g.ziel = [g.x0 + Math.sin(w) * q, g.z0 + Math.cos(w) * q]; }
    }
  }
  function besiege(g, wer, puff = 'rauch', wie) {
    if (!g.an) return; g.an = false; g.tot = 0.001; g.fern = 0; k.klang('stampfen', g.x, g.z); k.partikel.puff('stern', g.x, g.y + g.h * 0.6, g.z); k.partikel.puff(puff, g.x, g.y + g.h * 0.4, g.z);
    k.besiegt(g, wer, wie); if (g.d.setzt) k.gegnerWeg(g.d.setzt);
    if (g.d.herz !== 0 && (k.zufall() < 0.34 || (wer && wer.herzen <= 20))) k.herz(g.x, g.y, g.z);
  }

  const ARTEN = {
    blechhuhn(d) {
      const g = basis(d, 0.42 * (d.gr || 1), 1.0 * (d.gr || 1)), p = teil('huhn', g.node), s = teil('schluessel', p, 0, 0.62, -0.4), b = [teil('huhnbein', p, 0.14, 0.27, 0), teil('huhnbein', p, -0.14, 0.27, 0)]; p.scale.setScalar(d.gr || 1); let tief = 0;
      g.step = (dt) => { const f = d.jagt !== false && naechste(g, d.sicht || 5); if (f && Math.hypot(f.body.x - g.x0, f.body.z - g.z0) < (d.leine || 9)) geh(g, dt, (d.tempo || 1.4) * 1.7, [f.body.x, f.body.z], 4); else weg(g, dt, d.tempo || 1.4); };
      g.bild = (zeit) => { const w = zeit * 9 + g.t; b[0].rotation.x = Math.sin(w) * 0.6; b[1].rotation.x = -Math.sin(w) * 0.6; p.position.y = Math.abs(Math.sin(w)) * 0.05; p.rotation.z = Math.sin(w) * 0.06; s.rotation.z = zeit * 4; tief = 0; };
      g.ende = (t) => { p.scale.set(1.2, Math.max(0.12, 1 - t * 7), 1.2); s.position.set(0, 0.62 + t * 5 - t * t * 9, -0.4 - t * 3); s.rotation.z = t * 30; return t > 0.75; };
      g.neu = () => { p.scale.setScalar(d.gr || 1); s.position.set(0, 0.62, -0.4); }; void tief;
      return g;
    },
    // Möhrenkanone schießt Raketen in Blickrichtung. Man kann auf ihnen kurz mitreiten.
    moehrenrakete(d) {
      const g = basis(d, 0.8, 1.5); teil('kanone', g.node); g.stampfbar = false; g.eiHilft = false; g.wirbelHilft = false; g.harmlos = true; const R = []; let t = d.versatz || 0; const takt = d.takt || 3.2, v = d.tempo || 6, weit = d.weit || 22, hy = d.hoch || 0.95; let zuck = 0;
      const s = k.addCylinder(d.x, d.z, 0.85, g.y + 1.55, g.y - 0.3); s.luftig = true;
      for (let i = 0; i < Math.ceil(weit / v / takt) + 1; i++) { const n = stapel.bewege(new THREE.Object3D()); n.userData.form = null; k.scene.add(n); teil('rakete', n); const fe = teil('feuer', n, 0, 0, -0.6); const o = k.beweglich(k.addBox(d.x, d.z, 0.9, 0.9, -50, -51)); o.einweg = true; o.luftig = true; o.unsicher = true; n.visible = false; R.push({ n, fe, o, an: false, x: 0, y: 0, z: 0, q: 0, sink: 0 }); }
      g.raketen = R;
      g.step = (dt) => {
        if (d.wenn !== undefined && !k.wenn(d.wenn)) return; t += dt;
        if (t > takt) { t -= takt; const r = R.find((q) => !q.an), f = d.zielt ? naechste(g, weit) : null; if (r && (!d.nah || naechste(g, d.nah))) { if (f) g.w = Math.atan2(f.body.x - g.x, f.body.z - g.z); r.an = true; r.q = 0; r.sink = 0; r.w = g.w; r.x = g.x + Math.sin(g.w); r.z = g.z + Math.cos(g.w); r.y = g.y + hy; r.n.visible = true; stapel.setze(r.n, r.x, r.y, r.z, r.w, true); k.versetze(r.o, r.x, r.z, r.y + 0.42); r.o.dx = r.o.dy = r.o.dz = 0; zuck = 1; k.klang('rakete', g.x, g.z); k.partikel.puff('rauch', r.x, r.y, r.z, { zahl: 5 }); } }
        for (const r of R) {
          if (!r.an) continue; r.q += v * dt; const reiter = k.figuren.find((f) => f.dabei && f.body.auf === r.o && f.body.grounded); if (reiter) { r.sink += dt * 0.6; r.geritten = true; }
          r.x += Math.sin(r.w) * v * dt; r.z += Math.cos(r.w) * v * dt; r.y -= r.sink * dt; k.versetze(r.o, r.x, r.z, r.y + 0.42); stapel.setze(r.n, r.x, r.y, r.z, r.w);
          let knall = r.q > weit || boden(r.x, r.z, r.y + 3) > r.y - 0.2 && r.q > 1.5;
          for (const f of k.figuren) { if (!f.dabei || f.wartet) continue; const b = f.body, dy = b.y - r.y; if (Math.hypot(b.x - r.x, b.z - r.z) < 0.85 && dy < 0.25 && dy > -1.1 && b.auf !== r.o) { if (k.schaden(f, 10, r.x, r.z)) knall = true; } }
          if (r.tot || knall) { r.an = false; r.tot = false; r.n.visible = false; k.versetze(r.o, d.x, d.z, -50); k.klang('knall', r.x, r.z); k.partikel.puff('feuer', r.x, r.y, r.z); k.partikel.puff('rauch', r.x, r.y, r.z); }
        }
      };
      g.bild = (zeit, dt) => { zuck = Math.max(0, zuck - dt * 3); g.node.scale.set(1 + zuck * 0.12, 1 - zuck * 0.1, 1); for (const r of R) if (r.an) { r.fe.scale.set(1, 1, 0.8 + Math.random() * 0.6); r.n.rotation.z = Math.sin(zeit * 5 + r.q) * 0.15; } };
      g.trefferExtra = (art, x, y, z) => { for (const r of R) if (r.an && Math.hypot(r.x - x, r.y - y, r.z - z) < 1) { r.tot = true; return true; } return false; };
      return g;
    },
    // Panzerschnecke: Draufspringen, dann rutscht das Haus los (in Laufrichtung der Figur) und räumt ab
    panzerschnecke(d) {
      const g = basis(d, 0.5, 0.95), a = teil('schnecke', g.node), h = teil('haus', g.node, 0, 0.08, -0.12); g.haus = false; let vx = 0, vz = 0, dreh = 0, kreis = 0;
      g.stampf = (f) => { if (!g.haus) { g.haus = true; if (g.d.setzt && !g.gezaehlt) { g.gezaehlt = true; k.gegnerWeg(g.d.setzt); } a.visible = false; h.position.set(0, 0, 0); vx = vz = 0; g.ruht = 8; k.klang('stampfen', g.x, g.z); k.partikel.puff('stern', g.x, g.y + 0.6, g.z); k.besiegt(g, f); } else if (Math.hypot(vx, vz) > 1) { vx = vz = 0; g.ruht = 6; } else kick(f); return true; };
      const kick = (f) => { let dx = g.x - f.body.x, dz = g.z - f.body.z; const l = Math.hypot(dx, dz); if (l < 0.2) { dx = Math.sin(f.blick); dz = Math.cos(f.blick); } else { dx /= l; dz /= l; } vx = dx * 11; vz = dz * 11; g.ruht = 6; f.kickSchutz = 0.4; k.klang('wirbel', g.x, g.z); };
      g.beruehrt = (f) => { if (!g.haus) return false; if (Math.hypot(vx, vz) < 1) { kick(f); return true; } return f.kickSchutz > 0; };
      g.step = (dt) => {
        if (!g.haus) { weg(g, dt, d.tempo || 0.8); return; }
        const v = Math.hypot(vx, vz); g.ruht -= dt; for (const f of k.figuren) if (f.kickSchutz > 0) f.kickSchutz -= dt;
        if (v > 0.5) {
          dreh += dt * 16; const nx = g.x + vx * dt, nz = g.z + vz * dt, b = boden(nx, nz, g.y + 0.45), hoch = k.wandBei(nx, g.y + 0.5, nz, 0.45);
          if (hoch) { const s1 = k.wandBei(nx, g.y + 0.5, g.z, 0.45), s2 = k.wandBei(g.x, g.y + 0.5, nz, 0.45); if (s1) vx = -vx; if (s2) vz = -vz; if (!s1 && !s2) { vx = -vx; vz = -vz; } k.klang('schalter', g.x, g.z); k.partikel.puff('stern', nx, g.y + 0.5, nz, { zahl: 4 }); k.dingTreffer('ei', nx, g.y + 0.5, nz, null); }
          else { g.x = nx; g.z = nz; if (b > g.y - 0.5) g.y = Math.max(b, g.y - 6 * dt); else { g.y -= 9 * dt; if (g.y < welt.fallHoehe) { g.an = false; g.tot = 0.1; } } }
          for (const o of liste) if (o !== g && o.an && !o.harmlos && Math.hypot(o.x - g.x, o.z - g.z) < o.r + 0.6 && Math.abs(o.y - g.y) < 1.4) besiege(o, null); k.dingTreffer('haus', g.x, g.y + 0.4, g.z, null);
          if (g.ruht < 0) { vx = vz = 0; g.ruht = 3; }
        } else if (g.ruht < 0) { g.haus = false; a.visible = true; h.position.set(0, 0.08, -0.12); dreh = 0; }
        void kreis;
      };
      g.gefahr = () => !g.haus || Math.hypot(vx, vz) > 1; g.eiTreffer = (f) => { if (g.haus) { if (f) kick(f); } else g.stampf(f); return true; };
      g.bild = (zeit) => { h.rotation.y = dreh; a.scale.z = 1 + Math.sin(zeit * 4 + g.t) * 0.07; if (g.haus && Math.hypot(vx, vz) < 1 && g.ruht < 1.5) h.rotation.z = Math.sin(zeit * 40) * 0.06; else h.rotation.z = 0; };
      g.neu = () => { g.haus = false; a.visible = true; h.position.set(0, 0.08, -0.12); vx = vz = 0; };
      return g;
    },
    // Plumpsballen: wartet oben, plumpst auf Wege. Unten kurz gefahrlos: Dann kann man auf ihm hochfahren.
    plumpsballen(d) {
      const g = basis(d, 0.95, 1.8), n = teil('ballen', g.node), hoch = d.hoch || 3.4; g.stampfbar = false; g.eiHilft = false; g.wirbelHilft = false; g.harmlos = true; g.y0 = g.y; g.w = (d.dreh || 0) * PI / 180; g.sichtHoch = 9;
      const s = k.beweglich(k.addBox(d.x, d.z, 1.8, 1.4, g.y0 + hoch + 1.75, g.y0 + hoch + 0.1)); s.luftig = true; s.unsicher = true; let zu = 0, t = d.versatz || 0, y = g.y0 + hoch, v = 0, wackel = 0;
      g.step = (dt) => {
        t += dt; s.dy = 0;
        if (zu === 0) { const f = naechste(g, d.nah || 2.6); if (t > 0.5 && (f || (d.takt && t > d.takt))) { zu = 1; t = 0; } }
        else if (zu === 1) { wackel = 1; if (t > 0.42) { zu = 2; v = 0; t = 0; } }
        else if (zu === 2) { v += 55 * dt; const alt = y; y = Math.max(g.y0, y - v * dt); for (const f of k.figuren) { const b = f.body; if (f.dabei && !f.wartet && Math.abs(b.x - g.x) < 1.15 && Math.abs(b.z - g.z) < 0.95 && b.y < alt && b.y + b.h > y) k.schaden(f, 15, g.x + 0.01, g.z); } if (y <= g.y0) { zu = 3; t = 0; k.klang('rums', g.x, g.z); k.partikel.puff('bums', g.x, g.y0 + 0.1, g.z); k.wackle(0.25, g.x, g.z); } }
        else if (zu === 3) { wackel = 0; if (t > (d.unten || 1.6)) { zu = 4; t = 0; } }
        else { y = Math.min(g.y0 + hoch, y + (d.steigt || 2.2) * dt); if (y >= g.y0 + hoch) { zu = 0; t = 0; } }
        k.versetze(s, g.x, g.z, y + 1.75); g.y = y;
      };
      g.bild = (zeit, dt) => { n.position.x = zu === 1 ? Math.sin(zeit * 50) * 0.05 : 0; const q = zu === 3 ? Math.max(0, 1 - t * 4) : 0; n.scale.set(1 + q * 0.2, 1 - q * 0.25, 1 + q * 0.2); void dt; void wackel; };
      return g;
    },
    // Schnapptulpe: schnappt aus dem Topf nach allem in der Nähe. Danach hängt sie kurz unten: draufspringen.
    schnapptulpe(d) {
      const g = basis(d, 0.55, 1.5), to = teil('topf', g.node), st = teil('stiel', g.node, 0, 0.66, 0), ko = teil('tulpe', g.node); g.gr = d.gr || 1; g.node.scale.setScalar(g.gr); g.r *= g.gr; let zu = 0, t = 0, vor = 0, hoch = 1; void to;
      const s = k.addCylinder(d.x, d.z, 0.5 * g.gr, g.y + 0.66 * g.gr, g.y - 0.2); s.luftig = true; const K = { x: 0, y: 0, z: 0 };
      g.step = (dt) => {
        t += dt; const f = naechste(g, (d.sicht || 4.2) * g.gr);
        if (zu === 0) { vor += (0 - vor) * dt * 5; hoch += (1 - hoch) * dt * 5; if (f) { g.w += Math.max(-4 * dt, Math.min(4 * dt, kurz(Math.atan2(f.body.x - g.x, f.body.z - g.z) - g.w))); if (t > 1.1) { zu = 1; t = 0; k.klang('quak', g.x, g.z); } } }
        else if (zu === 1) { vor += (-0.5 - vor) * dt * 9; if (t > 0.45) { zu = 2; t = 0; k.klang('stampfen', g.x, g.z); } }
        else if (zu === 2) { vor = Math.min(1, vor + dt * 9); hoch = Math.max(0.35, hoch - dt * 4); if (t > 0.25) { zu = 3; t = 0; } }
        else if (t > (d.pause || 1.5)) { zu = 0; t = 0; }
        const q = vor * 1.35 * g.gr; K.x = g.x + Math.sin(g.w) * q; K.z = g.z + Math.cos(g.w) * q; K.y = g.y + (0.66 + 0.9 * hoch) * g.gr; g.kx = K.x; g.ky = K.y; g.kz = K.z;
      };
      g.mitte = () => K; g.hoeheTreffer = 0.75; g.kopf = true;
      g.bild = (zeit) => { const dx = vor * 1.35, dy = 0.9 * hoch + Math.sin(zeit * 2.4 + g.t) * 0.04, l = Math.hypot(dx, dy); st.scale.set(1, l, 1); st.rotation.x = Math.atan2(dx, dy); ko.position.set(0, 0.66 + dy - 0.1, dx); ko.rotation.x = vor > 0 ? vor * 1.1 : vor * 0.6; const b = zu === 1 ? 1 + Math.sin(zeit * 40) * 0.05 : 1; ko.scale.setScalar(b); };
      g.ende = (t2) => { ko.scale.setScalar(Math.max(0.01, 1 - t2 * 3)); st.scale.y = Math.max(0.01, 1 - t2 * 3); return t2 > 0.4; }; g.bleibt = true;
      g.neu = () => { ko.visible = st.visible = true; zu = 0; };
      return g;
    },
    // Knallerbse: läuft hinterher, zündet und knallt. Aktion hebt sie auf, noch mal Aktion wirft sie.
    knallerbse(d) {
      const g = basis(d, 0.4, 1.2), p = teil('erbse', g.node), b = [teil('schuh', p, 0.12, 0.34, 0), teil('schuh', p, -0.12, 0.34, 0)], fu = teil('funke', p, 0.12, 1.42, 0); let zuend = -1, wer = null, vx = 0, vy = 0, vz = 0, fliegt = false; g.eiHilft = true;
      const knall = () => { g.an = false; g.tot = 0.001; if (g.d.setzt) k.gegnerWeg(g.d.setzt); fliegt = false; if (wer) { wer.traegtDing = null; wer = null; } k.klang('knall', g.x, g.z); k.partikel.puff('feuer', g.x, g.y + 0.6, g.z, { faktor: 1.6 }); k.partikel.puff('rauch', g.x, g.y + 0.6, g.z, { faktor: 1.6 }); k.wackle(0.3, g.x, g.z); for (const f of k.figuren) if (f.dabei && Math.hypot(f.body.x - g.x, f.body.y - g.y, f.body.z - g.z) < 2.2) k.schaden(f, 15, g.x, g.z); for (const o of liste) if (o !== g && o.an && !o.harmlos && Math.hypot(o.x - g.x, o.y - g.y, o.z - g.z) < 2.8) besiege(o, null); k.dingTreffer('knall', g.x, g.y + 0.5, g.z, null); if (k.boss) k.boss.knall(g.x, g.y + 0.5, g.z); };
      g.nutzbar = (f) => { if (!g.an || fliegt) return null; if (wer === f) return 'Werfen'; return !wer && !f.traegt && !f.traegtDing && Math.hypot(f.body.x - g.x, f.body.z - g.z) < 1.5 && Math.abs(f.body.y - g.y) < 1.2 && zuend >= 0 ? 'Knallerbse aufheben' : null; };
      g.nutze = (f) => { if (wer) { wer.traegtDing = null; wer.zeige('wurf', 0.3); wer = null; fliegt = true; vx = Math.sin(f.blick) * 11 + f.body.vx * 0.3; vz = Math.cos(f.blick) * 11 + f.body.vz * 0.3; vy = 6; g.y = f.body.y + 1.1; k.klang('wurf', g.x, g.z); } else { wer = f; f.traegtDing = g; zuend = Math.max(zuend, 4); k.klang('greifen', g.x, g.z); } };
      g.stampf = (f) => { if (zuend < 0) zuend = 3.5; f.body.vy = 8; k.klang('stampfen', g.x, g.z); return true; };
      g.eiTreffer = () => { zuend = Math.min(zuend < 0 ? 9 : zuend, 0.3); return true; };
      g.gefahr = () => zuend < 0 || zuend < 0.2; g.beruehrt = () => { if (zuend < 0) { zuend = 3; return true; } return true; };
      g.step = (dt) => {
        if (zuend >= 0) { const v = Math.ceil(zuend * 3); zuend -= dt; if (Math.ceil(zuend * 3) !== v) k.klang('tick', g.x, g.z); if (zuend <= 0 && !fliegt) { knall(); return; } }
        if (wer) { if (!wer.dabei || wer.schutz > 1.3) { wer.traegtDing = null; wer = null; } else { g.x = wer.body.x; g.z = wer.body.z; g.y = wer.body.y + 1.05; g.w = wer.blick; } return; }
        if (fliegt) { vy -= 26 * dt; g.x += vx * dt; g.z += vz * dt; g.y += vy * dt; if (k.wandBei(g.x, g.y + 0.5, g.z, 0.35) || g.y <= boden(g.x, g.z, g.y + 1)) knall(); return; }
        const f = naechste(g, d.sicht || 8); if (f && (Math.hypot(f.body.x - g.x0, f.body.z - g.z0) < 13)) { if (zuend < 0 && Math.hypot(f.body.x - g.x, f.body.z - g.z) < 2.4) zuend = 3.2; geh(g, dt, zuend >= 0 ? 1.2 : 3.2, [f.body.x, f.body.z], 5); } else weg(g, dt, 1.4);
      };
      g.bild = (zeit) => { const w = zeit * (zuend >= 0 ? 14 : 10) + g.t; b[0].rotation.x = Math.sin(w) * 0.8; b[1].rotation.x = -Math.sin(w) * 0.8; p.position.y = wer ? 0 : Math.abs(Math.sin(w)) * 0.07; fu.visible = zuend >= 0; fu.rotation.z = zeit * 20; const q = zuend >= 0 && zuend < 1.4 ? 1 + Math.sin(zeit * 30) * 0.12 : 1; p.scale.setScalar(q); };
      g.ende = () => true; g.neu = () => { zuend = -1; fliegt = false; wer = null; };
      return g;
    },
    // Hagelkrähe: schwebt auf ihrer Wolke über der Figur und wirft Hagelkörner
    hagelkraehe(d) {
      const g = basis(d, 0.6, 1.4), p = teil('kraehe', g.node), f1 = teil('fluegel', p, 0.24, 0.8, 0), f2 = teil('fluegel', p, -0.24, 0.8, 0); f2.rotation.y = PI; g.hoch = d.hoch || 3.4; g.y = g.y0 + g.hoch; g.sichtHoch = 14; let t = 0; g.fliegt = true;
      g.step = (dt) => { t += dt; const f = naechste(g, d.sicht || 13); if (f && Math.hypot(f.body.x - g.x0, f.body.z - g.z0) < (d.leine || 15)) { const z = [f.body.x, f.body.z], dx = z[0] - g.x, dz = z[1] - g.z, l = Math.hypot(dx, dz) || 1, v = Math.min(3.2, l * 1.2); g.x += dx / l * v * dt; g.z += dz / l * v * dt; g.y += (f.body.y + g.hoch - g.y) * dt * 1.2; g.w += kurz(Math.atan2(dx, dz) - g.w) * dt * 3; if (t > (d.takt || 2.4) && l < 5) { t = 0; schiesse('hagel', g.x, g.y + 0.2, g.z, dx * 0.5, 1.5, dz * 0.5, 14, { puff: 'eis' }); k.klang('frost', g.x, g.z); } } else { g.x += (g.x0 + Math.sin(k.zeit * 0.5) * 3 - g.x) * dt; g.z += (g.z0 + Math.cos(k.zeit * 0.5) * 3 - g.z) * dt; g.y += (g.y0 + g.hoch - g.y) * dt; } };
      g.bild = (zeit) => { const w = Math.sin(zeit * 8 + g.t) * 0.7; f1.rotation.z = w; f2.rotation.z = w; p.position.y = Math.sin(zeit * 2 + g.t) * 0.12; };
      return g;
    },
    // Staubgespenst: bewegt sich nur, wenn niemand hinschaut. Ein Ei oder Stampfen löst es auf.
    staubgespenst(d) {
      const g = basis(d, 0.45, 1.4), p = teil('geist', g.node), h = [teil('geisthand', p, 0.3, 0.75, 0.34), teil('geisthand', p, -0.3, 0.75, 0.34)]; let scheu = 0, soll = 0;
      g.step = (dt) => { const f = naechste(g, d.sicht || 10); soll = 0; if (f) { const w = Math.atan2(g.x - f.body.x, g.z - f.body.z); for (const q of k.figuren) if (q.dabei && !q.wartet && Math.abs(kurz(Math.atan2(g.x - q.body.x, g.z - q.body.z) - q.blick)) < 1.1 && Math.hypot(g.x - q.body.x, g.z - q.body.z) < 13) soll = 1; g.w += kurz(w + PI - g.w) * Math.min(1, dt * 6); if (!soll) { const v = d.tempo || 2.3; g.x -= Math.sin(w) * v * dt; g.z -= Math.cos(w) * v * dt; g.y += (f.body.y - g.y) * Math.min(1, dt * 2); } } else { g.x += (g.x0 - g.x) * dt * 0.5; g.z += (g.z0 - g.z) * dt * 0.5; g.y += (g.y0 - g.y) * dt; } scheu += (soll - scheu) * Math.min(1, dt * 9); };
      g.gefahr = () => scheu < 0.6; g.fliegt = true;
      g.bild = (zeit) => { p.position.y = Math.sin(zeit * 1.8 + g.t) * 0.12 + 0.1; h.forEach((o, i) => { const s = i ? -1 : 1; o.position.set(s * (0.44 - scheu * 0.3), 0.72 + scheu * 0.3, 0.2 + scheu * 0.3); }); const q = 1 - scheu * 0.12; p.scale.set(q, q, q); };
      return g;
    },
    // Stachelkastanie: rollt hin und her. Nicht draufspringen, ein Wurfei hilft.
    stachelkastanie(d) {
      const g = basis(d, 0.5, 0.95), p = teil('kastanie', g.node, 0, 0.45, 0); g.stachlig = true; g.wirbelHilft = false; let roll = 0;
      g.step = (dt) => { const x = g.x, z = g.z; weg(g, dt, d.tempo || 2.2); roll += Math.hypot(g.x - x, g.z - z) / 0.45; };
      g.bild = () => { p.rotation.x = roll % (PI * 2); };
      return g;
    },
    // Frostling: wirft Schneebälle, wer getroffen wird, ist kurz langsam. Wärme (Ei) taut ihn auf.
    frostling(d) {
      const g = basis(d, 0.4, 1.05), p = teil('frostling', g.node), b = [teil('frostfuss', p, 0.13, 0.12, 0), teil('frostfuss', p, -0.13, 0.12, 0)]; let t = Math.random(), wurf = 0;
      g.step = (dt) => { t += dt; wurf = Math.max(0, wurf - dt * 3); const f = naechste(g, d.sicht || 10); if (f) { const dx = f.body.x - g.x, dz = f.body.z - g.z, l = Math.hypot(dx, dz); g.w += kurz(Math.atan2(dx, dz) - g.w) * Math.min(1, dt * 5); if (l > 6.5 && Math.hypot(g.x - g.x0, g.z - g.z0) < 7) geh(g, dt, 1.8, [f.body.x, f.body.z]); else if (l < 3) geh(g, dt, 1.9, [g.x - dx, g.z - dz]); if (t > (d.takt || 2.2)) { t = 0; wurf = 1; const T = 0.75; schiesse('schneeball', g.x + Math.sin(g.w) * 0.4, g.y + 0.9, g.z + Math.cos(g.w) * 0.4, dx / T, (f.body.y + 0.4 - g.y - 0.9) / T + 9 * T / 1, dz / T, 18, { friert: true }); k.klang('wurf', g.x, g.z); } } else weg(g, dt, 1.2); };
      g.bild = (zeit) => { const w = zeit * 10 + g.t; b[0].rotation.x = Math.sin(w) * 0.5; b[1].rotation.x = -Math.sin(w) * 0.5; p.position.y = Math.abs(Math.sin(w)) * 0.05; p.rotation.x = wurf * 0.4; };
      return g;
    },
    // Schneemann: steht still, wirft große Schneebälle in hohem Bogen. Zweimal stampfen oder ein Ei.
    schneemann(d) {
      k.stapel.form('g-schneemann', () => male((m) => { m.kugel(0.62, '#ffffff', [0, 0.52, 0], undefined, '#c9d9ee'); m.kugel(0.44, '#ffffff', [0, 1.32, 0], undefined, '#dce8f6'); augen(m, 1.42, 0.4, 0.14, 0.055, '#5a6b8a'); m.kegel(0.065, 0.36, '#f28a2c', [0, 1.3, 0.56], [PI / 2, 0, 0]); m.rund(0.3, 0.32, 0.3, '#e07b3a', [0, 1.82, 0]); m.rund(0.44, 0.44, 0.06, '#e07b3a', [0, 1.68, 0]); m.ring(0.38, 0.09, '#d8435a', [0, 0.98, 0], [PI / 2, 0, 0]); for (const s of [-1, 1]) m.balken([s * 0.4, 1.05, 0], [s * 0.85, 1.35, 0.2], 0.06, '#7a5236', 0.06, true); }));
      const g = basis(d, 0.6, 1.95), p = stapel.neu('g-schneemann', g.node); let t = 1, duck = 0; g.leben = d.leben || 1; g.wirbelHilft = false;
      g.step = (dt) => { t += dt; duck = Math.max(0, duck - dt * 2.5); const f = naechste(g, d.sicht || 14); if (!f) return; const dx = f.body.x - g.x, dz = f.body.z - g.z; g.w += kurz(Math.atan2(dx, dz) - g.w) * Math.min(1, dt * 3); if (t > (d.takt || 2.8)) { t = 0; duck = 1; const T = 1.05; schiesse('schneeball', g.x, g.y + 1.8, g.z, dx / T, (f.body.y - g.y - 1.8) / T + 9 * T, dz / T, 18, { friert: true, r: 0.4 }); k.klang('wurf', g.x, g.z); } };
      g.bild = (zeit) => { p.scale.set(1 + duck * 0.12, 1 - duck * 0.14 + Math.sin(zeit * 2 + g.t) * 0.02, 1 + duck * 0.12); };
      return g;
    },
    // Unter Wasser: treibt, bläht sich auf und knallt, wenn man zu nah kommt. Ei bringt ihn aus der Ferne zum Platzen.
    kugelfisch(d) {
      const g = basis(d, 0.6, 1.1), p = teil('kugelfisch', g.node, 0, 0.55, 0); g.y = g.y0 + (d.hoch || 1.2); const by = g.y; let zuend = -1; g.stachlig = true; g.fliegt = true; g.wirbelHilft = false;
      const knall = () => { g.an = false; g.tot = 0.001; if (g.d.setzt) k.gegnerWeg(g.d.setzt); k.klang('knall', g.x, g.z); k.partikel.puff('blase', g.x, g.y + 0.5, g.z, { zahl: 16, faktor: 2 }); k.partikel.puff('stern', g.x, g.y + 0.5, g.z); k.wackle(0.2, g.x, g.z); for (const f of k.figuren) if (f.dabei && Math.hypot(f.body.x - g.x, f.body.y - g.y, f.body.z - g.z) < 2.3) k.schaden(f, 10, g.x, g.z); for (const o of liste) if (o !== g && o.an && Math.hypot(o.x - g.x, o.y - g.y, o.z - g.z) < 2.6) besiege(o, null); k.dingTreffer('knall', g.x, g.y + 0.5, g.z, null); };
      g.eiTreffer = () => { zuend = 0.12; return true; }; g.gefahr = () => zuend < 0;
      g.step = (dt) => { if (zuend >= 0) { if ((zuend -= dt) < 0) knall(); return; } if (d.bis) { weg2(g, dt, d.tempo || 1.2, by); } else { g.y = by + Math.sin(k.zeit * 1.1 + g.t) * 0.4; g.w += dt * 0.3; } const f = naechste(g, 1.9); if (f && Math.abs(f.body.y - g.y) < 1.7) { zuend = 0.75; k.klang('laden', g.x, g.z); } };
      g.bild = (zeit) => { const s = zuend >= 0 ? 1.25 + Math.sin(zeit * 34) * 0.1 : 0.9 + Math.sin(zeit * 1.6 + g.t) * 0.05; p.scale.setScalar(s); };
      g.ende = () => true;
      return g;
    },
    krabbe(d) {
      const g = basis(d, 0.55, 0.9), p = teil('krabbe', g.node), s = [teil('schere', p, 0.5, 0.42, 0.2), teil('schere', p, -0.5, 0.42, 0.2)]; s[1].scale.x = -1; let q = 0, hin = 1; g.sicht = d.sicht || 6;
      g.step = (dt) => { const f = naechste(g, g.sicht); q += dt; if (f) { const w = Math.atan2(f.body.x - g.x, f.body.z - g.z); g.w += kurz(w - g.w) * Math.min(1, dt * 5); const vs = Math.sin(q * 2.2) * 3.2, vv = 1.1, nx = g.x + (Math.cos(g.w) * vs + Math.sin(g.w) * vv) * dt, nz = g.z + (-Math.sin(g.w) * vs + Math.cos(g.w) * vv) * dt, b = boden(nx, nz, g.y + 0.7); if (b > g.y - 0.7 && Math.hypot(nx - g.x0, nz - g.z0) < (d.leine || 7)) { g.x = nx; g.z = nz; g.y = b; } } else { const nx = g.x + Math.cos(g.w) * hin * 1.4 * dt, nz = g.z - Math.sin(g.w) * hin * 1.4 * dt, b = boden(nx, nz, g.y + 0.7); if (b < g.y - 0.7 || Math.hypot(nx - g.x0, nz - g.z0) > (d.r || 3)) hin = -hin; else { g.x = nx; g.z = nz; g.y = b; } } };
      g.bild = (zeit) => { p.position.y = Math.abs(Math.sin(zeit * 11 + g.t)) * 0.06; p.rotation.z = Math.sin(zeit * 11 + g.t) * 0.07; s.forEach((o, i) => { o.rotation.x = -0.5 + Math.sin(zeit * 5 + i * PI) * 0.35; }); };
      return g;
    },
    blechhecht(d) {
      const g = basis(d, 0.6, 0.6), p = teil('hecht', g.node), s = teil('schluessel', p, 0, 0.5, -0.2), w = welt.wasserAn(d.x, d.z); g.y = (w ? w.y : 0) - 0.35; const by = g.y; g.fliegt = true; g.nurWasser = true; p.scale.setScalar(1.2);
      g.step = (dt) => { weg2(g, dt, d.tempo || 1.8, by); g.y = by; }; g.gefahr = (f) => f.schwimmt && !f.taucht;
      g.bild = (zeit) => { p.rotation.y = Math.sin(zeit * 5 + g.t) * 0.12; p.position.y = Math.sin(zeit * 2 + g.t) * 0.06; s.rotation.set(-PI / 2, 0, zeit * 4); };
      return g;
    },
  };
  // Fliegend oder schwimmend zwischen zwei Punkten, ohne Boden
  function weg2(g, dt, v, y) { const z = g.hin === false ? [g.x0, g.z0] : g.d.bis || [g.x0, g.z0], dx = z[0] - g.x, dz = z[1] - g.z, l = Math.hypot(dx, dz); if (l < 0.3) { g.hin = g.hin === false; return; } g.w += Math.max(-3 * dt, Math.min(3 * dt, kurz(Math.atan2(dx, dz) - g.w))); g.x += dx / l * v * dt; g.z += dz / l * v * dt; void y; }

  function neu(d) { if (!ARTEN[d.art]) { console.warn('Unbekannter Gegner:', d.art); return null; } const g = ARTEN[d.art](d); g.auto = !d.einmal; return g; }

  const G = {
    liste, schuesse, neu, schiesse, besiege,
    // Trifft etwas (Ei, Wirbel, Knall) an dieser Stelle einen Gegner?
    treffer(art, x, y, z, r, wer) {
      for (const g of liste) {
        if (!g.an || g.versteckt) continue; if (g.trefferExtra && g.trefferExtra(art, x, y, z)) return g;
        const c = g.mitte ? g.mitte() : g, cy = g.mitte ? c.y + 0.3 : g.y + g.h * 0.5; if (Math.hypot(c.x - x, c.z - z) > g.r + r || Math.abs(cy - y) > g.h * 0.5 + r) continue;
        if (g.harmlos && !g.eiTreffer) continue;
        if (art === 'ei' ? !g.eiHilft : !g.wirbelHilft) { k.klang('schalter', x, z); return g; }
        if (g.eiTreffer && g.eiTreffer(wer)) return g;
        if (g.leben > 1) { g.leben--; k.klang('eitreffer', x, z); k.partikel.puff('schnee', x, y, z); return g; }
        besiege(g, wer, 'rauch', art); return g;
      }
      return null;
    },
    ziele(fn) { for (const g of liste) if (g.an && !g.versteckt && g.eiHilft && !g.harmlos) { const c = g.mitte ? g.mitte() : g; fn(c.x, g.mitte ? c.y + 0.3 : g.y + g.h * 0.55, c.z); } },
    nutzbar(f) { for (const g of liste) if (g.an && g.nutzbar) { const t = g.nutzbar(f); if (t) return [g, t]; } return null; },
    step(dt) {
      for (let i = liste.length - 1; i >= 0; i--) {
        const g = liste[i];
        if (g.an) {
          let nah = false; for (const f of k.figuren) if (f.dabei && Math.hypot(f.body.x - g.x, f.body.z - g.z) < 34) nah = true; if (!nah && !g.harmlos) continue;
          g.step(dt); if (!g.an) continue; g.setze();
          if (g.harmlos) continue;
          for (const f of k.figuren) {
            if (!f.dabei || f.wartet || f.getragenVon || f.modus === 'szene' || f.unsichtbar) continue; const b = f.body, c = g.mitte ? g.mitte() : g, d = Math.hypot(b.x - c.x, b.z - c.z), gy = g.mitte ? c.y - 0.35 : g.y, gh = g.mitte ? 1.0 : g.h;
            if (d > g.r + b.r + 0.05 || b.y > gy + gh + 0.1 || b.y + b.h < gy) continue;
            const vonOben = (b.vy < -0.5 || f.stampfLandung || f.stampf < 0) && b.y > gy + gh * 0.45;
            if (vonOben && g.stampfbar && !g.stachlig) {
              const hart = f.stampf < 0; f.stampf = 0; b.vy = hart ? 7 : f.eingabeHaelt ? 12.5 : 9; b.grounded = false; f.doppelFrei = true; f.flatterRest = f.flatterMax; f.stauchung = 0.35; f.weit = false; f.imSprung = false;
              if (g.stampf && g.stampf(f)) continue; if (g.leben > 1 && !hart) { g.leben--; k.klang('stampfen', g.x, g.z); k.partikel.puff('schnee', g.x, g.y + g.h, g.z); continue; } besiege(g, f); break;
            }
            if (g.beruehrt && g.beruehrt(f)) continue; if (g.gefahr && !g.gefahr(f)) continue;
            k.schaden(f, g.schaden, c.x, c.z);
          }
        } else if (g.tot > 0) { g.tot += dt; if (g.ende ? g.ende(g.tot) : (g.node.scale.setScalar(Math.max(0.01, 1 - g.tot * 4)), g.tot > 0.3)) { g.tot = -1; if (!g.bleibt) g.node.visible = false; } }
        else { // kommt wieder, wenn lange niemand in der Nähe war
          let nah = Infinity; for (const f of k.figuren) if (f.dabei) nah = Math.min(nah, Math.hypot(f.body.x - g.x0, f.body.z - g.z0)); if (nah > 22) g.fern += dt; else if (nah < 14) g.fern = 0;
          if (g.auto && g.fern > 6) { g.an = true; g.x = g.x0; g.z = g.z0; g.y = g.fliegt ? g.y : g.y0; g.node.visible = true; g.node.scale.setScalar(g.gr || 1); if (g.neu) g.neu(); stapel.setze(g.node, g.x, g.y, g.z, g.w, true); }
        }
      }
      for (let i = schuesse.length - 1; i >= 0; i--) {
        const s = schuesse[i]; s.t += dt; s.vy -= s.schwer * dt; s.x += s.vx * dt; s.y += s.vy * dt; s.z += s.vz * dt; stapel.setze(s.n, s.x, s.y, s.z, s.t * 5); let weg = s.t > s.leben || s.y < boden(s.x, s.z, s.y + 1.2) + 0.1 || (s.t > 0.15 && k.wandBei(s.x, s.y, s.z, 0.1));
        for (const f of k.figuren) if (f.dabei && !f.wartet && Math.hypot(f.body.x - s.x, f.body.z - s.z) < s.r + 0.38 && s.y > f.body.y - 0.2 && s.y < f.body.y + f.body.h + 0.2) { if (k.schaden(f, s.schaden, s.x - s.vx, s.z - s.vz) && s.friert) f.langsam = 1.6; weg = true; }
        if (weg) { k.partikel.puff(s.puff, s.x, s.y, s.z); k.klang('eitreffer', s.x, s.z); stapel.entferne(s.n); schuesse.splice(i, 1); }
      }
    },
    bild(zeit, dt) { for (const g of liste) if (g.an && g.node.visible && g.bild) g.bild(zeit, dt); },
  };
  for (const d of k.welt.level.gegner || []) neu(d);
  return G;
}
