// Bauten im Riesen-Gemüsegarten (Welt 2): Tomatenturm, Riesenkohl, Gartenschlauch, Gewächshaus, Maulwurfsgang, große Gießkanne.
import * as THREE from 'three';
import { ton } from '../maler.js';
import { kunst } from '../bau.js';
import { HOLZ, HOLZ_HELL, HOLZ_DUNKEL, STEIN } from '../stile.js';

const PI = Math.PI, GRUEN = '#5c9a3c', BLATT = '#6fb04a', ROT = '#e2402f';

function tomate(m, x, y, z, r) {
  m.art = kunst ? 'frucht' : undefined; m.kugel(r, ROT, [x, y, z], [1.08, 0.92, 1.08], 0.72); m.art = undefined; if (kunst) { for (let i = 0; i < 5; i++) kunst.gemuese.grossblatt(m, x, y + r * 0.9, z, i / 5 * PI * 2, r * 0.8, GRUEN, 0.5); m.rund(r * 0.07, r * 0.1, r * 0.4, GRUEN, [x, y + r * 1.05, z]); return; } m.kugel(r * 0.22, '#ff9a85', [x + r * 0.4, y + r * 0.45, z + r * 0.62], [1, 1.3, 0.5]);
  for (let i = 0; i < 5; i++) { const w = i / 5 * PI * 2; m.teil(new THREE.SphereGeometry(r * 0.36, 6, 4), GRUEN, { pos: [x + Math.sin(w) * r * 0.36, y + r * 0.86, z + Math.cos(w) * r * 0.36], rot: [0, w, 0], scale: [0.4, 0.18, 1] }); } m.rund(r * 0.07, r * 0.1, r * 0.4, GRUEN, [x, y + r * 1.05, z]);
}
function grossesBlatt(m, x, y, z, w, l, f = BLATT) { if (kunst) { kunst.gemuese.grossblatt(m, x, y, z, w, l * 1.15, f, l > 1.5 ? 1 : 0.7); return; } m.teil(new THREE.SphereGeometry(1, 12, 6), f, { pos: [x + Math.sin(w) * l * 0.5, y, z + Math.cos(w) * l * 0.5], rot: [0.3, w, 0, 'YXZ'], scale: [l * 0.26, 0.05, l * 0.55], unten: 0.8 }); }

