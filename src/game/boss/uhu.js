// Welt 6: der Uhu-Wächter. Ein Kampf ohne Kampf: Man schleicht. Er dreht den Kopf ganz herum, seine Augen sind Suchlampen.
// Das Licht liegt als heller Fächer am Boden und endet an Pilzen, Felsen und Stümpfen: Im Schatten dahinter ist man sicher.
// Wer zu lange im Licht steht (es wird rot), wird weggepustet. In seinem Sockel stecken drei Schrauben: je viermal drehen.
// Wer an einem Versteck winkt, lockt den Blick zu sich, dann hat der andere Zeit. Phase 2: schneller, mit Richtungswechsel.
// Phase 3: hinten geht eine zweite Lampe an, und ums Podest liegt Laub, das beim Rennen raschelt (langsam gehen oder ducken).
// Eine Schraube, die gerade im Schatten liegt, leuchtet. Nach jedem Treffer versinkt ein Versteck ("faellt": Nummern aus "verstecke").
// Zahlen: content/boss6.json ("phasen", "verstecke", "schrauben", "laub").
import * as THREE from 'three';
import { male, ton } from '../maler.js';
import { kunst, kugel, puls, mische } from '../bau.js';
import { addCylinder, beweglich, versetze } from '../../engine/collision.js';
import { bossBasis, kurz } from './basis.js';
import { niete, reif, linie, schuppe, spielende, herzenBei } from './bauhilfe.js';

const PI = Math.PI, BLECH = '#7f89b0', DUNKEL = '#4a5072', KUPFER = '#cc8b4c', CREME = '#e6d7b4', GOLD = '#f2bf3e', GLUT = '#ffc445', PUPILLE = '#231a2a', MOOS = '#6fa552', STEIN = '#77747f';
const SOCKEL = 1.1, SR = 2.3, STRAHLEN = 44; // Höhe und Radius des Sockels, Strahlen je Lichtfächer

