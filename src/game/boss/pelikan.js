// Welt 5: Kapitän Pelikan. Er steht am Steuer seines Schiffs, die Arena ist das Deck. Der freundlichste Kampf im Spiel.
// Möhrenraketen fliegen aus fünf Kanonen in geraden Bahnen übers Deck (roter Streifen warnt), ab Phase 2 rollen Fässer quer,
// und mit dem Schnabel schaufelt er Wasser aufs Deck: Pfützen sind rutschig. Danach muss er nachladen. Dann ist ein Tau
// locker: dreimal ziehen, das Segel rollt sich ein, das Schiff kippt und er purzelt aufs Deck.
// Tau 1 an der Reling (alle), Tau 2 oben am Mast (nur der Hase), Tau 3 an einer Boje im Wasser (nur die Ente).
// Das Schiff bleibt gerade, Meer und Inseln kippen darum herum: So passt die Kollision immer.
// Runde 1: nur Raketen. Runde 3: Beim Tauziehen rollt einmal ein Fass durch die Lücke in der Reling ins Wasser ("fassBeimTau").
// Zahlen: content/boss5.json ("phasen", "taue").
import * as THREE from 'three';
import { male, ton } from '../maler.js';
import { kunst } from '../bau.js';
import { addBox, addCylinder, beweglich, versetze } from '../../engine/collision.js';
import { bossBasis, SIGNAL } from './basis.js';
import { niete, reif, linie, auge, tupfer, spielende, herzenBei } from './bauhilfe.js';

const PI = Math.PI, ROT = '#b5352f', GOLD = '#f2bf3e', WEISS = '#fbf6ea', ORANGE = '#f7a22e', HOLZ = '#a86e3c', DUNKEL = '#6e4526', PLANKE = '#cf9a5c', SCHWARZ = '#2b2a35', SEIL = '#e0c48e', EISEN = '#4a4f5c';
const GR = 1.12; // Größe des Kapitäns
const BAHNEN = [-6, -3, 0, 3, 6], HECK = -7, HH = 2.9, BREIT = 7.6, BUG = 19, MEER = -3;
const halb = (z) => (z < 9 ? BREIT : BREIT * Math.sqrt(Math.max(0.01, 1 - ((z - 9) / (BUG - 9)) ** 2))); // halbe Breite des Decks

// Bordwand aus Planken: Streifen entlang der Umrisslinie zwischen zwei Höhen, unten schmaler
function wand(m, linieXZ, y0, f0, y1, f1, farbe) {
  const p = []; for (let i = 0; i < linieXZ.length - 1; i++) { const [ax, az] = linieXZ[i], [bx, bz] = linieXZ[i + 1], a = [ax * f0, y0, az * (az > 0 ? f0 : 1)], b = [bx * f0, y0, bz * (bz > 0 ? f0 : 1)], c = [ax * f1, y1, az * (az > 0 ? f1 : 1)], e = [bx * f1, y1, bz * (bz > 0 ? f1 : 1)]; p.push(...a, ...c, ...b, ...b, ...c, ...e); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.computeVertexNormals(); m.teil(g, farbe);
}
// Gebauschtes Tuch, oben bei y = 0, hängt h Meter herunter. bild(m, vor): malt das Zeichen, vor(x, y): Tiefe des Tuchs dort
function tuch(m, b, h, bild) {
  const vor = (x, y) => 0.95 * Math.cos(x / b * PI * 0.92) * Math.sin(Math.min(1, -y / h * 0.92 + 0.08) * PI);
  if (kunst) { // "hoch": Bahnen aus Segeltuch mit Nähten, geschwungener Saum, Flicken
    const F = bild === schaedel ? ['#a83a3a', '#7c2c30'] : ['#343a55', '#3a3947'], n = Math.round(b / 0.95), saum = (x) => 0.42 * Math.cos(x / b * PI); m.art = 'stoff';
    for (const s of [1, -1]) for (let i = 0; i < n; i++) { const l = b / n, g = new THREE.PlaneGeometry(l, h, 5, 18), x0 = -b / 2 + (i + 0.5) * l; g.translate(x0, -h / 2, 0); const p = g.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j), y = p.getY(j), t = -y / h; p.setXYZ(j, x, y + saum(x) * t * t, vor(x, y) + 0.07 * Math.cos((x - x0) / l * PI) * Math.sin(Math.min(1, t * 1.1) * PI)); } if (s < 0) { const q = g.index.array; for (let j = 0; j < q.length; j += 3) { const t = q[j]; q[j] = q[j + 1]; q[j + 1] = t; } } g.computeVertexNormals(); m.teil(g, ton(F[s > 0 ? 0 : 1], i % 2 ? 1.0 : 1.16)); }
    for (let i = 0; i < 12; i++) { const p = (q) => { const x = -b / 2 + b * q / 12; return [x, -h + saum(x), vor(x, -h) + 0.02]; }; m.balken(p(i), p(i + 1), 0.09, SEIL, 0.09, true); } m.art = undefined;
  } else for (const s of [1, -1]) { const g = new THREE.PlaneGeometry(b, h, 8, 6); g.translate(0, -h / 2, 0); const p = g.attributes.position; for (let i = 0; i < p.count; i++) p.setZ(i, vor(p.getX(i), p.getY(i))); if (s < 0) { const q = g.index.array; for (let i = 0; i < q.length; i += 3) { const t = q[i]; q[i] = q[i + 1]; q[i + 1] = t; } } g.computeVertexNormals(); m.teil(g, kunst && bild === schaedel ? (s > 0 ? '#a83a3a' : '#7c2c30') : s > 0 ? SCHWARZ : '#3a3947'); } // in "hoch" hinter dem Boss ein rotes Tuch: Hut und Kopf heben sich ab
  for (let i = 0; i < 5; i++) reif(m, 0.16, 0.04, SEIL, [(i - 2) * b * 0.22, 0.05, 0], [0, PI / 2, 0], undefined, 8);
  bild(m, vor);
}
const schaedel = (m, vor) => {
  const y = kunst ? -1.75 : -3.1, z = kunst ? Math.max(vor(0, y), vor(0, y - 1.2), vor(0, y - 2.4)) + 0.13 : vor(0, y) + 0.04, w = '#f4ecd6', kv = kunst ? 0.2 : 0;
  m.kugel(1.15, w, [0, y, z], [1, 0.92, 0.12]); m.teil(new THREE.CylinderGeometry(0.62, 0.55, 0.7, 12), w, { pos: [0, y - 1.15, z - 0.02], scale: [1, 1, 0.2] });
  for (const s of [-1, 1]) { m.kugel(0.31, SCHWARZ, [s * 0.44, y - 0.12, z + 0.11], [1, 1.1, 0.2]); m.balken([s * 1.9, y - 2.4, vor(s * 1.9, y - 2.4) + 0.08 + kv], [-s * 1.9, y - 1.3, vor(s * 1.9, y - 1.3) + 0.1 + kv], 0.26, w, 0.1); for (const e of [-1, 1]) m.kugel(0.24, w, [e * s * 1.95, y - (e > 0 ? 2.42 : 1.28), vor(1.9, y - 1.9) + 0.1 + kv], [1, 1, 0.35]); }
  m.kegel(0.13, 0.22, SCHWARZ, [0, y - 0.55, z + 0.12]); linie(m, [-3, -1, 1, 3].map((i) => [i * 0.12, y - 1.12 - (9 - i * i) * 0.012, z + 0.12]), 0.07, SCHWARZ);
};
const moehren = (m, vor) => { for (const s of [-1, 1]) { const y = -2.2, z = vor(0, y) + 0.1; m.teil(new THREE.ConeGeometry(0.36, 2.1, 10), '#ef7f2c', { pos: [s * 0.25, y - 0.2, z], rot: [0, 0, PI + s * 0.75], scale: [1, 1, 0.3] }); for (let i = 0; i < 3; i++) m.kugel(0.24, '#6cbf4b', [-s * 0.62 + s * (0.02 + (i - 1) * 0.2), y + 0.85 + (i === 1 ? 0.2 : 0), z], [0.7, 1.3, 0.3]); } };

