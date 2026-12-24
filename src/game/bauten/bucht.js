// Bauten in der Piratenbucht (Welt 5): Piratenschiff, Leuchtturm, Ausguck, Felsbogen, Steg.
import * as THREE from 'three';
import { ton } from '../maler.js';
import { HOLZ, HOLZ_HELL, HOLZ_DUNKEL } from '../stile.js';

const PI = Math.PI, RUMPF = '#9a5f38', RUMPF2 = '#86502f', EISEN = '#4d5468', SEIL = '#e2c58c', TUCH = '#3a3442', KNOCHEN = '#f6eedc', FELS = '#a98f73', MOOS = '#8fc25a';

// Tuch zwischen zwei Rahen, vom Wind gebauscht. Zeichen vorn und hinten. b oben, b2 unten, h hoch, bauch: wie weit es sich wölbt
function segel(m, x, y, z, b, h, { b2 = b * 1.12, bauch = 0.9, farbe = TUCH, zeichen = true } = {}) {
  const nx = 10, ny = 6, P = (u, v) => [x + (u - 0.5) * (b + (b2 - b) * v), y - v * h + Math.sin(u * PI) * v * v * 0.35, z + Math.sin(v * PI * 0.86) * bauch * (0.55 + 0.45 * Math.sin(u * PI))];
  for (const seite of [1, -1]) {
    const g = new THREE.PlaneGeometry(1, 1, nx, ny), p = g.attributes.position;
    for (let i = 0; i < p.count; i++) { const u = p.getX(i) + 0.5, v = 0.5 - p.getY(i), q = P(seite > 0 ? u : 1 - u, v); p.setXYZ(i, q[0], q[1], q[2] + seite * 0.015); }
    g.computeVertexNormals(); m.teil(g, farbe, { unten: 1.18 });
  }
  if (!zeichen) return;
  const s = Math.min(b, h) * 0.2; for (const r of [1, -1]) { // freundlicher Fischkopf-Schädel über gekreuzten Möhren
    const mitte = P(0.5, 0.42), zz = (dx, dy) => { const q = P(0.5 + dx / b, 0.42 - dy / h); return q[2] + r * 0.05; }, K = (rad, f, dx, dy, sx = 1, sy = 1, vor = 0) => m.teil(new THREE.SphereGeometry(rad, 14, 8), f, { pos: [mitte[0] + dx, mitte[1] + dy, zz(dx, dy) + r * vor], scale: [sx, sy, 0.12] });
    for (const q of [-1, 1]) { const A = [mitte[0] - q * s * 1.5, mitte[1] - s * 1.55, zz(-q * s * 1.5, -s * 1.55)], B = [mitte[0] + q * s * 1.5, mitte[1] - s * 0.45, zz(q * s * 1.5, -s * 0.45)]; m.balken(A, B, s * 0.26, KNOCHEN, s * 0.26, true); for (const e of [A, B]) for (const o of [-1, 1]) m.kugel(s * 0.22, KNOCHEN, [e[0], e[1] + o * s * 0.16, e[2]], [1, 1, 0.4]); }
    K(s, KNOCHEN, 0, 0, 1, 0.92, 0.012); K(s * 0.6, KNOCHEN, 0, -s * 0.72, 1, 0.72, 0.08); for (const q of [-1, 1]) K(s * 0.27, TUCH, q * s * 0.4, 0, 1, 1.15, 0.06); K(s * 0.12, TUCH, 0, -s * 0.42, 1, 1.2, 0.06); for (const q of [-1, 0, 1]) m.kasten(s * 0.06, s * 0.3, 0.04, TUCH, [mitte[0] + q * s * 0.22, mitte[1] - s * 0.88, zz(0, -s * 0.88) + r * 0.09]);
  }
}
function flagge(m, x, y, z, f = TUCH) { m.rund(0.05, 0.06, 1.8, HOLZ_DUNKEL, [x, y + 0.9, z]); for (let i = 0; i < 5; i++) m.kasten(0.32, 0.8 - i * 0.05, 0.04, ton(f, i % 2 ? 1 : 1.2), [x + 0.2 + i * 0.3, y + 1.35 + Math.sin(i * 1.1) * 0.06, z + Math.sin(i * 1.3) * 0.1], [0, Math.cos(i * 1.3) * 0.4, 0]); m.kugel(0.17, KNOCHEN, [x + 0.72, y + 1.4, z + 0.08], [1, 0.9, 0.35]); m.kugel(0.17, KNOCHEN, [x + 0.72, y + 1.4, z - 0.02], [1, 0.9, 0.35]); }
function laterne(m, x, y, z) { m.kasten(0.3, 0.06, 0.3, HOLZ_DUNKEL, [x, y + 0.24, z]); m.rund(0.13, 0.13, 0.4, '#ffe08a', [x, y, z]); m.kasten(0.32, 0.07, 0.32, HOLZ_DUNKEL, [x, y - 0.22, z]); m.kegel(0.22, 0.2, HOLZ_DUNKEL, [x, y + 0.36, z]); }
function kanone(m, x, y, z, w) { // zeigt nach +z, um w gedreht
  const c = Math.cos(w), s = Math.sin(w), o = (a, b) => [x + a * c + b * s, z - a * s + b * c]; const [ax, az] = o(0, 0.1), [bx, bz] = o(0, 1.5); m.balken([ax, y + 0.62, az], [bx, y + 0.72, bz], 0.62, EISEN, 0.62, true); const [rx, rz] = o(0, 1.45); m.teil(new THREE.TorusGeometry(0.33, 0.09, 8, 18), ton(EISEN, 1.25), { pos: [rx, y + 0.72, rz], rot: [0, w, 0] }); m.kugel(0.36, EISEN, [ax, y + 0.62, az]);
  m.teil(new THREE.BoxGeometry(0.9, 0.4, 1.2), HOLZ, { pos: [o(0, 0.35)[0], y + 0.25, o(0, 0.35)[1]], rot: [0, w, 0] }); for (const a of [-0.5, 0.5]) for (const b of [0, 0.75]) { const [px, pz] = o(a, b); m.teil(new THREE.CylinderGeometry(0.2, 0.2, 0.14, 14), HOLZ_DUNKEL, { pos: [px, y + 0.18, pz], rot: [0, w, PI / 2] }); }
}