export const GARTEN = {
  // Dicker Tomatenstängel, h hoch, mit Brettern: etagen [[Höhe, Winkel in Grad, Radius], ...]
  tomatenturm(m, d, k) {
    const h = d.h || 14, z = k.zuf; m.rund(0.62, 0.95, h, GRUEN, [0, h / 2 - 0.3, 0], undefined, 0.7); for (let i = 0; i < 6; i++) { const w = i * 1.05; m.balken([Math.sin(w) * 0.93, -0.3, Math.cos(w) * 0.93], [Math.sin(w) * 0.62, h - 0.3, Math.cos(w) * 0.62], 0.16, ton(GRUEN, 1.14), 0.16, true); }
    k.saeule(0, 0, 0.95, h, -1, { glatt: true });
    for (let y = 1.4, i = 0; y < h - 0.5; y += 1.15, i++) { const w = i * 2.3 + z(); grossesBlatt(m, 0, y, 0, w, 2.0 + z() * 0.9, i % 2 ? BLATT : '#5fa040'); if (i % 2) { const a = w + 1.2, q = 1.5; m.balken([0, y + 0.8, 0], [Math.sin(a) * q, y + 0.75, Math.cos(a) * q], 0.12, GRUEN, 0.12, true); tomate(m, Math.sin(a) * q, y - 0.1, Math.cos(a) * q, 0.72 + z() * 0.2); } }
    (d.etagen || []).forEach(([y, grad, r = 1.6], j) => {
      const w = grad * PI / 180, q = 0.7 + r, x = Math.sin(w) * q, zz = Math.cos(w) * q;
      m.rund(r, r, 0.12, HOLZ_HELL, [x, y - 0.06, zz]); m.rund(r + 0.05, r + 0.02, 0.22, HOLZ, [x, y - 0.22, zz], undefined, 0.8); for (let i = 0; i < 5; i++) m.kasten(0.03, 0.02, Math.sqrt(Math.max(0.1, r * r - Math.pow((i - 2) * r * 0.36, 2))) * 1.9, HOLZ_DUNKEL, [x + (i - 2) * r * 0.36, y + 0.005, zz]);
      m.balken([Math.sin(w) * 0.7, y - 1.2, Math.cos(w) * 0.7], [x, y - 0.3, zz], 0.2, HOLZ_DUNKEL); for (const s of [-0.7, 0.7]) grossesBlatt(m, x + Math.sin(w + s) * r * 0.6, y - 0.24, zz + Math.cos(w + s) * r * 0.6, w + s, 0.9);
      k.saeule(x, zz, r, y, y - 0.4, { luftig: true }); void j;
    });
    m.rund(0.5, 0.62, 0.4, ton(GRUEN, 1.1), [0, h - 0.2, 0]);
  },
  // Riesenmöhre, halb aus der Erde: 4 m hoher Rumpf und Kraut darüber
  riesenmoehre(m, d, k) {
    const f = '#f08a3c'; m.rund(1.35, 1.05, 2.6, f, [0, 1.1, 0], undefined, 0.75); m.kugel(1.35, ton(f, 1.06), [0, 2.4, 0], [1, 0.5, 1]); for (const [y, w] of [[0.8, 0.4], [1.5, 2.2], [1.1, 3.9], [1.9, 5.2]]) m.teil(new THREE.TorusGeometry(1.24 + y * 0.05, 0.05, 6, 12, 1.1), ton(f, 0.82), { pos: [0, y, 0], rot: [PI / 2, 0, w] });
    m.ring(1.5, 0.34, '#8a5f3d', [0, 0.05, 0], [PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const w = i * 2.4, r = 0.3 + (i % 3) * 0.5; m.balken([Math.sin(w) * 0.25, 2.9, Math.cos(w) * 0.25], [Math.sin(w) * r * 1.6, 5.2 - r, Math.cos(w) * r * 1.6], 0.14, ton(GRUEN, 0.9 + (i % 3) * 0.14), 0.14, true); m.kugel(0.5, ton(GRUEN, 0.95 + (i % 3) * 0.14), [Math.sin(w) * r * 1.6, 5.2 - r, Math.cos(w) * r * 1.6], [0.8, 1.2, 0.8]); }
    k.saeule(0, 0, 1.4, 3.0, -1);
  },
  riesentomate(m, d, k) { tomate(m, 0, 2.0, 0, 2.2); m.ring(1.5, 0.3, '#8a5f3d', [0, 0.05, 0], [PI / 2, 0, 0]); k.saeule(0, 0, 1.9, 4.0, -1); },
  // Riesenkohl: begehbar oben in 2,4 (mal gr)
  riesenkohl(m, d, k) {
    const f = d.farbe || '#8fcb5e'; if (kunst) { kunst.gemuese.kohl(m, { r: 1.85, h: 2.4, flach: true, farbe: f, aussen: 9, innen: 6, fein: 1.4, saat: k.x || 0 }); k.saeule(0, 0, 1.75, 2.4, -1); return; } m.kugel(1.9, '#b9e287', [0, 1.05, 0], [1, 0.72, 1], 0.72);
    for (let i = 0; i < 9; i++) { const w = i * 0.7, r = i % 2 ? 1.55 : 1.3; m.teil(new THREE.SphereGeometry(1.45, 14, 9, 0, PI * 2, 0, PI * 0.52), i % 2 ? f : ton(f, 1.12), { pos: [Math.sin(w) * r, 0.42, Math.cos(w) * r], rot: [Math.cos(w) * (i % 2 ? 1.0 : 0.62), 0, -Math.sin(w) * (i % 2 ? 1.0 : 0.62)], scale: [1, 0.72, 1], unten: 0.74 }); const x = Math.sin(w) * r * 1.35, z = Math.cos(w) * r * 1.35; if (i % 2) m.balken([x * 0.6, 0.7, z * 0.6], [x * 1.1, 1.25, z * 1.1], 0.08, '#dff3b8', 0.08, true); }
    m.rund(1.35, 1.5, 0.16, '#cdeea0', [0, 2.32, 0]); for (let i = 0; i < 6; i++) { const w = i * 1.05 + 0.3; m.balken([0, 2.41, 0], [Math.sin(w) * 1.25, 2.39, Math.cos(w) * 1.25], 0.05, '#eefad0', 0.08); } k.saeule(0, 0, 1.75, 2.4, -1);
  },
  // Gartenschlauch als Balancierweg: punkte [[x, z, Höhe], ...] in Weltmaßen, r dick
  schlauch(m, d, k) {
    const r = d.r || 0.62, P = d.punkte.map(([x, z, y]) => new THREE.Vector3(x - k.x, y - r - k.y, z - k.z)), c = new THREE.CatmullRomCurve3(P, false, 'catmullrom', 0.5), l = c.getLength(), n = Math.round(l / 0.55), f = d.farbe || '#2f8f7c';
    m.teil(new THREE.TubeGeometry(c, Math.round(l / 0.8), r, 12, false), f, {}); m.teil(new THREE.TubeGeometry(c, Math.round(l / 0.8), r * 1.02, 4, false), ton(f, 1.2), {});
    for (let i = 0; i <= n; i++) { const p = c.getPointAt(i / n); k.saeule(p.x, p.z, r * 0.92, p.y + r, p.y - r, { luftig: true }); if (i % 9 === 4) { const t = c.getTangentAt(i / n), w = Math.atan2(t.x, t.z); m.teil(new THREE.CylinderGeometry(r * 1.13, r * 1.13, 0.7, 16), '#b9c2cc', { pos: [p.x, p.y, p.z], rot: [PI / 2 - Math.asin(t.y), 0, 0] , scale: [1, 1, 1] }); void w; } }
    for (const i of d.stuetzen || []) { const p = c.getPointAt(i); m.balken([p.x, -1, p.z], [p.x, p.y - r * 0.7, p.z], 0.3, HOLZ_DUNKEL); m.kasten(1.7, 0.2, 0.5, HOLZ, [p.x, p.y - r, p.z]); }
  },
  // Gewächshaus b x t, h hoch bis zur Traufe. Vorn (+z) offen. Glas ist ein eigenes, durchsichtiges Mesh
  gewaechshaus(m, d, k) {
    const b = d.b || 18, t = d.t || 16, h = d.h || 6, first = d.first || 4, W = '#f4f7f0', tor = d.tor || 5;
    m.kasten(b + 0.5, 0.5, 0.5, STEIN, [0, 0.2, -t / 2]); for (const s of [-1, 1]) { m.kasten(0.5, 0.5, t + 0.5, STEIN, [s * b / 2, 0.2, 0]); const l = (b - tor) / 2; m.kasten(l, 0.5, 0.5, STEIN, [s * (tor / 2 + l / 2), 0.2, t / 2]); k.box(s * (tor / 2 + l / 2), t / 2, l, 0.4, h, -1, { luftig: true, glatt: true }); k.box(s * b / 2, 0, 0.4, t, h, -1, { luftig: true, glatt: true }); }
    k.box(0, -t / 2, b, 0.4, h, -1, { luftig: true, glatt: true });
    const nx = Math.round(b / 3), nz = Math.round(t / 3);
    for (let i = 0; i <= nx; i++) { const x = -b / 2 + i * b / nx, o = h + first * (1 - Math.abs(x) / (b / 2)); for (const z of [-t / 2, t / 2]) { if (z > 0 && Math.abs(x) < tor / 2 - 0.1) { m.balken([x, h - 1, z], [x, o, z], 0.14, W); continue; } m.balken([x, 0.3, z], [x, o, z], 0.18, W); } }
    for (let i = 0; i <= nz; i++) { const z = -t / 2 + i * t / nz; for (const s of [-1, 1]) { m.balken([s * b / 2, 0.3, z], [s * b / 2, h, z], 0.18, W); m.balken([s * b / 2, h, z], [0, h + first, z], 0.16, W); } }
    for (const s of [-1, 1]) { for (const y of [h * 0.5, h]) m.kasten(0.2, 0.2, t, W, [s * b / 2, y, 0]); for (const q of [1 / 3, 2 / 3]) m.kasten(0.14, 0.14, t, W, [s * b / 2 * (1 - q), h + first * q, 0]); m.kasten(b, 0.2, 0.2, W, [0, h, s * t / 2]); } m.kasten(0.3, 0.3, t + 0.6, W, [0, h + first, 0]); m.kasten(b, 0.16, 0.16, W, [0, h * 0.5, -t / 2]);
    for (const s of [-1, 1]) m.kasten(0.3, h - 1, 0.34, W, [s * tor / 2, (h - 1) / 2, t / 2]); m.kasten(tor + 0.3, 0.3, 0.34, W, [0, h - 1, t / 2]);
    const P = [], q = (A, B, C, D) => P.push(...A, ...B, ...C, ...A, ...C, ...D); for (const s of [-1, 1]) { q([s * b / 2, 0, -t / 2], [s * b / 2, 0, t / 2], [s * b / 2, h, t / 2], [s * b / 2, h, -t / 2]); q([s * b / 2, h, -t / 2], [s * b / 2, h, t / 2], [0, h + first, t / 2], [0, h + first, -t / 2]); } q([-b / 2, 0, -t / 2], [b / 2, 0, -t / 2], [b / 2, h, -t / 2], [-b / 2, h, -t / 2]);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(P, 3)); const glas = new THREE.Mesh(g, new THREE.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: 0.16, side: THREE.DoubleSide, depthWrite: false })); glas.position.set(k.x, k.y, k.z); glas.rotation.y = k.w; glas.name = 'glas'; k.scene.add(glas);
  },
  // Maulwurfsgang: l lang (entlang z), nur geduckt. Seiten aus Erde, oben Bretter mit Lücken, damit man sich sieht
  maulwurfsgang(m, d, k) {
    const l = d.l || 6, E = '#8a5f3d'; m.art = 'lehm'; for (const s of [-1, 1]) { m.rundkasten(1.6, 1.5, l, 0.5, E, [s * 1.45, 0.3, 0], undefined, 0.75); k.box(s * 1.45, 0, 1.6, l, 1.05, -1, { glatt: true }); for (let i = 0; i < l; i++) m.kugel(0.35 + k.zuf() * 0.3, ton(E, 0.9 + k.zuf() * 0.3), [s * (1.3 + k.zuf() * 0.8), 0.9 + k.zuf() * 0.2, -l / 2 + i + 0.5], [1.2, 0.7, 1.2]); }
    m.art = undefined; const q = k.sicht ? k.sicht() : m; for (let i = 0; i < (l - 0.6) / 1.2; i++) q.rund(0.1, 0.1, 2.1, i % 2 ? HOLZ : HOLZ_HELL, [0, 1.42, -l / 2 + 0.5 + i * 1.2], [0, 0, PI / 2]); k.box(0, 0, 1.4, l, 0.95, 0.78, { luftig: true });
    for (const z of [-l / 2, l / 2]) for (let i = 0; i <= 6; i++) { const w = i / 6 * PI; m.kasten(0.42, 0.3, 0.4, i % 2 ? HOLZ : HOLZ_HELL, [Math.cos(w) * 1.05, 0.3 + Math.sin(w) * 1.3, z], [0, 0, w + PI / 2]); }
  },
  // Zinkgießkanne, so groß wie ein Haus: Ausguss nach +x. Oben am Rand begehbar
  grossekanne(m, d, k) {
    const f = d.farbe || '#9fb0be'; m.rund(3.2, 3.7, 5.6, f, [0, 2.8, 0], undefined, 0.68); for (const [y, r] of [[0.2, 3.75], [2.6, 3.5], [5.6, 3.25]]) m.ring(r, 0.2, ton(f, 1.14), [0, y, 0], [PI / 2, 0, 0]); m.rund(3.1, 3.1, 0.06, '#5fb9dc', [0, 5.5, 0]); if (kunst) { for (const [y, r] of [[0.42, 3.74], [2.38, 3.52], [5.38, 3.26]]) for (let i = 0; i < 22; i++) { const w = i / 22 * PI * 2; m.kugel(0.085, ton(f, 1.25), [Math.sin(w) * r, y, Math.cos(w) * r], [1, 1, 1]); } for (let i = 0; i < 9; i++) { const w = i / 9 * PI * 2 + 0.2, r = 3.36, X = (a, y, v) => [Math.sin(w) * (r + v) + Math.cos(w) * a, y, Math.cos(w) * (r + v) - Math.sin(w) * a]; for (let b = 0; b < 6; b++) { const q = b / 6 * PI * 2; m.teil(new THREE.SphereGeometry(0.3, 12, 8), i % 2 ? '#fbf6ea' : '#f7c9d4', { pos: X(Math.sin(q) * 0.36, 4.0 + Math.cos(q) * 0.36, 0.03), scale: [1, 1, 0.16], rot: [0, w, 0] }); } m.teil(new THREE.SphereGeometry(0.22, 12, 8), '#f2bf3e', { pos: X(0, 4.0, 0.07), scale: [1, 1, 0.3], rot: [0, w, 0] }); } } k.saeule(0, 0, 3.6, 5.55, -1);
    m.balken([3, 1.4, 0], [7.2, 6.2, 0], 1.05, f, 1.05, true); m.teil(new THREE.CylinderGeometry(1.15, 0.55, 1.0, 18), ton(f, 1.1), { pos: [7.5, 6.55, 0], rot: [0, 0, -0.8] }); m.teil(new THREE.TorusGeometry(2.9, 0.26, 10, 26, PI), ton(f, 1.1), { pos: [-0.2, 5.6, 0] }); m.teil(new THREE.TorusGeometry(2.0, 0.26, 10, 22, PI), ton(f, 1.1), { pos: [-3.4, 3.2, 0], rot: [0, 0, PI / 2] });
    k.box(-0.2, 0, 1.6, 0.6, 8.7, 8.2, { luftig: true });
  },
  tomatenstange(m, d, k) { const h = d.h || 4; m.rund(0.07, 0.09, h, HOLZ, [0, h / 2, 0]); m.balken([0.1, 0, 0.1], [0.05, h * 0.92, 0], 0.14, GRUEN, 0.14, true); for (let i = 0; i < h / 0.8; i++) grossesBlatt(m, 0, 0.6 + i * 0.8, 0, i * 2.2, 0.9); for (let i = 0; i < h / 1.5; i++) { const w = i * 2.6 + 1; tomate(m, Math.sin(w) * 0.42, 1 + i * 1.3, Math.cos(w) * 0.42, 0.3); } k.saeule(0, 0, 0.2, h, -0.5, { luftig: true, glatt: true }); },
};
