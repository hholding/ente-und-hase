// Welt 7: der Frost-Yeti, ein Roboter auf dem Gipfel einer schrägen Bergwiese.
// Lawine: Schneebälle rollen in Bahnen den Hang herunter und wachsen dabei (roter Streifen warnt). Hinter Felsen ist man sicher.
// Bodenstampfer: Er springt, eine Frostwelle läuft über den Hang. Wer am Boden ist, friert fest. Der andere kann ihn freiklopfen.
// Vom Stampfer springt das Eis von einer Glocke. Läuten: Er hält sich die Ohren zu und hockt sich hin. Dann auf den Kopf springen.
// Die Glocken hängen von Phase zu Phase höher: am Boden, auf einem Fels (2,2 m), auf einem hohen Fels (3,4 m, nur der Hase).
// Zahlen: content/boss7.json ("phasen", "hang", "glocken", "felsen").
import * as THREE from 'three';
import { male, ton } from '../maler.js';
import { addBox, addCylinder, beweglich, versetze } from '../../engine/collision.js';
import { bossBasis } from './basis.js';
import { kunst } from '../bau.js';
import { niete, reif, linie, auge, tupfer, spielende } from './bauhilfe.js';

const PI = Math.PI, FELL = '#f3f7fd', SCHATTEN = '#c3d3ea', BLAU = '#5f93cf', STAHL = '#8a9ab4', GOLD = '#f2bf3e', EIS = '#a9e2fb', HOLZ = '#96653d', FELS = '#8b94a6', ROT = '#d8433b';
const RINGE = 52; // Ecken der Frostwelle

