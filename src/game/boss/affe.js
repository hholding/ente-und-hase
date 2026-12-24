// Welt 4: der Affenkönig-Automat. Er sitzt auf einem Tempelthron, davor hängen Plattformen an Lianen über einer Schlucht.
// Mangos regnen (Marke am Boden) und bleiben liegen: Unten hebt man sie auf und wirft sie in die Körbe auf den höheren Plattformen.
// Dann schwingt der Affe an einer Liane durch eine rot blinkende Plattform und kippt sie um.
// Zurück auf dem Thron trommelt er mit offener Brustklappe: jetzt eine Mango hineinwerfen, vom Korb aus oder eine, die gerade neben einem liegt. Ein Ei der Ente kitzelt
// ihn, dann trommelt er länger. Runde 1 kommt ohne Lianenschwung aus, in Runde 3 geht die Klappe im Trommeltakt auf und zu ("klappe").
// Zahlen: content/boss4.json ("phasen", "plattformen").
import * as THREE from 'three';
import { male, ton } from '../maler.js';
import { kugel, kunst, puls, mische } from '../bau.js';
import { addBox, addCylinder, beweglich, versetze } from '../../engine/collision.js';
import { bossBasis } from './basis.js';
import { niete, reif, linie, auge, tupfer, spielende, herzenBei } from './bauhilfe.js';

const PI = Math.PI, KUPFER = '#c07a3e', FELL = '#7b4a2e', CREME = '#f6d9a8', GOLD = '#f2bf3e', TUERKIS = '#2f9a8c', HOLZ = '#a0703f', SEIL = '#d9b984', LAUB = '#5cab4c';
const ASTHOEHE = 13;

