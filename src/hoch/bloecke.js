// Blöcke und Säulen in Stufe "hoch": Fels aus runden Steinen oder Lehm mit Wurzeln, obenauf eine Haube aus Gras oder Schnee,
// die über die Kante hängt. Die Oberseite liegt genau dort, wo die Kollision sie hat, nur die Ränder sind weicher.
import * as THREE from 'three';
import { rauschen, glattStufe } from '../game/gelaende.js';
import { ton } from '../game/maler.js';
import { fels } from './felsen.js';

const PI = Math.PI;
// Umriss als Punkte mit Richtung nach außen: Kreis oder Rechteck mit runden Ecken. l = Weg am Rand entlang
function umriss(s, schritt, ecke = 0.3) {
  const p = []; if (s.rund) { const n = Math.max(20, Math.round(2 * PI * s.r / schritt)); for (let i = 0; i < n; i++) { const w = i / n * 2 * PI; p.push([Math.sin(w) * s.r, Math.cos(w) * s.r, Math.sin(w), Math.cos(w), w * s.r]); } return p; }
  const e = Math.min(ecke, s.b * 0.3, s.t * 0.3), B = s.b / 2 - e, T = s.t / 2 - e; let l = 0;
  for (const [sx, sz, w0, lang, dx, dz] of [[-1, 1, -PI / 2, 2 * B, 1, 0], [1, 1, 0, 2 * T, 0, -1], [1, -1, PI / 2, 2 * B, -1, 0], [-1, -1, PI, 2 * T, 0, 1]]) {
    for (let i = 0; i < 4; i++) { const w = w0 + i / 4 * PI / 2, x = Math.sin(w), z = Math.cos(w); p.push([sx * B + x * e, sz * T + z * e, x, z, l]); l += e * PI / 8; }
    const nw = w0 + PI / 2, nx = Math.sin(nw), nz = Math.cos(nw), n = Math.max(1, Math.round(lang / schritt)); for (let i = 0; i < n; i++) { p.push([sx * B + nx * e + dx * lang * i / n, sz * T + nz * e + dz * lang * i / n, nx, nz, l]); l += lang / n; }
  }
  return p;
}
// Haut aus Ringen: ort(j, punkt) gibt [nach außen, Höhe]. deckel: oben zu
function haut(p, ringe, ort, deckel, enger = () => 1) {
  const n = p.length, pos = [], idx = []; for (let j = 0; j < ringe; j++) for (const q of p) { const [a, y] = ort(j, q), f = enger(y); pos.push((q[0] + q[2] * a) * f, y, (q[1] + q[3] * a) * f); }
  for (let j = 0; j < ringe - 1; j++) for (let i = 0; i < n; i++) { const a = j * n + i, b = j * n + (i + 1) % n, c = a + n, d = b + n; idx.push(a, c, b, b, c, d); }
  if (deckel) { const m = pos.length / 3; let y = 0; for (let i = 0; i < n; i++) y += pos[i * 3 + 1] / n; pos.push(0, y, 0); for (let i = 0; i < n; i++) idx.push(m, i, (i + 1) % n); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); return g;
}
// Zellen wie aufgeschichtete, runde Steine: 0 in der Fuge, 1 auf dem Bauch
function steine(u, v, saat, um) {
  const gx = 1.5, gy = 1.05, nx = Math.max(3, Math.round(um / gx)), U = u / um * nx, V = v / gy, r = Math.floor(V); let a = 9, b = 9;
  for (let j = r - 1; j <= r + 1; j++) for (let i = Math.floor(U) - 1; i <= Math.floor(U) + 2; i++) { const k = ((i % nx) + nx) % nx, h = Math.sin(k * 127.1 + j * 311.7 + saat) * 43758.5453, q = h - Math.floor(h), h2 = Math.sin(k * 269.5 + j * 183.3 + saat) * 43758.5453, q2 = h2 - Math.floor(h2), d = Math.hypot((i + (j & 1) * 0.5 + (q - 0.5) * 0.6 - U) * gx / gy, j + 0.5 + (q2 - 0.5) * 0.5 - V); if (d < a) { b = a; a = d; } else if (d < b) b = d; }
  return glattStufe(0, 0.42, b - a);
}
function wand(m, s, farbe, { lehm, eng = 1, art = 'stein' } = {}) {
  const saat = s.z() * 90, schritt = s.d > 8 ? 0.3 : 0.22, p = umriss(s, schritt), um = s.rund ? 2 * PI * s.r : 2 * (s.b + s.t), R = Math.max(4, Math.min(46, Math.round(s.d / (s.d > 8 ? 0.34 : 0.24))));
  const g = haut(p, R + 1, (j, q) => { const t = j / R * s.d, w = q[4], a = rauschen(q[0] * 0.5 + saat, q[1] * 0.5 + t * 0.45), b = rauschen(q[0] * 1.7 + saat, q[1] * 1.7 + t * 1.3), oben = Math.min(1, t / 0.4), st = lehm ? 0 : steine(w, t, saat, um), lage = t * 0.8 + a * 1.1, f = lage - Math.floor(lage), bank = lehm ? Math.sin(Math.min(1, f * 1.2) * PI) * 0.09 : 0; return [-0.1 + oben * ((lehm ? 0.02 : -0.02) + bank + st * 0.17 + a * 0.08 + b * 0.05), -t]; }, false, (y) => 1 + (eng - 1) * Math.pow(-y / s.d, 1.3));
  m.teil(g, farbe, { unten: 0.72, art });
  if (s.d < 40) { const d = haut(umriss(s, 0.5), 1, () => [-0.1, -0.02], true); m.teil(d, farbe, { art }); }
}
// Haube: dick, mit rundem Rand und verschieden langen Zipfeln
function haube(m, s, farbe, art, { lippe, dick = 0.15, unten }) {
  const saat = s.z() * 50, p = umriss(s, 0.16, 0.4), P = [[-0.5, 0], [-0.12, 0], [0.03, -0.018], [0.11, -0.07], [dick, 0.42], [dick * 0.95, 0.74], [dick * 0.5, 0.95], [-0.06, 1]], eng = Math.min(s.rund ? s.r : Math.min(s.b, s.t) / 2, 1) * 0.5;
  const L = (q) => { const x = q[0] + q[2], z = q[1] + q[3], a = rauschen(x * 0.9 + saat, z * 0.9), b = rauschen(x * 2.6 + 7, z * 2.6 + saat); return Math.min(s.d * 0.85, lippe * (0.45 + a * 0.9 + b * 0.5)); };
  m.teil(haut(p, P.length, (j, q) => { const [a, y] = P[j]; return [Math.max(a, -eng), y > 0 ? -0.07 - y * (L(q) - 0.07) : y]; }, true), farbe, { art, unten });
}
function zapfen(m, s) { // Eiszapfen in Grüppchen unter dem Schnee
  const p = umriss(s, 0.1), n = Math.min(34, Math.round(p.length * 0.1 * 1.5)); let i0 = 0; for (let i = 0; i < n; i++) { if (i % 4 === 0) i0 = Math.floor(s.z() * p.length); const q = p[(i0 + (i % 4) * 2 + Math.floor(s.z() * 2)) % p.length], l = Math.min(s.d * 0.6, 0.35 + s.z() * 0.75), r = 0.045 + l * 0.05; m.teil(new THREE.ConeGeometry(r, l, 7, 3), '#bfe4f7', { pos: [q[0] + q[2] * 0.05, -0.2 - l / 2, q[1] + q[3] * 0.05], rot: [PI, 0, 0], art: 'eis' }); }
}
function wurzeln(m, s) { // hängen unter der Grasnarbe aus dem Lehm
  const p = umriss(s, 0.1), n = Math.min(18, Math.round(p.length * 0.1 / 1.3)); for (let i = 0; i < n; i++) { const q = p[Math.floor((i + s.z() * 0.8) / n * p.length) % p.length], l = Math.min(s.d * 0.7, 0.7 + s.z() * 1.5), tx = q[3], tz = -q[2], k = (s.z() - 0.5) * 0.9, r = 0.035 + s.z() * 0.03, an = (a, y, b) => new THREE.Vector3(q[0] + q[2] * a + tx * b, y, q[1] + q[3] * a + tz * b);
    const g = new THREE.TubeGeometry(new THREE.CatmullRomCurve3([an(0, -0.1, 0), an(0.17, -l * 0.3, k * 0.2), an(0.13, -l * 0.65, k * 0.75), an(0.1, -l, k)]), 9, r, 5), P = g.attributes.position; for (let j = 0; j < 10; j++) { const f = 1 - j / 9 * 0.75; let x = 0, y = 0, z = 0; for (let e = 0; e < 5; e++) { x += P.getX(j * 6 + e) / 5; y += P.getY(j * 6 + e) / 5; z += P.getZ(j * 6 + e) / 5; } for (let e = 0; e < 6; e++) { const h = j * 6 + e; P.setXYZ(h, x + (P.getX(h) - x) * f, y + (P.getY(h) - y) * f, z + (P.getZ(h) - z) * f); } }
    m.teil(g, ton('#a07a50', 0.85 + s.z() * 0.3), { art: 'holz' }); }
}
function kiesel(m, s, farben) { // Steine stecken flach in der Lehmwand
  const p = umriss(s, 0.1), n = Math.min(16, Math.round(p.length * 0.1 * Math.min(4, s.d) / 5)); for (let i = 0; i < n; i++) { const q = p[Math.floor(s.z() * p.length)], r = 0.14 + s.z() * s.z() * 0.34, w = Math.atan2(q[2], q[3]); m.teil(fels(r, { saat: 5 + i * 13, fein: 3, weich: 16 }), farben[i % farben.length], { pos: [q[0] * 1, -0.7 - s.z() * Math.max(0.1, s.d - 1), q[1] * 1], rot: [0, w, (s.z() - 0.5) * 0.6, 'YXZ'], scale: [1.25, 0.85, 0.75], art: 'stein' }); }
}
const enger = (s) => (s.rund ? (s.schwebt && s.d < 3 ? 0.5 : 1.1) : 1);
const BLOCK = {
  hof: { wiese(m, s) { wand(m, s, '#a39a8c'); haube(m, s, '#f6f9ff', 'schnee', { lippe: 0.42, dick: 0.2, unten: '#b4c6e6' }); } }, // der einzige Wiesenblock am Hof liegt oben am Wasserfall im Schnee
  garten: { fels(m, s) { wand(m, s, '#a06f45', { lehm: true, art: 'lehm' }); kiesel(m, s, ['#94816a', '#7f6e5b', '#a39078']); wurzeln(m, s); haube(m, s, s.pal.kante || s.pal.wiese[1], 'laub', { lippe: 0.34, unten: 0.8 }); } },
  pirat: { fels(m, s) { wand(m, s, s.farbe || '#b09a80', { eng: enger(s) }); haube(m, s, s.pal.kante || '#7fb04c', 'laub', { lippe: 0.36, unten: 0.8 }); } },
  alm: {
    schnee(m, s) { wand(m, s, '#9aa0ae', { eng: enger(s) }); haube(m, s, '#ffffff', 'schnee', { lippe: 0.5, dick: 0.2, unten: '#b4c6e6' }); if (s.d > 1.5) zapfen(m, s); },
    fels(m, s) { BLOCK.alm.schnee(m, s); },
  },
};
BLOCK.garten.fels.gras = BLOCK.pirat.fels.gras = true; // obenauf wächst echtes Gras
export const blockStil = (thema, stil) => (BLOCK[thema] && BLOCK[thema][stil]) || null;