export function uhu(d, k) {
  const B = bossBasis(d, k, { name: 'Uhu-Wächter', hoehe: 6.6, start: 'intro' }), st = k.stapel, P = B.werte(d.phasen, { fenster: ['guckt', 'luft'], tempo: ['dreht'] });
  st.form('uh-leib', () => male((m) => {
    if (kunst) { m.art = 'metall'; m.kugel(1.7, '#8092c8', [0, 1.95, 0], [1, 1.2, 0.94], 0.72); for (const w of [-1.15, -0.6, 0, 0.6, 1.15]) m.teil(new THREE.TorusGeometry(1.7, 0.032, 6, 40, PI), '#39406a', { pos: [0, 1.95, 0], rot: [0, w - PI / 2, PI / 2, 'YXZ'], scale: [1.205, 1.005, 1] }); for (let j = 0; j < 3; j++) for (let i = 0; i < 16; i++) { const w = PI * 0.62 + i / 15 * PI * 0.76, y = 1.25 + j * 0.7, r = 1.7 * Math.sqrt(1 - ((y - 1.95) / 2.04) ** 2); m.kugel(0.045, '#ffd9a0', [Math.sin(w) * r * 1.01, y, Math.cos(w) * r * 0.95]); } m.art = undefined; } else m.kugel(1.7, BLECH, [0, 1.95, 0], [1, 1.2, 0.94], 0.72); m.kugel(1.5, CREME, [0, 1.8, 0.36], [0.98, 1.12, 0.9], 0.84);
    // Bauchfedern aus Blech: Reihen von Schuppen
    for (let r = 0; r < 5; r++) for (let i = 0; i < 4 + (r % 2); i++) { const n = 4 + (r % 2), x = (i - (n - 1) / 2) * 0.44, y = 2.85 - r * 0.44, z = 0.42 + Math.sqrt(Math.max(0.05, 1 - (x / 1.3) ** 2 - ((y - 1.8) / 1.6) ** 2)) * 1.27; schuppe(m, 0.2, (r + i) % 2 ? KUPFER : ton(KUPFER, 1.22), [x, y, z], [1, 1.25, 0.35]); }
    reif(m, 1.32, 0.1, KUPFER, [0, 3.45, 0], [PI / 2, 0, 0], [1, 0.95, 1], 20); m.rund(1.02, 1.2, 0.36, DUNKEL, [0, 3.68, 0]); reif(m, 1.62, 0.09, DUNKEL, [0, 1.1, 0], [PI / 2, 0, 0], [1, 0.95, 1], 20);
    for (let i = 0; i < 9; i++) { const w = PI / 2 + 0.6 + i * 0.52; niete(m, 0.085, '#ffe2ae', [Math.cos(w) * 1.7, 2.3, -Math.sin(-w) * 1.58]); }
    // Krallen und Schwanz
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) { const w = (i - 1) * 0.42 + s * 0.12; m.balken([s * 0.62, 0.22, 0.95], [s * 0.62 + Math.sin(w) * 0.8, 0.14, 0.95 + Math.cos(w) * 0.75], 0.3, GOLD, 0.3, true); m.kegel(0.14, 0.42, '#5a4a3a', [s * 0.62 + Math.sin(w) * 0.9, 0.04, 0.95 + Math.cos(w) * 0.86], [2.2, w, 0]); }
    for (let i = 0; i < 3; i++) m.rundkasten(0.52, 1.5, 0.1, 0.04, i === 1 ? BLECH : DUNKEL, [(i - 1) * 0.46, 0.55, -1.62 - (i % 2) * 0.012], [0.5, 0, (i - 1) * -0.16]);
  }));
  st.form('uh-kopf', () => male((m) => {
    if (kunst) { m.art = 'metall'; m.kugel(1.5, '#8092c8', [0, 0.95, 0], [1.14, 0.88, 0.98], 0.78); m.teil(new THREE.TorusGeometry(1.5, 0.035, 6, 44, PI), '#39406a', { pos: [0, 0.95, 0], rot: [0, PI / 2, 0], scale: [0.98, 0.885, 1] }); for (let i = 0; i < 18; i++) { const w = i / 18 * PI * 2; m.kugel(0.05, '#ffd9a0', [Math.sin(w) * 1.62, 0.55, Math.cos(w) * 1.4]); } m.art = undefined; } else m.kugel(1.5, BLECH, [0, 0.95, 0], [1.14, 0.88, 0.98], 0.78); reif(m, 1.24, 0.1, KUPFER, [0, 0.12, 0], [PI / 2, 0, 0], undefined, 20);
    for (const s of [-1, 1]) {
      m.rund(0.86, 0.94, 0.3, CREME, [s * 0.72, 1.05, 1.02], [PI / 2 - 0.06, 0, -s * 0.3]); reif(m, 0.76, 0.13, KUPFER, [s * 0.75, 1.06, 1.2], [-0.06, s * 0.3, 0], undefined, 18); for (let i = 0; i < 7; i++) { const w = i / 7 * PI * 2; niete(m, 0.07, '#ffe2ae', [s * 0.75 + Math.sin(w) * 0.76, 1.06 + Math.cos(w) * 0.76, 1.3 - Math.sin(w) * s * 0.22]); }
      // Federohren
      for (let i = 0; i < 3; i++) m.teil(new THREE.ConeGeometry(0.42 - i * 0.07, 1.5 - i * 0.26, 7), i === 1 ? KUPFER : DUNKEL, { pos: [s * (1.08 + i * 0.2), 2.32 - i * 0.26, 0.3 - i * 0.24], rot: [-0.15, 0, -s * (0.42 + i * 0.22)], scale: [1, 1, 0.55] });
      if (kunst) m.balken([s * 0.1, 1.5, 1.5], [s * 1.38, 2.0, 1.06], 0.24, '#2f3760', 0.34, true); else m.balken([s * 0.12, 1.62, 1.36], [s * 1.35, 2.02, 0.92], 0.2, DUNKEL, 0.34);
    }
    m.kegel(0.34, 0.95, GOLD, [0, 0.55, 1.5], [PI - 0.32, 0, 0]); m.rund(0.5, 0.62, 0.22, KUPFER, [0, 2.24, 0]); m.kugel(0.2, GOLD, [0, 2.44, 0]);
    // Hinterkopf: Klappe für die zweite Lampe
    m.rund(0.62, 0.7, 0.24, DUNKEL, [0, 1.0, -1.42], [PI / 2, 0, 0]); reif(m, 0.6, 0.1, KUPFER, [0, 1.0, -1.54], undefined, undefined, 16);
  }));
  const leucht = new THREE.MeshBasicMaterial({ vertexColors: true });
  st.form('uh-auge', () => male((m) => { m.rund(0.66, 0.66, 0.12, GLUT, [0, 0, 0], [PI / 2, 0, 0]); m.rund(0.5, 0.5, 0.14, '#ffe08a', [0, 0, 0.01], [PI / 2, 0, 0]); m.teil(kugel(0.36, 14), PUPILLE, { pos: [0, 0, 0.07], scale: [1, 1.08, 0.3] }); m.kugel(0.12, '#ffffff', [0.13, 0.16, 0.17], [1, 1, 0.4]); }), leucht);
  st.form('uh-lampe', () => male((m) => { m.rund(0.5, 0.5, 0.12, GLUT, [0, 0, 0], [PI / 2, 0, 0]); m.rund(0.32, 0.32, 0.15, '#fff3c0', [0, 0, 0], [PI / 2, 0, 0]); }), leucht);
  st.form('uh-fluegel', () => male((m) => { // Gelenk an der Schulter
    if (kunst) { m.art = 'metall'; m.teil(kugel(0.8, 28), '#4c5790', { pos: [0.12, -0.85, 0], scale: [0.42, 1.45, 0.95], unten: 0.8 }); for (let r = 0; r < 4; r++) for (let i = 0; i < 4 - (r === 3 ? 1 : 0); i++) { const n = r === 3 ? 3 : 4; m.kugel(0.3, r % 2 ? '#d99a58' : ['#7f8cc8', '#6a78b8'][i % 2], [0.36 + (r === 1 || r === 2 ? 0.07 : 0), -0.42 - r * 0.46, (i - (n - 1) / 2) * 0.36 - r * 0.05], [0.28, 1.25, 0.72]); } for (let i = 0; i < 3; i++) m.kugel(0.34, '#4c5790', [0.2, -2.1 - Math.abs(i - 1) * -0.06, (i - 1) * 0.34 - 0.12], [0.3, 1.3, 0.6]); m.kugel(0.34, KUPFER, [0.3, -0.16, 0], [0.7, 0.7, 1]); m.kugel(0.13, GOLD, [0.54, -0.14, 0]); m.art = undefined; return; }
    m.teil(kugel(0.8, 20), DUNKEL, { pos: [0.12, -0.85, 0], scale: [0.42, 1.45, 0.95], unten: 0.8 }); for (let r = 0; r < 3; r++) for (let i = 0; i < 3; i++) m.rundkasten(0.08, 0.72, 0.42, 0.03, (r + i) % 2 ? KUPFER : BLECH, [0.4 - r * 0.02, -0.6 - r * 0.5, (i - 1) * 0.4 - r * 0.06], [0.08 * (i - 1), 0, 0.12]); for (let i = 0; i < 3; i++) m.rundkasten(0.12, 0.8, 0.34, 0.04, DUNKEL, [0.2, -2.05, (i - 1) * 0.32 - 0.12], [0.18 * (i - 1), 0, 0]); niete(m, 0.16, GOLD, [0.48, -0.2, 0]);
  }));
  st.form('uh-schluessel', () => male((m) => { m.rund(0.13, 0.13, 0.7, GOLD, [0, 0, -0.3], [PI / 2, 0, 0]); for (const s of [-1, 1]) reif(m, 0.4, 0.13, GOLD, [s * 0.44, 0, -0.7], undefined, undefined, 12); }));
  // Große Sechskantschraube, zeigt nach +z
  st.form('uh-schraube', () => male((m) => { m.rund(0.2, 0.2, 0.9, '#b9c0cc', [0, 0, -0.3], [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) reif(m, 0.21, 0.035, '#8f98a8', [0, 0, -0.55 + i * 0.16], undefined, undefined, 8); m.teil(new THREE.CylinderGeometry(0.46, 0.46, 0.3, 6), GOLD, { pos: [0, 0, 0.28], rot: [PI / 2, 0, 0], flach: true }); m.kasten(0.62, 0.11, 0.06, '#8a6420', [0, 0, 0.44]); }));
  st.form('uh-laub', () => male((m) => { for (let i = 0; i < 46; i++) { const w = i * 2.4, r = Math.sqrt(i / 46); m.teil(new THREE.CircleGeometry(0.17, 5), ['#c9742e', '#dba03a', '#a8552a', '#e0b84c'][i % 4], { pos: [Math.sin(w) * r, 0.02 + (i % 5) * 0.012, Math.cos(w) * r], rot: [-PI / 2 + Math.sin(i * 1.7) * 0.35, Math.cos(i * 2.3) * 0.35, i], scale: [1, 0.62, 1] }); } }));
  st.form('uh-frage', () => male((m) => { m.kugel(0.11, '#ffd23e', [0, 0, 0]); linie(m, [[0, 0.24, 0], [0, 0.42, 0], [0.2, 0.62, 0], [0.18, 0.86, 0], [-0.04, 0.96, 0], [-0.24, 0.82, 0]], 0.15, '#ffd23e'); }), leucht);

  // ---------- Arena: Sockel, Verstecke ----------
  const M = k.welt.maler, verstecke = d.verstecke.map((v) => ({ ...v })), faellt = (d.faellt || []).map((i) => verstecke[i]), sinkt = [];
  { M.ab(B.x0, 0, B.z0); M.rund(SR - 0.12, SR + 0.3, SOCKEL, '#6b5340', [0, SOCKEL / 2, 0], undefined, 0.7); for (let i = 0; i < 9; i++) { const w = i / 9 * PI * 2 + 0.2; M.kugel(0.5, '#5d4938', [Math.sin(w) * (SR + 0.15), 0.12, Math.cos(w) * (SR + 0.15)], [1, 0.7, 1]); } reif(M, SR + 0.04, 0.16, KUPFER, [0, SOCKEL - 0.1, 0], [PI / 2, 0, 0], undefined, 28); M.rund(SR - 0.2, SR - 0.2, 0.08, '#a98a62', [0, SOCKEL + 0.01, 0]); for (const r of [0.6, 1.2, 1.7]) reif(M, r, 0.03, '#7d6246', [0, SOCKEL + 0.05, 0], [PI / 2, 0, 0], undefined, 24); M.ab(); }
  const pilz = (r, h, i, M) => { const rot = kunst ? (i % 2 ? '#cf4f3f' : '#b0609c') : i % 2 ? '#d8433b' : '#c4508a'; M.rund(r * 0.82, r, h, '#f3e6cc', [0, h / 2, 0], undefined, 0.8); reif(M, r * 0.95, 0.12, '#e6d4b2', [0, h * 0.66, 0], [PI / 2, 0, 0], undefined, 16); if (kunst) { M.art = 'glanz'; M.teil(new THREE.SphereGeometry(r * 1.95, 40, 16, 0, PI * 2, 0, PI / 2), rot, { pos: [0, h - 0.12, 0], scale: [1, 0.62, 1], unten: '#f0b8a0' }); M.art = 'matt'; M.ring(r * 1.9, 0.07, '#f6dcc0', [0, h - 0.12, 0], [PI / 2, 0, 0]); for (let j = 0; j < 40; j++) { const w = j / 40 * PI * 2, q = r * 1.42; M.teil(new THREE.BoxGeometry(0.03, 0.05, r * 0.8), j % 2 ? '#e2c49c' : '#f4e2c4', { pos: [Math.sin(w) * q, h - 0.24, Math.cos(w) * q], rot: [0, w, 0] }); } M.art = undefined; } else M.teil(new THREE.SphereGeometry(r * 1.95, 20, 8, 0, PI * 2, 0, PI / 2), rot, { pos: [0, h - 0.12, 0], scale: [1, 0.62, 1], unten: 0.82 }); M.rund(r * (kunst ? 1.86 : 1.94), r * 1.2, 0.18, '#f0d9b6', [0, h - 0.16, 0]); for (let j = 0; j < 7; j++) { const w = j * 0.9 + i, q = j ? 0.62 + (j % 2) * 0.22 : 0; M.kugel(r * 0.24, '#fff6e4', [Math.sin(w) * r * 1.95 * Math.sin(q), h - 0.12 + Math.cos(q) * r * 1.95 * 0.62, Math.cos(w) * r * 1.95 * Math.sin(q)], [1, 0.45, 1]); } };
  verstecke.forEach((v, i) => {
    const r = v.r, h = v.h || 2; if (faellt.includes(v)) { const e = faellt[0]; v.n = st.neu(st.form('uh-pilz', () => male((m) => pilz(e.r, e.h || 2, verstecke.indexOf(e), m)))); v.n.scale.set(r / e.r, h / (e.h || 2), r / e.r); v.n.userData.immer = true; v.n.position.set(v.x, 0, v.z); v.n.rotation.y = i * 1.3; v.s = addCylinder(k.solids, v.x, v.z, r, h, -1); v.s.luftig = v.s.glatt = true; return; } // ein Pilz, der später versinkt, ist ein eigenes Teil
    M.ab(v.x, 0, v.z, i * 1.3);
    if (v.art === 'pilz') pilz(r, h, i, M);
    else if (v.art === 'stumpf') { M.rund(r * 0.92, r * 1.12, h, '#6b5340', [0, h / 2, 0], undefined, 0.7); M.rund(r * 0.86, r * 0.86, 0.08, '#b8976c', [0, h, 0]); for (const q of [0.3, 0.6]) reif(M, r * q, 0.03, '#8a6c4c', [0, h + 0.05, 0], [PI / 2, 0, 0], undefined, 18); for (let j = 0; j < 6; j++) { const w = j * 1.05; M.kugel(0.4, '#5d4938', [Math.sin(w) * r, 0.1, Math.cos(w) * r], [1.1, 0.7, 1.1]); } M.kugel(r * 0.5, MOOS, [r * 0.4, h, -r * 0.3], [1.2, 0.3, 1]); M.ab(v.x, 0, v.z, i * 1.3); M.rund(0.34, 0.34, 0.1, '#4a3626', [0, h * 0.55, r], [PI / 2, 0, 0]);  M.kasten(0.05, 0.5, 0.04, '#4a3626', [0, h * 0.55, r + 0.07]); M.kasten(0.5, 0.05, 0.04, '#4a3626', [0, h * 0.55, r + 0.07]); }
    else { M.brocken(r * 1.12, STEIN, [0, h * 0.42, 0], [1, h / r * 0.52, 0.96], [0.2, 0.4, 0.1]); M.brocken(r * 0.6, ton(STEIN, 1.12), [r * 0.65, h * 0.2, r * 0.35], [1, 0.8, 1]); M.kugel(r * 0.92, MOOS, [0, h * 0.84, 0], [1, 0.32, 0.95], 0.75); M.kugel(r * 0.4, ton(MOOS, 1.15), [-r * 0.6, h * 0.62, r * 0.4], [1, 0.4, 1]); }
    M.ab(); const s = addCylinder(k.solids, v.x, v.z, r, h, -1); s.luftig = true; s.glatt = true;
  });
  const fenster = []; for (const [i, v] of verstecke.entries()) if (v.art === 'stumpf') { const w = i * 1.3, r = v.r + 0.02; fenster.push([v.x + Math.sin(w) * r, v.h * 0.55, v.z + Math.cos(w) * r, w, 0.26]); }
  // Baumhaus-Riese im Hintergrund mit warmen Fenstern
  if (d.baumhaus) { const b = d.baumhaus; M.ab(b.x, b.y || 0, b.z, (b.dreh || 0) * PI / 180, b.gr || 1); M.rund(2.6, 4.2, 15, '#64503c', [0, 7.5, 0], undefined, 0.6); for (let i = 0; i < 7; i++) { const w = i * 0.9; M.balken([Math.sin(w) * 3, 1.6, Math.cos(w) * 3], [Math.sin(w) * 6.4, -0.6, Math.cos(w) * 6.4], 1.5, '#5b4836', 1.5, true); } for (const [x, y, r] of [[0.3, 4.2, 1.1], [-1.4, 8.2, 0.8], [1.3, 10.6, 0.65]]) { const z = Math.sqrt(Math.max(0, (4.1 - y * 0.1) ** 2 - x * x)) - 0.12; M.rund(r + 0.25, r + 0.25, 0.5, '#8a8078', [x, y, z], [PI / 2, 0, x * -0.25]); fenster.push([b.x + x * (b.gr || 1), (b.y || 0) + y * (b.gr || 1), b.z + (z + 0.27) * (b.gr || 1), x * 0.25, r * (b.gr || 1)]); M.kasten(0.12, r * 2, 0.62, '#5a4030', [x, y, z]); M.kasten(r * 2, 0.12, 0.62, '#5a4030', [x, y, z]); } for (let i = 0; i < 9; i++) { const w = i * 2.4, r = i ? 5.4 : 0; M.kugel(4 + (i % 3) * 0.7, i % 2 ? '#3f6f4c' : '#4a8256', [Math.sin(w) * r, 16.5 + (i % 3) * 1.6, Math.cos(w) * r], [1.15, 0.72, 1.15], 0.7); } M.ab(); }
  st.form('uh-fenster', () => male((m) => { m.rund(1, 1, 0.08, '#ffc95a', [0, 0, 0], [PI / 2, 0, 0]); m.rund(0.7, 0.7, 0.1, '#ffe9a0', [0, 0, 0], [PI / 2, 0, 0]); }), leucht);
  for (const [x, y, z, w, r] of fenster) { const n = st.neu('uh-fenster'); n.userData.immer = true; n.position.set(x, y, z); n.rotation.y = w; n.scale.set(r, r, 1); }
  const wand = addCylinder(k.solids, B.x0, B.z0, SR, SOCKEL + 4.6, -1); wand.glatt = true;

  // ---------- Schrauben ----------
  const schrauben = d.schrauben.map((grad) => { const w = grad * PI / 180, n = st.neu('uh-schraube'); n.userData.immer = true; n.rotation.order = 'YXZ'; n.rotation.y = w; return { w, n, x: B.x0 + Math.sin(w) * (SR + 0.85), z: B.z0 + Math.cos(w) * (SR + 0.85), dreh: 0, soll: 0, raus: 0, los: false, sperre: 0, t: 0 }; });
  const beiSchraube = (f) => schrauben.find((s) => !s.los && f.body.grounded && Math.hypot(f.body.x - s.x, f.body.z - s.z) < 1.35 && f.body.y < 1), beiVersteck = (f) => verstecke.find((v) => Math.hypot(f.body.x - v.x, f.body.z - v.z) < v.r + 1.5 && f.body.y < 1);
  const wach = () => B.zustand === 'suchen' || B.zustand === 'horcht';
  B.nutzbar = (f) => { if (!wach()) return null; const s = beiSchraube(f); if (s) return 'Schrauben! (' + (s.soll + 1) + ' von ' + (d.drehungen || 4) + ')'; return B.zustand === 'suchen' && B.traut <= 0 && f.body.grounded && beiVersteck(f) ? 'Winken!' : null; };
  B.nutze = (f) => {
    const s = beiSchraube(f); if (s) { if (s.sperre > 0) return; s.sperre = 0.26; s.soll++; B.gedreht = true; f.zeige('wurf', 0.25); f.dreheSofort(kurz(s.w + PI - f.blick)); k.klang('schraube', s.x, s.z); k.partikel.puff('funken', s.x, SOCKEL * 0.5, s.z, { zahl: 3 }); if (s.soll >= (d.drehungen || 4)) { s.los = true; k.klang('kiste', s.x, s.z); B.letzte = s; B.getroffen(f); } return; }
    f.zeige('winken', 1); k.klang('pfiff', f.body.x, f.body.z); horche(f.body.x, f.body.z, true);
  };
  // Er hört oder sieht etwas und dreht den Kopf dorthin
  const horche = (x, z, gewinkt) => { if (B.zustand !== 'suchen' || B.traut > 0) return false; B.ziel = Math.atan2(x - B.x0, z - B.z0); B.gedreht = false; B.wechsle('horcht'); k.klang(gewinkt ? 'uhu' : 'surren', B.x0, B.z0); B.sage(gewinkt ? '@uhu.wer' : '@uhu.laub', 1.6); return true; };

  // Zu zweit winkt auch die Wechseltaste
  B.gewinkt = (f) => { if (B.zustand === 'suchen' && f.body.grounded && beiVersteck(f)) horche(f.body.x, f.body.z, true); };

  // ---------- Suchlicht ----------
  const licht = [0, 1].map(() => { const n = STRAHLEN + 1, g = new THREE.BufferGeometry(), p = new Float32Array((n * 2 + 2) * 3), c = new Float32Array((n * 2 + 2) * 4).fill(1), idx = []; for (let i = 0; i < STRAHLEN; i++) { idx.push(0, 2 + i, 3 + i); idx.push(1, 2 + n + i, 3 + n + i); } c[3] = 1; c[7] = 0.75; for (let i = 0; i < n; i++) c[(2 + n + i) * 4 + 3] = 0.2; g.setAttribute('color', new THREE.BufferAttribute(c, 4)); g.setAttribute('position', new THREE.BufferAttribute(p, 3)); g.setIndex(idx); const mat = new THREE.MeshBasicMaterial({ color: '#ffe27a', vertexColors: true, transparent: true, opacity: 0.3, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: false }), m = new THREE.Mesh(g, mat); m.name = 'suchlicht'; m.frustumCulled = false; m.renderOrder = 4; m.visible = false; k.scene.add(m); return { m, p, w: 0, wa: 0, an: false, rot: 0 }; });
  const weit = (w) => { let l = d.weit || 11.5; const sx = Math.sin(w), sz = Math.cos(w); for (const v of verstecke) { const x = v.x - B.x0, z = v.z - B.z0, t = x * sx + z * sz, q = Math.abs(x * sz - z * sx); if (t > 0 && q < v.r) l = Math.min(l, t - Math.sqrt(v.r * v.r - q * q)); } return l; };
  const imLicht = (f) => { const b = f.body, dx = b.x - B.x0, dz = b.z - B.z0, r = Math.hypot(dx, dz), w = Math.atan2(dx, dz); for (const l of licht) if (l.an && Math.abs(kurz(w - l.w)) < P().halb && r < weit(w) + 0.1) return l; return null; };
  const spielt = () => spielende(k), hell = new Map();

  // ---------- Laub (Phase 3) ----------
  const laub = d.laub.map(([grad, r, gr]) => { const w = grad * PI / 180, n = st.neu('uh-laub'); n.userData.immer = true; n.visible = false; return { n, x: B.x0 + Math.sin(w) * r, z: B.z0 + Math.cos(w) * r, r: gr }; });
  B.laut = () => B.phase >= 2 && B.hp > 0;
  let kopf = 0, richtung = 1, halt = 0, uhr = 0, doppelt = 0, pust = 0, raschel = 0, still = 0; B.traut = 0;

  // Er fällt von der letzten Schraube weg, aber nie dorthin, wo gleich das Ei erscheint. Liegend ist er fest.
  let sturz = PI; const klotz = [3.4, 5.4, 7.2].map((r) => { const s = beweglich(k.solids, addCylinder(k.solids, B.x0, B.z0, 1.3, -50, -53)); s.luftig = true; s.glatt = true; return { s, r }; });
  Object.assign(B.zustaende, {
    intro(dt, t, neu) { if (neu) { B.sage('@uhu.intro', 3); k.klang('uhu', B.x0, B.z0); } kopf = Math.max(0, t - 0.6) / 2 * PI * 2; if (t > 2.6) { kopf = 0; B.wechsle('suchen'); } },
    suchen(dt, t, neu) {
      if (neu) { uhr = P().wechsel ? P().wechsel * (0.8 + k.zufall() * 0.5) : 1e9; halt = 0; k.klang('schalter', B.x0, B.z0); } if (pust > 0) return;
      if (halt > 0) { halt -= dt; if (halt <= 0) { richtung = -richtung; uhr = P().wechsel * (0.8 + k.zufall() * 0.5); } return; }
      uhr -= dt; if (uhr <= 0) { halt = 0.7; k.klang('stottern', B.x0, B.z0); return; } kopf += richtung * P().dreht * dt; const n = Math.floor(t / 1.6); if (n !== B.n) { B.n = n; k.klang('surren', B.x0, B.z0); }
    },
    horcht(dt, t) { if (t > 0.35 && pust <= 0) kopf += Math.max(-dt * 4.2, Math.min(dt * 4.2, kurz(B.ziel - kopf))); if (t > (P().guckt || 3.6)) { if (!B.gedreht) B.verpasse(); B.traut = d.misstraut || 3.5; richtung = k.zufall() < 0.5 ? 1 : -1; B.wechsle('suchen'); } },
    getroffen(dt, t, neu) { if (neu) { B.sage(B.hp === 2 ? '@uhu.eins' : '@uhu.zwei', 2.6); k.klang('uhu', B.x0, B.z0); k.klang('knarren', B.x0, B.z0); k.wackle(0.35); k.partikel.puff('funken', B.letzte.x, 0.8, B.letzte.z, { faktor: 1.6 }); hell.clear(); B.v = faellt[B.phase - 1]; } if (B.v && t > 1) { const v = B.v, i = verstecke.indexOf(v); B.v = null; if (i >= 0) { verstecke.splice(i, 1); v.s.off = true; v.t = 0; sinkt.push(v); k.klang('knarren', v.x, v.z); k.partikel.puff('erde', v.x, 0.3, v.z, { faktor: 1.8 }); } } kopf += dt * 7 * Math.max(0, 1 - t / 2.4); if (B.hp === 1 && t > 1 && !B.n) { B.n = 1; k.klang('schalter', B.x0, B.z0); for (const l of laub) k.partikel.puff('erde', l.x, 2.4, l.z, { farbe: '#dba03a', faktor: 1.5 }); } if (t > (d.pause || 3)) B.wechsle('suchen'); },
    besiegt(dt, t, neu) { if (neu) { sturz = B.letzte.w + PI; if (Math.abs(kurz(sturz)) < 1) sturz = PI / 2; B.sage('@uhu.besiegt', 4); k.klang('stottern', B.x0, B.z0); k.klang('knarren', B.x0, B.z0); } const sx = Math.sin(sturz), sz = Math.cos(sturz); if (t > 1.2 && t < 1.95) for (const f of spielt()) { const b = f.body, q = (b.x - B.x0) * sx + (b.z - B.z0) * sz, u = (b.x - B.x0) * sz - (b.z - B.z0) * sx; if (q > 1 && q < 9.4 && Math.abs(u) < 2 && b.y < 2.4 && b.grounded) f.schleudere(1, sz * (u < 0 ? -8 : 8), -sx * (u < 0 ? -8 : 8), 0.4); }
      if (t > 1.95 && !B.n) { B.n = 1; for (const o of klotz) versetze(o.s, B.x0 + sx * o.r, B.z0 + sz * o.r, 2.3); k.klang('rums', B.x0, B.z0); k.klang('knall', B.x0 + sx * 5, B.z0 + sz * 5); k.wackle(0.6); for (let i = 0; i < 4; i++) k.partikel.puff('staub', B.x0 + sx * (3 + i * 1.6), 0.3, B.z0 + sz * (3 + i * 1.6), { faktor: 1.6 }); k.partikel.puff('federn', B.x0 + sx * 5, 2, B.z0 + sz * 5, { faktor: 1.6 }); } },
  });
  B.immer = (dt) => {
    if (B.traut > 0) B.traut -= dt; if (pust > 0) pust -= dt; if (raschel > 0) raschel -= dt; if (still > 0) still -= dt; const zwei = B.phase >= 2; doppelt += ((zwei ? (B.zustand === 'horcht' ? 0.42 : PI) : 0) - doppelt) * Math.min(1, dt * 3.5);
    const an = wach() || (B.zustand === 'intro' && B.zeit > 0.6); licht[0].wa = licht[0].w; licht[1].wa = licht[1].w; licht[0].an = an; licht[1].an = an && zwei; const mit = zwei && B.zustand === 'horcht' ? 0.21 : 0; licht[0].w = kopf - mit; licht[1].w = kopf - mit + doppelt;
    for (const s of schrauben) { if (s.sperre > 0) s.sperre -= dt; if (s.los) s.t += dt; const dunkel = wach() && !s.los && !licht.some((l) => l.an && Math.abs(kurz(s.w - l.w)) < P().halb + 0.12); if (dunkel && !s.dunkel && spielt().some((f) => Math.hypot(f.body.x - s.x, f.body.z - s.z) < 7)) k.klang('schwachstelle', s.x, s.z); s.dunkel = dunkel; } for (const v of sinkt) v.t += dt;
    for (const f of spielt()) { // zu lange im Licht: Er holt Luft (es wird rot), dann pustet er
      const l = wach() && !(f.festSeit > 0) ? imLicht(f) : null; let h = hell.get(f) || 0; if (l && !(f.schutz > 0)) { if (!h) k.klang('laden', f.body.x, f.body.z); h += dt; l.rot = Math.max(l.rot, h / (P().luft || 0.5)); } else h = Math.max(0, h - dt * 2.5);
      if (h > (P().luft || 0.5)) { h = 0; const b = f.body, dx = b.x - B.x0, dz = b.z - B.z0, r = Math.hypot(dx, dz) || 1; if (k.schaden(f, d.schaden || 10, B.x0, B.z0)) { B.verpasse(); f.schleudere(1.3, dx / r * 10, dz / r * 10, 0.55); pust = 0.8; k.klang('segel', B.x0, B.z0); k.klang('uhu', B.x0, B.z0); for (let i = 1; i < 6; i++) k.partikel.puff('rauch', B.x0 + dx * i / 6, 1.2, B.z0 + dz * i / 6, { zahl: 3 }); } } hell.set(f, h);
      if (B.laut() && B.zustand === 'suchen' && raschel <= 0 && f.body.grounded && !f.geduckt && !f.kann.leise && Math.hypot(f.body.vx, f.body.vz) > (d.leise || 3.6)) { const q = laub.find((o) => Math.hypot(o.x - f.body.x, o.z - f.body.z) < o.r); if (q) { raschel = 1.2; k.klang('blaetter', q.x, q.z); k.partikel.puff('erde', f.body.x, 0.2, f.body.z, { farbe: '#dba03a' }); horche(f.body.x, f.body.z, false); } }
      else if (B.laut() && B.zustand === 'suchen' && still <= 0 && f.geduckt && Math.hypot(f.body.vx, f.body.vz) > 0.6 && laub.some((o) => Math.hypot(o.x - f.body.x, o.z - f.body.z) < o.r)) { still = 1.8; k.klang('psst', f.body.x, f.body.z); } // schleichen: leise durchs Laub
    }
    for (const l of licht) l.rot = Math.max(0, l.rot - dt * 2);
  };
  // Eier klopfen ans Blech: Er schaut dorthin, wo sie herkamen
  B.treffer = (art, x, y, z, wer) => { if (Math.hypot(x - B.x0, z - B.z0) > SR + 0.3 || y > SOCKEL + 6) return false; if (art === 'ei') { k.klang('schalteraus', x, z); k.partikel.puff('stern', x, y, z, { zahl: 3 }); if (wer && wer.body) horche(wer.body.x, wer.body.z, true); } return art === 'ei'; };
  herzenBei(B, k, (i) => { const s = B.letzte, w = s.w + (i ? 0.5 : -0.5); return [B.x0 + Math.sin(w) * 5.4, 1.2, B.z0 + Math.cos(w) * 5.4]; });
  B.besiegt = () => { hell.clear(); }; B.zurueck = () => { hell.clear(); B.traut = 0; B.wechsle('suchen'); };

  // ---------- Bild ----------
  const w = st.bewege(new THREE.Object3D()); w.userData.form = null; k.scene.add(w); B.wurzel = w; const pose = new THREE.Object3D(); w.add(pose); st.setze(w, B.x0, SOCKEL, B.z0, 0, true); B.y = SOCKEL;
  const leib = st.neu('uh-leib', pose), kp = st.neu('uh-kopf', pose), augen = [st.neu('uh-auge', kp), st.neu('uh-auge', kp)], lampe = st.neu('uh-lampe', kp), fl = [st.neu('uh-fluegel', pose), st.neu('uh-fluegel', pose)], key = st.neu('uh-schluessel', pose), frage = st.neu('uh-frage');
  for (const o of [leib, kp, ...augen, lampe, ...fl, key, frage]) o.userData.immer = true;
  kp.position.y = 3.8; augen[0].position.set(0.76, 1.06, 1.24); augen[1].position.set(-0.76, 1.06, 1.24); augen[0].rotation.set(-0.06, 0.3, 0); augen[1].rotation.set(-0.06, -0.3, 0); lampe.position.set(0, 1.0, -1.6); lampe.rotation.y = PI; fl[0].position.set(1.5, 3.1, -0.05); fl[1].position.set(-1.5, 3.1, -0.05); fl[1].rotation.y = PI; key.position.set(0, 2.3, -1.5);
  const ACHSE = new THREE.Vector3(), rot = new THREE.Color('#ff4a2a'), gelb = new THREE.Color(kunst ? '#fff1a0' : '#ffe27a') /* am Laptop heller als die Laternen */; let kw = 0;
  const LY = kunst ? 0.36 : 0.09, male1 = (l, hoch) => { const p = l.p, h = P().halb; p[0] = B.x0; p[1] = LY; /* am Laptop über den Halmen, sonst zerfällt das Licht im Gras */ p[2] = B.z0; p[3] = B.x0 + Math.sin(l.wz) * 1.3; p[4] = hoch; p[5] = B.z0 + Math.cos(l.wz) * 1.3; for (let i = 0; i <= STRAHLEN; i++) { const a = l.wz - h + i / STRAHLEN * h * 2, r = weit(a), o = (2 + i) * 3, q = o + (STRAHLEN + 1) * 3; p[o] = p[q] = B.x0 + Math.sin(a) * r; p[o + 1] = p[q + 1] = LY; p[o + 2] = p[q + 2] = B.z0 + Math.cos(a) * r; } l.m.geometry.attributes.position.needsUpdate = true; };
  B.zeichne = (zt, dt) => {
    const z = B.zustand, t = B.zeit, n = Math.min(1, dt * 10); let rx = 0, rz = 0, fw = 0.06 + Math.sin(zt * 1.8) * 0.03, ky = Math.sin(zt * 1.8) * 0.03;
    kw += kurz(kopf - kw) * Math.min(1, dt * 20); kp.rotation.y = kw; let kz = 0;
    if (z === 'suchen' && halt > 0) kz = Math.sin(zt * 18) * 0.07; else if (z === 'horcht') { kz = t < 0.4 ? 0.3 : 0.16; ky += 0.12; } if (pust > 0) { rx = 0.14 * Math.sin(Math.min(1, pust / 0.8) * PI); fw = 0.55; }
    if (z === 'getroffen') { const q = Math.max(0, 1 - t / 2.8); rz = Math.sin(t * 6.5) * 0.17 * q; rx = Math.cos(t * 5) * 0.08 * q; fw = 0.5 + Math.sin(t * 18) * 0.35 * q; } else if (B.hp < 3 && z !== 'besiegt') rz = Math.sin(zt * 1.7) * 0.018 * (3 - B.hp);
    if (z === 'besiegt') { const q = Math.max(0, Math.min(1, (t - 1) / 0.95)); rz = t < 1.1 ? Math.sin(t * 9) * 0.13 : 0; rx = -q * q * 1.5 + (t > 1.95 ? Math.max(0, Math.sin((t - 1.95) * 9)) * 0.09 * Math.exp(-(t - 1.95) * 3) : 0); fw = 0.5 + (t < 2 ? Math.sin(t * 18) * 0.4 : 0); kp.rotation.y = kw + (t > 2 ? Math.sin(t * 2.4) * 0.12 : 0); }
    if (z === 'besiegt' && t > 1) { const g = -rx, sx = Math.sin(sturz), sz = Math.cos(sturz); pose.quaternion.setFromAxisAngle(ACHSE.set(sz, 0, -sx), g); pose.position.set(sx * Math.min(1, g) * 1.9, g > 0.3 ? Math.sin(g) * 0.55 : 0, sz * Math.min(1, g) * 1.9); } // kippt über die Kante
    else { pose.rotation.x += (rx - pose.rotation.x) * n; pose.rotation.z += (rz - pose.rotation.z) * n; pose.position.set(0, 0, 0); }
    kp.rotation.z += (kz - kp.rotation.z) * n; kp.position.y = 3.8 + ky; for (const i of [0, 1]) fl[i].rotation.z += ((i ? 1 : 1) * fw - fl[i].rotation.z) * n; key.rotation.z = z === 'besiegt' ? key.rotation.z : zt * 1.2;
    const aus = z === 'besiegt' ? 1 : z === 'getroffen' ? puls(t) : 0, rote = Math.max(licht[0].rot, licht[1].rot); for (const a of augen) { st.farbe(a, mische(rote > 0.25 ? '#ff9a7a' : '#ffffff', '#6a6070', aus)); a.scale.y = halt > 0 && halt < 0.2 ? 0.15 : 1; } lampe.visible = B.phase >= 2; st.farbe(lampe, mische(licht[1].rot > 0.25 ? '#ff9a7a' : '#ffffff', '#6a6070', aus));
    licht.forEach((l, i) => { l.m.visible = l.an; if (!l.an) { l.wz = l.w; return; } l.wz = l.wz === undefined ? l.w : l.wz + kurz(l.w - l.wz) * Math.min(1, dt * 22); male1(l, SOCKEL + 4.8 - (i ? 0.1 : 0)); l.m.material.color.copy(gelb).lerp(rot, Math.min(1, l.rot)); l.m.material.opacity = (kunst ? 0.5 : 0.42) + Math.min(1, l.rot) * 0.16 + Math.sin(zt * 7 + i) * 0.015; });
    for (const s of schrauben) { s.dreh += (s.soll - s.dreh) * Math.min(1, dt * 12); const raus = s.dreh * 0.13, q = s.t; if (s.los) { s.n.visible = q < 1.6; const r = SR + 0.1 + raus + q * 4.4; s.n.position.set(B.x0 + Math.sin(s.w) * r, Math.max(0.3, SOCKEL * 0.52 + q * 5.5 - q * q * 11), B.z0 + Math.cos(s.w) * r); s.n.rotation.x = q * 7; } else { const r = SR - 0.05 + raus; s.n.position.set(B.x0 + Math.sin(s.w) * r, SOCKEL * 0.52, B.z0 + Math.cos(s.w) * r); } s.n.rotation.z = s.dreh * 1.6 + (s.dunkel ? Math.sin(zt * 6) * 0.1 : 0); if (s.dunkel) B.leuchte(s.n.position.x, s.n.position.y, s.n.position.z, 0.72); const nah = !s.los && wach() && spielt().some((f) => Math.hypot(f.body.x - s.x, f.body.z - s.z) < 5); s.n.scale.setScalar(1 + (nah ? Math.max(0, Math.sin(zt * 6)) * 0.14 : Math.max(0, Math.sin(zt * 2.6 + s.w)) * 0.06)); }
    for (const v of sinkt) { const q = Math.min(1, v.t / 1.6); v.n.visible = q < 1; v.n.position.y = -q * q * (v.h + 2); v.n.rotation.z = Math.sin(v.t * 11) * 0.07; }
    for (const o of laub) { o.n.visible = B.phase >= 2; o.n.position.set(o.x, 0.04, o.z); o.n.scale.set(o.r, 1, o.r); }
    frage.visible = z === 'horcht' && t < 1.8; if (frage.visible) { frage.position.set(B.x0, SOCKEL + 6.6 + Math.sin(t * 6) * 0.1, B.z0); frage.rotation.y = Math.sin(t * 3) * 0.4; frage.scale.setScalar(1.6 * Math.min(1, t * 6)); }
  };
  Object.assign(B, { schrauben, verstecke, licht, laubOrte: laub, sockel: SR, wach, dreht: () => (B.zustand === 'suchen' && halt <= 0 && pust <= 0 ? richtung * P().dreht : 0), halb: () => P().halb, kopf: () => kopf });
  return B;
}