export function affe(d, k) {
  const B = bossBasis(d, k, { name: 'Affenkönig-Automat', hoehe: 5.6, start: 'intro' }), st = k.stapel, P = B.werte(d.phasen, { fenster: ['trommeln'], warnung: ['takt', 'warnung', 'schwung'] }); B.chancen = ['trommeln'];
  st.form('af-leib', () => male((m) => {
    m.kugel(1.3, KUPFER, [0, 1.75, -0.05], [1, 1.08, 0.92], 0.72); m.rund(0.95, 1.12, 0.6, ton(FELL, 1.05), [0, 0.72, 0], undefined, 0.8); reif(m, 1.13, 0.1, GOLD, [0, 0.98, 0], [PI / 2, 0, 0], undefined, 20);
    for (let i = 0; i < 10; i++) { const w = i / 10 * PI * 2; niete(m, 0.07, '#ffe9b0', [Math.sin(w) * 1.19, 1.12, Math.cos(w) * 1.12]); }
    // Brust: runder Rahmen, dahinter dunkel
    reif(m, 0.78, 0.13, GOLD, [0, 1.95, 1.08], [-0.1, 0, 0], undefined, 20); m.rund(0.74, 0.74, 0.08, '#2b1a14', [0, 1.95, 1.05], [PI / 2 - 0.1, 0, 0]); for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2 + 0.4; niete(m, 0.055, '#fff2c8', [Math.sin(w) * 0.78, 1.95 + Math.cos(w) * 0.78, 1.2 - Math.cos(w) * 0.08]); }
    // Münzschlitz und Schultern
    m.rundkasten(0.5, 0.26, 0.12, 0.05, '#8f98a5', [0, 0.98, 1.16]); m.kasten(0.3, 0.06, 0.06, '#241712', [0, 0.98, 1.21]);
    for (const s of [-1, 1]) { m.kugel(0.52, FELL, [s * 1.2, 2.55, 0], [1, 0.9, 1], 0.8); reif(m, 0.42, 0.08, GOLD, [s * 1.42, 2.5, 0], [0, PI / 2, 0], undefined, 12); }
    m.rund(0.45, 0.6, 0.4, '#8f98a5', [0, 3.05, 0]);
    // Aufziehschlüssel und Ringelschwanz
    m.rund(0.1, 0.1, 0.6, GOLD, [0, 1.9, -1.35], [PI / 2, 0, 0]); for (const s of [-1, 1]) reif(m, 0.32, 0.11, GOLD, [s * 0.35, 1.9, -1.65], undefined, undefined, 12);
    let x = 0, y = 0.7, z = -0.95; for (let i = 0; i < 8; i++) { const w = i * 0.7 - 0.5, nx = x + Math.sin(w * 0.5) * 0.12, ny = y + Math.sin(w) * 0.42, nz = z - Math.cos(w) * 0.42; m.balken([x, y, z], [nx, ny, nz], 0.26 - i * 0.009, i % 2 ? FELL : ton(FELL, 1.25), 0.26, true); x = nx; y = ny; z = nz; }
  }));
  st.form('af-kopf', () => male((m) => {
    m.kugel(1.0, FELL, [0, 0.75, -0.08], [1.05, 0.98, 0.95], 0.8); for (const s of [-1, 1]) { m.rund(0.44, 0.44, 0.22, FELL, [s * 1.12, 0.72, -0.05], [PI / 2, 0, 0]); m.rund(0.28, 0.28, 0.1, CREME, [s * 1.12, 0.72, 0.05], [PI / 2, 0, 0]); m.teil(kugel(0.47, 14), CREME, { pos: [s * 0.35, 0.9, 0.52], scale: [0.95, 1, 0.75] }); }
    m.teil(kugel(0.62, 19), CREME, { pos: [0, 0.4, 0.66], scale: [1.15, 0.72, 0.72], unten: 0.86 }); reif(m, 1.02, 0.05, GOLD, [0, 0.75, -0.12], [0, PI / 2, 0], [0.95, 0.98, 1], 20);
    // Knopfaugen, Brauen, Nase, geschlossener Mund
    for (const s of [-1, 1]) { auge(m, s * 0.33, 0.92, 0.85, 0.17); m.kasten(0.46, 0.12, 0.13, ton(FELL, 0.6), [s * 0.36, 1.22, 0.78], [0.1, 0, s * 0.35]); niete(m, 0.05, '#5a3524', [s * 0.11, 0.56, 1.09]); m.kugel(0.13, '#f0a08a', [s * 0.62, 0.5, 0.86], [1, 0.7, 0.4]); }
    linie(m, [-2, -1, 0, 1, 2].map((i) => { const x = i * 0.165, y = 0.25 + i * i * 0.038; return [x, y, 0.665 + 0.446 * Math.sqrt(1 - (x / 0.713) ** 2 - ((y - 0.4) / 0.446) ** 2)]; }), 0.055, '#6b3a28');
  }));
  st.form('af-krone', () => male((m) => { m.rund(0.66, 0.6, 0.34, GOLD, [0, 0.12, 0]); m.teil(new THREE.SphereGeometry(0.5, 10, 4, 0, PI * 2, 0, PI / 2), '#c8404a', { pos: [0, 0.26, 0], scale: [1, 0.6, 1] }); for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2; m.kegel(0.17, 0.5, GOLD, [Math.sin(w) * 0.54, 0.5, Math.cos(w) * 0.54]); niete(m, 0.075, '#fff0b0', [Math.sin(w) * 0.54, 0.76, Math.cos(w) * 0.54]); niete(m, 0.085, i % 2 ? '#e5484d' : TUERKIS, [Math.sin(w + 0.52) * 0.63, 0.14, Math.cos(w + 0.52) * 0.63]); } }));
  st.form('af-klappe', () => male((m) => { m.teil(new THREE.CircleGeometry(0.72, 14, -PI / 2, PI), TUERKIS, { pos: [-0.72, 0, 0] }); m.teil(new THREE.CircleGeometry(0.72, 14, -PI / 2, PI), ton(TUERKIS, 0.6), { pos: [-0.72, 0, -0.03] }); m.kugel(0.09, GOLD, [-0.54, 0, 0.05]); for (const y of [-0.36, 0.36]) m.kasten(0.4, 0.07, 0.04, GOLD, [-0.36, y, 0.02]); }), new THREE.MeshLambertMaterial({ vertexColors: true, side: THREE.DoubleSide }));
  st.form('af-kern', () => male((m) => { m.kugel(0.58, '#ff8a2e', [0, 0, 0], [1, 1, 0.35]); tupfer(m, 0.36, '#ffe08a', [0, 0, 0.14], [1, 1, 0.4]); for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2; m.kasten(0.13, 0.16, 0.12, '#ff6a2e', [Math.sin(w) * 0.6, Math.cos(w) * 0.6, 0], [0, 0, -w]); } }), new THREE.MeshBasicMaterial({ vertexColors: true }));
  st.form('af-arm', () => male((m) => { m.rund(0.27, 0.23, 1.15, FELL, [0, -0.62, 0], undefined, 0.85); tupfer(m, 0.3, KUPFER, [0, -1.25, 0]); reif(m, 0.3, 0.06, GOLD, [0, -1.25, 0], [0, PI / 2, 0], undefined, 12); }));
  st.form('af-hand', () => male((m) => { m.rund(0.23, 0.3, 1.0, ton(FELL, 1.1), [0, -0.55, 0], undefined, 0.85); reif(m, 0.3, 0.07, GOLD, [0, -0.98, 0], [PI / 2, 0, 0], undefined, 12); m.teil(kugel(0.42, 13), CREME, { pos: [0, -1.3, 0.02], scale: [1, 0.95, 0.9], unten: 0.85 }); for (let i = 0; i < 3; i++) m.teil(new THREE.SphereGeometry(0.14, 6, 4), CREME, { pos: [-0.2 + i * 0.2, -1.45, 0.26], scale: [0.9, 1.5, 0.9], rot: [0.5, 0, 0] }); }));
  st.form('af-bein', () => male((m) => { m.rund(0.3, 0.26, 0.7, FELL, [0, -0.3, 0], undefined, 0.85); m.kugel(0.36, CREME, [0, -0.72, 0.2], [0.95, 0.5, 1.4], 0.85); }));
  st.form('af-mango', () => male((m) => { m.kugel(0.42, '#ffb52e', [0, 0.42, 0], [0.88, 1.15, 0.88], '#e8522e'); m.kugel(0.1, '#fff0b8', [-0.14, 0.62, 0.3], [1, 1.3, 0.5]); m.rund(0.035, 0.05, 0.2, '#6b4a30', [0, 0.95, 0]); m.teil(new THREE.SphereGeometry(0.26, 7, 5), LAUB, { pos: [0.2, 0.98, 0], scale: [1, 0.16, 0.5], rot: [0, 0, 0.3] }); }));
  st.form('af-liane', () => male((m) => { if (kunst) { m.rund(0.045, 0.045, 1, '#6f8a44', [0, -0.5, 0]); for (let i = 0; i < 7; i++) m.teil(new THREE.SphereGeometry(0.15, 10, 6), i % 2 ? '#7dbb5b' : LAUB, { pos: [i % 2 ? 0.1 : -0.1, -0.08 - i * 0.13, 0], rot: [0.4, 0, i % 2 ? 0.5 : -0.5], scale: [1, 0.05, 0.6] }); return; } m.rund(0.09, 0.09, 1, '#6f9a44', [0, -0.5, 0]); for (let i = 0; i < 8; i++) m.teil(new THREE.SphereGeometry(0.3, 6, 4), i % 2 ? '#7dbb5b' : LAUB, { pos: [i % 2 ? 0.18 : -0.18, -0.06 - i * 0.12, 0], scale: [1, 0.03, 0.55] }); }));
  // Hängende Plattform: runde Bretter, Seilrand, Moos, drei Seile zum Knoten darüber
  const scheibe = (r, hoch) => (m) => {
    m.rund(r, r * 0.94, 0.34, hoch ? ton(HOLZ, 1.12) : HOLZ, [0, -0.2, 0], undefined, 0.68); const n = Math.round(r * 2 / 0.52); for (let i = 0; i < n; i++) { const x = -r + (i + 0.5) * r * 2 / n, l = Math.sqrt(Math.max(0, r * r - x * x)) * 1.93; m.kasten(r * 2 / n - 0.05, 0.08, l, ton('#c89459', i % 2 ? 1 : 0.88), [x, -0.02, 0]); }
    m.ring(r, 0.13, SEIL, [0, -0.1, 0], [PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const w = i * 2.4 + r; m.kugel(0.3 + (i % 3) * 0.09, i % 2 ? LAUB : '#76bd58', [Math.sin(w) * r * 0.97, -0.1, Math.cos(w) * r * 0.97], [1.2, 0.4, 1.2]); }
    for (let i = 0; i < 3; i++) { const w = i / 3 * PI * 2 + PI; m.balken([Math.sin(w) * r, -0.1, Math.cos(w) * r], [0, 5.2, 0], 0.09, SEIL, 0.09, true); m.rund(0.13, 0.13, 0.5, '#76502f', [Math.sin(w) * r, 0.05, Math.cos(w) * r]); } m.kugel(0.22, SEIL, [0, 5.2, 0]);
    if (hoch) m.ring(r + 0.06, 0.09, GOLD, [0, -0.3, 0], [PI / 2, 0, 0]);
  };
  st.form('af-korb', () => male((m) => { m.rund(0.72, 0.52, 0.62, '#c9995a', [0, 0.31, 0], undefined, 0.7); m.rund(0.62, 0.62, 0.03, '#5a3a22', [0, 0.6, 0]); for (const y of [0.16, 0.38]) m.ring(0.58 + y * 0.28, 0.05, '#e0b878', [0, y, 0], [PI / 2, 0, 0]); m.ring(0.72, 0.09, '#a87840', [0, 0.62, 0], [PI / 2, 0, 0]); }));

  // ---------- Arena: zwei Urwaldriesen mit Ästen über der Schlucht, dazu der Thron ----------
  const baueArena = () => {
    const m = k.welt.maler, T = d.thron || { b: 6.4, h: 4 };
    for (const s of [-1, 1]) {
      m.ab(s * 17.5, 0, -4); if (kunst) { m.art = 'holz'; m.teil(new THREE.CylinderGeometry(1.5, 2.7, 30, 28, 12), '#a87a52', { pos: [0, -1, 0], unten: 0.75 }); for (let i = 0; i < 9; i++) { const w = i * 2.4 + s, y = -3 + i * 1.9, r = 2.05 - y * 0.04; m.teil(new THREE.SphereGeometry(1, 12, 7), ['#6fae48', '#83bd52', '#5f9f44'][i % 3], { pos: [Math.sin(w) * r, y, Math.cos(w) * r], scale: [0.62, 0.13, 0.5], rot: [0, w, 0], art: 'laub' }); } m.art = undefined; } else m.rund(1.5, 2.7, 30, '#6b4d36', [0, -1, 0], undefined, 0.6); Object.assign(addCylinder(k.solids, s * 17.5, -4, 2, 14, -16), { glatt: true, luftig: true });
      for (let i = 0; i < 6; i++) { const w = i * 1.05; m.balken([Math.sin(w) * 1.5, -2, Math.cos(w) * 1.5], [Math.sin(w) * 4.6, -12.5, Math.cos(w) * 4.6], 1.0, '#5d4230', 0.8, true); }
      if (kunst) m.art = 'krone'; for (let i = 0; i < 9; i++) { const w = i * 2.4, r = i ? 3.2 : 0; m.kugel(2.6 + (i % 3) * 0.5, i % 2 ? '#4a9446' : LAUB, [Math.sin(w) * r, ASTHOEHE + 2.6 + (i % 3), Math.cos(w) * r], [1.2, 0.8, 1.2], 0.72); } m.art = undefined; for (let i = 0; i < 9; i++) { const w = i * 2.1; m.kugel(0.36, i % 2 ? '#ffb52e' : '#ee6a34', [Math.sin(w) * 4.6, ASTHOEHE + 0.9 - (i % 3) * 0.3 + (i % 2) * 0.05, Math.cos(w) * 4.6], [0.85, 1.2, 0.85], '#e8522e'); }
      m.ab();
    }
    for (const z of [2.6, -3.6]) { m.balken([-17.5, ASTHOEHE - 1.6, -4], [-8, ASTHOEHE + 0.2, z], 1.0, '#6b4d36', 1, true); m.balken([17.5, ASTHOEHE - 1.6, -4], [8, ASTHOEHE + 0.2, z], 1.0, '#6b4d36', 1, true); m.balken([-8, ASTHOEHE + 0.2, z], [8, ASTHOEHE + 0.2, z], 0.75, '#76553b', 0.75, true); for (let i = 0; i < 11; i++) { const x = -12.5 + i * 2.5; m.kugel(1.15 + (i % 3) * 0.3, i % 2 ? '#4a9446' : '#5fae50', [x, ASTHOEHE + 0.9, z + (i % 2 ? 0.6 : -0.6)], [1.4, 0.62, 1.2], 0.72); } }
    // Thron: Tempelsockel mit Lehne, Sonnenscheibe und Mangohaufen
    m.ab(B.x0, 0, B.z0 - 0.6); const S = '#b3b08c', S2 = ton(S, 0.86), h = T.h;
    for (let i = 0; i < 7; i++) m.rundkasten(T.b + i * 0.5, 1.9, T.b - 0.8 + i * 0.5, 0.12, i % 2 ? S2 : S, [0, h - 1.35 - i * 2, 0], undefined, 0.74); m.rundkasten(T.b + 0.5, 0.42, T.b - 0.3, 0.1, ton(S, 1.12), [0, h - 0.21, 0]);
    for (let i = 0; i < 5; i++) m.rundkasten(0.8, 0.72, 0.14, 0.06, i % 2 ? TUERKIS : ton(S, 1.15), [(i - 2) * 1.18, h - 1.2, T.b / 2 - 0.38]);
    m.rundkasten(4.6, 5.2, 0.9, 0.2, S, [0, h + 2.5, -2.2], undefined, 0.78); for (const s of [-1, 1]) { m.rundkasten(0.9, 6.2, 1.2, 0.14, ton(S, 1.06), [s * 2.5, h + 3, -2.1], undefined, 0.78); m.kugel(0.55, GOLD, [s * 2.5, h + 6.4, -2.1]); m.rundkasten(0.9, 1.1, 2.6, 0.12, S2, [s * 2.55, h + 0.5, -0.6], undefined, 0.8); }
    m.rund(1.7, 1.7, 0.3, GOLD, [0, h + 5.2, -1.75], [PI / 2, 0, 0]); m.rund(1.25, 1.25, 0.34, '#e8862e', [0, h + 5.2, -1.72], [PI / 2, 0, 0]); for (let i = 0; i < 12; i++) { const w = i / 12 * PI * 2; m.kegel(0.24, 0.8, GOLD, [Math.sin(w) * 2.0, h + 5.2 + Math.cos(w) * 2.0, -1.8], [0, 0, -w]); }
    for (let i = 0; i < 12; i++) { const s = i % 2 ? 1 : -1, w = i * 1.3; m.kugel(0.4, i % 3 ? '#ffb52e' : '#f0803a', [s * (2.5 + Math.sin(w) * 0.5), h + 0.35 + (i > 7 ? 0.5 : 0), 1.7 + Math.cos(w) * 0.5], [0.9, 1.1, 0.9], '#e8522e'); }
    for (let i = 0; i < 16; i++) { const s = i % 2 ? 1 : -1; m.kugel(0.45 + (i % 4) * 0.12, i % 3 ? LAUB : '#76bd58', [s * (T.b / 2 + 0.1) * (0.6 + (i % 5) * 0.1), h - 0.1 - (i % 4) * 1.4 + i * 0.006, T.b / 2 - 0.5], [1.3, 0.6, 0.7]); } m.ab();
    addBox(k.solids, B.x0, B.z0 - 0.6, T.b + 0.5, T.b - 0.3, h, -16).glatt = true; B.y0 = B.y = h;
  };
  baueArena();

  // ---------- Plattformen ----------
  const platten = d.plattformen.map((o, i) => {
    const name = st.form('af-platte' + o.r + (o.hoch ? 'h' : ''), () => male(scheibe(o.r, o.hoch))), n = st.bewege(st.neu(name)), s = beweglich(k.solids, addCylinder(k.solids, o.x, o.z, o.r, o.h, o.h - 0.5)); s.luftig = true; s.unsicher = true; s.glatt = true; n.userData.immer = true; n.rotation.order = 'YXZ'; st.setze(n, o.x, o.h, o.z, 0, true);
    const L = st.neu('af-liane'); L.userData.immer = true; const p = { i, d: o, x: o.x, y: o.h, z: o.z, x0: o.x, z0: o.z, r: o.r, h: o.h, hoch: !!o.hoch, n, s, L, dip: 0, kippt: 0, seite: 1, warnt: 0, korb: 0, drin: [] };
    if (p.hoch) { const c = st.neu('af-korb', n); c.userData.immer = true; p.kx = -Math.sign(o.x) * 0.1; p.kz = -o.r + 0.95; c.position.set(p.kx, 0, p.kz); for (let j = 0; j < 3; j++) { const q = st.neu('af-mango', n); q.userData.immer = true; q.position.set(p.kx + Math.sin(j * 2.1) * 0.26, 0.36, p.kz + Math.cos(j * 2.1) * 0.26); q.rotation.set(0.3, j, 0.3); q.visible = false; p.drin.push(q); } }
    return p;
  });
  const fest = (p) => p.kippt <= 0, untereP = platten.filter((p) => !p.hoch), hoheP = platten.filter((p) => p.hoch);
  const auf = (f, rand = 0.3) => { const b = f.body; for (const p of platten) if (fest(p) && Math.hypot(b.x - p.x, b.z - p.z) < p.r + rand && b.y > p.y - 0.4 && b.y < p.y + 2.6) return p; return null; };
  const spielt = () => spielende(k);
  // Ein Punkt, der auf seiner Plattform mitfährt (p = null: fester Boden)
  const punkt = (p, x, z) => (p ? { p, dx: x - p.x, dz: z - p.z } : { p: null, dx: x, dz: z, y: k.boden(x, z, 3) }), ort = (o) => (o.p ? [o.p.x + o.dx, o.p.y, o.p.z + o.dz] : [o.dx, o.y, o.dz]);
  const drin = (p, x, z, rand = 0.5) => { const dx = x - p.x, dz = z - p.z, l = Math.hypot(dx, dz), m = p.r - rand; return l > m ? [p.x + dx / l * m, p.z + dz / l * m] : [x, z]; };

  // ---------- Mangos: fallen (mit Marke), liegen, fliegen in den Korb oder zur Brust ----------
  const mangos = []; B.mangos = mangos;
  const mangoWeg = (o) => { const i = mangos.indexOf(o); if (i >= 0) mangos.splice(i, 1); st.entferne(o.n); if (o.m) st.entferne(o.m); };
  const mango = (z, wo, mehr) => { const n = st.bewege(st.neu('af-mango')); n.userData.immer = true; const o = Object.assign({ n, z, wo, t: 0, x: 0, y: 0, zz: 0, w: k.zufall() * 6 }, mehr); if (z === 'faellt' || z === 'prallt') { o.m = st.neu('zielmarke'); o.m.userData.immer = true; } mangos.push(o); st.setze(n, o.x, o.y, o.zz, 0, true); return o; };
  const regne = () => { // auf jede gesteuerte Figur eine, dazu eine irgendwo unten, damit immer genug zum Sammeln da sind
    const ziele = spielt().map((f) => { const b = f.body, p = auf(f, 0.6) || (b.z > d.steg ? null : untereP.filter(fest).sort((a, c) => Math.hypot(a.x - b.x, a.z - b.z) - Math.hypot(c.x - b.x, c.z - b.z))[0]) || null, x = b.x + b.vx * 0.4, z = b.z + b.vz * 0.4; if (!p) return punkt(null, x, Math.max(z, d.steg + 0.8)); return punkt(p, ...drin(p, x, z)); });
    const frei = untereP.filter((p) => fest(p) && !ziele.some((o) => o.p === p)); if (frei.length) { const p = frei[Math.floor(k.zufall() * frei.length)], w = k.zufall() * 6.28; ziele.push(punkt(p, p.x + Math.sin(w) * 0.9, p.z + Math.cos(w) * 0.9)); }
    for (const wo of ziele) { const [x, y, z] = ort(wo); mango('faellt', wo, { x, y: y + ASTHOEHE, zz: z, dauer: d.fall || 1.35 }); } k.klang('wurf', B.x, B.z + 8);
  };
  const lande = (o) => {
    const [x, y, z] = ort(o.wo); k.klang('platsch', x, z); k.partikel.puff('erde', x, y + 0.1, z, { farbe: '#ffb52e' }); for (const f of spielt()) { const b = f.body; if (Math.hypot(b.x - x, b.z - z) < 1.15 && b.y < y + 1.5 && b.y + 1 > y) k.schaden(f, d.schaden || 10, x + 0.01, z); }
    if (o.wo.p && !fest(o.wo.p)) return mangoWeg(o); if (o.z === 'faellt' && P().prallt) { // Phase 2: prallt einmal ab und springt ein Stück weiter
      const p = o.wo.p, w = k.zufall() * 6.28; let q; if (p) { const nah = platten.filter((c) => c !== p && fest(c) && !c.hoch && Math.hypot(c.x - p.x, c.z - p.z) < 9); const c = nah.length && k.zufall() < 0.5 ? nah[Math.floor(k.zufall() * nah.length)] : p; q = punkt(c, ...drin(c, (c === p ? x : c.x) + Math.sin(w) * 2.4, (c === p ? z : c.z) + Math.cos(w) * 2.4, 0.6)); } else q = punkt(null, x + Math.sin(w) * 2.2, Math.max(d.steg + 0.8, z + Math.cos(w) * 1.6));
      o.z = 'prallt'; o.t = 0; o.von = [x, y, z]; o.wo = q; o.dauer = 1.05; k.klang('feder', x, z); return;
    }
    st.entferne(o.m); o.m = null; o.z = 'liegt'; o.t = 0; const L = mangos.filter((q) => q.z === 'liegt'); if (L.length > 7) { const a = L[0], [ax, ay, az] = ort(a.wo); k.partikel.puff('rauch', ax, ay, az, { zahl: 3 }); mangoWeg(a); }
  };
  const liegtBei = (f) => { let best = null, l0 = 2.4; for (const o of mangos) if (o.z === 'liegt') { const [x, y, z] = ort(o.wo), l = Math.hypot(x - f.body.x, z - f.body.z); if (l < l0 && Math.abs(y - f.body.y) < 1.6) { l0 = l; best = o; } } return best; };
  // Zum Korb: lieber dorthin, wo der andere steht, sonst zum nächsten
  const korbFuer = (f) => { const da = hoheP.filter((p) => fest(p) && p.korb < 3); return da.sort((a, c) => wert(a) - wert(c))[0] || null; function wert(p) { return Math.hypot(p.x - f.body.x, p.z - f.body.z) - (k.figuren.some((g) => g !== f && g.dabei && auf(g) === p) ? 30 : 0) - (p.korb ? 0 : 1); } };
  const brust = () => ({ x: B.x + Math.sin(B.blick) * 1.4, y: B.y + 2.95, z: B.z + Math.cos(B.blick) * 1.4 });
  const auf_ = () => { const c = P().klappe; return !c || (B.zeit - 0.42) % (c[0] + c[1]) < c[0]; }, offen = () => B.zustand === 'trommeln' && B.zeit > 0.42 && auf_(); // klappe: [Sekunden offen, Sekunden zu]
  B.nutzbar = (f) => { const p = auf(f, 0.1), o = liegtBei(f); if (p && p.hoch) { if (offen() && (o || p.korb)) return 'Mango werfen!'; if (o && p.korb < 3) return 'Mango in den Korb'; return null; } if (!o) return null; return offen() ? 'Mango werfen!' : korbFuer(f) ? 'Mango in den Korb' : 'Körbe voll! Gleich werfen'; };
  B.nutze = (f) => {
    const b = f.body, p = auf(f, 0.1); let o = liegtBei(f); if (!offen() && !(p && p.hoch ? p.korb < 3 : korbFuer(f))) return; f.zeige('wurf', 0.35); k.klang('wurf', b.x, b.z);
    if (offen() && (o || (p && p.hoch && p.korb))) { if (!o) { p.korb--; o = mango('fliegt', null, {}); } const m = brust(); f.dreheSofort(Math.atan2(Math.sin(Math.atan2(m.x - b.x, m.z - b.z) - f.blick), Math.cos(Math.atan2(m.x - b.x, m.z - b.z) - f.blick))); Object.assign(o, { z: 'fliegt', t: 0, von: [b.x, b.y + 1, b.z], dauer: 0.7, wer: f, hoch: 2.4 }); return; }
    const c = p && p.hoch ? p : korbFuer(f); if (!o || !c) return; c.erwartet = (c.erwartet || 0) + 1; Object.assign(o, { z: 'korb', t: 0, von: [b.x, b.y + 1, b.z], dauer: 0.75, zu: c, hoch: 2.6 });
  };
  B.treffer = (art, x, y, z) => { if (art !== 'ei') return false; const m = brust(); if (Math.hypot(x - m.x, y - m.y, z - m.z) < 1.3) { if (offen() && B.kitzel < 2) { B.kitzel++; B.zeit = Math.max(0.4, B.zeit - 1.6); B.lacht = 0.8; k.klang('lachen', B.x, B.z); B.sage('@affe.kitzel', 1.4); } else k.klang('schalteraus', x, z); return true; } return Math.hypot(x - B.x, z - B.z) < 1.4 && y > B.y && y < B.y + 5; };
  B.ziele = (fn) => { if (offen()) { const m = brust(); fn(m.x, m.y, m.z, 2); } };

  // ---------- Lianenschwung ----------
  const aste = st.neu('af-liane'); aste.userData.immer = true; aste.visible = false; let ziel = null, seite = 1, W = 0; const HAND = 4.9;
  const waehle = () => { // die Plattform, auf der jemand steht (oder die nächste)
    const l = spielt(), f = l[Math.floor(k.zufall() * l.length)]; if (!f) return untereP[0]; let p = auf(f, 0.8); if (!p) p = platten.filter((c) => fest(c) && !c.hoch).sort((a, c) => Math.hypot(a.x - f.body.x, a.z - f.body.z) - Math.hypot(c.x - f.body.x, c.z - f.body.z))[0]; return p || untereP[0];
  };
  const bahn = (q) => { const x = ziel.x + seite * 15.5 * Math.cos(q * PI), a = (x - ziel.x) / 15.5; return [x, ziel.y + 0.15 + a * a * 6.4, ziel.z]; }; // q: 0 Anfang, 0.5 ganz unten, 1 drüben
  const flug = (a, b, q, hoch) => [a[0] + (b[0] - a[0]) * q, a[1] + (b[1] - a[1]) * q + Math.sin(q * PI) * hoch, a[2] + (b[2] - a[2]) * q];
  const setze = (o) => { B.x = o[0]; B.y = o[1]; B.z = o[2]; }, thron = [B.x0, B.y0, B.z0]; let von = thron;

  Object.assign(B.zustaende, {
    intro(dt, t, neu) { if (neu) { k.klang('affe'); B.sage('@affe.intro', 3); } if (t > 2.6) B.wechsle('regen'); },
    regen(dt, t, neu) { if (neu) { W = 0; k.klang('laden', 0, 0); } B.dreheZu(B.naechster(), dt, 2); const p = P(); if (B.n < p.wuerfe && t > 0.9 + B.n * p.takt) { B.n++; regne(); k.wackle(0.12); } if (B.n >= p.wuerfe && t > 0.9 + p.wuerfe * p.takt + 0.9) B.wechsle(p.schwuenge ? 'hoch' : 'trommeln'); },
    // Er springt an die Liane am Rand, die Plattform blinkt rot
    hoch(dt, t, neu) { if (neu) { ziel = waehle(); seite = W % 2 ? -seite : (spielt()[0] || { body: { x: 1 } }).body.x > ziel.x ? 1 : -1; von = [B.x, B.y, B.z]; ziel.warnt = 1; k.klang('sprung', B.x, B.z); k.klang('pfiff'); if (!W) B.sage('@affe.schwung', 1.6); } const q = Math.min(1, t / 0.75); setze(flug(von, bahn(0), q, 3)); B.blick += Math.atan2(Math.sin(-seite * PI / 2 - B.blick), Math.cos(-seite * PI / 2 - B.blick)) * Math.min(1, dt * 8); if (q >= 1) B.wechsle('zielen'); },
    zielen(dt, t) { setze(bahn(0)); if (t > P().warnung) { B.wechsle('schwung'); k.klang('affe', ziel.x, ziel.z); } },
    schwung(dt, t) {
      const q = Math.min(1, t / P().schwung), e = q < 0.5 ? 2 * q * q : 1 - 2 * (1 - q) * (1 - q); setze(bahn(e)); for (const f of spielt()) { const b = f.body; if (Math.hypot(b.x - B.x, b.z - B.z) < 1.75 && b.y < B.y + 4 && b.y + 1 > B.y) k.schaden(f, d.schaden || 10, B.x + seite * 1.2, B.z); }
      if (B.n === 0 && e > 0.46) { B.n = 1; ziel.kippt = d.gekippt || 4.6; ziel.seite = -seite; ziel.warnt = 0; k.klang('rums', ziel.x, ziel.z); k.klang('kiste', ziel.x, ziel.z); k.wackle(0.35); k.partikel.puff('holz', ziel.x, ziel.y, ziel.z, { faktor: 1.5 }); k.partikel.puff('blaetter', ziel.x, ziel.y, ziel.z); for (const o of mangos.slice()) if (o.wo && o.wo.p === ziel && o.z === 'liegt') mangoWeg(o); }
      if (q >= 1) { W++; if (W < P().schwuenge) B.wechsle('hoch'); else B.wechsle('zurueck'); }
    },
    zurueck(dt, t, neu) { if (neu) { von = [B.x, B.y, B.z]; k.klang('sprung', B.x, B.z); } const q = Math.min(1, t / 0.8); setze(flug(von, thron, q, 3.4)); B.blick += Math.atan2(Math.sin(-B.blick), Math.cos(-B.blick)) * Math.min(1, dt * 6); if (q >= 1) { k.wackle(0.3); k.klang('rums', B.x, B.z + 6); k.partikel.puff('bums', B.x, B.y, B.z); B.wechsle('trommeln'); } },
    trommeln(dt, t, neu) { if (neu) { B.kitzel = 0; B.sage('@affe.trommeln', 2.2); k.klang('schalter'); } B.blick *= 1 - Math.min(1, dt * 6); const c = offen(); if (c !== B.klappt) { B.klappt = c; if (P().klappe) k.klang(c ? 'schalter' : 'absetzen', B.x, B.z + 8); } const n = Math.floor(t / 0.42); if (n !== B.n) { B.n = n; k.klang('trommel', B.x, B.z + 8); k.partikel.puff('stern', B.x + (n % 2 ? 0.8 : -0.8), B.y + 3, B.z + 1.4, { zahl: 2 }); } if (t > P().trommeln && !mangos.some((o) => o.z === 'fliegt')) B.wechsle('regen'); },
    getroffen(dt, t, neu) { if (neu) { B.sage(B.hp === 2 ? '@affe.eins' : '@affe.zwei'); k.klang('affe', B.x, B.z); k.partikel.puff('rauch', B.x, B.y + 3, B.z + 1, { faktor: 2 }); k.partikel.puff('erde', B.x, B.y + 3, B.z + 1.4, { farbe: '#ffb52e', faktor: 1.6 }); } if (t > 2.2) B.wechsle('regen'); },
    besiegt(dt, t, neu) { if (neu) { B.sage('@affe.besiegt', 4); k.klang('stottern', B.x, B.z); } if (t < 1.8 && Math.random() < 0.3) k.partikel.puff('funken', B.x + Math.sin(t * 9), B.y + 3, B.z + 1); },
  });

  let zeit = 0;
  B.immer = (dt) => {
    zeit += dt; const treibt = P().treiben && B.hp > 0 ? 1 : 0; B.treibt = (B.treibt || 0) + (treibt - (B.treibt || 0)) * Math.min(1, dt * 0.8); if (B.lacht > 0) B.lacht -= dt;
    for (const p of platten) {
      const last = k.figuren.some((f) => f.dabei && f.body.auf === p.s), T = B.treibt; p.dip += ((last ? 0.14 : 0) - p.dip) * Math.min(1, dt * 6);
      p.x = p.x0 + Math.sin(zeit * 0.8 + p.i * 1.9) * 0.14 + (p.hoch ? 0 : Math.sin(zeit * 0.75 + p.i * 0.35) * 1.15 * T); p.z = p.z0 + Math.cos(zeit * 0.7 + p.i * 2.3) * 0.12 + (p.hoch ? Math.sin(zeit * 0.75) * 0.9 * T : 0); p.y = p.h - p.dip + Math.sin(zeit * 1.1 + p.i) * 0.06;
      if (p.kippt > 0) { p.kippt -= dt; if (p.kippt <= 0) { k.klang('absetzen', p.x, p.z); k.partikel.puff('staub', p.x, p.y, p.z); } } p.s.off = p.kippt > 0.15; versetze(p.s, p.x, p.z, p.y); st.setze(p.n, p.x, p.y, p.z);
    }
    // Auf dem Thron duldet er niemanden
    if (B.hp > 0 && B.zustand !== 'getroffen') for (const f of spielt()) if (Math.abs(f.body.x - B.x0) < 3.6 && f.body.z < B.z0 + 3 && f.body.y > B.y0 - 0.4 && Math.hypot(f.body.x - B.x, f.body.z - B.z) < 2.6 && f.body.y < B.y + 5) k.schaden(f, d.schaden || 10, B.x, B.z - 2);
    for (const o of mangos.slice()) {
      o.t += dt; if (o.wo && o.wo.p && !fest(o.wo.p) && o.z === 'liegt') { mangoWeg(o); continue; }
      if (o.z === 'faellt') { const [x, y, z] = ort(o.wo), q = o.t / o.dauer; o.x = x; o.zz = z; o.y = y + ASTHOEHE * (1 - q * q); if (q >= 1) { lande(o); if (!o.m && o.z !== 'liegt') continue; } }
      else if (o.z === 'prallt') { const q = Math.min(1, o.t / o.dauer); [o.x, o.y, o.zz] = flug(o.von, ort(o.wo), q, 2.6); if (q >= 1) lande(o); }
      else if (o.z === 'liegt') { [o.x, o.y, o.zz] = ort(o.wo); if (o.t > (d.liegt || 14)) { k.partikel.puff('rauch', o.x, o.y + 0.3, o.zz, { zahl: 3 }); mangoWeg(o); continue; } }
      else if (o.z === 'korb') { const q = Math.min(1, o.t / o.dauer), p = o.zu; [o.x, o.y, o.zz] = flug(o.von, [p.x + p.kx, p.y + 0.5, p.z + p.kz], q, o.hoch); if (q >= 1) { p.erwartet--; if (fest(p) && p.korb < 3) { p.korb++; k.klang('kern'); k.partikel.puff('glitzer', o.x, o.y + 0.5, o.zz); } mangoWeg(o); continue; } }
      else if (o.z === 'fliegt') { const m = brust(), q = Math.min(1, o.t / o.dauer); [o.x, o.y, o.zz] = flug(o.von, [m.x, m.y - 0.4, m.z], q, o.hoch); if (q >= 1) { const wer = o.wer; mangoWeg(o); if (B.zustand === 'trommeln') { k.klang('knall', B.x, B.z + 8); B.getroffen(wer); } else k.klang('schalteraus', B.x, B.z + 8); continue; } }
      if (mangos.includes(o)) st.setze(o.n, o.x, o.y, o.zz, o.z === 'liegt' ? o.w : o.w + o.t * 5);
    }
  };
  // Herzen fallen dort, wo gespielt wird, nicht auf den Thron
  herzenBei(B, k, (i) => { const l = spielt(), p = l.length && auf(l[i % l.length]); return p ? [p.x, p.y + 1, p.z] : [i % 2 ? 2 : -2, 1.5, d.steg + 2.5]; });
  const leer = () => { for (const o of mangos.slice()) mangoWeg(o); for (const p of platten) { p.warnt = 0; p.erwartet = 0; } };
  B.besiegt = () => { leer(); setze(thron); };
  B.zurueck = () => { leer(); setze(thron); B.blick = 0; B.wechsle('regen'); };

  // ---------- Bild ----------
  const w = st.bewege(new THREE.Object3D()); w.userData.form = null; k.scene.add(w); B.wurzel = w; const pose = new THREE.Object3D(); w.add(pose);
  const leib = st.neu('af-leib', pose), kopf = st.neu('af-kopf', pose), krone = st.neu('af-krone', kopf), kern = st.neu('af-kern', leib), kl = [st.neu('af-klappe', leib), st.neu('af-klappe', leib)], arm = [st.neu('af-arm', pose), st.neu('af-arm', pose)], hand = arm.map((a) => st.neu('af-hand', a)), bein = [st.neu('af-bein', pose), st.neu('af-bein', pose)];
  for (const o of [leib, kopf, krone, kern, ...kl, ...arm, ...hand, ...bein]) o.userData.immer = true;
  leib.position.y = 0.7; kopf.position.set(0, 3.75, 0.1); krone.position.set(0, 1.58, -0.1); kern.position.set(0, 1.95, 1.14); kl[0].position.set(0.72, 1.95, 1.2); kl[1].position.set(-0.72, 1.95, 1.2); kl[1].rotation.z = PI; arm[0].position.set(1.45, 3.25, 0); arm[1].position.set(-1.45, 3.25, 0); for (const h of hand) h.position.y = -1.25; bein[0].position.set(0.55, 0.92, 0.1); bein[1].position.set(-0.55, 0.92, 0.1);
  for (const o of [...arm, ...hand]) o.rotation.order = 'ZXY'; st.setze(w, B.x, B.y, B.z, 0, true); const AB = new THREE.Vector3(0, -1, 0), _u = new THREE.Vector3(), _v = new THREE.Vector3(), _q = new THREE.Quaternion(); let klapp = 0; const A = [[0, 0, 0], [0, 0, 0]]; // je Arm: vor, seitlich, Ellbogen
  B.zeichne = (zt, dt) => {
    const z = B.zustand, t = B.zeit; let rx = 0, rz = 0, py = 0, kx = 0, ky = 0, bx = 0; const a = [[0.25, 0.3, 0.5], [0.25, 0.3, 0.5]];
    if (z === 'intro') { py = Math.abs(Math.sin(t * 7)) * 0.3; for (const i of [0, 1]) a[i] = [0.4, 2.5 + Math.sin(t * 14 + i) * 0.25, 0.3]; }
    else if (z === 'regen') { const q = P().takt ? ((t - 0.9 + P().takt) % P().takt) / P().takt : 0, an = t < 0.9 ? 1 : q < 0.25 ? 1 - q * 4 : q > 0.7 ? (q - 0.7) / 0.3 : 0; py = t > 0.5 && q < 0.2 ? Math.sin(q * 5 * PI) * 0.5 : 0; for (const i of [0, 1]) a[i] = [0.5, 0.9 + an * 1.8, 0.4 + an * 0.3]; kx = -0.25 * an; }
    else if (z === 'hoch' || z === 'zielen' || z === 'schwung' || z === 'zurueck') { const o = seite > 0 ? 0 : 1; a[0] = [0.1, 2.9, 0.1]; a[1] = [0.1, 0.7, 0.4]; void o; bx = 0.5; if (z === 'zielen') { rz = Math.sin(t * 18) * 0.05; a[1] = [0.3, 2.2 + Math.sin(t * 18) * 0.4, 0.4]; } if (z === 'schwung') { const q = t / P().schwung; rx = 0.75 - q * 1.5; bx = 0.9; } }
    else if (z === 'trommeln') { const s = Math.sin(t / 0.42 * PI); py = Math.abs(s) * 0.1; kx = -0.2; ky = s * 0.12; if (B.lacht > 0) { rz = Math.sin(t * 18) * 0.08; kx = -0.4; } }
    else if (z === 'getroffen') { const q = Math.max(0, 1 - t / 2.2); rz = Math.sin(t * 13) * 0.28 * q; rx = -0.25 * q; for (const i of [0, 1]) a[i] = [0.3, 1.9 + Math.sin(t * 18 + i * 2) * 0.6, 0.5]; ky = Math.sin(t * 12) * 0.5 * q; }
    else if (z === 'besiegt') { const q = Math.min(1, t / 0.8); rx = 0.28 * q; py = -0.62 * q; kx = 0.42 * q; bx = 1.45 * q; for (const i of [0, 1]) a[i] = [0.5 * q, 0.15, 0.2]; }
    const n = Math.min(1, dt * 13); pose.rotation.x += (rx - pose.rotation.x) * n; pose.rotation.z += (rz - pose.rotation.z) * n; pose.position.y = py; kopf.rotation.x += (kx - kopf.rotation.x) * n; kopf.rotation.y += (ky - kopf.rotation.y) * n; kopf.position.y = 3.75 + Math.sin(zt * 2.4) * 0.03;
    krone.position.y = 1.58 + (z === 'getroffen' ? Math.sin(Math.min(1, t / 0.7) * PI) * 1.3 : 0); krone.rotation.z = z === 'besiegt' ? 0.32 * Math.min(1, t) : z === 'getroffen' ? Math.sin(t * 9) * 0.2 : 0;
    for (const i of [0, 1]) { for (let j = 0; j < 3; j++) A[i][j] += (a[i][j] - A[i][j]) * Math.min(1, dt * 18); const s = i ? -1 : 1; arm[i].rotation.set(-A[i][0], 0, s * A[i][1]); hand[i].rotation.set(-A[i][2], 0, z === 'trommeln' ? -s * 0.55 : 0); bein[i].rotation.x = -bx; }
    if (z === 'trommeln') for (const i of [0, 1]) { // Fäuste abwechselnd auf den Rahmen der Brustklappe
      const s = i ? -1 : 1, q = 1 - Math.max(0, Math.sin(t / 0.42 * PI) * s) ** 0.6, e = [s * 0.42, -0.92, 0.42 - q * 0.2]; _u.set(...e).normalize(); _v.set(s * (0.8 + q * 0.75) - s * 1.45 - _u.x * 1.25, -0.42 + q * 0.5 - _u.y * 1.25, 1.55 + q * 0.2 - _u.z * 1.25).normalize(); arm[i].quaternion.setFromUnitVectors(AB, _u); hand[i].quaternion.setFromUnitVectors(AB, _v).premultiply(_q.copy(arm[i].quaternion).invert());
    }
    klapp += ((offen() || z === 'besiegt' ? 1 : 0) - klapp) * Math.min(1, dt * 9); kl[0].rotation.y = klapp * 2.2; kl[1].rotation.y = -klapp * 2.2; kern.visible = klapp > 0.1 && z !== 'besiegt'; kern.rotation.z = zt * 1.6; kern.scale.setScalar(1 + Math.sin(zt * 11) * 0.1);
    st.setze(w, B.x, B.y, B.z, B.blick);
    if (z === 'trommeln') { // offene Klappe und die nächste Mango jeder Figur leuchten gleich, auch die im Korb
      const m = brust(); if (offen()) B.leuchte(m.x, m.y, m.z, 1.05); const hell = new Set(); for (const f of spielt()) { const p = auf(f, 0.1); if (p && p.hoch && p.korb) { hell.add(p); continue; } let o = null, l0 = 1e9; for (const q of mangos) if (q.z === 'liegt') { const l = Math.hypot(q.x - f.body.x, q.zz - f.body.z) + Math.abs(q.y - f.body.y) * 3; if (l < l0) { l0 = l; o = q; } } if (o) hell.add(o); }
      for (const o of hell) if (o.korb !== undefined) B.leuchte(o.x + o.kx, o.y + 0.5, o.z + o.kz, 0.75); else B.leuchte(o.x, o.y + 0.35, o.zz, 0.65);
    }
    // Liane, an der er hängt: vom Ast über dem Ziel bis zur Hand
    aste.visible = (z === 'hoch' && t > 0.5) || z === 'zielen' || z === 'schwung'; if (aste.visible && ziel) { const hy = w.position.y + HAND, dx = w.position.x - ziel.x, dy = 19 - hy, l = Math.hypot(dx, dy); aste.position.set(ziel.x, 19, ziel.z); aste.rotation.set(0, 0, Math.atan2(dx, dy)); aste.scale.set(1.5, l, 1.5); }
    for (const p of platten) {
      const g = d.gekippt || 4.6, q = p.kippt > 0 ? g - p.kippt : 9, kipp = p.kippt > 0 ? (q < 0.3 ? q / 0.3 : p.kippt < 0.7 ? p.kippt / 0.7 : 1) * (1.35 + Math.sin(q * 5) * 0.16 * Math.exp(-q * 0.6)) : 0; p.n.rotation.z = p.seite * -kipp + Math.sin(zt * 1.3 + p.i) * 0.015 + (p.warnt ? Math.sin(zt * 18) * 0.03 : 0); p.n.rotation.x = Math.cos(zt * 1.1 + p.i) * 0.012;
      st.farbe(p.n, p.warnt ? mische('#ffffff', '#ff5a4a', 0.35 + 0.65 * puls(zt)) : p.kippt > 0 && p.kippt < 1.1 ? '#ffd9b0' : null); p.drin.forEach((o, i) => { o.visible = i < p.korb && p.kippt <= 0; }); const y = p.n.position.y + 5.2; p.L.position.set(p.x0, ASTHOEHE + 0.2, p.z0); const dx = p.n.position.x - p.x0, dz = p.n.position.z - p.z0, dy = ASTHOEHE + 0.2 - y; p.L.rotation.set(-Math.atan2(dz, dy), 0, Math.atan2(dx, dy)); p.L.scale.set(1, Math.max(0.1, Math.hypot(dx, dy, dz)), 1);
    }
    for (const o of mangos) if (o.m) { const [x, y, zz] = ort(o.wo), q = Math.min(1, o.t / o.dauer); o.m.position.set(x, y + 0.07, zz); o.m.scale.setScalar(1.35 - 0.35 * q + Math.sin(zt * 14) * 0.05); }
    for (const o of mangos) if (o.z === 'liegt') o.n.scale.setScalar(1 + Math.max(0, Math.sin(zt * 5 + o.w)) * 0.09);
  };
  Object.assign(B, { platten, auf, ort, offen, untereP, hoheP, schwungZiel: () => (ziel && (B.zustand === 'hoch' || B.zustand === 'zielen' || B.zustand === 'schwung') ? ziel : null) });
  return B;
}