export const BUCHT = {
  // Piratenschiff: l lang entlang z, Bug bei -z, b breit. Deck in Höhe h begehbar, hinten das Achterdeck (h + 2,2).
  // Zwei Masten: Rahen (begehbar) in den Höhen "rahen", oben der Mastkorb. luke: Lücke in der Reling an der Seite +x (z-Mitte)
  piratenschiff(m, d, k) {
    const l = d.l || 24, b = d.b || 8, h = d.h || 3.2, reihen = 7, seg = 14, breit = (q) => b / 2 * Math.pow(Math.max(0, 1 - Math.pow(Math.max(0, q - 0.5) / 0.52, 2.2)), 0.62) * (q < 0.12 ? 0.86 + q * 1.16 : 1), hoch = (q) => Math.pow(Math.max(0, q - 0.4) / 0.6, 2) * 1.3 + (q < 0.26 ? 2.2 : 0), Z = (q) => l / 2 - q * l;
    for (const s of [-1, 1]) for (let j = 0; j < reihen; j++) for (let i = 0; i < seg; i++) {
      const v0 = (j + 0.5) / reihen, q0 = i / seg, q1 = (i + 1) / seg, w = 0.55 + 0.45 * Math.sin(v0 * PI / 2), y = (q) => -1.6 + v0 * (h + 1.6) + (hoch(q) - (q < 0.26 ? 2.2 : 0)) * v0; m.balken([s * breit(q0) * w, y(q0), Z(q0)], [s * breit(q1) * w, y(q1), Z(q1)], (h + 1.6) / reihen * 1.02, j === 4 ? '#d9a441' : ton(j % 2 ? RUMPF : RUMPF2, 0.94 + k.zuf() * 0.14), 0.26);
    }
    // Schanzkleid und Reling, Achterdeck-Wände
    for (const s of [-1, 1]) for (let i = 0; i < seg; i++) { const q0 = i / seg, q1 = (i + 1) / seg, qm = (q0 + q1) / 2; if (s > 0 && d.luke !== undefined && Math.abs(Z(qm) - d.luke) < 1.5) continue; const y = h + hoch(qm); if (qm < 0.26) for (let j = 0; j < 4; j++) m.balken([s * breit(q0), h + 0.3 + j * 0.56, Z(q0)], [s * breit(q1), h + 0.3 + j * 0.56, Z(q1)], 0.55, ton(j % 2 ? RUMPF : RUMPF2, 0.98), 0.24); m.balken([s * breit(q0), y + 0.32, Z(q0)], [s * breit(q1), y + 0.32, Z(q1)], 0.59, ton(RUMPF, 1.08), 0.21); m.balken([s * breit(q0) * 1.02, h + hoch(q0) + 0.68, Z(q0)], [s * breit(q1) * 1.02, h + hoch(q1) + 0.68, Z(q1)], 0.16, HOLZ_DUNKEL, 0.44); }
    // Heck mit Fenstern
    for (let j = 0; j < 11; j++) { const y = -1.4 + j * 0.66; if (y > h + 2.4) break; m.kasten(b * (0.62 + 0.24 * Math.min(1, j / 7)), 0.64, 0.3, j % 2 ? RUMPF : RUMPF2, [0, y, l / 2]); } for (const x of [-1.7, 0, 1.7]) { m.kasten(1.1, 1.0, 0.1, '#ffd97a', [x, h + 0.9, l / 2 + 0.14]); m.kasten(1.3, 0.12, 0.16, '#d9a441', [x, h + 1.45, l / 2 + 0.16]); m.kasten(0.09, 1.0, 0.14, HOLZ_DUNKEL, [x, h + 0.9, l / 2 + 0.16]); m.kasten(1.3, 0.12, 0.16, '#d9a441', [x, h + 0.36, l / 2 + 0.16]); } for (const s of [-1, 1]) laterne(m, s * b * 0.36, h + 3.6, l / 2 + 0.05);
    // Deck
    for (let i = 0; i < 40; i++) { const q = (i + 0.5) / 40, w = breit(q) * 1.94; if (w > 0.4) m.kasten(w, 0.16, l / 40 * 0.94, ton(HOLZ_HELL, 0.9 + (i % 3) * 0.06), [0, h - 0.086 + (q < 0.26 ? 2.2 : 0), Z(q)]); }
    m.kasten(b * 0.96, 2.2, 0.24, ton(RUMPF, 0.9), [0, h + 1.1, Z(0.26)]); m.kasten(1.1, 1.7, 0.1, HOLZ_DUNKEL, [0, h + 0.85, Z(0.26) - 0.14]); m.kugel(0.08, '#d9a441', [0.36, h + 0.85, Z(0.26) - 0.22]); for (const s of [-1, 1]) m.rund(0.34, 0.34, 0.1, '#ffd97a', [s * 2, h + 1.2, Z(0.26) - 0.14], [PI / 2, 0, 0]);
    const n = 12; for (let i = 0; i < n; i++) { const q = (i + 0.5) / n, w = breit(q) * 1.94, y = h + (q < 0.26 ? 2.2 : 0), zz = Z(q), off = d.luke !== undefined && Math.abs(zz - d.luke) < l / n / 2 + 1.2; if (w > 0.6) { k.box(0, zz, w, l / n + 0.05, y, h - 0.35); for (const s of [-1, 1]) { k.box(s * (w / 2 - 0.05), zz, 0.4, l / n + 0.05, h - 0.3, -3, { glatt: true }); if (!(s > 0 && off)) k.box(s * (w / 2 - 0.02), zz, 0.24, l / n + 0.05, y + 0.7 + (q > 0.4 ? hoch(q) : 0), h - 0.4, { glatt: true, luftig: true }); } } } k.box(0, l / 2, b * 0.86, 0.4, h + 2.9, -3, { glatt: true, luftig: true });
    // Treppen zum Achterdeck, links und rechts der Tür
    for (const s of [-1, 1]) for (let i = 0; i < 8; i++) { const zz = Z(0.26) - 4.0 + i * 0.5, y = h + 0.275 * (i + 1); m.kasten(1.3, 0.16, 0.52, i % 2 ? HOLZ : HOLZ_HELL, [s * (b / 2 - 1.05), y - 0.08, zz]); k.box(s * (b / 2 - 1.05), zz, 1.3, 0.52, y, y - 0.3, { luftig: true }); }
    // Bugspriet, Steuerrad, Kanonen
    m.balken([0, h + 1.2, Z(0.94)], [0, h + 3.4, Z(1.2)], 0.42, HOLZ, 0.42, true); m.kugel(0.7, '#d9a441', [0, h + 0.7, Z(1.02)], [0.8, 1, 0.8]); m.kegel(0.3, 0.9, '#f2a03a', [0, h + 0.6, Z(1.06)], [-PI / 2, 0, 0]);
    m.rund(0.1, 0.14, 1.0, HOLZ_DUNKEL, [0, h + 2.7, Z(0.12)]); m.ring(0.62, 0.1, HOLZ, [0, h + 3.4, Z(0.12) - 0.12]); for (let i = 0; i < 4; i++) m.balken([Math.sin(i * PI / 4) * 0.86, h + 3.4 + Math.cos(i * PI / 4) * 0.86, Z(0.12) - 0.12], [-Math.sin(i * PI / 4) * 0.86, h + 3.4 - Math.cos(i * PI / 4) * 0.86, Z(0.12) - 0.12], 0.08, HOLZ_HELL, 0.08, true); k.saeule(0, Z(0.12), 0.5, h + 4, h + 2, { luftig: true });
    for (const z of d.kanonen || []) for (const s of [-1, 1]) { const q = (l / 2 - z) / l; kanone(m, s * (breit(q) - 1.25), h, z, s * PI / 2); k.box(s * (breit(q) - 1.1), z, 1.6, 1.0, h + 0.95, h, { luftig: true }); }
    // Masten: [z, Höhe], Rahen und Segel, Wanten (Strickleitern) nach außen
    for (const [mz, mh, R, korb] of d.masten || [[-3.5, 14, [7.2, 11], true], [4, 11, [6.8], false]]) {
      m.rund(0.2, 0.38, mh, HOLZ, [0, h + mh / 2, mz], undefined, 0.8); k.saeule(0, mz, 0.36, h + mh, h - 1, { luftig: true, glatt: true }); for (let i = 1; i < 5; i++) m.ring(0.33 - i * 0.02, 0.06, EISEN, [0, h + i * mh / 5, mz], [PI / 2, 0, 0]);
      R.forEach((ry, i) => { const rb = b * (i ? 0.92 : 1.2), un = i ? R[i - 1] : 2.0; m.balken([-rb / 2, h + ry, mz + 0.42], [rb / 2, h + ry, mz + 0.42], 0.34, HOLZ_DUNKEL, 0.34, true); m.kasten(rb * 0.9, 0.1, 0.66, HOLZ_HELL, [0, h + ry + 0.2, mz + 0.42]); k.box(0, mz + 0.42, rb * 0.92, 0.95, h + ry + 0.25, h + ry - 0.05, { luftig: true, einweg: true }); for (const s of [-1, 1]) m.balken([s * rb * 0.46, h + ry, mz + 0.4], [0, h + Math.min(mh, ry + 2.6), mz], 0.06, SEIL, 0.06, true); segel(m, 0, h + ry - 0.12, mz + 0.62, rb * 0.82, ry - un - 0.7, { bauch: 1.0, zeichen: i === 0 }); m.balken([-rb * 0.44, h + un + 0.55, mz + 0.55], [rb * 0.44, h + un + 0.55, mz + 0.55], 0.16, HOLZ_DUNKEL, 0.16, true); });
      if (korb) { m.rund(1.35, 1.0, 0.9, HOLZ, [0, h + mh - 0.35, mz], undefined, 0.8); m.ring(1.35, 0.14, HOLZ_DUNKEL, [0, h + mh + 0.12, mz], [PI / 2, 0, 0]); for (let i = 0; i < 10; i++) m.rund(0.05, 0.05, 0.6, HOLZ_DUNKEL, [Math.sin(i * 0.628) * 1.3, h + mh + 0.3, mz + Math.cos(i * 0.628) * 1.3]); m.ring(1.32, 0.09, HOLZ, [0, h + mh + 0.62, mz], [PI / 2, 0, 0]); k.saeule(0, mz, 1.35, h + mh + 0.12, h + mh - 0.8, { luftig: true, einweg: true }); }
      flagge(m, 0, h + mh + (korb ? 0.6 : 0), mz); for (const s of [-1, 1]) for (const o of [-1.2, 0, 1.2]) m.balken([s * (breit((l / 2 - mz) / l) - 0.05), h + 0.7, mz + o], [0, h + mh * 0.8, mz], 0.06, SEIL, 0.06, true);
    }
    m.balken([0, h + 3.3, Z(1.19)], [0, h + 12, (d.masten || [[-3.5]])[0][0]], 0.06, SEIL, 0.06, true);
  },
  // Rot-weißer Leuchtturm: Wendeltreppe außen herum (eine Runde) bis zur Galerie in Höhe h. start: Winkel der ersten Stufe (Grad, 0 = Süden)
  leuchtturm(m, d, k) {
    const h = d.h || 11.2, r0 = 2.9, r1 = 2.35, n = Math.round(h / 0.28), w0 = (d.start || 0) * PI / 180, R = 3.7;
    const st = 7; for (let i = 0; i < st; i++) { const a = r0 + (r1 - r0) * i / st, b = r0 + (r1 - r0) * (i + 1) / st; m.rund(b, a, (h + 0.4) / st, i % 2 ? '#d9483f' : '#fbf3e4', [0, (i + 0.5) * (h + 0.4) / st, 0]); } m.rund(3.3, 3.6, 0.8, '#b9b2a3', [0, 0.1, 0], undefined, 0.7); k.saeule(0, 0, 2.75, h, -1, { glatt: true });
    for (let i = 0; i < n; i++) { const w = w0 + i / n * PI * 1.9, y = 0.28 * (i + 1), s = Math.sin(w), c = Math.cos(w); m.teil(new THREE.BoxGeometry(0.74, 0.2, 1.75), i % 2 ? HOLZ_HELL : ton(HOLZ_HELL, 0.9), { pos: [s * R, y - 0.1, c * R], rot: [0, w, 0] }); if (i % 3 === 0) { m.rund(0.05, 0.05, 1.0, HOLZ_DUNKEL, [s * (R + 0.8), y + 0.45, c * (R + 0.8)]); m.balken([s * 2.4, y - 1.0, c * 2.4], [s * (R + 0.5), y - 0.2, c * (R + 0.5)], 0.14, HOLZ_DUNKEL); const w2 = w0 + (i + 3) / n * PI * 1.9; if (i + 3 < n) m.balken([s * (R + 0.8), y + 0.92, c * (R + 0.8)], [Math.sin(w2) * (R + 0.8), y + 1.76, Math.cos(w2) * (R + 0.8)], 0.08, SEIL, 0.08, true); } for (const q of [3.2, 3.75, 4.25]) k.saeule(s * q, c * q, 0.37, y, y - 0.3, { luftig: true, unsicher: true }); }
    // Galerie mit Lampenhaus
    m.rund(4.4, 4.0, 0.3, '#f6f0e2', [0, h - 0.144, 0], undefined, 0.8); m.ring(4.4, 0.12, '#d9483f', [0, h - 0.06, 0], [PI / 2, 0, 0]); const wE = w0 + PI * 1.9; for (let i = 0; i < 24; i++) { const w = i / 24 * PI * 2; let di = Math.atan2(Math.sin(w - wE), Math.cos(w - wE)); if (Math.abs(di) < 0.4) continue; m.rund(0.05, 0.05, 0.9, '#fbf3e4', [Math.sin(w) * 4.25, h + 0.45, Math.cos(w) * 4.25]); } m.teil(new THREE.TorusGeometry(4.25, 0.07, 8, 50, PI * 2 - 0.8), '#d9483f', { pos: [0, h + 0.92, 0], rot: [PI / 2, 0, PI / 2 - wE + 0.4] });
    for (let i = 0; i < 16; i++) { const w = i / 16 * PI * 2, di = Math.atan2(Math.sin(w - wE), Math.cos(w - wE)); if (Math.abs(di) > 0.9) k.saeule(Math.sin(w) * 3.4, Math.cos(w) * 3.4, 0.9, h, h - 0.3, { luftig: true }); } k.saeule(0, 0, 3.4, h, h - 0.3, { luftig: true });
    m.rund(1.5, 1.6, 0.6, '#d9483f', [0, h + 0.3, 0]); m.rund(1.25, 1.25, 1.7, '#fff2b0', [0, h + 1.4, 0]); for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2; m.kasten(0.12, 1.7, 0.12, '#5a4a48', [Math.sin(w) * 1.32, h + 1.4, Math.cos(w) * 1.32], [0, w, 0]); } m.rund(1.7, 1.7, 0.2, '#d9483f', [0, h + 2.3, 0]); m.kegel(1.75, 1.3, '#d9483f', [0, h + 3.0, 0]); m.kugel(0.22, '#ffcf3a', [0, h + 3.75, 0]); k.saeule(0, 0, 1.5, h + 3, h, { luftig: true, glatt: true });
    m.kasten(1.2, 2.0, 0.2, HOLZ_DUNKEL, [Math.sin(d.tuer || 0) * 2.8, 1.2, Math.cos(d.tuer || 0) * 2.8], [0, d.tuer || 0, 0]); for (let i = 1; i < 4; i++) { const w = (d.tuer || 0) + i * 1.3; m.kasten(0.6, 0.9, 0.16, '#6fb7d8', [Math.sin(w) * 2.62, i * 2.8, Math.cos(w) * 2.62], [0, w, 0]); }
  },
  // Ausguck: Bretterhaus auf Stelzen mit Fässern, Laterne und Piratenflagge. Dach in Höhe h begehbar
  ausguck(m, d, k) {
    const b = d.b || 3.6, h = d.h || 5; for (const x of [-1, 1]) for (const z of [-1, 1]) { m.balken([x * b * 0.56, -0.6, z * b * 0.56], [x * b * 0.44, h, z * b * 0.44], 0.34, HOLZ_DUNKEL, 0.34, true); for (let i = 0; i < 3; i++) m.ring(0.24, 0.07, SEIL, [x * b * 0.44, h - 0.7 - i * 0.12, z * b * 0.44], [PI / 2, 0, 0]); }
    const u = h - 2.6; for (const w of [0, PI / 2, PI, -PI / 2]) for (let j = 0; j < 4; j++) { const s = Math.sin(w), c = Math.cos(w); if (j === 1 || j === 2) { for (const q of [-1, 1]) m.teil(new THREE.BoxGeometry(b * 0.28, 0.5, 0.16), j % 2 ? HOLZ : HOLZ_HELL, { pos: [s * b * 0.45 + c * q * b * 0.32, u + 0.3 + j * 0.54, c * b * 0.45 - s * q * b * 0.32], rot: [0, w, 0] }); } else m.teil(new THREE.BoxGeometry(b * 0.92, 0.5, 0.16), j % 2 ? HOLZ : HOLZ_HELL, { pos: [s * b * 0.45, u + 0.3 + j * 0.54, c * b * 0.45], rot: [0, w, 0] }); }
    m.kasten(b * 0.8, 1, b * 0.8, '#5a4030', [0, u + 1.1, 0]); k.box(0, 0, b, b, h, u, { glatt: true }); for (let i = 0; i < 9; i++) m.kasten(b + 0.7, 0.16, (b + 0.7) / 9 * 0.94, ton(HOLZ_HELL, i % 2 ? 1 : 0.9), [0, h - 0.08, -(b + 0.7) / 2 + (i + 0.5) * (b + 0.7) / 9]); k.box(0, 0, b + 0.7, b + 0.7, h, h - 0.3, { luftig: true });
    for (const [x, z] of [[-1, -1], [-0.45, -1.1]]) { m.rund(0.42, 0.38, 0.9, HOLZ, [x * b * 0.36, h + 0.45, z * b * 0.36], undefined, 0.8); for (const y of [0.2, 0.7]) m.ring(0.41, 0.05, EISEN, [x * b * 0.36, h + y, z * b * 0.36], [PI / 2, 0, 0]); } flagge(m, b * 0.44, h, -b * 0.44); m.balken([b * 0.5, h - 0.2, b * 0.4], [b * 0.5 + 1.0, h - 0.1, b * 0.4], 0.12, HOLZ_DUNKEL); laterne(m, b * 0.5 + 0.9, h - 0.55, b * 0.4);
  },
  // Felsbogen im Meer: Spannweite b (entlang x), Scheitel in Höhe h
  felsbogen(m, d, k) {
    const b = d.b || 10, h = d.h || 7, n = 13; for (let i = 0; i <= n; i++) { const w = i / n * PI, x = -Math.cos(w) * b / 2, y = Math.sin(w) * h, r = 1.7 - Math.sin(w) * 0.45 + k.zuf() * 0.3; m.brocken(r, ton(FELS, 0.88 + k.zuf() * 0.24), [x, y - 0.6, (k.zuf() - 0.5) * 0.4], [1.1, 1.1, 1.25], [k.zuf() * 3, k.zuf() * 3, 0]); if (Math.sin(w) > 0.75) { m.kugel(1.1, i % 2 ? MOOS : ton(MOOS, 0.9), [x, y + r * 0.42, 0], [1.2, 0.36, 1.2]); } if (i <= 3 || i >= n - 3) k.saeule(x, 0, r * 0.95, y + r * 0.6, -6, { glatt: true }); else k.box(x, 0, b / n * 1.2, 2.4, y + r * 0.5, y - r, { luftig: true, glatt: true }); }
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.brocken(0.9 + k.zuf() * 0.8, ton(FELS, 0.8 + k.zuf() * 0.2), [s * (b / 2 + (k.zuf() - 0.3) * 2), -0.3, (k.zuf() - 0.5) * 4], [1.2, 0.8, 1.2], [k.zuf() * 3, 0, k.zuf() * 3]);
  },
  // Ferne Insel als Kulisse (nicht erreichbar): Felsklotz mit grüner Kuppe und Palmen
  ferninsel(m, d, k) {
    const r = d.r || 9, h = d.h || 11, z = k.zuf; for (const [n, q, y, g] of [[9, 0.86, 0.1, 0.42], [7, 0.62, 0.38, 0.44], [5, 0.34, 0.68, 0.42]]) for (let i = 0; i < n; i++) { const w = i / n * PI * 2 + z(), g2 = r * g * (0.85 + z() * 0.4); m.brocken(g2, ton(d.farbe || '#a3957f', 0.86 + z() * 0.24), [Math.sin(w) * r * q, h * y, Math.cos(w) * r * q], [1.1, 1.05 * h / r, 1.1], [z() * 0.5, z() * 6, z() * 0.5]); if (y > 0.2) m.kugel(g2 * 0.95, i % 2 ? '#86c05a' : '#76b04e', [Math.sin(w) * r * q * 0.94, h * y + g2 * 0.75 * h / r, Math.cos(w) * r * q * 0.94], [1.1, 0.42, 1.1], 0.8); }
    m.kugel(r * 0.4, '#8fca62', [0, h * 1.02, 0], [1.2, 0.5, 1.2], 0.8); for (let i = 0; i < 9; i++) { const w = i / 9 * PI * 2 + z(); m.brocken(r * 0.14 + z(), ton('#a3957f', 0.8 + z() * 0.2), [Math.sin(w) * r * 1.25, 0, Math.cos(w) * r * 1.25], [1.3, 0.8, 1.3], [z() * 3, z() * 3, 0]); }
  },
  // Steg auf Pfählen: l lang entlang z, b breit, Oberkante in Höhe h über Wasser (y angeben). pfahl: nur an den Enden umwickelte Pfosten
  steg(m, d, k) {
    const l = d.l || 8, b = d.b || 2.6, h = d.h || 0.7, n = Math.round(l / 0.5); for (let i = 0; i < n; i++) m.kasten(b + (k.zuf() - 0.5) * 0.24, 0.16, l / n * 0.9, ton(HOLZ_HELL, 0.86 + k.zuf() * 0.2), [(k.zuf() - 0.5) * 0.1, h - 0.08, -l / 2 + (i + 0.5) * l / n], [0, (k.zuf() - 0.5) * 0.03, 0]); for (const s of [-1, 1]) m.kasten(0.22, 0.26, l, HOLZ_DUNKEL, [s * b * 0.36, h - 0.28, 0]); k.box(0, 0, b, l, h, h - 0.5);
    const p = Math.max(1, Math.round(l / 3.6)); for (let i = 0; i <= p; i++) for (const s of [-1, 1]) { const z = -l / 2 + 0.2 + i * (l - 0.4) / p, x = s * (b / 2 + 0.1); m.rund(0.24, 0.28, h + 4.6, HOLZ, [x, h + 0.55 - (h + 4.6) / 2, z], undefined, 0.6); m.rund(0.29, 0.26, 0.14, HOLZ_HELL, [x, h + 0.58, z]); for (let j = 0; j < 4; j++) m.ring(0.28, 0.06, j % 2 ? SEIL : ton(SEIL, 0.88), [x, h + 0.02 + j * 0.1, z], [PI / 2, 0, 0]); k.saeule(x, z, 0.26, h + 0.62, h - 1, { luftig: true, glatt: true }); if (d.seil && i < p) { const z1 = z + (l - 0.4) / p; for (let j = 0; j < 4; j++) { const a = j / 4, e = (j + 1) / 4, y = (q) => h + 0.5 - Math.sin(q * PI) * 0.22; m.balken([x, y(a), z + (z1 - z) * a], [x, y(e), z + (z1 - z) * e], 0.07, SEIL, 0.07, true); } } }
  },
};