export function pelikan(d, k) {
  const B = bossBasis(d, k, { name: 'Kapitän Pelikan', hoehe: 5.3, start: 'intro' }), st = k.stapel, P = B.werte(d.phasen, { fenster: ['laden'], warnung: ['warnung', 'pause', 'kelle'], tempo: ['tempo', 'rollt'] }); B.chancen = ['laden'];

  // ---------- Formen: der Kapitän ----------
  st.form('pe-leib', () => male((m) => {
    m.kugel(1.12, WEISS, [0, 1.5, 0], [1, 1.15, 0.94], 0.84);
    // Mantel mit offener Front, goldene Kanten, Schöße
    const auf = 0.5; m.teil(new THREE.SphereGeometry(1.22, 14, 8, PI / 2 + auf, PI * 2 - auf * 2, 0.42, 1.75), ROT, { pos: [0, 1.52, -0.03], scale: [1, 1.15, 0.98], unten: 0.7 });
    for (const s of [-1, 1]) { linie(m, [0, 1, 2, 3, 4, 5].map((i) => { const th = 0.5 + i * 0.33, r = 1.24; return [s * Math.sin(auf) * Math.sin(th) * r, 1.52 + Math.cos(th) * r * 1.15, Math.cos(auf) * Math.sin(th) * r * 0.98 - 0.03]; }), 0.12, GOLD); for (let i = 0; i < 3; i++) niete(m, 0.08, '#ffe08a', [s * 0.42, 2.0 - i * 0.38, 1.02 + (i === 1 ? 0.1 : 0.04)]); }
    m.rund(1.05, 1.32, 0.55, ton(ROT, 0.86), [0, 0.72, -0.12]); reif(m, 1.32, 0.07, GOLD, [0, 0.46, -0.12], [PI / 2, 0, 0], undefined, 16);
    reif(m, 1.17, 0.1, '#5b3a22', [0, 1.02, -0.02], [PI / 2, 0, 0], [1, 0.97, 1.3], 16); m.rundkasten(0.42, 0.36, 0.12, 0.05, GOLD, [0, 1.02, 1.12]); m.kasten(0.2, 0.15, 0.06, '#5b3a22', [0, 1.02, 1.17]);
    for (const s of [-1, 1]) { tupfer(m, 0.42, GOLD, [s * 0.98, 2.42, 0], [1.05, 0.42, 1]); for (let i = 0; i < 5; i++) { const w = (i - 2) * 0.5; m.kasten(0.09, 0.2, 0.09, ton(GOLD, 0.86), [s * (0.98 + Math.cos(w) * 0.4), 2.27, Math.sin(w) * 0.4]); } }
    // Rüschen und Hals
    for (let i = 0; i < 7; i++) { const w = i / 7 * PI * 2; tupfer(m, 0.3, '#ffffff', [Math.sin(w) * 0.42, 2.68, 0.08 + Math.cos(w) * 0.38], [1, 0.7, 1]); } m.balken([0, 2.5, 0], [0, 3.35, 0.12], 0.74, WEISS, 0.74, true);
    for (let i = 0; i < 3; i++) tupfer(m, 0.32, i === 1 ? '#ffffff' : '#e8e0d0', [(i - 1) * 0.36, 0.72, -1.38], [0.65, 0.4, 1.5]);
  }));
  st.form('pe-kopf', () => male((m) => {
    m.kugel(0.74, WEISS, [0, 0.42, 0], [1, 1.02, 0.98], 0.9); auge(m, 0.32, 0.56, 0.6, 0.15); for (const s of [-1, 1]) { m.kugel(0.15, '#ffb7a0', [s * 0.55, 0.24, 0.44], [1, 0.7, 0.4]); }
    // Augenklappe
    tupfer(m, 0.25, '#2a2430', [-0.33, 0.55, 0.57], [1, 1.05, 0.42], undefined); reif(m, 0.77, 0.035, '#2a2430', [0, 0.52, 0], [PI / 2, -0.2, 0], undefined, 20); m.balken([0.18, 0.86, 0.6], [0.48, 0.82, 0.52], 0.08, '#b98d58', 0.08, true);
    // Oberschnabel mit Haken
    m.teil(new THREE.CylinderGeometry(0.2, 0.42, 1.75, 12), ORANGE, { pos: [0, 0.22, 1.42], rot: [PI / 2 + 0.06, 0, 0], scale: [1, 1, 0.42] }); m.balken([0, 0.4, 0.62], [0, 0.24, 2.25], 0.12, '#ffc863', 0.14, true); m.kugel(0.2, '#e8662a', [0, 0.1, 2.32], [0.9, 1, 0.8]);
    for (let i = 0; i < 3; i++) tupfer(m, 0.2, '#f1e7d2', [(i - 1) * 0.2, 0.62 - Math.abs(i - 1) * 0.12, -0.78], [0.6, 0.55, 1.6]);
  }));
  // Unterschnabel mit Kehlsack, dreht um den Schnabelansatz
  st.form('pe-beutel', () => male((m) => { m.kugel(0.44, '#ffc46b', [0, -0.12, 0.8], [0.88, 0.72, 1.9], '#f59a3a'); m.teil(new THREE.CylinderGeometry(0.16, 0.4, 1.7, 12), ORANGE, { pos: [0, 0, 0.88], rot: [PI / 2, 0, 0], scale: [1, 1, 0.3] }); }));
  st.form('pe-hut', () => male((m) => {
    m.teil(new THREE.SphereGeometry(0.66, 14, 5, 0, PI * 2, 0, PI / 2), SCHWARZ, { pos: [0, 0.12, 0], scale: [1, 0.78, 1] }); m.teil(new THREE.CylinderGeometry(0.98, 0.72, 0.14, 14), ton(SCHWARZ, 0.9), { pos: [0, 0, 0] });
    if (kunst) { // "hoch": eine runde Krempe, an drei Seiten hochgeschlagen, mit Goldrand
      const N = 60, kante = (w, t) => { const auf = Math.pow(0.5 + 0.5 * Math.cos(3 * w), 0.8) * t * t, r = 0.5 + (0.6 - 0.24 * auf) * t; return [Math.sin(w) * r, 0.06 + auf * 0.6 - (1 - auf) * t * 0.05, Math.cos(w) * r]; }, pos = [], idx = []; for (let s = 0; s < 2; s++) for (let j = 0; j <= 8; j++) for (let i = 0; i <= N; i++) { const p = kante(i / N * PI * 2, j / 8), a = Math.hypot(p[0], p[2]); pos.push(p[0] + (s ? p[0] / a * 0.07 : 0), p[1] - (s ? 0.06 : 0), p[2] + (s ? p[2] / a * 0.07 : 0)); }
      for (let s = 0; s < 2; s++) for (let j = 0; j < 8; j++) for (let i = 0; i < N; i++) { const a = s * 9 * (N + 1) + j * (N + 1) + i, b = a + 1, c = a + N + 1, d = c + 1; if (s) idx.push(a, b, c, b, d, c); else idx.push(a, c, b, b, c, d); }
      const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); m.teil(g, '#34333f'); const rand = Array.from({ length: N + 1 }, (_, i) => { const p = kante(i / N * PI * 2, 1), a = Math.hypot(p[0], p[2]); return [p[0] + p[0] / a * 0.035, p[1] - 0.02, p[2] + p[2] / a * 0.035]; }); linie(m, rand, 0.085, GOLD); }
    else for (let i = 0; i < 3; i++) { const w = i / 3 * PI * 2; m.ab(Math.sin(w) * 0.66, 0.02, Math.cos(w) * 0.66, w); m.teil(new THREE.CylinderGeometry(0.86, 0.72, 0.16, 8, 1, false, 0, PI), '#34333f', { pos: [0, 0.08, 0.05], rot: [-PI / 2 - 0.25, 0, 0], scale: [1, 1, 0.68], unten: 0.8 }); linie(m, [0, 1, 2, 3, 4].map((j) => { const q = PI - j / 4 * PI; return [Math.cos(q) * 0.84, 0.1 + Math.sin(q) * 0.56, 0.1 - Math.sin(q) * 0.1]; }), 0.08, GOLD); m.ab(); }
    const vorn = kunst ? 0.2 : 0; m.kugel(0.2, '#f4ecd6', [0, 0.32, 0.84 + vorn], [1, 0.95, 0.35]); m.kasten(0.2, 0.12, 0.08, '#f4ecd6', [0, 0.13, 0.84 + vorn]); for (const s of [-1, 1]) m.kugel(0.055, SCHWARZ, [s * 0.08, 0.31, 0.92 + vorn]);
    for (let i = 0; i < 4; i++) tupfer(m, 0.2 - i * 0.02, i % 2 ? '#e2574c' : '#f07a6a', [0.62 + i * 0.12, 0.5 + i * 0.24, -0.25 - i * 0.12], [0.6, 1.2, 0.5]);
  }));
  // Flügel als Arm: hängt vom Gelenk nach unten
  st.form('pe-fluegel', () => male((m) => { m.kapsel(0.32, 0.55, ROT, [0, -0.4, 0], undefined, [1, 1, 1]); reif(m, 0.32, 0.1, GOLD, [0, -0.86, 0], [PI / 2, 0, 0], undefined, 14); tupfer(m, 0.3, WEISS, [0, -1.1, 0], [0.9, 1.2, 0.8]); for (let i = 0; i < 3; i++) tupfer(m, 0.17, i === 1 ? '#ffffff' : '#dcd6ca', [(i - 1) * 0.17, -1.45 - (i === 1 ? 0.1 : 0), 0.02], [0.75, 1.7, 0.7]); }));
  st.form('pe-bein', () => male((m) => { m.rund(0.13, 0.13, 0.55, ORANGE, [0, -0.3, 0]); for (let i = 0; i < 3; i++) m.kugel(0.2, i === 1 ? ORANGE : '#ee9026', [(i - 1) * 0.2, -0.64, 0.24], [0.75, 0.4, 1.7]); }));
  st.form('pe-holzbein', () => male((m) => { m.rund(0.2, 0.17, 0.3, DUNKEL, [0, -0.15, 0]); m.rund(0.11, 0.08, 0.5, HOLZ, [0, -0.48, 0]); reif(m, 0.19, 0.04, GOLD, [0, -0.28, 0], [PI / 2, 0, 0], undefined, 10); }));
  st.form('pe-rad', () => male((m) => { reif(m, 0.82, 0.09, DUNKEL, [0, 0, 0], undefined, undefined, 20); reif(m, 0.55, 0.05, GOLD, [0, 0, 0], undefined, undefined, 16); for (let i = 0; i < 4; i++) { const w = i / 4 * PI; m.balken([Math.sin(w) * 1.12, Math.cos(w) * 1.12, 0], [-Math.sin(w) * 1.12, -Math.cos(w) * 1.12, 0], 0.11, HOLZ, 0.11, true); } m.rund(0.2, 0.2, 0.2, GOLD, [0, 0, 0], [PI / 2, 0, 0]); }));
  // ---------- Formen: Waffen, Taue, Zeichen ----------
  st.form('pe-rakete', () => male((m) => {
    m.teil(new THREE.ConeGeometry(0.42, 1.5, 12), '#f0802c', { pos: [0, 0, 0.35], rot: [PI / 2, 0, 0], unten: '#e0601c' }); m.kugel(0.42, '#f0802c', [0, 0, -0.38], [1, 1, 0.62]); for (const z of [-0.1, 0.3, 0.6]) reif(m, 0.36 - z * 0.27, 0.025, '#c9591c', [0, 0, z], undefined, undefined, 12);
    m.rund(0.26, 0.3, 0.22, EISEN, [0, 0, -0.66], [PI / 2, 0, 0]); for (let i = 0; i < 3; i++) { const w = i / 3 * PI * 2; m.kasten(0.06, 0.42, 0.42, '#a9b3c0', [Math.sin(w) * 0.5, Math.cos(w) * 0.5, -0.42], [0, 0, -w]); m.kugel(0.15, '#6cbf4b', [Math.sin(w + 1) * 0.16, 0.42 + Math.cos(w) * 0.06, -0.62], [0.7, 1.7, 0.7]); } auge(m, 0.17, 0.2, 0.42, 0.08); auge(m, -0.17, 0.2, 0.42, 0.08);
  }));
  st.form('pe-feuer', () => male((m) => { m.kegel(0.26, 1.0, '#ffb52e', [0, 0, -0.5], [-PI / 2, 0, 0]); m.kegel(0.15, 0.65, '#fff3b0', [0, 0.02, -0.36], [-PI / 2, 0, 0]); }), new THREE.MeshBasicMaterial({ vertexColors: true }));
  st.form('pe-kanone', () => male((m) => { m.rund(0.42, 0.52, 1.3, EISEN, [0, 0, 0.35], [PI / 2, 0, 0]); reif(m, 0.45, 0.1, '#6d7482', [0, 0, 0.98], undefined, undefined, 16); reif(m, 0.5, 0.06, GOLD, [0, 0, 0.25], undefined, undefined, 16); m.rund(0.32, 0.32, 0.06, '#15151c', [0, 0, 1.02], [PI / 2, 0, 0]); }));
  st.form('pe-glut', () => male((m) => { m.rund(0.3, 0.3, 0.05, '#ffcf3a', [0, 0, 0], [PI / 2, 0, 0]); m.rund(0.16, 0.16, 0.07, '#fff8d8', [0, 0, 0], [PI / 2, 0, 0]); }), new THREE.MeshBasicMaterial({ vertexColors: true }));
  const warn = () => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.5, depthWrite: false });
  st.form('pe-bahn', () => male((m) => { m.kasten(1.9, 0.02, 1, '#e5383b', [0, 0, 0.5]); for (let i = 0; i < 6; i++) for (const s of [-1, 1]) m.kasten(0.9, 0.025, 0.035, '#ffd9b0', [s * 0.3, 0.005, 0.08 + i * 0.165], [0, s * 0.35, 0]); }), warn());
  st.form('pe-pfuetze', () => male((m) => { const g = new THREE.CircleGeometry(1, kunst ? 48 : 22), p = g.attributes.position; for (let i = 1; i < p.count; i++) { const w = Math.atan2(p.getY(i), p.getX(i)), r = 0.93 + Math.sin(w * 3) * 0.05 + Math.sin(w * 5 + 1) * 0.04; p.setXY(i, Math.cos(w) * r, Math.sin(w) * r); } m.teil(g, '#59c8e6', { rot: [-PI / 2, 0, 0] }); for (const [x, z, r] of kunst ? [] : [[-0.35, -0.3, 0.22], [0.3, 0.25, 0.14], [0.15, -0.45, 0.1]]) m.teil(new THREE.CircleGeometry(r, 10), '#e6fbff', { pos: [x, 0.01, z], rot: [-PI / 2, 0, 0], scale: [1.5, 0.6, 1] }); }), kunst ? kunst.pfuetze() : new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.82 }));
  st.form('pe-wasser', () => male((m) => { m.kugel(0.55, '#57c3ea', [0, 0, 0], undefined, '#2f9fd0'); m.kugel(0.26, '#57c3ea', [0.1, 0.5, -0.1]); m.kugel(0.2, '#c8f3ff', [0.18, 0.2, 0.4]); m.kugel(0.16, '#57c3ea', [-0.45, 0.35, 0.1]); }));
  st.form('pe-fass', () => male((m) => { // liegt quer, rollt um die z-Achse
    m.teil(new THREE.CylinderGeometry(0.62, 0.5, 0.65, 14), HOLZ, { pos: [0, 0, -0.32], rot: [PI / 2, 0, 0] }); m.teil(new THREE.CylinderGeometry(0.5, 0.62, 0.65, 14), HOLZ, { pos: [0, 0, 0.32], rot: [PI / 2, 0, 0] }); for (const z of [-0.36, 0.36]) reif(m, 0.6, 0.05, EISEN, [0, 0, z], undefined, undefined, 14); for (const s of [-1, 1]) { m.rund(0.45, 0.45, 0.03, ton(PLANKE, 1.05), [0, 0, s * 0.65], [PI / 2, 0, 0]); m.kasten(0.1, 0.8, 0.02, DUNKEL, [0, 0, s * 0.67]); }
  }));
  st.form('pe-tau', () => male((m) => { m.rund(0.09, 0.07, 0.75, DUNKEL, [0, 0.42, 0]); m.kugel(0.13, GOLD, [0, 0.82, 0]); for (let i = 0; i < 4; i++) reif(m, 0.22 + (i % 2) * 0.05, 0.07, i % 2 ? SEIL : ton(SEIL, 0.86), [0, 0.2 + i * 0.12, 0], [PI / 2 + (i % 2 ? 0.16 : -0.16), 0, 0], undefined, 12); reif(m, 0.4, 0.07, SEIL, [0.1, 0.06, 0.25], [PI / 2, 0, 0], undefined, 14); }));
  st.form('pe-boje', () => male((m) => { m.kugel(0.62, '#e5473f', [0, 0.1, 0], [1, 0.85, 1]); m.teil(new THREE.CylinderGeometry(0.635, 0.635, 0.24, 16), '#ffffff', { pos: [0, 0.12, 0] }); m.rund(0.09, 0.12, 0.7, DUNKEL, [0, 0.8, 0]); for (let i = 0; i < 3; i++) reif(m, 0.17, 0.06, SEIL, [0, 0.66 + i * 0.12, 0], [PI / 2, 0, 0], undefined, 10); }));
  st.form('pe-leine', () => male((m) => m.rund(0.045, 0.045, 1, SEIL, [0, -0.5, 0])));
  st.form('pe-pfeil', () => male((m) => { m.kegel(0.42, 0.6, SIGNAL, [0, 0.3, 0], [PI, 0, 0]); m.rund(0.17, 0.17, 0.6, SIGNAL, [0, 0.85, 0]); }), new THREE.MeshBasicMaterial({ vertexColors: true }));
  st.form('pe-segel0', () => male((m) => tuch(m, 9, 6.6, schaedel))); st.form('pe-segel1', () => male((m) => tuch(m, 4.8, 4.4, moehren)));

  // ---------- Das Schiff ----------
  const NETZ = d.netz || [0.4, 3.4], MAST = [[0, -14.6, 15.6, 12.7, 5.2], [-4.5, -4, 12.6, 10.9, 4], [4.5, -4, 12.6, 10.9, 4.6]]; // x, z, Höhe, Rahe, halbe Rahe
  st.form('pe-schiff', () => male((m) => {
    const U = [[-BREIT, HECK - 10]]; for (let i = 0; i <= 18; i++) { const z = i < 3 ? HECK + i * 5.3 : 9 + (BUG - 9) * Math.sin((i - 3) / 15 * PI / 2); U.push([-halb(Math.min(z, BUG - 0.02)), z]); } const R = U.slice(0, -1).reverse().map(([x, z]) => [-x, z]), L = U.concat(R);
    [[0.12, 1.02, -0.5, 1.02, GOLD], [-0.5, 1, -1.15, 0.98, HOLZ], [-1.15, 0.98, -1.8, 0.95, ton(HOLZ, 0.86)], [-1.8, 0.95, -2.45, 0.91, HOLZ], [-2.45, 0.91, -4.4, 0.8, ton(HOLZ, 0.7)]].forEach(([a, fa, b, fb, c]) => wand(m, L, a, fa, b, fb, c));
    for (let i = 0; i < 20; i++) { const x = -BREIT + 0.38 + i * 0.76, z1 = 9 + (BUG - 9) * Math.sqrt(Math.max(0, 1 - ((Math.abs(x) + 0.3) / BREIT) ** 2)); if (kunst) { // "hoch": einzelne Bohlen mit Fugen und Nägeln
        m.kasten(0.77, 0.1, z1 - HECK + 0.8, ton(PLANKE, 0.34), [x, -0.13, (z1 + HECK - 0.8) / 2]); for (let a = HECK - (i * 7 % 5) * 1.1, e; a < z1; a = e) { e = a + 5.5; const v = Math.max(HECK, a), b = Math.min(z1, e) - 0.035; if (b - v < 0.1) continue; m.kasten(0.72, 0.14, b - v, ton(PLANKE, [1, 0.88, 1.08, 0.94, 1.02][(i * 3 + Math.round(a)) % 5 & 7] || 1), [x, -0.07, (v + b) / 2]); for (const q of [v + 0.14, b - 0.14]) for (const s of [-0.22, 0.22]) m.rund(0.028, 0.028, 0.02, '#5b5f68', [x + s, 0.002, q]); } continue; }
      m.kasten(0.755, 0.14, z1 - HECK, ton(PLANKE, [1, 0.92, 1.05, 0.96][i % 4]), [x, -0.07, (z1 + HECK) / 2]); }
    // Reling mit Lücken an den Netzen
    const gel = (x, z) => Math.abs(x) > BREIT - 0.05 && z > NETZ[0] - 0.05 && z < NETZ[1] + 0.05, D = []; for (const [x, z] of L) if (z > HECK) D.push([x * 0.985, z]); const E = [[-BREIT * 0.985, HECK]]; for (let i = 0; i < D.length; i++) E.push(D[i]); E.push([BREIT * 0.985, HECK]);
    for (let i = 0; i < E.length - 1; i++) { const [ax, az] = E[i], [bx, bz] = E[i + 1], n = Math.max(1, Math.round(Math.hypot(bx - ax, bz - az) / 1.3)); for (let j = 0; j < n; j++) { const p = (q) => [ax + (bx - ax) * q / n, az + (bz - az) * q / n], [x, z] = p(j), [x2, z2] = p(j + 1), mz = (z + z2) / 2; m.rund(0.09, 0.12, 0.85, HOLZ, [x, 0.42, z]); if (kunst && !j && i) m.rund(0.135, 0.135, 0.2, DUNKEL, [x, 0.905, z]); if (!gel(Math.abs(x) + 0.2, mz)) m.balken([x, 0.9, z], [x2, 0.9, z2], 0.16, DUNKEL, 0.26); } }
    // Kletternetze an beiden Seiten
    for (const s of [-1, 1]) { for (let i = 0; i <= 5; i++) { const z = NETZ[0] + 0.1 + i * (NETZ[1] - NETZ[0] - 0.2) / 5; m.balken([s * (BREIT + 0.2), 0.05, z], [s * (BREIT + 0.02), -3.6, z], 0.08, SEIL, 0.08, true); } for (let i = 0; i < 6; i++) m.balken([s * (BREIT + 0.2 - i * 0.03), -0.25 - i * 0.6, NETZ[0]], [s * (BREIT + 0.2 - i * 0.03), -0.25 - i * 0.6, NETZ[1]], 0.08, ton(SEIL, 0.88), 0.08, true); }
    // Achterdeck: Wand mit Fenstern und Geschützpforten, oben Boden, Reling und Steuersäule
    for (let i = 0; i < 6; i++) m.kasten(BREIT * 2 - 0.012, HH / 6, 0.3, ton(HOLZ, i % 2 ? 0.92 : 1.05), [0, HH / 12 + i * HH / 6, HECK - 0.15]); for (const s of [-1, 1]) { m.kasten(0.3, HH, 10, ton(HOLZ, 0.85), [s * (BREIT - 0.144), HH / 2, HECK - 5]); m.rundkasten(0.5, HH + 1.3, 0.5, 0.08, DUNKEL, [s * (BREIT - 0.2), HH / 2 + 0.6, HECK]); m.kugel(0.3, GOLD, [s * (BREIT - 0.2), HH + 1.4, HECK]); }
    for (const x of BAHNEN) { m.kasten(1.5, 1.35, 0.12, DUNKEL, [x, 0.85, HECK + 0.03]); m.kasten(1.2, 1.05, 0.14, '#1c1a22', [x, 0.85, HECK + 0.05]); } for (const x of [-4.5, -1.5, 1.5, 4.5]) { m.rundkasten(1.0, 0.86, 0.12, 0.05, GOLD, [x, 2.1, HECK + 0.03]); m.kasten(0.76, 0.62, 0.14, '#ffe28a', [x, 2.1, HECK + 0.05]); m.kasten(0.07, 0.66, 0.17, DUNKEL, [x, 2.1, HECK + 0.06]); m.kasten(0.8, 0.07, 0.17, DUNKEL, [x, 2.1, HECK + 0.06]); }
    for (let i = 0; i < 10; i++) m.kasten(BREIT * 2 / 10, 0.2, 10.2, ton(PLANKE, i % 2 ? 0.94 : 1.03), [-BREIT + 0.76 + i * 1.52, HH - 0.096, HECK - 4.99]); m.kasten(BREIT * 2 + 0.3, 0.22, 0.42, GOLD, [0, HH - 0.05, HECK + 0.05]);
    for (let i = 0; i <= 12; i++) if (Math.abs(i - 6) > 1) m.rund(0.08, 0.11, 0.75, HOLZ, [-BREIT + 0.5 + i * 1.18, HH + 0.4, HECK - 0.1]); for (const s of [-1, 1]) { m.balken([s * BREIT, HH + 0.8, HECK - 0.1], [s * 2.2, HH + 0.8, HECK - 0.1], 0.14, DUNKEL, 0.24); m.balken([s * (BREIT - 0.1), HH + 0.8, HECK], [s * (BREIT - 0.1), HH + 0.8, HECK - 10], 0.14, DUNKEL, 0.24); }
    m.rundkasten(0.5, 0.95, 0.45, 0.08, DUNKEL, [1.9, HH + 0.45, HECK - 1.2]);
    // Masten, Rahen, Ausguck am linken Mast
    MAST.forEach(([x, z, h, y, b], i) => { const f = i ? 0 : HH; m.rund(0.2, 0.33, h - f, HOLZ, [x, (h + f) / 2, z]); for (let j = 0; j < 4; j++) reif(m, 0.3, 0.06, DUNKEL, [x, f + 1.4 + j * 2.1, z], [PI / 2, 0, 0], undefined, 12); m.balken([x - b, y, z + 0.32], [x + b, y, z + 0.32], 0.26, DUNKEL, 0.26, true); for (const s of [-1, 1]) m.kugel(0.2, GOLD, [x + s * b, y, z + 0.32]); m.kugel(0.26, GOLD, [x, h, z]); if (i) for (const s of [-1, 1]) m.balken([x, h - 0.4, z], [Math.sign(x) * (BREIT - 0.1), 0.9, kunst ? z + s * 1.1 - 0.4 : z + s * 2.2], 0.07, SEIL, 0.07, true); });
    const [ax, az] = MAST[1], a = d.taue[1].h; m.rund(1.5, 1.15, 0.3, HOLZ, [ax, a - 0.15, az]); m.rund(1.52, 1.52, 0.08, PLANKE, [ax, a - 0.03, az]); reif(m, 1.5, 0.07, GOLD, [ax, a - 0.06, az], [PI / 2, 0, 0], undefined, 24); for (let i = 0; i < 4; i++) { const w = i / 4 * PI * 2 + 0.78; m.balken([ax + Math.sin(w) * 0.3, a - 1.3, az + Math.cos(w) * 0.3], [ax + Math.sin(w) * 1.15, a - 0.25, az + Math.cos(w) * 1.15], 0.14, DUNKEL, 0.14); }
    if (kunst) { // "hoch": Wanten mit Sprossen, Wimpelketten, Lichterketten, eine Windrose im Deck, Randbohle und Tauwerk. Alles nur Optik
      for (const s of [-1, 1]) { const oben = [s * 4.5, 9.6, -4.35], fuss = (q) => [s * (BREIT - 0.05), 0.95, -4.7 + q * 1.8]; /* hinter dem Segel */ for (const q of [-1, -0.5, 0, 0.5, 1]) m.balken(oben, fuss(q), 0.05, SEIL, 0.05, true); for (let j = 1; j < 12; j++) { const t = j / 13, p = (q) => { const f = fuss(q); return [f[0] + (oben[0] - f[0]) * t, f[1] + (oben[1] - f[1]) * t, f[2] + (oben[2] - f[2]) * t]; }; m.balken(p(-1), p(1), 0.05, ton(SEIL, 0.85), 0.05, true); } }
      const bogen = (a, b, tief, n) => (i) => { const t = i / n; return [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - tief * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t]; }, WIMPEL = ['#e5533d', '#ffd23c', '#4fb0a8', '#fbf6ea', '#f7a22e'];
      for (const [a, b, tief, n] of [[[-4.5, 12.2, -4], [4.5, 12.2, -4], 1.0, 16], [[-4.5, 11.8, -4], [-(BREIT - 0.2), HH + 1.6, HECK], 0.5, 11], [[4.5, 11.8, -4], [BREIT - 0.2, HH + 1.6, HECK], 0.5, 11]]) { const p = bogen(a, b, tief, n), w = Math.atan2(b[0] - a[0], b[2] - a[2]) + PI / 2; for (let i = 0; i < n; i++) { m.balken(p(i), p(i + 1), 0.035, SEIL, 0.035, true); if (i) { m.art = 'stoff'; const q = p(i); m.teil(new THREE.ConeGeometry(0.27, 0.56, 3).rotateX(PI), WIMPEL[i % 5], { pos: [q[0], q[1] - 0.28, q[2]], rot: [0, w, 0], scale: [1, 1, 0.12] }); m.art = undefined; } } }
      for (const s of [-1, 1]) for (let q = 0; q < 6; q++) { const p = bogen([s * (BREIT + 0.2), 0.86, 8.6 - q * 2.5], [s * (BREIT + 0.2), 0.86, 6.1 - q * 2.5], 0.34, 7); /* außen an der Reling, Bogen für Bogen */ for (let i = 0; i < 7; i++) { m.balken(p(i), p(i + 1), 0.03, DUNKEL, 0.03, true); if (i) { const q = p(i); m.art = 'licht'; m.kugel(0.085, '#ffdf9a', [q[0], q[1] - 0.1, q[2]]); m.art = undefined; } } }
      for (let i = 0; i < L.length - 1; i++) { const [ax, az] = L[i], [bx, bz] = L[i + 1]; if (Math.min(az, bz) >= HECK) m.balken([ax * 0.965, -0.05, az * (az > 9 ? 0.985 : 1)], [bx * 0.965, -0.05, bz * (bz > 9 ? 0.985 : 1)], 0.13, ton(HOLZ, 0.8), 0.72); }
      for (let i = 0; i < 16; i++) { const w = i / 16 * PI * 2, lang = i % 4 === 0 ? 2.3 : i % 2 === 0 ? 1.6 : 1.05; for (const s of [-1, 1]) { const g = new THREE.BufferGeometry(), e = [Math.sin(w) * lang, 0, Math.cos(w) * lang], q = [Math.sin(w + s * 0.196) * 0.62, 0, Math.cos(w + s * 0.196) * 0.62]; g.setAttribute('position', new THREE.Float32BufferAttribute(s > 0 ? [0, 0, 0, ...e, ...q] : [0, 0, 0, ...q, ...e], 3)); g.computeVertexNormals(); m.teil(g, ton(s > 0 ? HOLZ : PLANKE, s > 0 ? 0.72 : 1.18), { pos: [0, 0.012 + (i % 2 ? 0 : 0.004), 3.4], art: 'holz' }); } } for (const r of [2.5, 1.28]) m.teil(new THREE.RingGeometry(r - 0.07, r, 48).rotateX(-PI / 2), ton(HOLZ, 0.7), { pos: [0, 0.01, 3.4], art: 'holz' });
      for (const [x, z] of [[-6.7, 6.6], [6.7, 5.4], [-6.8, -1.6]]) for (let i = 0; i < 4; i++) reif(m, 0.42 - i * 0.05, 0.075, ton(SEIL, 0.92 + (i % 2) * 0.1), [x, 0.06 + i * 0.11, z], [PI / 2, 0, 0], undefined, 18);
    }
    // Ladung am Bug: Fässer, Kiste, Kanonenkugeln, dazu Laternen
    for (const [x, z, g] of [[-4.6, 13.6, 1], [-3.5, 14.6, 0.85], [4.8, 13.4, 0.95]]) { m.ab(x, 0, z, 0, g); m.rund(0.5, 0.42, 0.6, HOLZ, [0, 0.3, 0]); m.rund(0.42, 0.5, 0.6, HOLZ, [0, 0.9, 0]); reif(m, 0.48, 0.05, EISEN, [0, 0.35, 0], [PI / 2, 0, 0], undefined, 12); reif(m, 0.48, 0.05, EISEN, [0, 0.88, 0], [PI / 2, 0, 0], undefined, 12); m.rund(0.4, 0.4, 0.04, PLANKE, [0, 1.2, 0]); m.ab(); }
    m.rundkasten(1.2, 1, 1.1, 0.06, HOLZ, [3.4, 0.5, 14.4]); m.kasten(1.26, 0.14, 1.16, DUNKEL, [3.4, 0.75, 14.4]); m.kasten(1.26, 0.14, 1.16, DUNKEL, [3.4, 0.25, 14.4]); for (const [x, y, z] of [[5.6, 0.2, 11.6], [5.95, 0.2, 11.9], [5.5, 0.2, 12], [5.7, 0.5, 11.83]]) m.kugel(0.21, EISEN, [x, y, z]);
    for (const s of [-1, 1]) { m.rund(0.07, 0.09, 1.9, DUNKEL, [s * 7.2, 0.95, 8.4]); m.rundkasten(0.42, 0.5, 0.42, 0.06, EISEN, [s * 7.2, 2.1, 8.4]); m.rundkasten(0.32, 0.36, 0.46, 0.04, '#ffe28a', [s * 7.2, 2.1, 8.4]); m.kegel(0.34, 0.24, EISEN, [s * 7.2, 2.46, 8.4]); }
  }));
  const S = k.solids, luft = (s) => { s.luftig = true; s.glatt = true; return s; };
  addBox(S, 0, (HECK + 9) / 2, BREIT * 2, 9 - HECK, 0, -5).glatt = true; for (let z = 9; z < BUG - 1; z += 1) addBox(S, 0, z + 0.5, halb(z + 0.7) * 2, 1.02, 0, -5).glatt = true;
  addBox(S, 0, HECK - 5, BREIT * 2, 10, HH, -5).glatt = true;
  for (const s of [-1, 1]) { luft(addBox(S, s * (BREIT - 0.06), (HECK + NETZ[0]) / 2, 0.16, NETZ[0] - HECK, 0.98, 0)); luft(addBox(S, s * (BREIT - 0.06), (NETZ[1] + 9) / 2, 0.16, 9 - NETZ[1], 0.98, 0)); for (let z = 9; z < BUG - 1; z += 1) luft(addBox(S, s * (halb(z + 0.7) - 0.1), z + 0.5, 0.4 + (halb(z) - halb(z + 1)), 1.02, 0.98, 0)); const n = addBox(S, s * (BREIT + 0.06), (NETZ[0] + NETZ[1]) / 2, 0.16, NETZ[1] - NETZ[0], -0.04, -5); n.kletter = 'alle'; n.luftig = true; }
  luft(addBox(S, 0, BUG - 0.9, 6, 0.3, 0.98, 0)); for (const [x, z] of MAST.slice(1)) luft(addCylinder(S, x, z, 0.33, 12, 0));
  const korb = addCylinder(S, MAST[1][0], MAST[1][1], 1.5, d.taue[1].h, d.taue[1].h - 0.3); korb.luftig = true; korb.glatt = true; korb.einweg = true;
  for (const [x, z, r, h] of [[-4.6, 13.6, 0.5, 1.2], [-3.5, 14.6, 0.43, 1], [4.8, 13.4, 0.48, 1.15]]) luft(addCylinder(S, x, z, r, h, 0)); luft(addBox(S, 3.4, 14.4, 1.2, 1.1, 1, 0));
  const schiff = st.neu('pe-schiff'); schiff.userData.immer = true;
  // Leuchtturm auf seiner Insel (gehört zur Landschaft und kippt mit ihr)
  if (d.leuchtturm) { const m = k.welt.maler, L = d.leuchtturm; m.ab(L.x, L.y, L.z, 0, L.gr || 1); for (let i = 0; i < 5; i++) m.rund(2.2 - i * 0.22, 2.42 - i * 0.22, 2.4, i % 2 ? '#fbf3e4' : '#d8433b', [0, 1.2 + i * 2.4, 0]); m.rund(1.9, 1.6, 0.4, EISEN, [0, 12.2, 0]); m.rund(0.95, 0.95, 1.7, '#ffe9a0', [0, 13.2, 0]); for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2; m.rund(0.07, 0.07, 1.8, EISEN, [Math.sin(w), 13.2, Math.cos(w)]); } m.kegel(1.35, 1.3, '#d8433b', [0, 14.7, 0]); m.kugel(0.2, GOLD, [0, 15.4, 0]); if (kunst) { m.rund(2.62, 3.0, 1.5, '#a79a86', [0, -0.55, 0]); for (let i = 0; i < 13; i++) { const w = i / 13 * PI * 2; m.kugel(0.5 + (i * 5 % 4) * 0.09, i % 3 ? '#8f8676' : '#a39a88', [Math.sin(w) * 2.75, -0.12, Math.cos(w) * 2.75], [1.2, 0.75, 1]); } } m.ab(); }

  // ---------- Taue und Segel ----------
  const segel = MAST.map(([x, z, , y], i) => { const n = st.neu(i ? 'pe-segel1' : 'pe-segel0'); n.userData.immer = true; n.position.set(x, y - 0.05, z + 0.5); n.rotation.order = 'YXZ'; return { n, ein: 0 }; });
  const taue = d.taue.map((o, i) => { const n = st.neu(o.wasser ? 'pe-boje' : 'pe-tau'), [mx, mz, , my, mb] = MAST[i], s = Math.sign(o.x - mx) || -1, l = st.neu('pe-leine'); n.position.set(o.x, o.h, o.z); n.userData.immer = l.userData.immer = true; return { ...o, i, n, l, von: [mx + (i === 1 ? -s * mb * 0.8 : s * mb), my, mz + (kunst ? 1.1 : 0.32)], zuege: 0, los: false, ruck: 0 }; });
  if (d.taue[1]) { const t = taue[1]; t.n.position.set(t.x, t.h, t.z); }
  const pfeil = st.neu('pe-pfeil'); pfeil.userData.immer = true; pfeil.visible = false;
  const tau = () => (B.hp > 0 ? taue[B.phase] : null), locker = () => B.zustand === 'laden' && B.zeit > 0.3, nahe = (f, t) => { const b = f.body, l = Math.hypot(b.x - t.x, b.z - t.z); return t.wasser ? f.schwimmt && l < 1.9 : b.grounded && l < (t.i === 1 ? 1.7 : 1.6) && Math.abs(b.y - t.h) < 0.6; };
  B.nutzbar = (f) => { const t = tau(); return t && locker() && nahe(f, t) ? 'Ziehen! (' + (t.zuege + 1) + ' von ' + (d.zuege || 3) + ')' : null; };
  B.nutze = (f) => {
    const t = tau(); if (!t || t.ruck > 0.05) return; t.zuege++; t.ruck = 0.3; f.zeige('wurf', 0.3); k.klang('greifen', t.x, t.z); k.klang('segel', t.x, t.z); k.partikel.puff('staub', t.x, t.h + 0.6, t.z, { zahl: 4 });
    if (t.zuege >= (d.zuege || 3)) { t.los = true; k.partikel.puff('gold', t.x, t.h + 0.8, t.z); B.seite = t.x > 0 ? 1 : -1; B.getroffen(f); }
  };

  // ---------- Kanonen und Raketen ----------
  const kanonen = BAHNEN.map((x) => { const n = st.neu('pe-kanone'), g = st.neu('pe-glut', n), s = st.neu('pe-bahn'); g.position.z = 1.06; n.position.set(x, 0.85, HECK + 0.1); s.position.set(x, 0.05, HECK + 0.3); s.scale.set(1, 1, BUG - HECK - 3); for (const o of [n, g, s]) o.userData.immer = true; g.visible = s.visible = false; return { x, n, g, s, warnt: 0, dauer: 1, zuck: 0 }; });
  const raketen = [], fass = [], pfuetzen = [];
  const lade = (i, warnzeit) => { const c = kanonen[i]; if (!c || c.warnt > 0) return; c.warnt = c.dauer = warnzeit; k.klang('laden', c.x, HECK); };
  const feuere = (c) => { const n = st.bewege(st.neu('pe-rakete')), f = st.neu('pe-feuer', n); n.userData.immer = f.userData.immer = true; f.position.z = -0.7; const r = { n, f, x: c.x, y: 0.85, z: HECK + 1.6, v: P().tempo || 13 }; st.setze(n, r.x, r.y, r.z, 0, true); raketen.push(r); c.zuck = 1; k.klang('rakete', c.x, HECK); k.partikel.puff('rauch', c.x, 0.9, HECK + 1.4, { zahl: 5 }); };
  const platzt = (r) => { const i = raketen.indexOf(r); if (i < 0) return; raketen.splice(i, 1); st.entferne(r.n); k.klang('knall', r.x, r.z); k.partikel.puff('feuer', r.x, r.y, r.z); k.partikel.puff('rauch', r.x, r.y, r.z); };
  const bahnBei = (x) => Math.max(0, Math.min(4, Math.round((x + 6) / 3))), spielt = () => spielende(k), aufDeck = (f) => Math.abs(f.body.x) < BREIT && f.body.z > HECK && f.body.y > -1;
  const salve = (n) => { const w = new Set(); for (const f of spielt()) if (aufDeck(f)) w.add(bahnBei(f.body.x + f.body.vx * 0.3)); while (w.size > Math.min(n, 3)) w.delete([...w][0]); for (let v = 0; w.size < n && v < 40; v++) w.add(Math.floor(k.zufall() * 5)); for (const i of w) lade(i, P().warnung); };
  // Fässer rollen quer, sobald das Schiff kippt
  const rolle = () => { const l = spielt().filter(aufDeck), f = l[Math.floor(k.zufall() * l.length)], z = Math.max(HECK + 2.4, Math.min(9, f ? f.body.z : 2)), s = k.zufall() < 0.5 ? 1 : -1, n = st.bewege(st.neu('pe-fass')), b = st.neu('pe-bahn'); n.userData.immer = b.userData.immer = true; b.position.set(-s * (BREIT - 0.4), 0.05, z); b.rotation.y = s * PI / 2; b.scale.set(0.8, 1, BREIT * 2 - 0.8); const o = { n, b, s, x: -s * (BREIT - 0.9), z, t: 0, w: 0, warnt: 0.95 }; st.setze(n, o.x, 0.62, z, 0, true); fass.push(o); B.neigt = s; k.klang('knarren', o.x, z); };
  // Beim Tauziehen: mit Ansage übers Deck, durch die Lücke in der Reling und mit einem Platsch neben die Boje (rote Marke)
  const rolleInsWasser = () => { rolle(); const o = fass[fass.length - 1], z = (NETZ[0] + NETZ[1]) / 2; B.neigt = 0; o.s = 1; o.z = z; o.x = -(BREIT - 0.9); o.ab = true; o.warnt = 1.2; o.b.position.set(-(BREIT - 0.4), 0.05, z); o.b.rotation.y = PI / 2; o.b.scale.z = BREIT * 2 - 0.5; st.setze(o.n, o.x, 0.62, z, 0, true); };
  const plumps = (o) => { const i = fass.indexOf(o), T = d.taue[2]; if (i < 0) return; fass.splice(i, 1); st.entferne(o.n); if (o.b) st.entferne(o.b); B.wirf('pe-fass', [o.x, 0.62, o.z], [T.x, MEER, T.z], 1.4, { schaden: d.fassSchaden || 5, r: 1.2, puff: 'spritzer', klang: 'platsch' }); };
  const fassWeg = (o) => { const i = fass.indexOf(o); if (i < 0) return; fass.splice(i, 1); st.entferne(o.n); if (o.b) st.entferne(o.b); k.klang('kiste', o.x, o.z); k.partikel.puff('holz', o.x, 0.6, o.z); };
  for (let i = 0; i < 7; i++) { const s = beweglich(S, addCylinder(S, 0, 0, 1.75, -50, -50.1)); s.luftig = true; s.belag = 'eis'; const n = st.neu('pe-pfuetze'); n.userData.immer = true; n.visible = false; pfuetzen.push({ s, n, t: 0, x: 0, z: 0 }); }
  const pfuetze = (x, z) => { const p = pfuetzen.reduce((a, c) => (c.t < a.t ? c : a)); p.t = p.dauer = d.nass || 9; p.x = Math.max(-BREIT + 1.9, Math.min(BREIT - 1.9, x)); p.z = Math.max(HECK + 1.9, z); };
  const maul = () => [B.x + Math.sin(B.blick) * 2.8, B.y + 4.1, B.z + Math.cos(B.blick) * 2.6];
  const spucke = () => { const l = spielt().map((f) => [f.body.x + f.body.vx * 0.4, null, f.body.z + f.body.vz * 0.4, f]); while (l.length < (P().kellen || 2)) l.push([(k.zufall() - 0.5) * 11, 0, HECK + 3 + k.zufall() * 13]); for (const [x, , z, f] of l) { const imWasser = f && f.schwimmt; B.wirf('pe-wasser', maul(), [x, imWasser ? MEER : undefined, z], P().kelle || 1.4, { schaden: d.schaden || 10, r: 1.35, puff: 'spritzer', klang: 'platsch', gr: 1.2, aufschlag: (s) => { if (s.y1 > -0.5 && s.y1 < 0.5) pfuetze(s.x, s.z); } }); } k.klang('platsch', B.x, B.z + 6); };

  // ---------- Zustände ----------
  const steuer = [B.x0, HH, HECK - 2.1], unten = [0, 0, -2.6], flug = (a, b, q, h) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + Math.sin(q * PI) * h, a[2] + (b[2] - a[2]) * q], setze = (o) => { B.x = o[0]; B.y = o[1]; B.z = o[2]; }; setze(steuer); B.y0 = HH;
  Object.assign(B.zustaende, {
    intro(dt, t, neu) { if (neu) { B.sage('@pelikan.intro', 3); k.klang('bergglocke'); } if (t > 2.6) B.wechsle('raketen'); },
    raketen(dt, t, neu) {
      if (neu) { k.klang('bootspfeife'); B.sage(B.phase ? '@pelikan.feuer2' : '@pelikan.feuer', 1.4); B.kam = 0; } const p = P(), takt = p.warnung + (p.pause || 0.8);
      if (B.n < p.salven && t > 0.7 + B.n * takt) { B.n++; if (p.faecher && B.n === p.salven) { B.kam = 1; B.links = k.zufall() < 0.5; } else salve(p.bahnen); }
      if (B.kam && B.kam <= 5 && t > 0.7 + (p.salven - 1) * takt + (B.kam - 1) * 0.34) { lade(B.links ? B.kam - 1 : 5 - B.kam, p.warnung); B.kam++; } // Fächer: eine Bahn nach der anderen
      if (B.n >= p.salven && (!p.faecher || B.kam > 5) && !raketen.length && !kanonen.some((c) => c.warnt > 0)) B.wechsle(p.faesser ? 'faesser' : p.guesse ? 'schaufel' : 'laden');
    },
    faesser(dt, t, neu) { if (neu) B.sage('@pelikan.fass', 1.5); const p = P(); if (B.n < p.faesser && t > 0.6 + B.n * 1.5) { B.n++; rolle(); } if (B.n >= p.faesser && !fass.length) { B.neigt = 0; B.wechsle('schaufel'); } },
    schaufel(dt, t, neu) { if (neu) { B.sage('@pelikan.wasser', 1.5); B.dreh = k.zufall() < 0.5 ? 1 : -1; } const p = P(), v = 1.1; if (t > 0.5 && !B.n) { B.n = 1; k.klang('platsch', B.x, B.z); k.partikel.puff('spritzer', B.x + B.dreh * 3, HH + 1, B.z); } if (B.n && B.n <= (p.guesse || 1) && t > v + (B.n - 1) * 1.1) { B.n++; spucke(); } if (B.n > (p.guesse || 1) && !B.schuesse.length) B.wechsle('laden'); },
    // Außer Puste: Das Tau ist locker
    laden(dt, t, neu) { if (neu) { B.satt = 0; B.sage('@pelikan.laden' + (B.phase + 1), 3); k.klang('schalter'); k.klang('segel'); } const p = P(), T = tau(), n = Math.floor(t / 2.2); if (n !== B.n) { B.n = n; if (T) k.klang('knarren', T.x, T.z); } if (neu) B.fassKam = false; if (p.fassBeimTau && !B.fassKam && t > p.fassBeimTau) { B.fassKam = true; rolleInsWasser(); } if (t > p.laden) B.wechsle('raketen'); },
    getroffen(dt, t, neu) {
      if (neu) { for (const o of fass.slice()) fassWeg(o); B.neigt = 2 * B.seite; B.sage(B.hp === 2 ? '@pelikan.eins' : '@pelikan.zwei', 3); k.klang('welle'); k.klang('segel'); k.klang('knarren'); k.wackle(0.5); } purzle(t);
      if (t > 1.15) B.neigt = 0; const q = (t - 3.2) / 0.9; if (q > 0) { if (!B.n) { B.n = 1; k.klang('sprung', B.x, B.z); k.partikel.puff('federn', B.x, 1.5, B.z); } setze(flug(unten, steuer, Math.min(1, q), 2.6)); } if (q >= 1) B.wechsle('raketen');
    },
    besiegt(dt, t, neu) { if (neu) { B.neigt = 2 * B.seite; k.klang('welle'); k.klang('segel'); k.klang('knarren'); k.wackle(0.5); B.sage('@pelikan.besiegt', 5); } purzle(t); if (t > 1.15) B.neigt = 0; if (t > 1.6 && Math.floor(t / 0.9) !== B.n && t < 6) { B.n = Math.floor(t / 0.9); k.klang('lachen', B.x, B.z); } },
  });
  function purzle(t) { if (t < 0.3) return; const q = Math.min(1, (t - 0.3) / 0.85); setze(flug(steuer, unten, q, 1.4)); if (q >= 1 && !B.unten) { B.unten = true; k.klang('rums', B.x, B.z); k.klang('kiste', B.x, B.z); k.wackle(0.4); k.partikel.puff('bums', B.x, 0.1, B.z); k.partikel.puff('federn', B.x, 1.4, B.z); for (const f of spielt()) { const b = f.body, dx = b.x - B.x, dz = b.z - B.z, l = Math.hypot(dx, dz) || 1; if (l < 1.9 && b.y < 2) f.schleudere(1, dx / l * 5, dz / l * 5 + 1, 0.3); } } }
  const leer = () => { for (const r of raketen.slice()) { raketen.splice(raketen.indexOf(r), 1); st.entferne(r.n); } for (const o of fass.slice()) fassWeg(o); for (const c of kanonen) c.warnt = 0; for (const p of pfuetzen) p.t = Math.min(p.t, 0.4); B.neigt = 0; };
  B.besiegt = leer; B.zurueck = () => { leer(); setze(steuer); B.wechsle('raketen'); };
  herzenBei(B, k, (i) => { const l = spielt().filter(aufDeck), f = l.length && l[i % l.length]; return [f ? Math.max(-5, Math.min(5, f.body.x + (i ? 1 : -1))) : i ? 2 : -2, 1.2, f ? Math.max(-1, Math.min(11, f.body.z + 1)) : 3]; });
  // Ein Ei in den Schnabel: Er kaut, das Nachladen dauert länger. Eier und Wirbel räumen auch Raketen und Fässer ab.
  B.treffer = (art, x, y, z) => {
    for (const r of raketen) if (Math.hypot(r.x - x, r.y - y, r.z - z) < 1.1) { platzt(r); return true; } for (const o of fass) if (Math.hypot(o.x - x, o.z - z) < 1.3 && y < 1.8) { fassWeg(o); return true; } if (art !== 'ei') return false;
    if (Math.hypot(x - B.x, z - B.z) < 1.9 && y > B.y && y < B.y + 6) { if (locker() && B.satt < 2) { B.satt++; B.zeit = Math.max(0.4, B.zeit - 1.6); B.kaut = 0.9; k.klang('kern', B.x, B.z); B.sage('@pelikan.ei', 1.5); } else k.klang('schalteraus', x, z); return true; } return false;
  };
  B.ziele = (fn) => { if (locker()) fn(B.x, B.y + 4.2, B.z + 1.6, 1.8); };

  const schaue = (dt) => { const f = B.zustand === 'schaufel' || B.zustand === 'besiegt' ? null : B.naechster(), w = f && B.y > 1 ? Math.max(-0.55, Math.min(0.55, Math.atan2(f.body.x - B.x, f.body.z - B.z) * 1.6)) : 0; B.blick += (w - B.blick) * Math.min(1, dt * 3); };
  let zeit = 0, roll = 0; B.neigt = 0;
  B.immer = (dt) => {
    zeit += dt; schaue(dt); if (B.kaut > 0) B.kaut -= dt; if (B.zustand !== 'getroffen' && B.zustand !== 'besiegt') B.unten = false;
    const nass = spielt().some((f) => f.schwimmt || f.body.y < -1.2), soll = (B.neigt * 0.062 + Math.sin(zeit * 0.7) * 0.014 * (1 + B.phase * 0.5)) * (nass ? 0.12 : 1); roll += (soll - roll) * Math.min(1, dt * (Math.abs(B.neigt) > 1 ? 4 : 2.4)); B.roll = roll;
    if (B.hp > 0 && Math.abs(roll) > 0.03) for (const f of spielt()) if (f.body.grounded && aufDeck(f)) f.schubX = (f.schubX || 0) + roll * (d.rutsch || 14); // das Deck kippt: sanft zur Seite
    for (const t of taue) if (t.ruck > 0) t.ruck -= dt;
    for (const c of kanonen) { if (c.zuck > 0) c.zuck -= dt * 3; if (c.warnt > 0) { c.warnt -= dt; if (c.warnt <= 0) feuere(c); } }
    for (const r of raketen.slice()) { r.z += r.v * dt; st.setze(r.n, r.x, r.y, r.z, 0); let weg = r.z > BUG + 2; for (const f of spielt()) { const b = f.body; if (Math.hypot(b.x - r.x, b.z - r.z) < 0.8 && b.y < r.y + 0.3 && b.y + 1.05 > r.y - 0.4 && k.schaden(f, d.schaden || 10, r.x, r.z - 0.6)) weg = true; } if (weg) platzt(r); }
    for (const o of fass.slice()) {
      o.t += dt; if (o.warnt > 0) { o.warnt -= dt; st.setze(o.n, o.x, 0.62 + Math.abs(Math.sin(o.t * 16)) * 0.08, o.z); if (o.warnt <= 0) { st.entferne(o.b); o.b = null; k.klang('surren', o.x, o.z); } continue; }
      const v = P().rollt || 7; o.x += o.s * v * dt; o.w -= o.s * v * dt / 0.62; st.setze(o.n, o.x, 0.62, o.z); for (const f of spielt()) { const b = f.body; if (Math.abs(b.x - o.x) < 0.85 && Math.abs(b.z - o.z) < 1.0 && b.y < 1.05 && b.y > -0.5) k.schaden(f, d.schaden || 10, o.x - o.s * 0.5, b.z); } if (Math.abs(o.x) > BREIT - 0.7) { if (o.ab) plumps(o); else fassWeg(o); }
    }
    for (const p of pfuetzen) { if (p.t > 0) p.t -= dt; versetze(p.s, p.x, p.z, p.t > 0 ? 0.03 : -50); }
    // Am Steuer duldet er niemanden: ein freundlicher Schubs zurück aufs Deck
    for (const f of spielt()) { const b = f.body; if (b.y > HH - 0.3 && b.z < HECK + 0.2 && b.grounded && Math.abs(b.x) < BREIT) { f.schleudere(1.2, (0 - b.x) * 0.2, 7, 0.5); k.klang('feder', b.x, b.z); B.sage('@pelikan.steuer', 1.6); } }
  };

  // ---------- Bild ----------
  const w = st.bewege(new THREE.Object3D()); w.userData.form = null; k.scene.add(w); B.wurzel = w; const pose = new THREE.Object3D(); w.add(pose);
  const leib = st.neu('pe-leib', pose), kopf = st.neu('pe-kopf', pose), beutel = st.neu('pe-beutel', kopf), hut = st.neu('pe-hut', kopf), arm = [st.neu('pe-fluegel', pose), st.neu('pe-fluegel', pose)], bein = [st.neu('pe-bein', pose), st.neu('pe-holzbein', pose)], rad = st.neu('pe-rad');
  for (const o of [leib, kopf, beutel, hut, ...arm, ...bein, rad]) o.userData.immer = true;
  leib.position.y = 0.25; kopf.position.set(0, 3.45, 0.12); beutel.position.set(0, 0.12, 0.55); hut.position.set(0, 0.98, -0.02); hut.rotation.x = -0.12; arm[0].position.set(1.08, 2.5, 0); arm[1].position.set(-1.08, 2.5, 0); bein[0].position.set(0.45, 0.72, 0.05); bein[1].position.set(-0.45, 0.72, 0.05); rad.position.set(1.9, HH + 1.35, HECK - 0.95); pose.scale.setScalar(GR); for (const a of arm) a.rotation.order = 'ZXY';
  st.setze(w, B.x, B.y, B.z, 0, true); const A = [[0, 0], [0, 0]]; let sack = 1, maulAuf = 0, land = null;
  B.zeichne = (zt, dt) => {
    const z = B.zustand, t = B.zeit, n = Math.min(1, dt * 11); let rx = 0, rz = 0, py = 0, kx = 0, ky = 0, s = 1, auf = 0, sitzt = 0; const a = [[1.0 + Math.sin(zt * 1.6) * 0.12, 0.62], [0.3 - Math.sin(zt * 1.6) * 0.1, 0.42]]; let dreh = Math.sin(zt * 1.6) * 0.3;
    if (z === 'intro') { a[0] = [0.4, 2.6 + Math.sin(t * 9) * 0.25]; auf = 0.25 + Math.abs(Math.sin(t * 8)) * 0.3; }
    else if (z === 'raketen') { const l = kanonen.some((c) => c.warnt > 0); a[0] = [l ? 1.5 : 0.7, l ? 0.35 : 2.3]; py = l ? 0 : Math.abs(Math.sin(t * 7)) * 0.08; auf = l ? 0.12 : 0.3; }
    else if (z === 'faesser') { rz = -B.neigt * 0.12; dreh = B.neigt * -1.6; a[0] = a[1] = [1.1, 0.2]; }
    else if (z === 'schaufel') { if (t < 0.6) { ky = B.dreh * 1.35; kx = 0.5; rz = -B.dreh * 0.22; auf = 0.5; } else if (t < 1.1) { ky = 0; kx = -0.45; s = 1.75; } else { kx = 0.3; auf = 0.45; s = B.n <= (P().guesse || 1) ? 1.6 : 1; } }
    else if (z === 'laden') { py = -0.12; rx = 0.12; kx = 0.28 + Math.sin(t * 5) * 0.08; auf = 0.2 + Math.sin(t * 5) * 0.14; a[0] = [0.35, 0.2]; a[1] = [0.5, 0.25]; dreh = 0; if (B.kaut > 0) { auf = Math.abs(Math.sin(t * 9)) * 0.35; kx = -0.1; s = 1.4; } }
    else if (z === 'getroffen' || z === 'besiegt') {
      if (t < 1.15) { rx = t < 0.3 ? -0.3 : 0; if (t > 0.3) pose.rotation.x = rx = (t - 0.3) / 0.85 * PI * 2; for (const i of [0, 1]) a[i] = [0.4, 2.1 + Math.sin(t * 18 + i * 2) * 0.7]; dreh = t * 9; auf = 0.5; }
      else if (z === 'besiegt' || t < 3.2) { pose.rotation.x = pose.rotation.x > 4 ? pose.rotation.x - PI * 2 : pose.rotation.x; sitzt = 1; if (z === 'besiegt') { kx = -0.3 + Math.sin(t * 14) * 0.08; auf = 0.12 + Math.abs(Math.sin(t * 9)) * 0.2; py = Math.abs(Math.sin(t * 7)) * 0.07; a[0] = [0.9 + Math.sin(t * 14) * 0.2, 0.05]; a[1] = [0.9 - Math.sin(t * 14) * 0.2, 0.05]; } else { ky = Math.sin(t * 7) * 0.4; rz = Math.sin(t * 7) * 0.09; a[0] = a[1] = [0.2, 0.7]; if (Math.random() < 0.2) k.partikel.puff('stern', B.x + Math.sin(t * 9), B.y + 4, B.z + Math.cos(t * 9), { zahl: 1 }); } }
      else for (const i of [0, 1]) a[i] = [0.2, 1.5 + Math.sin(t * 18) * 0.8];
    }
    if (!((z === 'getroffen' || z === 'besiegt') && t > 0.3 && t < 1.15)) pose.rotation.x += (rx - pose.rotation.x) * n; pose.rotation.z += (rz - roll * 0.6 - pose.rotation.z) * n; const pt = py - sitzt * 0.42; pose.position.y += (pt - pose.position.y) * Math.min(1, dt * 16);
    // beim Purzeln um die Körpermitte drehen
    const pr = pose.rotation.x; pose.position.z = -Math.sin(pr) * 1.6 * (Math.abs(pr) > 0.5 ? 1 : 0); if (Math.abs(pr) > 0.5) pose.position.y = (1 - Math.cos(pr)) * 1.6;
    kopf.rotation.x += (kx - kopf.rotation.x) * n; kopf.rotation.y += (ky - kopf.rotation.y) * n; kopf.position.y = 3.45 + Math.sin(zt * 2.2) * 0.03; sack += (s - sack) * Math.min(1, dt * 9); maulAuf += (auf - maulAuf) * Math.min(1, dt * 16); beutel.rotation.x = maulAuf; beutel.scale.set(1 + (sack - 1) * 0.45, sack, 1 + (sack - 1) * 0.12);
    hut.position.y = 0.98 + ((z === 'getroffen' || z === 'besiegt') && t < 1.6 ? Math.sin(Math.min(1, t / 1.6) * PI) * 1.2 : 0); hut.rotation.z = z === 'besiegt' && t > 1.6 ? 0.22 : 0;
    for (const i of [0, 1]) { for (const j of [0, 1]) A[i][j] += (a[i][j] - A[i][j]) * Math.min(1, dt * 15); arm[i].rotation.set(-A[i][0], 0, (i ? -1 : 1) * A[i][1]); bein[i].rotation.x += (-sitzt * 1.35 - bein[i].rotation.x) * n; bein[i].position.z = 0.05 + sitzt * 0.95; bein[i].position.y = 0.72 - sitzt * 0.12; } rad.rotation.z += (dreh - rad.rotation.z) * Math.min(1, dt * 5);
    st.setze(w, B.x, B.y, B.z, B.blick);
    for (const c of kanonen) { const q = c.warnt > 0 ? 1 - c.warnt / c.dauer : 0; c.s.visible = c.g.visible = c.warnt > 0; c.s.scale.x = 0.55 + 0.45 * Math.min(1, q * 3) + (q > 0.6 ? Math.sin(zt * 12) * 0.05 : 0); c.g.scale.setScalar(0.5 + q * 0.9); c.n.position.z = HECK + 0.1 - Math.max(0, c.zuck) * 0.35; c.n.rotation.z = c.warnt > 0 ? Math.sin(zt * 18) * 0.03 : 0; }
    for (const r of raketen) { r.n.rotation.z = Math.sin(zt * 6 + r.x) * 0.3; r.f.scale.set(1, 1, 0.8 + Math.random() * 0.6); if (Math.random() < 0.25) k.partikel.puff('rauch', r.x, r.y, r.n.position.z - 1.2, { zahl: 1 }); } for (const o of fass) o.n.rotation.z = o.warnt > 0 ? Math.sin(o.t * 16) * 0.12 : o.w;
    for (const p of pfuetzen) { p.n.visible = p.t > 0; if (p.t > 0) { p.n.position.set(p.x, kunst ? 0.066 - (p.n.renderOrder = pfuetzen.indexOf(p) + 1) * 0.004 : 0.045, p.z); p.n.scale.setScalar(1.75 * Math.min(1, (p.dauer - p.t) * 5) * Math.min(1, p.t * 1.5)); } }
    // Segel: rollen sich an der Rahe ein. Leinen zu den Tauen, Pfeil über dem lockeren
    const T = tau(), lk = locker(); segel.forEach((g, i) => { const u = taue[i], ziel = u.los ? 0.9 : Math.min(0.24, u.zuege * 0.12); g.ein += (ziel - g.ein) * Math.min(1, dt * (u.los ? 3.2 : 8)); const fl = T === u && lk ? 1 : 0; g.n.scale.set(1 - g.ein * 0.08, 1 - g.ein, (1 - g.ein * 0.55) * (1 + Math.sin(zt * (fl ? 9 : 1.3) + i) * (fl ? 0.3 : 0.07))); g.n.rotation.x = fl * Math.sin(zt * 7) * 0.04; });
    for (const u of taue) { const sy = u.wasser ? Math.sin(zt * 1.7) * 0.08 + Math.sin(roll) * u.x : 0, h = u.h + sy; const frei = T === u && lk; if (frei) B.leuchte(u.x, h + 0.7, u.z, 0.85); if (u.wasser) { u.n.position.y = h; u.n.rotation.z = Math.sin(zt * (frei ? 4 : 1.3)) * (frei ? 0.24 : 0.12); } else u.n.rotation.z = frei ? Math.sin(zt * 5) * 0.2 : 0; /* das lockere Tau schwingt */ u.n.scale.setScalar(1 + Math.max(0, u.ruck) * 0.8 + (T === u && lk ? Math.max(0, Math.sin(zt * 8)) * 0.12 : 0)); u.l.visible = !u.los; const dx = u.von[0] - u.x, dy = u.von[1] - (h + 0.75), dz = u.von[2] - u.z, l = Math.hypot(dx, dy, dz); u.l.position.set(...u.von); u.l.quaternion.setFromUnitVectors(OBEN, V.set(dx / l, dy / l, dz / l)); u.l.scale.set(1.2, l, 1.2); if (frei) u.l.rotation.z += Math.sin(zt * 5) * 0.02; }
    pfeil.visible = !!(T && lk); if (T) { pfeil.position.set(T.x, T.h + 1.7 + Math.abs(Math.sin(zt * 4.5)) * 0.4, T.z); pfeil.rotation.y = zt * 3; }
    // Meer, Himmel und Inseln kippen gegen das Schiff
    if (!land) land = k.scene.children.filter((o) => (kunst ? /^(himmel|wolken|gelaende|wasser|faelle|gras|welt|deko-|laub|wiese|ferne|vorland|simse|gischt|quellsteine)/ : /^(himmel|wolken|gelaende|wasser|faelle|gras|welt|deko-)/).test(o.name)); const px = Math.sin(zt * 0.5) * 0.006; for (const o of land) { o.rotation.z = roll; o.rotation.x = px; if (!o.matrixAutoUpdate) o.updateMatrix(); }
  };
  const OBEN = new THREE.Vector3(0, 1, 0), V = new THREE.Vector3();
  Object.assign(B, { taue, tau, locker, kanonen, raketen, fass, bahnen: BAHNEN, netz: NETZ, deck: { breit: BREIT, heck: HECK } });
  return B;
}
