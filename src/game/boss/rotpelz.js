// Finale: Professor Rotpelz im Frostomat 3000, auf dem Dach seines Turms in Fuchsopolis. Sechs Treffer in drei Phasen.
// Phase 1 (2 Treffer): Die Schnauze ist eine Schneekanone und feuert Reihen mit einer Lücke. Danach ist sie überhitzt und ein Kessel kocht: auf den Deckel springen.
// Phase 2 (2 Treffer): Sie schießt Eiskapseln, daraus schlüpfen Frostlinge (lassen Herzen fallen). Sind alle weg, geht die Wärmeklappe auf: Ei hinein oder draufspringen.
// Phase 3 (2 Treffer): Zwei Laser drehen sich (gelb: hüpfen, rosa: ducken). Der Hase zieht oben den Hebel, dann ist die Klappe kurz offen und die Ente wirft.
// Nach dem vorletzten Treffer hält der Kampf an (Szene "b8mitte"): Hugo entschuldigt sich, Rotpelz hält die Klappe selbst auf. Ein Wurf noch, dann platzt die Maschine.
// Was dran ist, leuchtet: erst der klappernde Kessel, dann die Klappe, dann Hebel und Klappe.
// Zahlen: content/boss8.json ("phasen", "kessel", "hebel", "laser"). Alles ist relativ zur Maschine (B.x0, B.z0), vorn ist +z.
import * as THREE from 'three';
import { male, ton } from '../maler.js';
import { kugel, kunst, puls, mische } from '../bau.js';
import { addCylinder, beweglich, versetze } from '../../engine/collision.js';
import { baueRotpelz } from '../figuren.js';
import { animiere } from '../animation.js';
import { bossBasis, kurz, SIGNAL } from './basis.js';
import { niete, reif, linie, tupfer, spielende, herzenBei } from './bauhilfe.js';