export function yeti(d, k) {
  const B = bossBasis(d, k, { name: 'Frost-Yeti', hoehe: 4.7, start: 'intro' }), st = k.stapel, P = () => d.phasen[Math.min(d.phasen.length - 1, B.phase)];
  const H = d.hang, hoehe = (z) => H.h * Math.max(0, Math.min(1, (H.unten - z) / (H.unten - H.oben)));
  // ---------- Formen: der Yeti ----------
  const zotteln = (m, n, r, y, g, tief = 1) => { for (let i = 0; i < n; i++) { const w = i / n * PI * 2; m.kegel(g, g * 2.1, i % 2 ? FELL : SCHATTEN, [Math.sin(w) * r, y, Math.cos(w) * r * tief], [PI - Math.cos(w) * 0.35, 0, Math.sin(w) * -0.35]); } };
  st.form('ye-leib', () => male((m) => {
    m.kugel(1.45, FELL, [0, 1.35, 0], [1.08, 1.05, 0.95], SCHATTEN); zotteln(m, 9, 1.18, 0.5, 0.42, 0.9); zotteln(m, 8, 1.3, 2.05, 0.4, 0.85);
    // Bauchplatte mit Fenster für den Frostkern
    m.rund(0.86, 0.94, 0.34, STAHL, [0, 1.35, 1.16], [PI / 2, 0, 0]); reif(m, 0.62, 0.1, BLAU, [0, 1.35, 1.36], undefined, undefined, 18); m.rund(0.6, 0.6, 0.04, '#20304c', [0, 1.35, 1.34], [PI / 2, 0, 0]); for (let i = 0; i < 6; i++) { const w = i / 6 * PI * 2; niete(m, 0.07, '#dfe8f4', [Math.sin(w) * 0.78, 1.35 + Math.cos(w) * 0.78, 1.34]); }
    m.rund(0.6, 0.72, 0.4, STAHL, [0, 2.75, 0]); for (const s of [-1, 1]) { m.kugel(0.56, STAHL, [s * 1.32, 2.2, 0], [1, 0.95, 1]); niete(m, 0.12, GOLD, [s * 1.82, 2.2, 0]); }
    // Auspuff am Rücken
    for (const s of [-1, 1]) { m.rund(0.15, 0.17, 1.1, STAHL, [s * 0.5, 2.5, -1.15], [-0.25, 0, 0]); reif(m, 0.16, 0.05, '#4b5670', [s * 0.5, 3.03, -1.28], [PI / 2 - 0.25, 0, 0], undefined, 10); }
  }));
  st.form('ye-kopf', () => male((m) => {
    m.kugel(1.12, FELL, [0, 0.72, 0], [1.08, 0.95, 0.95], SCHATTEN); zotteln(m, 8, 0.95, 0.16, 0.36, 0.9);
    // Gesichtsplatte
    m.kugel(0.86, BLAU, [0, 0.66, 0.42], [0.98, 0.82, 0.8], 0.8); for (const s of [-1, 1]) { auge(m, s * 0.33, 0.84, 1.03, 0.16); m.balken([s * 0.14, 1.12, 1.02], [s * 0.6, 1.2, 0.86], 0.13, FELL, 0.16, true); m.kugel(0.13, '#ff9fae', [s * 0.58, 0.56, 0.96], [1, 0.7, 0.4]); m.kegel(0.09, 0.24, '#ffffff', [s * 0.2, 0.42, 1.12]); }
    m.kugel(0.15, '#2f4d78', [0, 0.68, 1.14], [1.2, 0.8, 0.6]); linie(m, [-2, -1, 0, 1, 2].map((i) => [i * 0.15, 0.32 + i * i * 0.022, 1.1 - i * i * 0.025]), 0.07, '#20304c');
    // Eiskrone und Hörner
    for (let i = 0; i < 5; i++) { const x = (i - 2) * 0.34, h = 0.85 - Math.abs(i - 2) * 0.16; m.teil(new THREE.ConeGeometry(0.2, h, 5), i % 2 ? '#d6f3ff' : EIS, { pos: [x, 1.66 + h * 0.3 - Math.abs(i - 2) * 0.1, 0.1], rot: [0.05, i, -(i - 2) * 0.2], flach: true }); }
    for (const s of [-1, 1]) { m.balken([s * 0.95, 1.05, 0], [s * 1.42, 1.3, 0.05], 0.34, STAHL, 0.34, true); m.kegel(0.17, 0.55, '#e9d7b0', [s * 1.52, 1.52, 0.06], [0, 0, -s * 0.3]); m.rund(0.24, 0.24, 0.16, GOLD, [s * 1.06, 0.72, 0.02], [0, 0, PI / 2]); }
  }));
  st.form('ye-arm', () => male((m) => { m.kapsel(0.36, 0.6, FELL, [0, -0.5, 0]); for (let i = 0; i < 4; i++) { const w = i * PI / 2 + 0.4; m.kegel(0.2, 0.5, i % 2 ? FELL : SCHATTEN, [Math.sin(w) * 0.26, -0.7, Math.cos(w) * 0.26], [PI, 0, 0]); } reif(m, 0.32, 0.09, STAHL, [0, -1.02, 0], [PI / 2, 0, 0], undefined, 12); }));
  st.form('ye-hand', () => male((m) => { m.rund(0.24, 0.3, 0.5, STAHL, [0, -0.22, 0]); m.kugel(0.56, BLAU, [0, -0.78, 0], [1, 0.9, 1], 0.78); for (let i = 0; i < 3; i++) m.kugel(0.2, ton(BLAU, 1.15), [(i - 1) * 0.3, -1.12, 0.28], [0.9, 0.9, 1.1]); m.kugel(0.2, ton(BLAU, 1.15), [0.42, -0.72, 0.36]); }));
  st.form('ye-bein', () => male((m) => { m.kapsel(0.42, 0.3, FELL, [0, -0.32, 0]); m.kugel(0.56, BLAU, [0, -0.72, 0.2], [0.95, 0.5, 1.35], 0.78); for (let i = 0; i < 3; i++) tupfer(m, 0.17, ton(BLAU, 1.15), [(i - 1) * 0.3, -0.76, 0.86]); }));
  const leucht = new THREE.MeshBasicMaterial({ vertexColors: true });
  st.form('ye-kern', () => male((m) => { m.rund(0.5, 0.5, 0.06, '#bff0ff', [0, 0, 0], [PI / 2, 0, 0]); for (let i = 0; i < 3; i++) { const w = i * PI / 3; m.balken([Math.sin(w) * 0.44, Math.cos(w) * 0.44, 0.05], [-Math.sin(w) * 0.44, -Math.cos(w) * 0.44, 0.05], 0.09, '#ffffff', 0.05); } }), leucht);
  // ---------- Formen: Schnee, Eis, Glocken ----------
  st.form('ye-ball', () => male((m) => { m.kugel(1, '#e6f1fd', [0, 0, 0], undefined, '#a4bfe4'); for (let i = 0; i < 9; i++) { const y = 1 - (i + 0.5) / 4.5, r = Math.sqrt(1 - y * y), w = i * 2.4; m.kugel(0.34, i % 2 ? '#b9d0ec' : '#ffffff', [Math.sin(w) * r * 0.8, y * 0.8, Math.cos(w) * r * 0.8]); } m.balken([0.7, 0.55, 0.3], [1.1, 0.95, 0.5], 0.1, HOLZ, 0.1, true); }));
  const warnMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.45, depthWrite: false }); if (kunst) kunst.warnung(warnMat);
  const L0 = H.oben - 0.4, L1 = d.ende || 16.6; // Streifen folgt dem Hang
  st.form('ye-bahn', () => { const g = new THREE.BufferGeometry(), p = [], c = [], a = new THREE.Color('#e5383b'), b = new THREE.Color('#ffc2b0'), N = 26; for (let i = 0; i < N; i++) { const z0 = L0 + (L1 - L0) * i / N, z1 = L0 + (L1 - L0) * (i + 1) / N, b0 = 0.6 + i / N * 0.75, b1 = 0.6 + (i + 1) / N * 0.75, y0 = hoehe(z0) + 0.07, y1 = hoehe(z1) + 0.07, f = i % 3 === 1 ? b : a; p.push(-b0, y0, z0, -b1, y1, z1, b0, y0, z0, b0, y0, z0, -b1, y1, z1, b1, y1, z1); for (let j = 0; j < 6; j++) c.push(f.r, f.g, f.b); } g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.computeVertexNormals(); return g; }, warnMat);
  st.form('ye-schneeball', () => male((m) => { m.kugel(0.5, '#ffffff', [0, 0, 0], undefined, '#bcd3ee'); m.kugel(0.2, '#e3eefb', [0.3, 0.2, 0.2]); }));
  const eisMat = kunst ? kunst.eisblock(true) : new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.55, depthWrite: false });
  st.form('ye-eis', () => male((m) => { m.teil(new THREE.IcosahedronGeometry(1, 0), '#8fd8f8', { scale: [0.8, 1, 0.8], flach: true }); m.teil(new THREE.IcosahedronGeometry(0.6, 0), '#d8f5ff', { pos: [0.35, -0.4, 0.3], flach: true }); m.teil(new THREE.IcosahedronGeometry(0.5, 0), '#ffffff', { pos: [-0.35, 0.35, 0.32], flach: true }); }), eisMat);
  st.form('ye-glocke', () => male((m) => { // hängt am Ursprung
    const art = kunst ? 'glanz' : undefined, G = kunst ? '#ffb81f' : GOLD; m.teil(new THREE.CylinderGeometry(0.2, 0.62, 0.95, 16), G, { pos: [0, -0.62, 0], unten: kunst ? '#f0a51c' : '#c98a22', art }); m.teil(new THREE.CylinderGeometry(0.62, 0.72, 0.16, 16), '#ffd970', { pos: [0, -1.12, 0], art }); m.art = art; m.kugel(0.24, G, [0, -0.16, 0], [1, 0.7, 1]); m.art = undefined; m.kugel(0.17, '#7a5a30', [0, -1.26, 0]); reif(m, 0.45, 0.04, '#fff0b0', [0, -0.75, 0], [PI / 2, 0, 0], undefined, 16); m.balken([0, -1.3, 0], [0, -1.75, 0], 0.05, '#c9a26a', 0.05, true); m.kugel(0.09, ROT, [0, -1.78, 0]);
  }));
  st.form('ye-pfeil', () => male((m) => { m.kegel(0.42, 0.6, '#ffd23e', [0, 0.3, 0], [PI, 0, 0]); m.rund(0.17, 0.17, 0.6, '#ffd23e', [0, 0.85, 0]); }), leucht);
  st.form('ye-gondel', () => male((m) => { m.rundkasten(2, 1.6, 1.5, 0.2, ROT, [0, -2.2, 0]); m.rundkasten(1.7, 0.7, 1.56, 0.1, '#d8f0fb', [0, -1.95, 0]); m.rundkasten(1.56, 0.7, 1.4, 0.1, '#d8f0fb', [0, -1.95, 0], [0, PI / 2, 0]); m.rundkasten(2.1, 0.22, 1.6, 0.08, '#fbfdff', [0, -1.36, 0]); m.balken([0, -1.3, 0], [0, 0, 0], 0.12, STAHL, 0.12, true); m.rundkasten(0.7, 0.2, 0.2, 0.05, STAHL, [0, 0, 0]); }));

  // ---------- Bergwiese ----------
  const M = k.welt.maler, S = k.solids, hindernis = [], schnee = '#fbfdff';
  const brocken = (x, z, r, h, kappe = true) => { const y = hoehe(z); M.ab(x, y, z, x * 1.7 + z); M.rund(r * 0.86, r * 1.12, h + 1.6, FELS, [0, h / 2 - 0.8, 0], undefined, 0.72); for (let i = 0; i < 4 && !kunst; i++) { const w = i * 1.7; M.brocken(r * 0.62, ton(FELS, 0.9 + (i % 3) * 0.1), [Math.sin(w) * r * 0.72, h * (0.2 + (i % 2) * 0.35), Math.cos(w) * r * 0.72], [1, 0.9, 1], [i, i, 0]); }
    if (kunst) { const lagen = Math.max(2, Math.round((h + 0.5) / 0.85)); for (let j = 0; j < lagen; j++) for (let i = 0; i < 8; i++) { const w = i * 0.785 + j * 0.4, g = r * (0.44 - j * 0.02 + (i * 5 + j * 3) % 4 * 0.035), q = r * (0.86 - j / lagen * 0.1), yy = Math.min(h - g * 0.75, -0.15 + j * (h - 0.1) / lagen); M.brocken(g, ton(FELS, 0.88 + (i * 3 + j) % 4 * 0.09), [Math.sin(w) * q, yy, Math.cos(w) * q], [1.1, 0.86, 1], [i, i * 2 + j, 0]); if ((i + j) % 2) { M.art = 'schnee'; M.kugel(g * 0.62, schnee, [Math.sin(w) * (q + g * 0.3), yy + g * 0.62, Math.cos(w) * (q + g * 0.3)], [1.15, 0.36, 1]); M.art = undefined; } } } /* in "hoch" ein Felsen aus runden Brocken mit Schneehauben */ if (kappe) { if (kunst) { M.art = 'schnee'; M.rund(r * 0.98, r * 0.98, 0.3, schnee, [0, h - 0.12, 0]); M.teil(new THREE.TorusGeometry(r * 0.97, 0.17, 10, 40), schnee, { pos: [0, h - 0.14, 0], rot: [PI / 2, 0, 0], art: 'schnee' }); for (let i = 0; i < 11; i++) { const w = i * 0.571 + r; M.kugel(0.2 + (i * 5 % 4) * 0.07, schnee, [Math.sin(w) * r * 0.99, h - 0.24, Math.cos(w) * r * 0.99], [1.3, 0.85, 1]); } M.art = undefined; } else M.rund(r * 1.0, r * 1.06, 0.26, schnee, [0, h - 0.1, 0]); for (let i = 0; i < 7; i++) { const w = i * 0.9; M.kegel(0.13, 0.4 + (i % 3) * 0.15, EIS, [Math.sin(w) * r * 1.0, h - 0.4, Math.cos(w) * r * 1.0], [PI, 0, 0]); } } M.ab(); const s = addCylinder(S, x, z, r, y + h, y - 3); s.luftig = true; s.glatt = true; hindernis.push({ x, z, r }); return y + h; };
  for (const f of d.felsen) { brocken(f.x, f.z, f.r, f.h); M.ab(f.x, hoehe(f.z + f.r + 0.6), f.z + f.r + 0.5); for (const s of [-1, 1]) M.kugel(0.55, schnee, [s * (f.r + 0.2), 0.05, -0.4], [1.2, 0.6, 1]); M.ab(); } // die Nischen
  // Glockengalgen
  const glocken = d.glocken.map((g, i) => { const y = g.h ? brocken(g.x, g.z, 1.55, g.h) : hoehe(g.z), s = Math.sign(g.x) || 1; M.ab(g.x, y, g.z); M.rund(0.13, 0.17, 2.9, HOLZ, [s * 0.95, 1.4, -0.2], undefined, 0.7); M.balken([s * 1.15, 2.75, -0.2], [-s * 0.35, 2.75, -0.2], 0.2, HOLZ, 0.22); M.balken([s * 0.95, 2.0, -0.2], [s * 0.3, 2.7, -0.2], 0.13, HOLZ, 0.13); M.rundkasten(1.75, 0.14, 0.42, 0.06, schnee, [s * 0.4, 2.92, -0.2]); M.ab(); const p = addCylinder(S, g.x + s * 0.95, g.z - 0.2, 0.2, y + 2.9, y); p.luftig = true; p.glatt = true;
    const n = st.neu('ye-glocke'), e = st.neu('ye-eis'); n.userData.immer = e.userData.immer = true; n.position.set(g.x, y + 2.68, g.z - 0.2); e.position.set(g.x, y + 1.95, g.z - 0.2); e.scale.setScalar(1.05); return { ...g, i, y, n, e, eis: true, schwung: 0 }; });
  // Zaun unten und an den Seiten, Hütte, Seilbahn, Funkturm
  const zaun = (x0, z0, x1, z1) => { const n = Math.max(1, Math.round(Math.hypot(x1 - x0, z1 - z0) / 2)); for (let i = 0; i <= n; i++) { const p = (q) => [x0 + (x1 - x0) * q / n, hoehe(z0 + (z1 - z0) * q / n), z0 + (z1 - z0) * q / n], [x, y, z] = p(i); if (kunst) M.rund(0.17, 0.26, 3.4, HOLZ, [x, y - 0.45, z], undefined, 0.6); else M.rund(0.17, 0.2, 1.5, HOLZ, [x, y + 0.5, z], undefined, 0.75); M.kugel(0.24, schnee, [x, y + 1.28, z], [1, 0.55, 1]); if (i < n) { const b = p(i + 1); for (const h of [0.45, 0.9]) M.balken([x, y + h, z], [b[0], b[1] + h, b[2]], 0.13, ton(HOLZ, 1.12), 0.18); } } };
  zaun(-H.breit, L1, -4.4, L1); zaun(4.4, L1, H.breit, L1); for (const s of [-1, 1]) zaun(s * H.breit, L1, s * H.breit, H.oben + 1); { const b = addBox(S, 0, L1 + 0.1, H.breit * 2, 0.3, 1.6, -2); b.luftig = b.glatt = true; for (const s of [-1, 1]) { const w = addBox(S, s * (H.breit + 0.2), (L1 + B.z0 - 4) / 2, 0.4, L1 - B.z0 + 6, 14, -2); w.luftig = w.glatt = true; } const h = addBox(S, 0, B.z0 - 4.6, H.breit * 2, 0.6, 14, 0); h.luftig = h.glatt = true; }
  if (d.huette) { const h = d.huette; M.ab(h.x, h.y ?? k.boden(h.x, h.z, 99), h.z, (h.dreh || 0) * PI / 180, h.gr || 1); for (let i = 0; i < 7; i++) M.kasten(6, 0.5, 4.6, ton('#a8703f', i % 2 ? 0.94 : 1.06), [0, 0.25 + i * 0.48, 0]); M.kasten(7, 1.6, 5.6, FELS, [0, -0.8, 0]); for (const s of [-1, 1]) { M.kasten(7.4, 0.3, 3.7, '#7a4e2c', [0, 4.35, s * 1.45], [s * 0.62, 0, 0]); M.kasten(7.7, 0.42, 3.8, schnee, [0, 4.66, s * 1.5], [s * 0.62, 0, 0]); } for (const s of [-1, 1]) M.teil(new THREE.CylinderGeometry(0.05, 2.5, 1.75, 4, 1), '#a8703f', { pos: [s * 2.86, 4.0, 0], rot: [0, PI / 4, 0], scale: [0.05, 1, 1.25] }); for (const x of [-1.8, 0, 1.8]) { if (x) { M.kasten(1.1, 1.1, 0.1, '#5c3a20', [x, 1.9, 2.32]); M.kasten(0.85, 0.85, 0.12, '#ffd97a', [x, 1.9, 2.34]); M.kasten(0.08, 0.9, 0.15, '#5c3a20', [x, 1.9, 2.35]); M.kasten(0.9, 0.08, 0.15, '#5c3a20', [x, 1.9, 2.35]); } else { M.kasten(1.1, 2.1, 0.1, '#5c3a20', [0, 1.05, 2.32]); M.kugel(0.08, GOLD, [0.35, 1, 2.42]); } } M.rundkasten(0.8, 1.8, 0.8, 0.08, FELS, [1.9, 5.6, -0.7]); M.kasten(0.95, 0.22, 0.95, schnee, [1.9, 6.55, -0.7]); M.ab(); }
  if (d.turm) { const T = d.turm; M.ab(T.x, T.y, T.z, 0, T.gr || 1); for (let i = 0; i < 6; i++) { const b0 = 1.6 - i * 0.24, b1 = b0 - 0.24, f = i % 2 ? '#fbfdff' : ROT; for (const [sx, sz] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) M.balken([sx * b0, i * 1.9, sz * b0], [sx * b1, i * 1.9 + 1.9, sz * b1], 0.2, f, 0.2); for (const s of [-1, 1]) { M.balken([-b0, i * 1.9, s * b0], [b1, i * 1.9 + 1.9, s * b1], 0.12, f, 0.12); M.balken([s * b0, i * 1.9, -b0], [s * b1, i * 1.9 + 1.9, b1], 0.12, f, 0.12); } } M.rund(0.1, 0.14, 3, ROT, [0, 12.8, 0]); M.kugel(0.3, '#ff6a5a', [0, 14.4, 0]); M.teil(new THREE.SphereGeometry(1.2, 14, 6, 0, PI * 2, 0, 1), '#eef3fa', { pos: [1.2, 8.6, 0.6], rot: [PI / 2 + 0.5, 0, -0.9] }); M.ab(); }
  const bahn = d.seilbahn, gondeln = []; if (bahn) { const [a, b] = bahn; M.balken(a, b, 0.09, '#3f4860', 0.09, true); for (const p of [a, b]) { M.balken([p[0], p[1] - 16, p[2]], [p[0], p[1] + 0.6, p[2]], 0.7, STAHL, 0.7, true); M.balken([p[0] - 1.4, p[1] + 0.3, p[2]], [p[0] + 1.4, p[1] + 0.3, p[2]], 0.35, STAHL, 0.35); } for (let i = 0; i < 2; i++) { const n = st.neu('ye-gondel'); n.userData.immer = true; gondeln.push(n); } }

  // ---------- Lawine ----------
  const BAHNEN = d.bahnen || [-9, -6, -3, 0, 3, 6, 9], bahnen = BAHNEN.map((x) => { const n = st.neu('ye-bahn'), b = st.neu('ye-ball'); n.position.x = x; n.visible = b.visible = false; n.userData.immer = b.userData.immer = true; return { x, n, b, warnt: 0, dauer: 1 }; }), baelle = [];
  const spielt = () => spielende(k), bahnBei = (x) => BAHNEN.reduce((a, c, i) => (Math.abs(c - x) < Math.abs(BAHNEN[a] - x) ? i : a), 0);
  const lawine = (n) => { const w = new Set(); for (const f of spielt()) w.add(bahnBei(f.body.x)); for (let v = 0; w.size < n && v < 60; v++) w.add(Math.floor(k.zufall() * BAHNEN.length)); for (const i of w) { const c = bahnen[i]; if (c.warnt <= 0) c.warnt = c.dauer = P().warnung; } k.klang('gebruell', 0, B.z0 + 8); k.klang('lawine'); k.wackle(0.18); };
  const rollt = (c) => { const n = st.bewege(st.neu('ye-ball')); n.userData.immer = true; const o = { n, x: c.x, z: L0, y: 0, r: 0.6, v: P().tempo * 0.6, t: 0 }; o.y = hoehe(o.z) + o.r; st.setze(n, o.x, o.y, o.z, 0, true); baelle.push(o); k.klang('welle', c.x, L0 + 6); };
  const platzt = (o) => { const i = baelle.indexOf(o); if (i < 0) return; baelle.splice(i, 1); st.entferne(o.n); k.klang('platsch', o.x, o.z); k.partikel.puff('schnee', o.x, o.y, o.z, { faktor: 1.2 + o.r }); k.partikel.puff('staub', o.x, o.y, o.z, { farbe: '#ffffff', faktor: 1 + o.r * 0.6 }); };

  // ---------- Frostwelle ----------
  const fronten = [], frostGeo = () => { const g = new THREE.BufferGeometry(), idx = [], c = new Float32Array((RINGE + 1) * 3 * 3), A = [new THREE.Color('#e8fbff'), new THREE.Color('#ffffff'), new THREE.Color('#57b8ec')]; for (let i = 0; i <= RINGE; i++) for (let j = 0; j < 3; j++) { A[j].toArray(c, (i * 3 + j) * 3); if (i < RINGE && j < 2) { const a = i * 3 + j; idx.push(a, a + 1, a + 3, a + 1, a + 4, a + 3); } } g.setAttribute('position', new THREE.BufferAttribute(new Float32Array((RINGE + 1) * 9), 3)); g.setAttribute('color', new THREE.BufferAttribute(c, 3)); g.setIndex(idx); return g; };
  const frostMat = new THREE.MeshBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.8, side: THREE.DoubleSide, depthWrite: false }), pool = [0, 1, 2].map(() => { const m = new THREE.Mesh(frostGeo(), frostMat); m.name = 'frostwelle'; m.frustumCulled = false; m.visible = false; m.renderOrder = 3; k.scene.add(m); return m; });
  const frost = () => { const m = pool.find((q) => !fronten.some((f) => f.m === q)); if (m) fronten.push({ m, x: B.x, z: B.z, r: 1.4, tempo: P().frost, tot: new Set() }); };
  const vereist = new Map(), eisblock = [0, 1].map(() => { const n = st.neu('ye-eis'); n.userData.immer = true; n.visible = false; return n; });
  const taue = (f) => { vereist.delete(f); f.festSeit = Math.min(f.festSeit, 0.05); k.klang('eisbruch', f.body.x, f.body.z); k.partikel.puff('eis', f.body.x, f.body.y + 0.6, f.body.z, { faktor: 1.3 }); };

  // ---------- Glocken ----------
  const glocke = () => (B.hp > 0 ? glocken[B.phase] : null), frei = () => { const g = glocke(); return B.zustand === 'muede' && g && !g.eis ? g : null; };
  const starr = (f) => { for (const g of vereist.keys()) if (g !== f && Math.hypot(g.body.x - f.body.x, g.body.z - f.body.z) < 1.7 && Math.abs(g.body.y - f.body.y) < 1.4) return g; return null; };
  B.nutzbar = (f) => { if (starr(f)) return 'Freiklopfen!'; const g = frei(); return g && f.body.grounded && Math.hypot(f.body.x - g.x, f.body.z - g.z) < 1.75 && Math.abs(f.body.y - g.y) < 0.7 ? 'Läuten!' : null; };
  B.nutze = (f) => { f.zeige('wurf', 0.35); const s = starr(f); if (s) return taue(s); const g = frei(); if (!g) return; g.schwung = 1; k.klang('bergglocke', g.x, g.z); k.partikel.puff('gold', g.x, g.y + 1.6, g.z); k.wackle(0.15); B.schreck = g; B.wechsle('taub'); };
  const vereise = () => { for (const g of glocken) if (!g.eis) { g.eis = true; k.klang('frost', g.x, g.z); k.partikel.puff('eis', g.x, g.y + 1.9, g.z); } };
  const wirfBall = () => { const l = spielt(), f = l[Math.floor(k.zufall() * l.length)]; if (!f) return; const x = f.body.x + f.body.vx * 0.4, z = f.body.z + f.body.vz * 0.4; B.wirf('ye-schneeball', [B.x + 1.4, B.y + 3.6, B.z + 1], [x, undefined, z], 1.5, { schaden: d.schaden || 10, r: 1.05, puff: 'schnee', klang: 'platsch', gr: 1.3 }); k.klang('wurf', B.x, B.z + 6); B.wurf = 0.5; };

  // ---------- Zustände ----------
  B.y = B.y0 = hoehe(B.z0); let hoch = 0; const TAUB = 2.5, VOR = 1.7; // so hoch und so weit vorn ist der Kopf, wenn er kauert
  Object.assign(B.zustaende, {
    intro(dt, t, neu) { if (neu) { B.sage('@yeti.intro', 3); k.klang('gebruell'); } if (t > 2.6) B.wechsle('lawine'); },
    lawine(dt, t, neu) { if (neu) { vereise(); B.sage(B.phase ? '@yeti.lawine2' : '@yeti.lawine', 1.5); } const p = P(), takt = p.takt; if (B.n < p.wellen && t > 0.6 + B.n * takt) { B.n++; B.haut = 0.7; lawine(p.baelle); } const aus = 0.6 + (p.wellen - 1) * takt + p.warnung + 1.6; if (B.n === p.wellen && t > aus - 1.2) { B.n++; B.sage('@yeti.stampf', 1.5); } if (t > aus) B.wechsle('stampfer'); },
    // Er geht in die Knie, springt hoch, beim Aufprall läuft die Frostwelle los
    stampfer(dt, t, neu) {
      const p = P(), T = 2.05, i = Math.floor(t / T), q = t - i * T; if (i >= p.stampfer) { hoch = 0; if (!fronten.length) B.wechsle('muede'); return; }
      if (q < 0.85) { hoch = 0; if (B.n === i * 2) { B.n++; k.klang('laden', B.x, B.z + 6); } } else { const s = Math.min(1, (q - 0.85) / 0.62); hoch = Math.sin(s * PI) * 2.6; if (s >= 1 && B.n === i * 2 + 1) { B.n++; hoch = 0; k.klang('rums', B.x, B.z + 8); k.klang('frost', 0, 0); k.wackle(0.5); k.partikel.puff('bums', B.x, B.y + 0.1, B.z); k.partikel.puff('schnee', B.x, B.y + 0.4, B.z, { faktor: 2 }); frost(); if (i === p.stampfer - 1) { const g = glocke(); if (g && g.eis) { g.eis = false; g.schwung = 0.25; k.klang('eisbruch', g.x, g.z); k.partikel.puff('eis', g.x, g.y + 1.9, g.z, { faktor: 1.6 }); } } } }
    },
    // Er verschnauft und wirft nur einzelne Bälle: Zeit für die Glocke
    muede(dt, t, neu) { if (neu) B.sage('@yeti.muede' + (B.phase + 1), 2.6); const p = P(); if (t > 1.8 + B.n * p.ball && t < p.frei - 1.6) { B.n++; wirfBall(); } if (t > p.frei) B.wechsle('lawine'); },
    // Glocke: Ohren zu, er hockt sich hin
    taub(dt, t, neu) { if (neu) { B.raeumeAuf(); B.sage('@yeti.taub', 2.4); k.klang('stottern', B.x, B.z); } const n = Math.floor(t / 1.1); if (n !== B.n && t < P().taub - 0.8) { B.n = n; B.schreck.schwung = 1; k.klang('bergglocke', B.schreck.x, B.schreck.z); } if (t > 0.45) for (const f of spielt()) if (B.vonOben(f, B.x, B.y, B.z + VOR, 1.5, TAUB)) { B.getroffen(f); return; } if (t > P().taub) B.wechsle('lawine'); },
    getroffen(dt, t, neu) { if (neu) { vereise(); B.sage(B.hp === 2 ? '@yeti.eins' : '@yeti.zwei', 2.6); k.klang('gebruell', B.x, B.z + 6); k.partikel.puff('eis', B.x, B.y + 2.6, B.z + 0.5, { faktor: 1.6 }); for (const f of spielt()) if (Math.hypot(f.body.x - B.x, f.body.z - B.z) < 2.6) { f.body.vz = 7; f.luftLahm = 0.35; } } if (t > 2.4) B.wechsle('lawine'); },
    besiegt(dt, t, neu) { if (neu) { B.sage('@yeti.besiegt', 4.5); k.klang('stottern', B.x, B.z); } if (t < 2) for (const f of spielt()) if (Math.hypot(f.body.x - B.x, f.body.z - B.z) < 2.7) f.schubZ += 7; if (t > 1.2 && !B.n) { B.n = 1; k.klang('rums', B.x, B.z + 6); k.wackle(0.45); k.partikel.puff('schnee', B.x, B.y + 1, B.z, { faktor: 2.4 }); k.partikel.puff('bums', B.x, B.y, B.z); } },
  });
  const sitz = beweglich(S, addCylinder(S, B.x, B.z, 1.25, -50, -52)); sitz.luftig = true; sitz.glatt = true;
  let zeit = 0;
  B.immer = (dt) => {
    zeit += dt; if (B.haut > 0) B.haut -= dt; if (B.wurf > 0) B.wurf -= dt; const zu = B.zustand === 'taub' || B.zustand === 'besiegt'; versetze(sitz, B.x, B.z + (B.zustand === 'taub' ? 0.8 : 0.2), zu ? B.y + 1.5 : -50); for (const g of glocken) if (g.schwung > 0) g.schwung = Math.max(0, g.schwung - dt * 0.55);
    for (const c of bahnen) if (c.warnt > 0) { c.warnt -= dt; if (c.warnt <= 0) rollt(c); }
    for (const o of baelle.slice()) {
      o.t += dt; o.v = Math.min(P().tempo, o.v + dt * 5); o.z += o.v * dt; o.r = 0.6 + Math.max(0, (o.z - L0) / (L1 - L0)) * 0.85; o.y = hoehe(o.z) + o.r; st.setze(o.n, o.x, o.y, o.z);
      let weg = o.z > L1 - 0.8 || hindernis.some((h) => Math.hypot(h.x - o.x, h.z - o.z) < h.r + o.r * 0.55); for (const f of spielt()) { const b = f.body; if (Math.hypot(b.x - o.x, b.z - o.z) < o.r + 0.22 && b.y < o.y + o.r * 0.7 && b.y + 1 > o.y - o.r && k.schaden(f, d.schwer || 15, o.x, o.z - 0.8)) weg = true; } if (weg) platzt(o);
    }
    for (let i = fronten.length - 1; i >= 0; i--) {
      const w = fronten[i]; w.r += w.tempo * dt; if (w.r > 36) { w.m.visible = false; fronten.splice(i, 1); continue; }
      for (const f of spielt()) { const b = f.body; if (w.tot.has(f) || Math.abs(Math.hypot(b.x - w.x, b.z - w.z) - w.r) > 0.5) continue; if (b.y < hoehe(b.z) + 0.4 && !vereist.has(f)) { w.tot.add(f); if (k.schaden(f, d.frostSchaden || 5, w.x, w.z - 2)) { f.festSeit = d.starr || 1.9; b.vx = b.vz = 0; f.luftLahm = 0; f.blinken = 0; vereist.set(f, d.starr || 1.9); k.klang('frost', b.x, b.z); k.klang('knacken', b.x, b.z); k.partikel.puff('eis', b.x, b.y + 0.5, b.z); } } }
    }
    for (const [f, t] of vereist) { f.body.vx = f.body.vz = 0; if (t - dt <= 0 || !f.dabei) taue(f); else vereist.set(f, t - dt); }
    // Zu nah am wachen Yeti: Er schubst weg
    if (B.hp > 0 && !zu && B.zustand !== 'getroffen' && B.zustand !== 'intro') for (const f of spielt()) if (Math.hypot(f.body.x - B.x, f.body.z - B.z) < 1.9 && f.body.y < B.y + hoch + 4 && f.body.y + 1 > B.y + hoch) { if (k.schaden(f, d.schaden || 10, B.x, B.z - 1)) f.schleudere(1, (f.body.x - B.x) * 2, 8, 0.4); }
  };
  B.treffer = (art, x, y, z) => { for (const o of baelle) if (o.r < 1.1 && Math.hypot(o.x - x, o.y - y, o.z - z) < o.r + 0.6) { platzt(o); return true; } for (const f of vereist.keys()) if (Math.hypot(f.body.x - x, f.body.z - z) < 1.1) { taue(f); return true; } if (art === 'ei' && Math.hypot(x - B.x, z - B.z) < 1.6 && y < B.y + 4.6) { k.klang('schalteraus', x, z); k.partikel.puff('stern', x, y, z, { zahl: 2 }); return true; } return false; };
  const leer = () => { for (const o of baelle.slice()) { baelle.splice(baelle.indexOf(o), 1); st.entferne(o.n); } for (const c of bahnen) c.warnt = 0; for (const w of fronten) w.m.visible = false; fronten.length = 0; for (const f of [...vereist.keys()]) taue(f); hoch = 0; };
  B.besiegt = leer; B.zurueck = () => { leer(); B.wechsle('lawine'); };
  const treffe = B.getroffen; B.getroffen = (wer) => { const r = treffe(wer); if (r) leer(); return r; };

  // ---------- Bild ----------
  const w = st.bewege(new THREE.Object3D()); w.userData.form = null; k.scene.add(w); B.wurzel = w; const pose = new THREE.Object3D(); w.add(pose);
  const leib = st.neu('ye-leib', pose), kopf = st.neu('ye-kopf', leib), kern = st.neu('ye-kern', leib), arm = [st.neu('ye-arm', leib), st.neu('ye-arm', leib)], hand = arm.map((a) => st.neu('ye-hand', a)), bein = [st.neu('ye-bein', pose), st.neu('ye-bein', pose)], pfeil = st.neu('ye-pfeil');
  for (const o of [leib, kopf, kern, ...arm, ...hand, ...bein, pfeil]) o.userData.immer = true;
  leib.position.y = 0.75; kopf.position.set(0, 2.72, 0.12); kern.position.set(0, 1.35, 1.38); arm[0].position.set(1.5, 2.2, 0); arm[1].position.set(-1.5, 2.2, 0); for (const h of hand) h.position.y = -1.0; bein[0].position.set(0.62, 0.98, 0.05); bein[1].position.set(-0.62, 0.98, 0.05); for (const o of [...arm, ...hand]) o.rotation.order = 'ZXY';
  st.setze(w, B.x, B.y, B.z, 0, true); const A = [[0, 0, 0], [0, 0, 0]]; let sy = 0, warm = 0;
  B.zeichne = (zt, dt) => {
    const z = B.zustand, t = B.zeit, n = Math.min(1, dt * 11); let rx = 0, rz = 0, tief = 0, kx = 0, ky = Math.sin(zt * 0.9) * 0.12, bx = 0; const a = [[0.2 + Math.sin(zt * 1.7) * 0.06, 0.32, 0.35], [0.2 - Math.sin(zt * 1.7) * 0.06, 0.32, 0.35]]; // je Arm: vor, seitlich, Ellbogen
    if (z === 'intro') { for (const i of [0, 1]) a[i] = [0.5, 2.3 + Math.sin(t * 13 + i * PI) * 0.35, 0.4]; kx = -0.2; }
    else if (z === 'lawine') { const q = B.haut > 0 ? 1 - B.haut / 0.7 : 1, an = B.haut > 0 ? (q < 0.45 ? 1 : 0) : 0.35; for (const i of [0, 1]) a[i] = an > 0.5 ? [2.7, 0.6, 0.2] : an ? [1.3, 0.75, 0.3] : [0.7, 0.3, 0.1]; rx = B.haut > 0 && q >= 0.45 ? 0.3 : -0.05; kx = an > 0.5 ? -0.3 : 0.15; }
    else if (z === 'stampfer') { const q = t % 2.05; if (q < 0.85) { tief = 0.42; rx = 0.18; kx = -0.1; for (const i of [0, 1]) a[i] = [-0.7, 0.4, 0.2]; } else if (hoch > 0.05) { for (const i of [0, 1]) a[i] = [0.3, 2.4, 0.3]; kx = 0.25; bx = 0.5; } else { tief = 0.3; for (const i of [0, 1]) a[i] = [0.5, 1.0, 0.2]; } }
    else if (z === 'muede') { tief = 0.16 + Math.sin(t * 5) * 0.07; rx = 0.22; kx = 0.2 + Math.sin(t * 5) * 0.08; a[0] = a[1] = [0.55, 0.12, 0.1]; if (B.wurf > 0) { a[0] = [B.wurf > 0.25 ? 3.0 : 0.9, 0.2, 0.2]; rx = 0.05; } }
    else if (z === 'taub') { tief = 0.72; bx = 0.35; rx = 0.72; kx = -0.2; rz = Math.sin(t * 17) * 0.035; for (const i of [0, 1]) a[i] = [0.1, 2.1 + Math.sin(t * 17) * 0.05, 2.1]; }
    else if (z === 'getroffen') { const q = Math.max(0, 1 - t / 2.4); tief = 0.4 * q; rz = Math.sin(t * 12) * 0.25 * q; ky = Math.sin(t * 13) * 0.6 * q; for (const i of [0, 1]) a[i] = [0.4, 1.6 + Math.sin(t * 19 + i * 2) * 0.7, 0.5]; }
    else if (z === 'besiegt') { tief = t < 1.1 ? 0.2 : 0.74; bx = t < 1.1 ? 0 : 1.45; rz = t < 1.1 ? Math.sin(t * 13) * 0.2 : Math.sin(t * 2) * 0.04; kx = t < 1.1 ? 0 : 0.12; ky = t < 1.1 ? Math.sin(t * 14) * 0.6 : 0; a[0] = [0.45, 0.35, 0.3]; a[1] = t < 1.4 ? [0.45, 0.35, 0.3] : [0.4, 2.5 + Math.sin(t * 9) * 0.3, 0.3]; }
    leib.rotation.x += (rx - leib.rotation.x) * n; leib.rotation.z += (rz - leib.rotation.z) * n; sy += (tief - sy) * Math.min(1, dt * 14); leib.position.y = 0.75 - sy; kopf.rotation.x += (kx - kopf.rotation.x) * n; kopf.rotation.y += (ky - kopf.rotation.y) * n; kopf.position.y = 2.72 - (z === 'taub' ? 0.28 : 0) * Math.min(1, t * 5);
    for (const i of [0, 1]) { for (let j = 0; j < 3; j++) A[i][j] += (a[i][j] - A[i][j]) * Math.min(1, dt * 15); const s = i ? -1 : 1; arm[i].rotation.set(-A[i][0], 0, s * A[i][1]); hand[i].rotation.set(-A[i][2] * (z === 'taub' ? 0.1 : 1), 0, z === 'taub' ? s * A[i][2] * 0.95 : 0); bein[i].rotation.x += (-bx - bein[i].rotation.x) * n; bein[i].position.y = 0.98 - sy * 0.75; bein[i].position.z = 0.05 + Math.max(0, bx - 0.5) * 0.5; }
    st.setze(w, B.x, B.y + hoch, B.z, 0); warm += ((z === 'besiegt' && t > 1 ? 1 : 0) - warm) * Math.min(1, dt * 2); st.farbe(kern, warm > 0.5 ? '#ffb27a' : z === 'stampfer' && t % 2.05 < 0.85 && Math.floor(zt * 12) % 2 ? '#7fd0ff' : null); kern.rotation.z = zt * (z === 'stampfer' ? 5 : 0.8); kern.scale.setScalar(1 + Math.sin(zt * 5) * 0.06);
    for (const c of bahnen) { const q = c.warnt > 0 ? 1 - c.warnt / c.dauer : 0; c.n.visible = c.b.visible = c.warnt > 0; c.n.scale.x = 0.6 + 0.4 * Math.min(1, q * 3) + (q > 0.6 ? Math.sin(zt * 28) * 0.05 : 0); if (c.warnt > 0) { const r = 0.6 * Math.min(1, q * 2.4); c.b.position.set(c.x + Math.sin(zt * 34) * 0.05, H.h + r, L0 - 0.4); c.b.scale.setScalar(Math.max(0.05, r)); } }
    for (const o of baelle) { o.n.scale.setScalar(o.r); o.n.rotation.x = o.t * o.v / o.r * 0.8; if (Math.random() < 0.3) k.partikel.puff('schnee', o.x, o.y - o.r * 0.6, o.n.position.z - o.r * 0.6, { zahl: 1 }); }
    for (const f of fronten) { f.m.visible = true; const p = f.m.geometry.attributes.position.array; for (let i = 0; i <= RINGE; i++) { const v = -PI * 0.62 + i / RINGE * PI * 1.24; for (let j = 0; j < 3; j++) { const r = f.r + (j - 1.2) * 0.75, x = Math.max(-H.breit, Math.min(H.breit, f.x + Math.sin(v) * r)), zz = Math.min(L1, f.z + Math.cos(v) * r), o = (i * 3 + j) * 3; p[o] = x; p[o + 1] = hoehe(zz) + (j === 1 ? 0.42 + Math.sin(i * 1.9 + zt * 9) * 0.07 : 0.06); p[o + 2] = zz; } } f.m.geometry.attributes.position.needsUpdate = true; }
    let i = 0; for (const f of vereist.keys()) { const e = eisblock[i++]; if (e) { e.visible = true; e.position.set(f.body.x, f.body.y + 0.68, f.body.z); e.scale.setScalar(1.02 + Math.sin(zt * 30) * 0.02); } } for (; i < 2; i++) eisblock[i].visible = false;
    const G = frei(); for (const g of glocken) { g.n.rotation.z = Math.sin(zt * 8.5) * g.schwung * 0.75; g.e.visible = g.eis; g.e.rotation.y = g.i; g.n.scale.setScalar(1 + (g === G ? Math.max(0, Math.sin(zt * 7)) * 0.1 : 0)); } pfeil.visible = !!G; if (G) { pfeil.position.set(G.x, G.y + 3.3 + Math.abs(Math.sin(zt * 4.5)) * 0.4, G.z - 0.2); pfeil.rotation.y = zt * 3; } if (z === 'taub' && t > 0.4) { pfeil.visible = true; pfeil.position.set(B.x, B.y + 3.7 + Math.abs(Math.sin(zt * 6)) * 0.35, B.z + VOR); pfeil.rotation.y = zt * 4; }
    gondeln.forEach((g, i) => { const [p, q] = bahn, s = ((zt * 0.018 + i * 0.5) % 1); g.position.set(p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s - 0.1, p[2] + (q[2] - p[2]) * s); g.rotation.set(0, Math.atan2(q[0] - p[0], q[2] - p[2]) + PI / 2, Math.sin(zt * 1.1 + i) * 0.05); });
  };
  Object.assign(B, { glocken, frei, bahnen, baelle, fronten, felsen: d.felsen, kopfHoehe: TAUB });
  return B;
}