// Schneewehe für "hoch": ein gewölbtes Kissen mit geschwungenem Umriss, der Rand rollt weich auf den Boden
function wehe(r, saat, hoch) {
  const n = 48, m = 10, g = new THREE.BufferGeometry(), pos = [0, hoch * 1.02, 0], idx = [], um = (w) => r * (0.86 + 0.13 * Math.sin(w * 2 + saat * 1.7) + 0.08 * Math.sin(w * 3 + saat * 2.9) + 0.045 * Math.sin(w * 5 + saat));
  for (let j = 1; j <= m; j++) for (let i = 0; i < n; i++) { const q = j / m, w = i / n * Math.PI * 2, l = q * um(w), x = Math.sin(w) * l, z = Math.cos(w) * l, k = Math.sqrt(Math.max(0, 1 - q * q * q)); pos.push(x, hoch * k * (0.72 + 0.3 * Math.sin(x * 1.3 + saat) * Math.cos(z * 1.1 + saat * 2) + 0.3 * (1 - q)) - (j === m ? 0.04 : 0), z); }
  for (let i = 0; i < n; i++) idx.push(0, 1 + i, 1 + (i + 1) % n); for (let j = 0; j < m - 1; j++) for (let i = 0; i < n; i++) { const a = 1 + j * n + i, b = 1 + j * n + (i + 1) % n; idx.push(a, a + n, b, b, a + n, b + n); }
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
const PI = Math.PI, KUPFER = '#e0803a', MESSING = '#f0bd4a', CREME = '#fff1dc', STAHL = '#6f7396', DUNKEL = '#3a3656', NEON = '#5fe6ff', ROSA = '#ff7ad1', GLUT = '#ff8a2e', GOLDEI = '#ffcf3a';

const G = 0.88; // Größe der Maschine

export function rotpelz(d, k) {
  const B = bossBasis(d, k, { name: 'Frostomat 3000', leben: 6, hoehe: 7.6, start: 'intro' }), st = k.stapel, S = k.solids, X = B.x0, Z = B.z0, R = d.radius || 13;
  const P = B.werte(d.phasen, { fenster: ['heiss', 'offen'], warnung: ['takt', 'flug', 'wende'], tempo: ['dreh'] }), neon = new THREE.MeshBasicMaterial({ vertexColors: true }), immer = (n) => { n.userData.immer = true; return n; };
  const glasig = (o, m = {}) => new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: o, depthWrite: false, ...m });

  // Es redet Rotpelz, die Blase hängt neben der Maschine, damit man ihn im Cockpit sieht
  const mund = { x: X + 5.6, y: 0, z: Z }; B.sage = (s, sek = 2.6) => k.sage(mund, 4.9, 'Professor Rotpelz', k.text(s), sek);

  // ---------- Formen: die Maschine ----------
  st.form('ro-leib', () => male((m) => {
    m.rund(3.7, 4.0, 0.8, STAHL, [0, 0.4, 0], undefined, 0.75); reif(m, 3.75, 0.13, MESSING, [0, 0.82, 0], [PI / 2, 0, 0], undefined, 16); m.rund(2.6, 3.2, 0.7, DUNKEL, [0, 1.1, 0]);
    m.kugel(3, KUPFER, [0, 3.5, 0], [1.06, 0.92, 0.92], 0.7); for (const y of [2.2, 5.0]) reif(m, y < 3 ? 2.86 : 2.72, 0.12, MESSING, [0, y, 0], [PI / 2, 0, 0], [1.02, 0.9, 1], 14);
    // Fuchsgesicht: helle Backen, dunkle Knopfaugen, Brauen
    for (const s of [-1, 1]) {
      m.kugel(1.25, CREME, [s * 1.35, 2.75, 1.75], [1.05, 0.82, 0.72], 0.88); m.kegel(0.42, 1.1, CREME, [s * 2.65, 2.55, 1.5], [0.2, 0, -s * 1.9]);
      m.rund(0.62, 0.66, 0.24, MESSING, [s * 1.12, 4.22, 2.26], [PI / 2 - 0.22, 0, -s * 0.36]); m.teil(kugel(0.52, 14), '#241712', { pos: [s * 1.13, 4.24, 2.34], scale: [0.92, 1.1, 0.42] }); tupfer(m, 0.15, '#ffffff', [s * 1.13 + 0.17, 4.5, 2.54]);
      // Ohren
      m.teil(new THREE.ConeGeometry(0.95, 2.3, 9), KUPFER, { pos: [s * 2.05, 6.3, -0.2], rot: [-0.05, 0, -s * 0.34], scale: [1, 1, 0.55], unten: 0.8 }); m.teil(new THREE.ConeGeometry(0.56, 1.5, 8), CREME, { pos: [s * 2.0, 6.15, 0.18], rot: [-0.05, 0, -s * 0.34], scale: [1, 1, 0.45] }); m.teil(new THREE.ConeGeometry(0.4, 0.95, 9), '#4a2c1e', { pos: [s * 2.29, 7.02, -0.2], rot: [-0.05, 0, -s * 0.34], scale: [1.02, 1, 0.6] });
      // Rohre zu den Glaskapseln
      linie(m, [[s * 2.6, 4.7, -0.5], [s * 3.9, 5.2, -0.5], [s * 4.6, 5.2, -0.5], [s * 4.75, 4.7, -0.5]], 0.42, MESSING); linie(m, [[s * 2.8, 1.5, -0.4], [s * 4.1, 1.2, -0.4]], 0.5, STAHL);
      m.rund(1.0, 1.15, 0.9, STAHL, [s * 4.75, 0.45, -0.5], undefined, 0.75); reif(m, 0.98, 0.12, MESSING, [s * 4.75, 0.95, -0.5], [PI / 2, 0, 0], undefined, 12); m.rund(0.6, 1.0, 0.5, MESSING, [s * 4.75, 4.1, -0.5]); tupfer(m, 0.24, ROSA, [s * 4.75, 4.45, -0.5]);
    }
    for (let i = 0; i < 9; i++) { const w = 0.9 + i * 0.55; niete(m, 0.12, '#ffe6a8', [Math.sin(w) * 2.98, 2.2, Math.cos(w) * 2.6]); }
    // Cockpit
    m.rund(1.5, 1.75, 0.8, STAHL, [0, 6.35, 0.1], undefined, 0.8); reif(m, 1.5, 0.15, MESSING, [0, 6.78, 0.1], [PI / 2, 0, 0], undefined, 14); m.rund(1.4, 1.4, 0.05, '#2c2440', [0, 6.72, 0.1]);
    m.rundkasten(0.9, 0.3, 0.3, 0.06, DUNKEL, [0, 6.95, 1.25], [-0.5, 0, 0]); for (let i = 0; i < 3; i++) niete(m, 0.075, [NEON, '#ffd23e', ROSA][i], [(i - 1) * 0.25, 7.1, 1.33]);
    // Ringe um die Klappe
    reif(m, 0.98, 0.16, MESSING, [0, 1.35, 3.02], undefined, undefined, 14); m.rund(0.92, 0.92, 0.5, '#2a1410', [0, 1.35, 2.8], [PI / 2, 0, 0]);
  }));
  // Brauen: böse im Kampf, danach müde mit halb geschlossenen Lidern
  st.form('ro-boese', () => male((m) => { for (const s of [-1, 1]) m.balken([s * 0.42, 4.72, 2.52], [s * 1.75, 5.12, 1.98], 0.26, '#7a3a1c', 0.2); }));
  st.form('ro-muede', () => male((m) => { for (const s of [-1, 1]) { m.balken([s * 0.5, 5.2, 2.36], [s * 1.8, 4.86, 1.98], 0.24, '#7a3a1c', 0.2); m.teil(new THREE.SphereGeometry(0.62, 12, 5, 0, PI * 2, 0, PI * 0.5), KUPFER, { pos: [s * 1.13, 4.2, 2.36], rot: [0.12, 0, 0], scale: [0.95, 1.1, 0.5], unten: 0.8 }); } }));
  st.form('ro-trichter', () => male((m) => { m.rund(1.0, 0.7, 0.9, MESSING, [0, 0.45, 0]); m.rund(2.1, 1.0, 1.5, KUPFER, [0, 1.6, 0], undefined, 0.75); reif(m, 2.1, 0.14, MESSING, [0, 2.35, 0], [PI / 2, 0, 0], undefined, 14); for (let i = 0; i < 8; i++) { const w = i * 2.4, r = i ? 0.75 + (i % 3) * 0.32 : 0; tupfer(m, 0.5, i % 3 ? GOLDEI : '#ffdc6a', [Math.sin(w) * r, 2.5 - r * 0.16 + (i ? 0 : 0.35), Math.cos(w) * r], [0.86, 1.12, 0.86]); } }));
  // Schnauze: das Kanonenrohr, zeigt nach +z
  st.form('ro-schnauze', () => male((m) => { m.teil(kugel(1.05, 20), CREME, { pos: [0, 0, 0.1], scale: [1, 0.92, 0.9], unten: 0.86 }); m.rund(0.72, 0.98, 1.5, CREME, [0, 0, 0.95], [PI / 2, 0, 0]); reif(m, 0.76, 0.16, MESSING, [0, 0, 1.68], undefined, undefined, 14); reif(m, 0.95, 0.09, MESSING, [0, 0, 0.5], undefined, undefined, 14); m.rund(0.62, 0.62, 0.1, '#241712', [0, 0, 1.7], [PI / 2, 0, 0]); m.kugel(0.36, '#2a1d18', [0, 0.86, 1.62], [1.25, 0.85, 0.9]); tupfer(m, 0.09, '#ffffff', [0.14, 1.06, 1.86]); }));
  st.form('ro-hitze', () => male((m) => { m.rund(0.64, 0.64, 0.12, '#ffb52e', [0, 0, 1.73], [PI / 2, 0, 0]); m.rund(0.36, 0.36, 0.14, '#fff3b0', [0, 0, 1.73], [PI / 2, 0, 0]); for (const z of [0.72, 0.98, 1.24]) reif(m, 0.98 - (z - 0.2) * 0.17, 0.06, GLUT, [0, 0, z], undefined, undefined, 12); }), neon);
  st.form('ro-klappe', () => male((m) => { m.rund(0.95, 0.95, 0.16, KUPFER, [0, 0.95, 0], [PI / 2, 0, 0]); reif(m, 0.72, 0.09, MESSING, [0, 0.95, 0.09], undefined, undefined, 12); m.kasten(0.16, 0.9, 0.08, MESSING, [0, 0.95, 0.1]); m.kasten(0.9, 0.16, 0.08, MESSING, [0, 0.95, 0.1]); m.rund(0.13, 0.13, 1.3, DUNKEL, [0, 0, 0], [0, 0, PI / 2]); }));
  st.form('ro-glut', () => male((m) => { m.rund(0.86, 0.86, 0.1, GLUT, [0, 0, 0], [PI / 2, 0, 0]); m.rund(0.6, 0.6, 0.12, '#ffc24a', [0, 0, 0], [PI / 2, 0, 0]); m.rund(0.3, 0.3, 0.14, '#fff5c0', [0, 0, 0], [PI / 2, 0, 0]); }), neon);
  st.form('ro-lichter', () => male((m) => { reif(m, 3.95, 0.09, NEON, [0, 0.5, 0], [PI / 2, 0, 0], undefined, 20); reif(m, 1.72, 0.06, NEON, [0, 6.2, 0.1], [PI / 2, 0, 0], undefined, 14); for (const s of [-1, 1]) reif(m, 1.1, 0.07, NEON, [s * 4.75, 0.62, -0.5], [PI / 2, 0, 0], undefined, 12); }), neon);
  st.form('ro-eier', () => male((m) => { for (const s of [-1, 1]) for (let i = 0; i < 7; i++) { const w = i * 2.3, r = i % 3 ? 0.42 : 0.1; tupfer(m, 0.36, i % 2 ? GOLDEI : '#ffdc6a', [s * 4.75 + Math.sin(w) * r, 1.4 + Math.floor(i / 3) * 0.8 + (i % 3) * 0.1, -0.5 + Math.cos(w) * r], [0.86, 1.14, 0.86]); } }));
  st.form('ro-glas', () => male((m) => { for (const s of [-1, 1]) { m.teil(new THREE.CylinderGeometry(0.92, 0.92, 2.9, 16, 1, true), '#bfeaff', { pos: [s * 4.75, 2.4, -0.5] }); m.kasten(0.12, 2.5, 0.03, '#ffffff', [s * 4.75 - 0.42, 2.4, 0.34]); } }), glasig(0.2));
  // ---------- Formen: Geschosse, Kessel, Hebel, Laser ----------
  st.form('ro-ball', () => male((m) => { m.kugel(0.62, '#f2f8ff', [0, 0, 0], undefined, '#9dbce6'); tupfer(m, 0.24, '#ffffff', [0.3, 0.34, 0.3]); tupfer(m, 0.2, '#c6dbf5', [-0.36, 0.1, 0.36]); }));
  st.form('ro-kapsel', () => male((m) => { m.teil(new THREE.IcosahedronGeometry(0.72, 0), '#9be2ff', { flach: true }); m.teil(new THREE.IcosahedronGeometry(0.42, 0), '#e8faff', { pos: [0.24, 0.3, 0.3], flach: true }); }));
  st.form('ro-kessel', () => male((m) => { m.rund(1.25, 1.35, 1.6, KUPFER, [0, 0.95, 0], undefined, 0.72); reif(m, 1.33, 0.12, MESSING, [0, 0.3, 0], [PI / 2, 0, 0], undefined, 20); reif(m, 1.27, 0.12, MESSING, [0, 1.62, 0], [PI / 2, 0, 0], undefined, 20); m.rund(1.12, 1.12, 0.06, '#2a1410', [0, 1.76, 0]); m.rund(0.42, 0.42, 0.12, CREME, [0, 0.98, 1.3], [PI / 2, 0, 0]); reif(m, 0.44, 0.07, MESSING, [0, 0.98, 1.36], undefined, undefined, 14); m.kasten(0.06, 0.34, 0.04, '#e5383b', [0.08, 1.06, 1.38], [0, 0, -0.5]); }));
  st.form('ro-deckel', () => male((m) => { m.teil(new THREE.SphereGeometry(1.24, 16, 5, 0, PI * 2, 0, PI / 2), MESSING, { scale: [1, 0.36, 1], unten: 0.75 }); reif(m, 1.22, 0.1, STAHL, [0, 0.03, 0], [PI / 2, 0, 0], undefined, 18); m.rund(0.16, 0.2, 0.2, STAHL, [0, 0.5, 0]); m.kugel(0.24, '#e5383b', [0, 0.7, 0]); }));
  st.form('ro-sockel', () => male((m) => { m.rund(1.3, 1.45, 5, STAHL, [0, -2.5, 0], undefined, 0.7); m.rund(1.42, 1.42, 0.24, MESSING, [0, -0.13, 0]); m.rund(1.22, 1.22, 0.05, '#c9c3e6', [0, 0.0, 0]); for (let i = 0; i < 4; i++) { const w = i * PI / 2 + PI / 4; m.kasten(0.12, 2.4, 0.1, NEON, [Math.sin(w) * 1.36, -1.7, Math.cos(w) * 1.36], [0, w, 0]); } m.rundkasten(0.7, 0.5, 0.5, 0.08, DUNKEL, [0, 0.25, -0.7]); }));
  st.form('ro-hebel', () => male((m) => { m.rund(0.08, 0.1, 1.2, '#cfd4e6', [0, 0.6, 0]); m.kugel(0.26, '#e5383b', [0, 1.28, 0]); tupfer(m, 0.08, '#ffffff', [0.09, 1.38, 0.18]); }));
  st.form('ro-pfeil', () => male((m) => { m.kegel(0.46, 0.66, SIGNAL, [0, 0.33, 0], [PI, 0, 0]); m.rund(0.18, 0.18, 0.66, SIGNAL, [0, 0.92, 0]); }), neon);
  for (const [n, a, b] of [['ro-tief', '#ffb21e', '#fff6c0'], ['ro-hoch', '#ff4fae', '#ffd9ef']]) st.form(n, () => male((m) => { m.teil(new THREE.CylinderGeometry(0.2, 0.2, 1, 8, 1, true), a, { pos: [0, 0, 0.5], rot: [PI / 2, 0, 0] }); m.teil(new THREE.CylinderGeometry(0.09, 0.09, 1, 6, 1, true), b, { pos: [0, 0, 0.5], rot: [PI / 2, 0, 0] }); }), glasig(0.8, { side: THREE.DoubleSide }));
  st.form('ro-streif', () => male((m) => m.kasten(0.7, 0.01, 1, '#ffe08a', [0, 0, 0.5])), glasig(0.35));
  st.form('ro-duese', () => male((m) => { m.rundkasten(0.62, 1.15, 0.6, 0.08, DUNKEL, [0, 0.72, 4.05]); m.kugel(0.2, '#ffd23e', [0, 0.42, 4.36]); m.kugel(0.2, ROSA, [0, 1.06, 4.36]); }));
  st.form('ro-warm', () => male((m) => { for (const [r, y, f] of [[1, 0.0, '#ffb347'], [0.965, 0.5, '#ffe08a'], [0.93, 0.0, '#ff8f5a']]) m.teil(new THREE.TorusGeometry(r, 0.035, 5, 48), f, { pos: [0, y * 0.06, 0], rot: [PI / 2, 0, 0] }); m.teil(new THREE.RingGeometry(0.55, 0.96, 48, 1), '#ffd27a', { rot: [-PI / 2, 0, 0], pos: [0, 0.01, 0] }); }), glasig(0.75, { side: THREE.DoubleSide }));
  // ---------- Formen: Dach, das taut und blüht ----------
  const FLECK = [[-9, 5.5, 2.4], [9.6, 6.6, 2.1], [-11, -1, 1.8], [3.4, 11, 2.2], [-4.4, 10.4, 1.7], [11.2, -2.6, 1.6], [-7.6, -8.4, 2.6], [8, -9, 2.4]];
  st.form('ro-schnee', () => male((m) => { m.art = 'schnee'; FLECK.forEach(([x, z, r], i) => { if (kunst) { m.teil(wehe(r * 1.04, i, 0.42), '#eef4fc', { pos: [x, -0.03, z] }); return; } for (let j = 0; j < 4; j++) { const w = j * 1.9 + i, q = j ? r * 0.5 : 0; m.teil(new THREE.SphereGeometry(r * (j ? 0.55 : 0.8), 10, 4, 0, PI * 2, 0, PI / 2), j % 2 ? '#eaf2fc' : '#ffffff', { pos: [x + Math.sin(w) * q, 0, z + Math.cos(w) * q], scale: [1, 0.12, 1] }); } }); }));
  st.form('ro-blumen', () => male((m) => { FLECK.forEach(([x, z, r], i) => { m.teil(new THREE.SphereGeometry(r, 12, 3, 0, PI * 2, 0, PI / 2), i % 2 ? '#8ed15a' : '#7cc650', { pos: [x, 0, z], scale: [1, 0.09, 1] }); for (let j = 0; j < 9; j++) { const w = j * 2.4 + i, q = Math.sqrt((j + 0.5) / 9) * r * 0.85, px = x + Math.sin(w) * q, pz = z + Math.cos(w) * q, h = 0.42 + (j % 3) * 0.12; m.rund(0.035, 0.045, h, '#5fae48', [px, h / 2 + 0.05, pz]); m.teil(new THREE.SphereGeometry(0.17, 6, 4), ['#ff8fc0', '#ffd84a', '#ffffff', '#ff9a5a'][(i + j) % 4], { pos: [px, h + 0.1, pz], scale: [1, 0.6, 1] }); m.teil(new THREE.SphereGeometry(0.07, 5, 3), '#f5a623', { pos: [px, h + 0.2, pz] }); } }); }));

  // ---------- Dach und Stadt (fest) ----------
  const M = k.welt.maler, dach = addCylinder(S, 0, 0, R + 1.2, 0, -8); void dach;
  M.rund(R + 0.9, R + 0.5, 1, '#7d7aa6', [0, -0.5, 0]); M.rund(R - 0.6, R - 0.6, 0.04, '#a9a4cf', [0, 0.01, 0]); M.rund(R - 3.6, R - 3.6, 0.04, '#9691c0', [0, 0.03, 0]); M.rund(5.6, 5.6, 0.04, '#b9b3dc', [X, 0.053, Z]); M.rund(R + 0.3, R - 3, 7, '#5f5b86', [0, -4.5, 0], undefined, 0.6);
  if (kunst) { // "hoch": Platten in zwei Tönen, eingelassene Leuchtringe, Messingband und Nieten
    for (let i = 0; i < 16; i++) for (let j = 0; j < 2; j++) { const a = j ? R - 3.52 : 5.75, b = j ? R - 0.72 : R - 3.72, w = (i + 0.03) / 16 * PI * 2; if ((i + j) % 2) M.teil(new THREE.RingGeometry(a, b, 6, 1, w - PI / 2, 0.94 / 16 * PI * 2), j ? '#8a83c0' : '#7d76b4', { pos: [0, 0.056 - j * 0.02, 0], rot: [-PI / 2, 0, 0] }); }
    M.art = 'licht'; M.teil(new THREE.TorusGeometry(R - 0.66, 0.045, 6, 96), NEON, { pos: [0, 0.03, 0], rot: [PI / 2, 0, 0] }); M.teil(new THREE.TorusGeometry(R - 3.62, 0.04, 6, 80), '#ff9ae0', { pos: [0, 0.045, 0], rot: [PI / 2, 0, 0] }); M.art = undefined;
    M.teil(new THREE.RingGeometry(R - 3.5, R - 3.28, 80, 1), MESSING, { pos: [0, 0.048, 0], rot: [-PI / 2, 0, 0] }); for (let i = 0; i < 48; i++) { const w = i / 48 * PI * 2; M.rund(0.05, 0.05, 0.03, '#d8d3f2', [Math.sin(w) * (R - 0.98), 0.045, Math.cos(w) * (R - 0.98)]); }
    for (let i = 0; i < 30; i++) { const w = i / 30 * PI * 2 + 0.12, q = R + 0.2, g = 0.3 + (i * 7 % 5) * 0.09; if (i % 5 === 1) M.teil(wehe(1.15 + g, i, 0.5), '#eef4fc', { pos: [Math.sin(w) * (q - 0.5), -0.02, Math.cos(w) * (q - 0.5)], rot: [0, w, 0], scale: [1.5, 1, 0.62], art: 'schnee' }); } } // Schnee sammelt sich am Geländer
  for (let i = 0; i < 16; i++) { const w = i / 16 * PI * 2; M.kasten(0.12, 0.03, 3.0, '#c9c4ea', [Math.sin(w) * (R - 2.1), 0.035, Math.cos(w) * (R - 2.1)], [0, w, 0]); }
  for (let i = 0; i < 26; i++) { const w = i / 26 * PI * 2, x = Math.sin(w) * (R + 0.45), z = Math.cos(w) * (R + 0.45), v = (i + 1) / 26 * PI * 2; M.rund(0.13, 0.17, 0.95, DUNKEL, [x, 0.45, z]); M.kugel(0.17, MESSING, [x, 0.98, z]); M.balken([x, 0.8, z], [Math.sin(v) * (R + 0.45), 0.8, Math.cos(v) * (R + 0.45)], 0.12, MESSING, 0.12, true); }
  const zuf = ((s) => () => (s = (s * 16807) % 2147483647) / 2147483647)(4711), LICHT = [];
  const turm = (x, z, b, h, art) => { const f = (kunst ? ['#6f8fd8', '#a598d8', '#5fa0b8', '#c084bc', '#8f88c8', '#c79aa0', '#6a78cc'] : ['#8f88c8', '#a598d8', '#7f86c6', '#b7a4de'])[art % (kunst ? 7 : 4)], w = Math.atan2(x, z), y0 = -30; M.ab(x, 0, z, w + (art % 3) * 0.3); M.kasten(b, h - y0, b * 0.86, f, [0, (h + y0) / 2, 0], undefined, 0.6); if (art % 3 === 0) { M.kasten(b * 0.7, h * 0.3 + 3, b * 0.6, ton(f, 1.1), [0, h + h * 0.15 + 1.5, 0]); M.kegel(b * 0.12, 6, MESSING, [0, h * 1.3 + 6, 0]); } else if (art % 3 === 1) { M.kugel(b * 0.44, ton(f, 1.12), [0, h, 0], [1, 0.8, 0.86]); M.rund(0.12, 0.2, 5, DUNKEL, [0, h + b * 0.35 + 2, 0]); } else M.rund(b * 0.3, b * 0.5, 2.4, ton(f, 0.85), [0, h + 1.2, 0]);
    if (kunst) { const t = b * 0.86; for (const [sx, sz] of [[-1, -1], [-1, 1], [1, -1], [1, 1]]) M.kasten(b * 0.1, h + 30.42, b * 0.1, ton(f, 1.12), [sx * (b * 0.45 + 0.14), (h - 29.62) / 2, sz * (t / 2 - b * 0.05 + 0.14)], undefined, 0.6); for (let j = 0; j < 15; j++) M.kasten(b + 0.24, j % 5 ? 0.16 : 0.42, t + 0.24, ton(f, j % 5 ? 0.92 : 1.2), [0, h - 0.6 - j * 1.9, 0]); M.kasten(b + 0.5, 0.5, t + 0.5, ton(f, 1.24), [0, h + 0.05, 0]); for (let i = 0; i < 3; i++) M.kasten(b * 0.14, 0.7 + (i + art) % 3 * 0.3, b * 0.12, ton(f, 0.75), [(i - 1) * b * 0.3, h + 0.6, t * 0.36]); } // "hoch": Ecksäulen, Geschossbänder und Dachkante
    if (kunst && art % 3 === 0) { const B1 = b * 0.7, T1 = b * 0.6, h1 = h * 0.3 + 3, n = Math.max(3, Math.floor(B1 / 0.95)), nt = Math.max(2, Math.floor(T1 / 0.95)); for (let j = 0; j < Math.floor((h1 - 0.9) / 1.5); j++) { const y = h + 1.2 + j * 1.5; M.kasten(B1 + 0.14, 0.12, T1 + 0.14, ton(f, 0.92), [0, y + 0.75, 0]); const farb = (a) => ['#ffd890', '#ffe0a0', '#bfe6ff', '#5a4f96', '#4b4486', '#5a4f96', '#4b4486'][a % 7]; for (let i = 0; i < n; i++) M.kasten(0.46, 0.95, T1 + 0.08, farb(i * 5 + j * 3 + art), [(i - (n - 1) / 2) * 0.95, y, 0]); for (let i = 0; i < nt; i++) M.kasten(B1 + 0.08, 0.95, 0.46, farb(i * 3 + j * 5 + art), [0, y, (i - (nt - 1) / 2) * 0.95]); } M.kasten(B1 + 0.4, 0.4, T1 + 0.4, ton(f, 1.24), [0, h + h1, 0]); }
    M.ab();
    const q = w + (art % 3) * 0.3; for (const s of [-1, 1]) LICHT.push([x, z, q, s * b * 0.36, h, art, -1, b]); };
  for (let i = 0; i < 30; i++) { const w = i / 30 * PI * 2 + zuf() * 0.12, r = 34 + (i % 3) * 13 + zuf() * 6, hinten = Math.cos(w) < 0; turm(Math.sin(w) * r, Math.cos(w) * r, 5.5 + zuf() * 4, (hinten ? 4 : -9) + zuf() * 13 + (i % 3) * 3, i); }
  st.form('ro-neon', () => male((m) => { for (const [x, z, w, s, h, art, , b] of LICHT) { m.ab(x, 0, z, w + PI); const v = b * 0.43 + 0.08, f = [NEON, ROSA, '#b48cff', '#ffd86a'][art % 4]; m.kasten(0.35, 11, 0.12, f, [s, h - 7, v]); for (let i = 0; i < 3; i++) if ((i + art) % 2) m.kasten(b * 0.5, 0.45, 0.12, i % 2 ? '#fff0b8' : f, [0, h - 3.5 - i * 3, v]); if (kunst && s > 0) { const sp = Math.max(4, Math.floor(b * 0.62 / 0.78)), an = (i, j) => (i * 7 + j * 13 + art * 5) % 11; for (let j = 0; j < 14; j++) for (let i = 0; i < sp; i++) { const a = an(i, j), x = (i - (sp - 1) / 2) * 0.78, y = h - 1.55 - j * 1.9; m.kasten(0.5, 1.2, 0.06, a < 4 ? ['#d8a860', '#e0b070', '#8fb7d8', '#c890d0'][a] : a < 7 ? '#5a4f96' : '#4b4486', [x, y, v - 0.05]); } } } m.ab(); for (let i = 0; i < 13; i++) { const w = i / 13 * PI * 2; m.kasten(3.2, 0.14, 0.1, i % 2 ? NEON : ROSA, [Math.sin(w) * (R + 0.92), -0.35, Math.cos(w) * (R + 0.92)], [0, w, 0]); } }), neon);
  // Zwei große Bildschirme mit Rotpelz' Gesicht. Gesicht 0: zufrieden, 1: erschrocken, 2: warm
  const schirm = (m, art) => { m.kasten(9, 7, 0.3, art === 2 ? '#ffb86a' : '#e85aa8', [0, 0, 0]); m.kasten(8.4, 6.4, 0.32, art === 2 ? '#ffe0a0' : kunst ? '#8a2a86' : '#ff8cc4', [0, 0, 0.02]); if (kunst && art !== 2) for (let i = 0; i < 9; i++) m.kasten(8.4, 0.09, 0.02, '#b03a9c', [0, -2.9 + i * 0.72, 0.19]); const f = art === 2 ? '#f08a3c' : kunst ? '#ff7a34' : '#e8553c', z = 0.24, du = '#5a1e3c'; m.teil(new THREE.CircleGeometry(2.1, 20), f, { pos: [0, -0.35, z], scale: [1.15, 0.9, 1] }); for (const s of [-1, 1]) { m.teil(new THREE.CircleGeometry(1.15, 3, PI / 2), f, { pos: [s * 1.6, 1.55, z], rot: [0, 0, -s * 0.35], scale: [0.8, 1.25, 1] }); m.teil(new THREE.CircleGeometry(0.85, 14), '#ffe9cc', { pos: [s * 0.95, -1.15, z + 0.03], scale: [1.1, 0.8, 1] }); if (art === 2) for (const t of [-1, 1]) m.kasten(0.42, 0.14, 0.02, du, [s * 0.95 + t * 0.16, 0.12, z + 0.06], [0, 0, -t * 0.7]); else m.teil(new THREE.CircleGeometry(art ? 0.4 : 0.3, 12), du, { pos: [s * 0.95, 0.1, z + 0.05] }); m.kasten(0.95, 0.17, 0.02, du, [s * 0.98, art ? 0.85 : 0.58, z + 0.06], [0, 0, art === 1 ? -s * 0.35 : art === 2 ? -s * 0.15 : s * 0.4]); } m.teil(new THREE.CircleGeometry(0.28, 10), du, { pos: [0, -0.7, z + 0.08], scale: [1.2, 0.85, 1] }); for (let i = 0; i < 4; i++) { const x0 = (i - 2) * 0.36, x1 = (i - 1) * 0.36, y = (x) => -1.35 + (art === 1 ? -1 : 1) * x * x * 0.45; m.balken([x0, y(x0), z + 0.08], [x1, y(x1), z + 0.08], 0.13, du, 0.02); } };
  for (const i of [0, 1, 2]) st.form('ro-schirm' + i, () => male((m) => schirm(m, i)), neon);
  const schirme = [[-21, 9.5, -25, 0.55], [22, 8.5, -24, -0.6]].map(([x, y, z, w]) => { M.ab(x, y, z, w); M.kasten(9.8, 7.8, 0.6, DUNKEL, [0, 0, -0.36]); M.kasten(1.2, 40, 1.2, STAHL, [0, -23, -0.6]); M.ab(); return [0, 1, 2].map((i) => { const n = immer(st.neu('ro-schirm' + i)); n.position.set(x, y, z); n.rotation.y = w; n.visible = !i; return n; }); });
  immer(st.neu('ro-neon'));
  st.form('ro-scheibe', () => male((m) => { m.kugel(1.6, '#a8a2d6', [0, 0, 0], [1, 0.26, 1]); m.kugel(0.7, '#bff0ff', [0, 0.32, 0], [1, 0.7, 1]); for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2; m.kugel(0.13, i % 2 ? NEON : ROSA, [Math.sin(w) * 1.35, -0.12, Math.cos(w) * 1.35]); } })); const scheiben = [0, 1, 2].map(() => immer(st.neu('ro-scheibe')));

  // ---------- Winterecke auf der Alm (nur im Schlussbild sichtbar, Signal "alm") ----------
  const AL = d.alm || [0, 120];
  st.form('ro-alm', () => male((m) => {
    m.rund(16, 17, 1, '#d6e8fb', [0, -0.5, 0]); for (let i = 0; i < 15; i++) { const w = -1.75 + i * 0.25; m.teil(new THREE.ConeGeometry(9 + (i % 3) * 3, 14 + (i % 4) * 5, 7), i % 2 ? '#8fa6c9' : '#9fb4d4', { pos: [Math.sin(w) * 27, 3, -Math.cos(w) * 27], rot: [0, i, 0], flach: true }); m.teil(new THREE.ConeGeometry(4 + (i % 3) * 1.3, 6.4 + (i % 4) * 2.2, 7), '#dcebfb', { pos: [Math.sin(w) * 27, 7.2 + (i % 4) * 1.6, -Math.cos(w) * 27 + 0.2], rot: [0, i, 0], flach: true }); }
    // Rodelhang
    m.teil(new THREE.BoxGeometry(5, 0.6, 9), '#e4f0fd', { pos: [4.2, 1.35, -1.6], rot: [0.32, 0, 0], unten: '#d5e3f4' }); m.rundkasten(5, 3, 3.4, 0.3, '#e4f0fd', [4.2, 1.35, -7.4]);
    // Hütte
    m.ab(-5, 0, -4.5, 0.5); for (let i = 0; i < 6; i++) m.kasten(4.6, 0.46, 3.6, ton('#a8703f', i % 2 ? 0.94 : 1.06), [0, 0.23 + i * 0.44, 0]); for (const s of [-1, 1]) { m.kasten(5.6, 0.26, 2.9, '#7a4e2c', [0, 3.35, s * 1.12], [s * 0.62, 0, 0]); m.kasten(5.8, 0.36, 3, '#ffffff', [0, 3.62, s * 1.16], [s * 0.62, 0, 0]); m.kasten(0.9, 0.9, 0.1, '#5c3a20', [s * 1.4, 1.6, 1.82]); m.kasten(0.7, 0.7, 0.12, '#ffd97a', [s * 1.4, 1.6, 1.84]); } m.kasten(1, 1.9, 0.1, '#e07b3a', [0, 0.95, 1.82]); m.kugel(0.08, MESSING, [0.32, 0.95, 1.9]); m.rundkasten(0.6, 1.5, 0.6, 0.06, '#8b94a6', [1.4, 4.4, -0.6]);
    m.ab(-8.5, 0, 1.2); for (const [x, z, g] of [[0, 0, 1.2], [18, -6, 1.5], [16.6, 1.6, 1.1], [2.6, -9, 1.6], [10, -12, 1.7]]) { m.rund(0.22 * g, 0.3 * g, g, '#7a5236', [x, g * 0.4, z]); for (let i = 0; i < 4; i++) { m.kegel((1.35 - i * 0.28) * g, 1.3 * g, i % 2 ? '#3f8a5a' : '#357a50', [x, (1.3 + i * 0.75) * g, z]); m.kegel((0.95 - i * 0.2) * g, 0.7 * g, '#ffffff', [x, (1.75 + i * 0.75) * g, z]); } } m.ab();
  }));
  st.form('ro-schlitten', () => male((m) => { for (const s of [-1, 1]) { m.kasten(0.08, 0.1, 1.5, '#c8402c', [s * 0.32, 0.08, 0]); m.balken([s * 0.32, 0.1, 0.72], [s * 0.32, 0.4, 0.95], 0.09, '#c8402c', 0.08); } for (let i = 0; i < 3; i++) m.kasten(0.24, 0.07, 1.3, i % 2 ? '#d9a566' : '#c9925a', [(i - 1) * 0.26, 0.3, -0.05]); }));
  { const b = addCylinder(S, AL[0], AL[1], 16, 0, -3); b.luftig = true; }
  const alm = immer(st.neu('ro-alm')); alm.position.set(AL[0], 0, AL[1]); alm.visible = false;
  const schlitten = [0, 1, 2].map(() => { const n = immer(st.neu('ro-schlitten')), q = immer(st.neu('kueken', n)); q.position.set(0, 0.33, -0.1); q.scale.setScalar(1.15); n.visible = false; return n; });

  // ---------- Körper ----------
  { const u = addCylinder(S, X, Z, 3.85 * G, 0.8 * G, -1), l = addCylinder(S, X, Z, 3.0 * G, 7, 0); l.glatt = u.luftig = true; for (const s of [-1, 1]) { const c = addCylinder(S, X + s * 4.75 * G, Z - 0.5, 1.02, 5, 0); c.glatt = true; } }
  const kessel = d.kessel.map((q, i) => { const n = immer(st.neu('ro-kessel')), o = immer(st.neu('ro-deckel')), s = addCylinder(S, q.x, q.z, 1.3, 1.9, 0); s.luftig = true; n.position.set(q.x, 0, q.z); n.rotation.y = -q.x * 0.05; o.position.set(q.x, 1.78, q.z); M.balken([q.x, 0.7, q.z], [X + Math.sign(q.x) * 2.4, 1.2, Z + 0.6], 0.42, STAHL, 0.42, true); return { ...q, i, n, o, platt: 0, h: 0 }; });
  const H = d.hebel, sockel = immer(st.neu('ro-sockel')), hebel = immer(st.neu('ro-hebel', sockel)), hs = beweglich(S, addCylinder(S, H.x, H.z, 1.42, H.h, H.h - 6)); hs.glatt = true; hebel.position.set(0, 0.4, -0.7); let hoch = H.h; sockel.position.set(H.x, H.h, H.z);
  const kapsitz = beweglich(S, addCylinder(S, X, Z + 3.5, 0.9, -50, -51)); kapsitz.luftig = true; // offene Klappe als Trittbrett

  // ---------- Schneereihen ----------
  const drin = (x, z, rand = 0.6) => Math.hypot(x, z) < R - rand && Math.hypot(x - X, z - Z) > 4.2, C = 2.1;
  const ball = (x, z, dauer) => B.wirf('ro-ball', [X + schwenk * 1.6, 2.8, Z + 3.8], [x, undefined, z], dauer, { schaden: d.schaden || 10, r: 1.0, puff: 'schnee', klang: 'eitreffer', g: 14, gr: 1.25 });
  let schwenk = 0, stoss = 0, reihen = [];
  // quer: Reihen vor, auf und hinter den Figuren, jede mit einer Lücke. längs: drei Spuren auf eine Figur zu.
  const salve = (art) => {
    const l = spielende(k); if (!l.length) return; const f = l[Math.floor(k.zufall() * l.length)], p = P();
    if (art === 'quer') { const z0 = Math.max(-1, Math.min(8.5, f.body.z)), L = l.map((g) => Math.max(-9, Math.min(9, g.body.x + (k.zufall() - 0.5) * p.luecke))); for (let i = 0; i < 3; i++) { const z = z0 + (i - 1) * 3; reihen.push({ t: i * p.abstand, tu: () => { for (let x = -12.6; x <= 12.7; x += C) if (drin(x, z) && !L.some((q) => Math.abs(q - x) < C * (p.spalt || 0.95))) ball(x, z, p.flug); } }); } }
    else { const x0 = Math.max(-9, Math.min(9, f.body.x)); for (let i = 0; i < 6; i++) { const z = -2.2 + i * 2.4; reihen.push({ t: i * p.abstand * 0.42, tu: () => { for (const s of [-1, 0, 1]) if (drin(x0 + s * C, z)) ball(x0 + s * C, z, p.flug); } }); } }
  };

  // ---------- Frostlinge ----------
  const frostlinge = [];
  const setzeFrostling = (x, z) => { let g = frostlinge.find((q) => !q.an && q.tot <= 0); if (!g) { g = k.gegner.neu({ art: 'frostling', x, z, y: 0, einmal: true, herz: 0, sicht: 40, takt: 1e9 }); frostlinge.push(g); } else { g.an = true; g.tot = 0; g.x = g.x0 = x; g.z = g.z0 = z; g.y = 0; g.node.visible = true; g.node.scale.setScalar(1); } st.setze(g.node, g.x, g.y, g.z, g.w, true); g.gezaehlt8 = false; k.partikel.puff('eis', x, 0.6, z, { faktor: 1.4 }); k.klang('eisbruch', x, z); };
  let werfer = null, wurfT = 1.5; const reihum = (dt) => { // reihum: einer bläht sich auf, dann wirft er (Schneebälle frieren fest, deshalb nie zwei zugleich)
    for (const g of frostlinge) g.d.takt = 1e9; const l = frostlinge.filter((g) => g.an); if (!l.length) { werfer = null; wurfT = 1.5; return; } wurfT -= dt; if (werfer && !werfer.an) werfer = null;
    if (wurfT < 0.6 && !werfer) { const n = l.filter((g) => g !== B.letzterWerfer); werfer = (n.length ? n : l)[Math.floor(k.zufall() * (n.length || l.length))]; k.klang('tick', werfer.x, werfer.z); }
    for (const g of l) g.node.scale.setScalar(g === werfer ? 1 + (0.6 - Math.max(0, wurfT)) * 0.7 : 1); if (wurfT <= 0 && werfer) { werfer.d.takt = 0; B.letzterWerfer = werfer; werfer.node.scale.setScalar(1); werfer = null; wurfT = d.frostTakt || 2.6; } };
  const lebt = () => frostlinge.filter((g) => g.an).length, frostWeg = () => { for (const g of frostlinge) if (g.an) { g.an = false; g.tot = -1; g.node.visible = false; g.gezaehlt8 = true; k.partikel.puff('eis', g.x, 0.6, g.z); } };

  // ---------- Klappe, Hebel, Laser ----------
  let auf = 0, klappe = 0, dank = 0, warm = 0; const oeffne = (sek) => { if (auf <= 0) { k.klang('tor', X, Z + 3); k.partikel.puff('feuer', X, 1.4, Z + 3.4); } auf = sek; };
  const bereit = () => B.zustand === 'laser' && B.zeit > (P().hebelAb || 0); const offen = () => auf > 0 && klappe > 0.7, dritte = () => B.zustand === 'laser' || B.zustand === 'letzter', hat = (art) => k.figuren.some((f) => f.art === art);
  B.nutzbar = (f) => (bereit() && auf < 1.5 && Math.hypot(f.body.x - H.x, f.body.z - H.z) < 1.5 && f.body.y > hoch - 0.4 ? 'Hebel ziehen!' : null);
  B.nutze = (f) => { if (!B.nutzbar(f)) return; f.zeige('benutzen', 0.5); k.klang('schalter'); k.partikel.puff('stern', H.x, hoch + 1.6, H.z - 0.7); k.wackle(0.12); dank = Math.max(dank, 0.6); oeffne(P().offen); B.sage('@frostomat.hebel', 1.8); };
  B.ziele = (fn) => { if (offen()) fn(X, 1.35, Z + 2.9, 6); };
  const treffbar = () => offen() && B.hp > 0 && B.blinkt <= 0 && ['offen', 'laser', 'letzter'].includes(B.zustand);
  B.treffer = (art, x, y, z, wer) => {
    if (Math.hypot(x - X, z - Z - 2.9) < 1.3 && y > 0.3 && y < 3 && (art === 'ei' || art === 'wirbel')) { if (treffbar()) { k.partikel.puff('feuer', X, 1.5, Z + 3.6, { faktor: 1.6 }); B.getroffen(wer); return true; } if (art === 'ei') { k.klang('schalteraus', x, z); return true; } }
    return art === 'ei' && Math.hypot(x - X, z - Z) < 3 && y < 6.5;
  };
  const strahlen = []; let lw = 0, lv = 0, richtung = 1, heiss = 0, wende = 0, runde = 0;
  const laserAn = (arten) => { strahlen.length = 0; arten.forEach((h, i) => strahlen.push({ w: i / arten.length * PI * 2, hoch: h, n: null })); lw = PI / 2 - 0.35; richtung = 1; heiss = -(d.laser.warnung || 1.6); wende = P().wende || 9; runde = 0; lv = 0; k.klang('laden', X, Z + 6); }, laserAus = () => { strahlen.length = 0; };
  const strahlN = ['ro-tief', 'ro-hoch', 'ro-tief', 'ro-hoch'].map((n) => { const o = immer(st.neu(n)), s = immer(st.neu('ro-streif')); o.visible = s.visible = false; return { art: n === 'ro-hoch', o, s }; }), duesen = [0, 1].map(() => { const n = immer(st.neu('ro-duese')); n.position.set(X, 0, Z); n.visible = false; return n; });
  const laser = (dt) => {
    if (!strahlen.length) return; const p = P(), war = heiss; heiss += dt; if (war < 0 && heiss >= 0) { k.klang('laser', X, Z + 6); }
    wende -= dt; if (wende < 0) { wende = p.wende || 9; richtung = -richtung; heiss = -1.1; runde++; if (runde === 1 && p.gemischt) strahlen[1].hoch = true; k.klang('surren', X, Z + 6); }
    lv += ((heiss < 0 ? 0 : p.dreh * richtung) - lv) * Math.min(1, dt * 3); lw += lv * dt; if (heiss < 0) return;
    for (const f of spielende(k)) { const b = f.body, x = b.x - X, z = b.z - Z; for (const s of strahlen) { const w = lw + s.w, vor = x * Math.sin(w) + z * Math.cos(w), quer = Math.abs(x * Math.cos(w) - z * Math.sin(w)); if (vor < 3.6 || quer > 0.42) continue; if (s.hoch ? b.y + b.h > 0.92 && b.y < 1.3 : b.y < 0.5) k.schaden(f, d.schwer || 15, b.x - Math.cos(w) * Math.sign(lv || 1), b.z + Math.sin(w) * Math.sign(lv || 1)); } }
  };

  // ---------- Zustände ----------
  B.chancen = ['heiss', 'offen']; B.chanceJetzt = () => B.zustand === 'heiss' || offen() || (bereit() && auf <= 0); let ohneHebel = 0;
  const T = (n) => '@frostomat.' + n; let fuchsGeste = null, gesteT = 0; const geste = (g, s) => { fuchsGeste = g; gesteT = s; };
  const naechste = () => { const h = B.hp; B.wechsle(h > 4 ? 'reihen' : h > 2 ? 'kapseln' : h > 1 ? 'laser' : 'letzter'); };
  const kocht = () => kessel[B.hp === 6 ? 0 : 1];
  Object.assign(B.zustaende, {
    intro(dt, t, neu) { if (neu) { B.sage(T('intro'), 3); k.klang('lachen'); geste('jubel', 2.4); } if (t > 3) B.wechsle('reihen'); },
    reihen(dt, t, neu) { const p = P(); if (neu) { reihen = []; B.sage(T(B.hp === 6 ? 'reihen' : 'reihen2'), 1.8); } if (B.n < p.salven && t > 0.7 + B.n * p.takt) { salve(B.n % 2 === (B.hp === 6 ? 1 : 0) && B.n ? 'laengs' : 'quer'); B.n++; geste('benutzen', 0.8); } if (B.n >= p.salven && t > 0.7 + (p.salven - 1) * p.takt + p.flug + p.abstand * 3 + 0.5) B.wechsle('heiss'); },
    // Überhitzt: Die Kanone glüht, der Deckel eines Kessels tanzt
    heiss(dt, t, neu) { const q = kocht(), p = P(); if (neu) { B.sage(T('heiss'), 2.4); k.klang('stottern', X, Z + 4); geste('autsch', 1); } if (Math.floor(t / 0.7) !== B.n) { B.n = Math.floor(t / 0.7); k.klang('blase', q.x, q.z); if (B.n % 2 === 0) k.klang('klappern', q.x, q.z); k.partikel.puff('rauch', q.x, 2.3, q.z); k.partikel.puff('rauch', X, 3.6, Z + 4); } if (t > 0.3) for (const f of spielende(k)) if (B.vonOben(f, q.x, 0, q.z, 1.25, 2.35)) { q.platt = 1; k.partikel.puff('bums', q.x, 2.1, q.z); k.partikel.puff('rauch', q.x, 2.4, q.z, { faktor: 2 }); B.getroffen(f); return; } if (t > p.heiss) { B.sage(T('gekuehlt'), 1.8); naechste(); } },
    kapseln(dt, t, neu) { const p = P(); if (neu) { B.sage(T(B.hp === 4 ? 'frostlinge' : 'frostlinge2'), 2.2); frostWeg(); } if (B.n < p.frostlinge && t > 0.9 + B.n * 0.55) { const w = -1.15 + (B.n + 0.5) / p.frostlinge * 2.3 + (k.zufall() - 0.5) * 0.2, r = 9.5 + (B.n % 2) * 3; let x = X + Math.sin(w) * r, z = Z + Math.cos(w) * r; const l = Math.hypot(x, z); if (l > R - 1.5) { x *= (R - 1.5) / l; z *= (R - 1.5) / l; } B.n++; stoss = 1; k.klang('schuss', X, Z + 5); geste('benutzen', 0.5); B.wirf('ro-kapsel', [X, 2.8, Z + 3.8], [x, 0, z], 1.25, { schaden: d.schaden || 10, r: 1, puff: 'eis', klang: 'eisbruch', aufschlag: () => setzeFrostling(x, z) }); } if (B.n >= p.frostlinge && t > 0.9 + p.frostlinge * 0.55 + 1.4) B.wechsle('frostlinge'); },
    frostlinge(dt, t, neu) { void neu; if (!lebt()) { if (!B.n) { B.n = 1; B.warte = t; k.klang('kernalle'); dank = 1; } if (t > B.warte + 0.7) B.wechsle('offen'); } else if (t > 45) { frostWeg(); } },
    // Ohne Frostlinge läuft sie heiß und muss die Wärmeklappe öffnen
    offen(dt, t, neu) { const p = P(); if (neu) { B.sage(T('klappe'), 2.4); geste('autsch', 1.2); oeffne(p.offen); } if (Math.floor(t) !== B.n) { B.n = Math.floor(t); k.klang('tick', X, Z + 5); k.partikel.puff('funken', X, 1.6, Z + 3.6); } if (auf <= 0) naechste(); },
    laser(dt, t, neu) { if (neu) { B.sage(T('laser'), 2.6); laserAn([false, false]); geste('jubel', 1); B.tipp = false; ohneHebel = 0; } if (bereit() && auf <= 0 && (ohneHebel += dt) > 20) { ohneHebel = 0; B.verpasse(); } laser(dt); if (auf > 0 && Math.floor(t * 1.5) !== B.n) { B.n = Math.floor(t * 1.5); k.klang('tick', X, Z + 6); } if (!B.tipp && bereit()) { B.tipp = true; B.sage(T('tipp'), 2.6); k.klang('eisbruch', H.x, H.z); k.partikel.puff('eis', H.x, hoch + 1.2, H.z - 0.7, { faktor: 1.6 }); } },
    mitte(dt, t, neu) { if (neu) { auf = 0; laserAus(); } if (t > 0.9 && !B.n) { B.n = 1; const dann = () => { B.wechsle('letzter'); }; if (k.app.ohneSzenen || B.geredet || !k.app.szene) dann(); else { B.geredet = true; k.app.szene('b8mitte', dann); } } },
    // Rotpelz hält die Klappe selbst auf. Ein Wurf noch.
    letzter(dt, t, neu) { if (neu) { B.sage(T('letzter'), 3.4); laserAn([false, true]); geste('winken', 2.4); } if (t > (P().klappeAb || 1)) { if (auf <= 0) B.sage(T('jetzt'), 2.2); oeffne(Math.max(auf, 1)); } laser(dt); if (t > 12 && B.n < Math.floor(t / 12)) { B.n = Math.floor(t / 12); B.sage(T('wirf'), 2.4); geste('winken', 1.6); } },
    getroffen(dt, t, neu) { if (neu) { auf = 0; reihen = []; laserAus(); frostWeg(); dank = 1; geste('autsch', 1.1); k.klang('stottern', X, Z + 5); k.partikel.puff('funken', X, 5, Z + 3, { faktor: 2 }); if (B.hp > 1) B.sage(T('treffer' + (6 - B.hp)), 2.2); } if (t > (B.hp === 1 ? 0.8 : B.hp === 4 || B.hp === 2 ? 2.6 : 1.9)) { if (B.hp === 1) B.wechsle('mitte'); else naechste(); } },
    besiegt(dt, t, neu) {
      if (neu) { auf = 99; laserAus(); frostWeg(); reihen = []; B.sage(T('ende'), 2.2); k.klang('laden', X, Z + 5); geste('autsch', 1); k.herz(X + 3, 1, Z + 8); }
      if (t < 1.9 && Math.floor(t * 6) > B.n) { B.n = Math.floor(t * 6); k.wackle(0.1 + t * 0.12); k.partikel.puff(B.n % 2 ? 'funken' : 'rauch', X + (k.zufall() - 0.5) * 5, 2 + k.zufall() * 5, Z + 2.6); }
      if (t > 1.9 && !B.geplatzt) { B.geplatzt = true; B.wt = 0; k.klang('knall'); k.klang('jubel'); k.wackle(0.7); if (!k.app.schnell) k.app.anzeige.blitz(0.12); for (const y of [2, 4, 6]) k.partikel.puff('gold', X, y, Z + 2.8, { faktor: 2 }); k.partikel.puff('feuer', X, 3, Z + 3, { faktor: 2 }); k.partikel.puff('rauch', X, 6, Z, { faktor: 2 }); }
      if (B.geplatzt) { B.wt += dt; if (B.wt > 1.6 && !B.gesagt) { B.gesagt = true; B.sage(T('besiegt'), 2.8); geste('traurig', 3); } }
    },
  });
  herzenBei(B, k, (i) => [X + (i ? 3.4 : -3.4), 1, Z + 7.4]);
  const treffe = B.getroffen; B.getroffen = (wer) => { const r = treffe(wer); if (r) { schirmArt = 1; schirmT = 2.6; } return r; }; let schirmArt = 0, schirmT = 0;
  B.zurueck = () => { if (B.hp <= 0) return; reihen = []; laserAus(); frostWeg(); auf = 0; naechste(); };

  B.immer = (dt) => {
    // Den Sockel für den Hebel gibt es so hoch, dass ihn jemand aus der Runde erreicht
    if (!B.sockelFertig && k.figuren) { B.sockelFertig = true; hoch = hat('hase') || hat('katze') ? H.h : 2.1; versetze(hs, H.x, H.z, hoch); }
    if (auf > 0) { auf -= dt; if (auf <= 0 && B.zustand === 'laser') { ohneHebel = 0; B.verpasse(); } } klappe += ((auf > 0 ? 1 : 0) - klappe) * Math.min(1, dt * 7); versetze(kapsitz, X, Z + 3.5, klappe > 0.6 && B.hp > 0 ? 0.62 : -50); if (dank > 0) dank -= dt; if (gesteT > 0) gesteT -= dt; if (schirmT > 0) schirmT -= dt; stoss = Math.max(0, stoss - dt * 4);
    for (const r of reihen.slice()) { r.t -= dt; if (r.t <= 0) { reihen.splice(reihen.indexOf(r), 1); r.tu(); stoss = 1; k.klang('schuss', X, Z + 5); k.partikel.puff('schnee', X, 3.2, Z + 4.6); } }
    reihum(dt); for (const g of frostlinge) if (!g.an && !g.gezaehlt8) { g.gezaehlt8 = true; k.herz(g.x, 0.6, g.z); k.partikel.puff('gold', g.x, 0.8, g.z); dank = 0.4; }
    // Auf die offene Klappe springen (Phase 2, und in Phase 3, wenn niemand werfen kann)
    if (treffbar() && (B.zustand === 'offen' || !hat('ente'))) for (const f of spielende(k)) if (B.vonOben(f, X, 0, Z + 3.6, 1.15, 1.25)) { k.partikel.puff('feuer', X, 1.5, Z + 3.8, { faktor: 1.6 }); B.getroffen(f); break; }
    // Niemand fällt vom Dach
    for (const f of k.figuren) { if (!f.dabei) continue; const b = f.body, l = Math.hypot(b.x, b.z); if (l > R - 0.35 && l < R + 6) { const q = (R - 0.35) / l, vr = (b.vx * b.x + b.vz * b.z) / l; b.x *= q; b.z *= q; if (vr > 0) { b.vx -= vr * b.x / (R - 0.35); b.vz -= vr * b.z / (R - 0.35); } } }
  };

  // ---------- Bild ----------
  const w = B.modell = st.bewege(new THREE.Object3D()); w.userData.form = null; k.scene.add(w); B.wurzel = null; st.setze(w, X, 0, Z, 0, true); w.scale.setScalar(G);
  const leib = immer(st.neu('ro-leib', w)), trichter = immer(st.neu('ro-trichter', w)), schnauze = immer(st.neu('ro-schnauze', w)), hitze = immer(st.neu('ro-hitze', schnauze)), tuer = immer(st.neu('ro-klappe', w)), glut = immer(st.neu('ro-glut', w)), lichter = immer(st.neu('ro-lichter', w)), boese = immer(st.neu('ro-boese', leib)), muede = immer(st.neu('ro-muede', leib)), eier = immer(st.neu('ro-eier', w)), glas = immer(st.neu('ro-glas', w)), pfeil = immer(st.neu('ro-pfeil')), schnee = immer(st.neu('ro-schnee')), blumen = immer(st.neu('ro-blumen')), welle = immer(st.neu('ro-warm'));
  trichter.position.set(0, 6.2, -2.0); schnauze.position.set(0, 3.15, 2.3); tuer.position.set(0, 0.42, 3.16); glut.position.set(0, 1.35, 3.06); blumen.visible = welle.visible = false;
  const fuchs = baueRotpelz(); k.scene.add(fuchs.wurzel); fuchs.wurzel.scale.setScalar(1.75); const FO = { x: X, y: 6.72 * G, z: Z + 0.1 }, ZIEL = [X + 3.6, 0, Z + 5.4]; B.fuchs = fuchs; const licht = k.welt.sonne, lichtA = licht && licht.color.clone(), WARM = new THREE.Color('#ffd49a'); let fw = 0;
  B.zeichne = (zt, dt) => {
    const z = B.zustand, t = B.zeit, inSz = k.inSzene(), platz = B.geplatzt ? B.wt || 0 : -1, zittert = z === 'besiegt' && platz < 0 ? Math.min(1, t / 1.6) : B.blinkt > 0.5 ? 0.5 : z === 'heiss' ? 0.25 : inSz && B.hp === 1 ? 0.35 : 0;
    { const c = k.app.camera; if (c) mund.x = X + Math.max(5, Math.min(10, Math.hypot(c.position.x - X, c.position.z - Z) * 0.32)); } // je weiter weg die Kamera, desto weiter rückt die Blase zur Seite
    // Maschine
    const at = 1 + Math.sin(zt * (z === 'heiss' ? 9 : 2.4)) * 0.008; leib.scale.set(at, 2 - at, at); leib.rotation.z += ((platz >= 0 ? -0.09 : 0) + Math.sin(zt * 18) * 0.02 * zittert - leib.rotation.z) * Math.min(1, dt * 12); leib.position.x = Math.sin(zt * 18) * 0.09 * zittert; leib.position.y = platz >= 0 ? -0.18 : 0; lichter.position.copy(leib.position); boese.visible = platz < 0; muede.visible = platz >= 0;
    if (platz >= 0) { trichter.position.y = 6.2 + platz * 17; trichter.position.z = -2 - platz * 9; trichter.rotation.x = platz * -3; trichter.rotation.z = platz * 5; trichter.visible = platz < 3; } else { trichter.position.x = leib.position.x * 1.5; trichter.rotation.z = Math.sin(zt * 18) * 0.05 * zittert; }
    const f0 = B.naechster(), zielW = platz >= 0 || z === 'mitte' ? 0 : f0 ? Math.max(-0.5, Math.min(0.5, Math.atan2(f0.body.x - X, f0.body.z - Z - 2.3))) : 0; schwenk += (zielW - schwenk) * Math.min(1, dt * 3); schnauze.rotation.set(platz >= 0 ? 0.42 : -0.08 + Math.sin(zt * 1.4) * 0.03, schwenk, 0); schnauze.position.z = 2.3 - stoss * 0.55; schnauze.scale.set(1 + stoss * 0.12, 1 + stoss * 0.12, 1 - stoss * 0.12);
    hitze.visible = z === 'heiss' || z === 'besiegt' && platz < 0; hitze.scale.setScalar(1 + Math.sin(zt * 16) * 0.03);
    tuer.rotation.x = klappe * 1.5; glut.scale.setScalar(Math.max(0.01, klappe * (1 + Math.sin(zt * 11) * 0.06))); glut.visible = klappe > 0.05;
    st.farbe(lichter, platz >= 0 ? '#ffd27a' : dank > 0 ? mische('#ffffff', '#fff08a', puls(zt, 2)) : z === 'heiss' || z === 'offen' ? mische('#ffffff', '#ff9a6a', puls(zt)) : null);
    const schluepf = k.wenn('schluepf'); glas.visible = platz < 0.25; eier.visible = !schluepf; eier.position.y = platz >= 0 ? Math.abs(Math.sin(zt * 7)) * 0.08 : 0;
    // Kessel: der kochende Deckel tanzt, ein getroffener bleibt platt
    for (const q of kessel) { const an = z === 'heiss' && q === kocht(); if (q.platt && q.platt < 2) q.platt = Math.min(2, q.platt + dt * 5); q.h += ((an ? 0.22 + Math.abs(Math.sin(zt * 9)) * 0.3 : 0) - q.h) * Math.min(1, dt * 18); q.o.position.y = 1.78 + q.h; q.o.rotation.set(Math.sin(zt * 18) * 0.12 * (an ? 1 : 0), 0, Math.cos(zt * 18) * 0.12 * (an ? 1 : 0)); q.o.scale.y = q.platt ? 1 - Math.min(0.55, (q.platt - 1) * 0.55 + 0.1) : 1; st.farbe(q.n, an ? mische('#ffffff', '#ffb08a', puls(zt)) : null); }
    // Hebel
    sockel.position.y = hoch; st.farbe(hebel, z === 'laser' && !bereit() ? '#8fd6ff' : null); hebel.rotation.x += ((auf > 0 && z === 'laser' ? 0.9 : -0.6) - hebel.rotation.x) * Math.min(1, dt * 12);
    // Laser
    for (const s of strahlN) s.o.visible = s.s.visible = false; strahlen.forEach((s, i) => { const q = strahlN.find((n) => !n.o.visible && !n.s.visible && n.art === s.hoch), a = lw + s.w, an = heiss >= 0; if (!q) return; const y = s.hoch ? 1.06 : 0.42; q.o.visible = true; q.o.position.set(X + Math.sin(a) * 4.3, y, Z + Math.cos(a) * 4.3); q.o.rotation.y = a; { const dick = an ? 1 + Math.sin(zt * 12) * 0.08 : 0.12 + 0.2 * puls(zt); q.o.scale.set(dick, dick, 24); } q.s.visible = true; q.s.position.set(X, 0.1, Z); q.s.rotation.y = a; q.s.scale.set(1, 1, 28); st.farbe(q.s, s.hoch ? '#ffb0dc' : null); if (duesen[i]) { duesen[i].rotation.y = a; } }); duesen.forEach((n, i) => { n.visible = i < strahlen.length; });
    // Leuchtzeichen und Pfeil: Kessel, Klappe (dazu das Wurfei der Ente), Hebel
    if (!inSz && B.hp > 0) { if (z === 'heiss') { const q = kocht(); B.leuchte(q.x, 2.1 + q.h, q.z, 1.35); } else if (offen()) { B.leuchte(X, 1.35, Z + 3.4, 1.05); B.leuchteWerfer(); } else if (bereit()) B.leuchte(H.x, hoch + 1.1, H.z - 0.7, 0.8); }
    let po = null; if (z === 'heiss') { const q = kocht(); po = [q.x, 3.3, q.z]; } else if (offen() && B.hp > 0) po = [X, 1.75, Z + 4.4]; else if (bereit()) po = [H.x, hoch + 2.3, H.z]; pfeil.visible = !!po && !inSz; if (po) { pfeil.position.set(po[0], po[1] + Math.abs(Math.sin(zt * 5)) * 0.4, po[2]); pfeil.rotation.y = zt * 3; pfeil.scale.setScalar(po[1] < 2 ? 0.7 : 1); }
    // Rotpelz: im Cockpit, nach dem Knall springt er herunter
    const zeigeFuchs = !(B.hp <= 0 && inSz); fuchs.wurzel.visible = zeigeFuchs; const sprung = B.hp <= 0 ? Math.max(0, Math.min(1, (t - 1.25) / 0.95)) : 0, fx = FO.x + (ZIEL[0] - FO.x) * sprung, fz = FO.z + (ZIEL[2] - FO.z) * sprung, fy = FO.y * (1 - sprung) + Math.sin(sprung * PI) * 3.2; fuchs.wurzel.position.set(fx + leib.position.x, fy + (sprung ? 0 : Math.abs(Math.sin(zt * 6)) * (fuchsGeste === 'jubel' && gesteT > 0 ? 0.16 : 0)), fz); const fz0 = f0 ? Math.atan2(f0.body.x - fx, f0.body.z - fz) : 0; fw += kurz((sprung >= 1 ? fz0 : Math.max(-0.8, Math.min(0.8, fz0))) - fw) * Math.min(1, dt * 5); fuchs.wurzel.rotation.y = fw;
    animiere(fuchs, { tempo: 0, amBoden: !(sprung > 0 && sprung < 1), vy: sprung < 0.5 ? 4 : -4, geste: inSz && B.hp === 1 && k.wenn('b8zoegert') ? (k.wenn('b8hilft') ? 'benutzen' : 'traurig') : gesteT > 0 ? fuchsGeste : z === 'besiegt' && sprung >= 1 ? 'traurig' : null, gesteT: (zt * 0.9) % 1 }, zt, dt);
    // Warme Welle: Schnee weg, Blumen da, Licht warm
    welle.visible = platz >= 0 && platz < 2.6; if (welle.visible) { const r = 2 + platz * 13; welle.position.set(X, 0.16, Z); welle.scale.set(r, 6, r); } if (platz >= 0) warm = Math.min(1, warm + dt * 0.7); schnee.visible = warm < 0.98; schnee.scale.y = Math.max(0.02, 1 - warm); blumen.visible = warm > 0.45; blumen.scale.y = Math.max(0.02, Math.min(1, (warm - 0.45) * 2.2)) * (1 + Math.sin(zt * 1.8) * 0.03); if (licht && warm > 0 && warm < 1) licht.color.copy(lichtA).lerp(WARM, warm);
    // Bildschirme und Flugscheiben
    const sa = platz >= 0 ? 2 : schirmT > 0 ? schirmArt : 0; for (const s of schirme) s.forEach((n, i) => { n.visible = i === sa; }); scheiben.forEach((n, i) => { const a = zt * (0.09 + i * 0.03) + i * 2.1; n.position.set(Math.sin(a) * (24 + i * 7), 9 + i * 3.4 + Math.sin(zt + i) * 0.5, Math.cos(a) * (24 + i * 7) - 10); n.rotation.set(0.1, zt, 0); });
    // Schlussbild
    const im = k.wenn('alm'); alm.visible = im; if (im && licht) licht.color.set('#eef4ff'); schlitten.forEach((n, i) => { n.visible = im; if (!im) return; const q = (zt * 0.28 + i / 3) % 1, h = q < 0.62 ? q / 0.62 : 1, a = Math.min(1, Math.max(0, (q - 0.62) / 0.38)); n.position.set(AL[0] + 3 + i * 1.2, q < 0.62 ? 3.05 - h * 2.95 : 0.08, AL[1] - 5.6 + h * 8.4 + a * 3.2); n.rotation.x = q < 0.62 ? 0.32 : 0; n.scale.setScalar(Math.min(1, q * 9, (1 - q) * 9)); });
  };
  B.entsorge = () => { k.scene.remove(fuchs.wurzel); if (licht && lichtA) licht.color.copy(lichtA); };
  Object.assign(B, { kessel, kocht, H, hebelHoch: () => hoch, frostlinge, lebt, offen, strahlen, dritte, laserStand: () => ({ lw, lv, heiss }), radius: R });
  return B;
}
