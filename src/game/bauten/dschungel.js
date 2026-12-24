// Bauten im Mango-Dschungel (Welt 4): Stufentempel, Torbogen, Riesen-Mangobaum, Lianenast, Steinkopf, Sommerfest-Plakat.
import * as THREE from 'three';
import { ton, misch } from '../maler.js';
import { HOLZ, HOLZ_HELL, HOLZ_DUNKEL } from '../stile.js';

const PI = Math.PI, STEIN = '#d6c79d', MOOS = '#8cc850', MOOS2 = '#6cab44', LIANE = '#5a8a3c', RINDE = '#8a6242', BLATT = '#5cb04c';

// Eckige Spirale im Stein, wie auf den Tempeln: s groß, zeigt nach +z (vor dem Drehen um w)
function relief(m, x, y, z, w, s, f = ton(STEIN, 0.72)) {
  const c = Math.cos(w), q = Math.sin(w), t = s * 0.13, b = (dx, dy, l, h) => m.kasten(l, h, 0.14, f, [x + dx * s * c, y + dy * s, z - dx * s * q], [0, w, 0]);
  b(0, 0.5, s, t); b(0.5, 0, t, s); b(0, -0.5, s, t); b(-0.5, -0.12, t, s * 0.76); b(-0.12, 0.24, s * 0.66, t); b(0.22, -0.02, t, s * 0.5); b(0.02, -0.24, s * 0.42, t); b(-0.18, -0.12, t, s * 0.3);
}
function mango(m, x, y, z, r) {
  m.teil(new THREE.SphereGeometry(r, 14, 10), '#ffb52e', { pos: [x, y, z], scale: [0.86, 1.15, 0.82], unten: '#e8452c' }); m.kugel(r * 0.2, '#fff0c0', [x + r * 0.36, y + r * 0.42, z + r * 0.62], [1, 1.5, 0.5]); m.rund(r * 0.06, r * 0.08, r * 0.5, LIANE, [x, y + r * 1.3, z]);
}
function blatt(m, x, y, z, w, l, f = BLATT, neig = 0.35) { m.teil(new THREE.SphereGeometry(1, 9, 5), f, { pos: [x + Math.sin(w) * l * 0.5, y - Math.sin(neig) * l * 0.4, z + Math.cos(w) * l * 0.5], rot: [neig, w, 0, 'YXZ'], scale: [l * 0.2, 0.05, l * 0.56], unten: 0.8 }); }
function ranken(m, z, x, y, zz, w, l) { // hängende Ranke an einer Kante
  let px = x, pz = zz, py = y; const n = Math.max(1, Math.round(l / 0.7)); for (let i = 0; i < n; i++) { const nx = x + (z() - 0.5) * 0.25, nz = zz + (z() - 0.5) * 0.1, ny = py - l / n; m.balken([px, py, pz], [nx, ny, nz], 0.09, LIANE, 0.09); m.teil(new THREE.SphereGeometry(0.2, 6, 4), i % 2 ? MOOS : MOOS2, { pos: [nx + Math.sin(w) * 0.08, ny, nz + Math.cos(w) * 0.08], rot: [0.5, w, z() * 3], scale: [1.1, 0.3, 0.8] }); px = nx; py = ny; pz = nz; }
}
// Eine Tempelstufe b x t mit Oberkante y1 und Fuß y0: Sims, Reliefs, Moos und Ranken
function stufe(m, k, b, t, y0, y1, { cx = 0, cz = 0, vorn = 0, gross = 1.1 } = {}) {
  const h = y1 - y0, z = k.zuf; m.kasten(b, h, t, STEIN, [cx, (y0 + y1) / 2, cz], undefined, 0.7); m.rundkasten(b + 0.5, 0.42, t + 0.5, 0.1, ton(STEIN, 1.12), [cx, y1 - 0.2285, cz]); m.rundkasten(b + 0.4, 0.5, t + 0.4, 0.1, ton(STEIN, 0.82), [cx, y0 + 0.2, cz]);
  m.rundkasten(b + 0.1, 0.1, t + 0.1, 0.04, MOOS, [cx, y1 - 0.03, cz]);
  for (const [w, l, q] of [[0, b, t], [PI, b, t], [PI / 2, t, b], [-PI / 2, t, b]]) {
    const s = Math.sin(w), c = Math.cos(w), n = Math.floor(l / 2.6), an = (u, y, aus) => [cx + s * (q / 2 + aus) + c * u, y, cz + c * (q / 2 + aus) - s * u];
    for (let i = 0; i < n; i++) { const u = -l / 2 + (i + 0.5) * l / n; if (w === 0 && Math.abs(u) < vorn) continue; const [x, y, zz] = an(u, (y0 + y1) / 2 + 0.05, 0.03); if (h > 1.6) relief(m, x, y, zz, w, Math.min(gross, h * 0.42)); }
    for (let i = 0; i < l / 1.1; i++) { const u = (z() - 0.5) * (l - 0.4), g = 0.4 + z() * 0.8; if (w === 0 && Math.abs(u) < vorn) continue; const [x, y, zz] = an(u, y1 - g * 0.32, 0.2), H0 = 0.25 + z() * g * 0.7, hell = z() < 0.5, dick = hell ? 0.24 : 0.265, H = 2 * (Math.round((H0 / 2 - g * 0.32) / 0.06) * 0.06 + (hell ? 0.013 : 0.032) + g * 0.32); /* Oberkante im Raster, je Farbe ein eigenes, nie auf Höhe des Simses: sonst flackert es */ m.rundkasten(s ? dick : g, H, s ? g : dick, 0.07, hell ? MOOS : MOOS2, [x, y, zz]); }
    for (let i = 0; i < l / 3; i++) { const u = (z() - 0.5) * (l - 0.8); if (w === 0 && Math.abs(u) < vorn) continue; const [x, y, zz] = an(u, y1 - 0.1, 0.32); ranken(m, z, x, y, zz, w, 0.8 + z() * h * 0.7); }
  }
}

export const DSCHUNGEL = {
  // Stufentempel. stufen [[Breite, Tiefe, Höhe der Oberkante], ...], obendrauf das Haus haus [b, t, h]. treppe: Breite vorn (nur Bild freihalten)
  stufentempel(m, d, k) {
    const S = d.stufen, frei = (d.treppe || 4) / 2 + 0.6; let y = -1.5;
    S.forEach(([b, t, h], i) => { stufe(m, k, b, t, y, h, { vorn: frei, gross: 1.3 }); k.box(0, 0, b + 0.3, t + 0.3, h, y - 0.2); if (i) for (const s of [-1, 1]) for (const q of [-1, 1]) { const x = s * (b / 2 + 0.9), z = q * (t / 2 + 0.7); for (let j = 0; j < 6; j++) blatt(m, x, y + 0.5, z, j * 1.05 + i, 1.1 + k.zuf() * 0.5, j % 2 ? BLATT : MOOS, 0.1); } y = h; });
    const [b, t, h] = d.haus || [7, 5, 3.6], z0 = d.hausZ || 0; for (const s of [-1, 1]) { m.kasten(b * 0.34, h, t, STEIN, [s * b * 0.33, y + h / 2, z0], undefined, 0.75); k.box(s * b * 0.33, z0, b * 0.34, t, y + h, y - 0.1, { glatt: true }); relief(m, s * b * 0.33, y + h * 0.5, z0 + t / 2 + 0.04, 0, 1.1); }
    m.kasten(b * 0.4 - 0.02, h, t * 0.5, ton(STEIN, 0.4), [0, y + h / 2 - 0.01, z0 - t * 0.2 + 0.01]); k.box(0, z0 - t * 0.2, b * 0.4, t * 0.5, y + h, y - 0.1, { glatt: true }); m.kasten(b * 0.4, h * 0.26, t - 0.02, STEIN, [0, y + h * 0.87, z0]); k.box(0, z0, b, t, y + h, y + h * 0.74, { glatt: true });
    m.rundkasten(b + 0.7, 0.44, t + 0.7, 0.1, ton(STEIN, 1.12), [0, y + h - 0.2, z0]); m.rundkasten(b + 0.4, 0.1, t + 0.4, 0.04, MOOS, [0, y + h - 0.02, z0]); for (let i = 0; i < 9; i++) ranken(m, k.zuf, -b / 2 + i * b / 8, y + h - 0.2, z0 + t / 2 + 0.36, 0, 0.5 + k.zuf() * 1.4);
    // Dachkamm hinten mit Zinnen
    m.kasten(b * 0.7, 1.7, 0.7, STEIN, [0, y + h + 0.8, z0 - t / 2 + 0.5], undefined, 0.8); for (let i = -1; i <= 1; i++) m.rundkasten(b * 0.17, 0.7, 0.8, 0.08, ton(STEIN, 1.1), [i * b * 0.24, y + h + 1.95, z0 - t / 2 + 0.5]); relief(m, 0, y + h + 0.85, z0 - t / 2 + 0.88, 0, 1.0); k.box(0, z0 - t / 2 + 0.5, b * 0.7, 0.7, y + h + 1.7, y + h, { glatt: true });
  },
  // Torbogen: b lichte Weite, h Höhe bis zum Sturz. Vorn ein Affengesicht
  tempelbogen(m, d, k) {
    const b = d.b || 5, h = d.h || 5; for (const s of [-1, 1]) { stufe(m, k, 1.9, 1.9, -0.6, h, { cx: s * (b / 2 + 0.95), gross: 0.9 }); k.box(s * (b / 2 + 0.95), 0, 1.9, 1.9, h, -1, { luftig: true, glatt: true }); relief(m, s * (b / 2 + 0.95), h * 0.3, 0.98, 0, 1.0); }
    stufe(m, k, b + 4.8, 2.1, h, h + 1.3, {}); k.box(0, 0, b + 4.8, 2.1, h + 1.3, h, { luftig: true });
    const y = h + 0.9, z = 1.15, F = ton(STEIN, 1.06); m.kugel(1.05, F, [0, y, z - 0.35], [1.15, 1, 0.6], 0.75); for (const s of [-1, 1]) { m.kugel(0.42, F, [s * 1.25, y + 0.1, z - 0.4], [0.7, 1, 0.5]); m.kugel(0.15, '#3a3226', [s * 0.36, y + 0.24, z + 0.2], [1, 1.2, 0.6]); m.kugel(0.05, '#e9e2cc', [s * 0.4, y + 0.32, z + 0.28]); } m.kugel(0.62, ton(STEIN, 1.2), [0, y - 0.32, z + 0.02], [1.15, 0.7, 0.6]); for (const s of [-1, 1]) m.kugel(0.05, '#3a3226', [s * 0.13, y - 0.18, z + 0.36]); m.kasten(0.56, 0.05, 0.06, '#5d5340', [0, y - 0.46, z + 0.34]); m.rundkasten(1.6, 0.25, 0.5, 0.1, MOOS, [0, y + 0.95, z - 0.35]);
  },
  steinkopf(m, d, k) { // moosiger Steinkopf, halb im Boden
    const F = STEIN; m.rundkasten(3.2, 3.6, 2.8, 0.5, F, [0, 1.4, 0], undefined, 0.68); m.rundkasten(3.5, 0.6, 3.1, 0.2, ton(F, 1.1), [0, 3.1, 0]); m.rundkasten(2.7, 0.7, 2.4, 0.2, ton(F, 0.95), [0, 3.7, 0]); m.rundkasten(2.6, 0.12, 2.3, 0.05, MOOS, [0, 4.04, 0]);
    m.rundkasten(2.5, 0.34, 0.4, 0.12, ton(F, 1.12), [0, 2.35, 1.42]); for (const s of [-1, 1]) { m.kugel(0.34, '#4a4232', [s * 0.72, 1.85, 1.36], [1.1, 0.8, 0.4]); m.kugel(0.1, '#e9e2cc', [s * 0.8, 1.95, 1.48], [1, 1, 0.5]); m.rundkasten(0.5, 1.6, 1.0, 0.16, ton(F, 0.9), [s * 1.72, 1.6, 0.1]); } m.rundkasten(0.6, 1.0, 0.6, 0.2, ton(F, 1.06), [0, 1.45, 1.5]); m.rundkasten(1.5, 0.2, 0.3, 0.08, ton(F, 0.66), [0, 0.62, 1.42]);
    for (let i = 0; i < 9; i++) m.rundkasten(0.4 + k.zuf() * 0.6, 0.3 + k.zuf() * 0.6, 0.3, 0.08, i % 2 ? MOOS : MOOS2, [(k.zuf() - 0.5) * 3, 2.9 - k.zuf() * 0.4, 1.5 + i * 0.004]); for (let i = 0; i < 5; i++) ranken(m, k.zuf, -1.4 + i * 0.7, 3.2, 1.62, 0, 0.5 + k.zuf() * 1.5); k.box(0, 0, 3.4, 3, 4.05, -1, {});
  },
  // Riesen-Mangobaum: r Stamm, h Höhe bis zur Krone. blaetter [[Höhe, Winkel, Abstand, Radius], ...] sind begehbar
  riesenmango(m, d, k) {
    const h = d.h || 16, r = d.r || 1.7, z = k.zuf; m.rund(r * 0.72, r * 1.05, h, RINDE, [0, h / 2 - 0.4, 0], undefined, 0.66); k.saeule(0, 0, r, h, -1, { glatt: true });
    for (let i = 0; i < 7; i++) { const w = i * 0.9 + 0.2, q = r * (1.9 + z() * 0.5); m.balken([Math.sin(w) * r * 0.6, 1.7, Math.cos(w) * r * 0.6], [Math.sin(w) * q, -0.4, Math.cos(w) * q], 0.75, ton(RINDE, 0.9), 0.75, true); }
    for (let i = 0; i < 5; i++) { let w = i * 1.3, y = 0.4; for (let j = 0; j < h / 1.0; j++) { const nw = w + 0.26, ny = y + 1.0, q = r * 1.03 * (1 - y / h * 0.28); m.balken([Math.sin(w) * q, y, Math.cos(w) * q], [Math.sin(nw) * q * 0.99, ny, Math.cos(nw) * q * 0.99], 0.16, LIANE, 0.16); if ((i + j) % 3 === 0) blatt(m, Math.sin(w) * q, y, Math.cos(w) * q, w, 0.7, MOOS, -0.2); w = nw; y = ny; } }
    for (const [y, grad, ab, rr] of d.blaetter || []) {
      const w = grad * PI / 180, x = Math.sin(w) * ab, zz = Math.cos(w) * ab; m.balken([Math.sin(w) * r * 0.6, y - 1.6, Math.cos(w) * r * 0.6], [x, y - 0.3, zz], 0.42, RINDE, 0.42, true);
      m.rund(rr, rr * 0.9, 0.22, '#69b84c', [x, y - 0.11, zz], undefined, 0.8); m.ring(rr * 0.97, 0.1, '#8ad05f', [x, y - 0.03, zz], [PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const a = i * 0.7; m.balken([x, y + 0.012, zz], [x + Math.sin(a) * rr * 0.88, y + 0.012, zz + Math.cos(a) * rr * 0.88], 0.03, '#8ad05f', 0.09); } for (let i = 0; i < 8; i++) blatt(m, x + Math.sin(i * 0.8) * rr * 0.7, y - 0.24, zz + Math.cos(i * 0.8) * rr * 0.7, i * 0.8, rr * 0.75, i % 2 ? BLATT : '#6cbf54', 0.3);
      for (const a of [1, 3.4]) mango(m, x + Math.sin(w + a) * rr * 0.6, y - 1.5, zz + Math.cos(w + a) * rr * 0.6, 0.45); k.saeule(x, zz, rr, y, y - 0.4, { luftig: true, einweg: true });
    }
    for (let i = 0; i < 6; i++) { const w = i * 1.05 + 0.4, q = 3.6 + z() * 1.2; m.balken([0, h - 2.5, 0], [Math.sin(w) * q, h + 1.2, Math.cos(w) * q], 0.6, RINDE, 0.6, true); }
    const K = ['#4c9f46', '#5cb04c', '#6cbf54', '#80cc5c']; for (let i = 0; i < 13; i++) { const w = i * 2.4, q = Math.sqrt(i / 13) * 6.2, y = h + 2.6 + (i % 3) * 1.1 - q * 0.12, g = 2.7 - q * 0.12; m.teil(new THREE.SphereGeometry(g, 14, 9), K[i % 4], { pos: [Math.sin(w) * q, y, Math.cos(w) * q], scale: [1.15, 0.72, 1.15], unten: 0.62 }); for (let j = 0; j < 7; j++) blatt(m, Math.sin(w) * q + Math.sin(j * 0.9) * g * 0.8, y - g * 0.3, Math.cos(w) * q + Math.cos(j * 0.9) * g * 0.8, j * 0.9, 1.7, K[(i + j) % 4], 0.6); }
    for (let i = 0; i < 16; i++) { const w = i * 2.4 + 0.5, q = 2.4 + (i % 5) * 1.05; mango(m, Math.sin(w) * q, h + 0.2 - (i % 3) * 0.5, Math.cos(w) * q, 0.62 + z() * 0.2); }
  },
  // Schräger Baum, an dessen Ast eine Liane hängt: bis [x, Höhe, z] in Weltmaßen ist der Aufhängepunkt
  lianenast(m, d, k) {
    const [bx, by, bz] = d.bis, x = bx - k.x, y = by - k.y, z = bz - k.z, c = new THREE.QuadraticBezierCurve3(new THREE.Vector3(0, -0.6, 0), new THREE.Vector3(x * 0.1, y * 1.05, z * 0.1), new THREE.Vector3(x * 1.12, y + 0.35, z * 1.12)), P = c.getPoints(9);
    for (let i = 0; i < 9; i++) m.balken([P[i].x, P[i].y, P[i].z], [P[i + 1].x, P[i + 1].y, P[i + 1].z], 0.95 - i * 0.075, ton(RINDE, i % 2 ? 1 : 0.94), 0.95 - i * 0.075, true); k.saeule(0, 0, 0.55, y * 0.6, -1, { luftig: true, glatt: true }); m.ring(0.26, 0.09, LIANE, [x, y + 0.02, z], [0, Math.atan2(x, z), 0]);
    for (let i = 0; i < 5; i++) { const w = i * 1.26; m.balken([Math.sin(w) * 0.3, 0.9, Math.cos(w) * 0.3], [Math.sin(w) * 1.3, -0.3, Math.cos(w) * 1.3], 0.4, ton(RINDE, 0.86), 0.4, true); }
    for (const t of [0.45, 0.72, 1]) { const p = c.getPoint(t); for (let i = 0; i < 9; i++) blatt(m, p.x, p.y + 0.4, p.z, i * 0.7 + t, 1.7 + k.zuf() * 0.8, ['#4c9f46', '#5cb04c', '#80cc5c'][i % 3], 0.05 + k.zuf() * 0.5); m.kugel(0.9, '#5cb04c', [p.x, p.y + 0.8, p.z], [1.2, 0.6, 1.2], 0.7); for (const s of [0, 2.2]) mango(m, p.x + Math.sin(s + t * 5) * 0.9, p.y - 0.35, p.z + Math.cos(s + t * 5) * 0.9, 0.3); }
  },
  // Altes Plakat vom Sommerfest: Wimpel, vier Tiere, und ganz am Rand ein junger, zerrupfter Fuchs
  plakat(m, d) {
    const y = d.hoch || 2; m.rundkasten(3.3, 2.3, 0.1, 0.04, HOLZ_DUNKEL, [0, y, 0]); m.kasten(3.0, 2.0, 0.06, '#f0deb0', [0, y, 0.05]); m.kasten(2.98, 0.61, 0.02, '#a9cf8a', [0, y - 0.69, 0.085]); m.kasten(0.5, 0.34, 0.03, '#dcc48e', [1.3, y - 0.86, 0.094], [0, 0, 0.5]);
    for (let i = 0; i < 9; i++) m.teil(new THREE.CircleGeometry(0.15, 3), ['#e2574a', '#ffcf3a', '#4f9be0'][i % 3], { pos: [-1.3 + i * 0.325, y + 0.72 - Math.sin(i / 8 * PI) * 0.12, 0.1], rot: [0, 0, -PI / 2] }); m.teil(new THREE.CircleGeometry(0.26, 18), '#ffd24a', { pos: [0, y + 0.36, 0.09] });
    const kopf = (x, r, f, ohr) => { m.teil(new THREE.CircleGeometry(r * 1.05, 16), f, { pos: [x, y - 0.62, 0.1] }); m.teil(new THREE.CircleGeometry(r, 18), f, { pos: [x, y - 0.24, 0.105] }); for (const s of [-1, 1]) { if (ohr === 'lang') m.rundkasten(r * 0.4, r * 1.3, 0.02, 0.01, f, [x + s * r * 0.45, y - 0.24 + r * 1.35, 0.1]); else m.teil(new THREE.CircleGeometry(r * 0.5, ohr === 'rund' ? 12 : 3), f, { pos: [x + s * r * 0.7, y - 0.24 + r * 0.8, 0.1], rot: [0, 0, PI / 2] }); m.teil(new THREE.CircleGeometry(r * 0.13, 10), '#2b211a', { pos: [x + s * r * 0.36, y - 0.2, 0.115] }); } m.teil(new THREE.CircleGeometry(r * 0.16, 10), '#5a3a2a', { pos: [x, y - 0.32, 0.115] }); };
    kopf(-1.05, 0.27, '#b5733f', 'rund'); kopf(-0.45, 0.25, '#f3ead8', 'lang'); kopf(0.15, 0.24, '#8d9b5a', 'rund'); kopf(0.6, 0.19, '#9aa5b1', 'spitz');
    const X = 1.24; kopf(X, 0.17, '#e07b3a', 'spitz'); for (const [a, b] of [[-0.12, 0.22], [0.02, 0.27], [0.14, 0.2]]) m.teil(new THREE.CircleGeometry(0.07, 3), '#e07b3a', { pos: [X + a, y - 0.24 + b * 0.8, 0.11], rot: [0, 0, 1.2 + a * 4] }); m.kasten(0.1, 0.02, 0.01, '#8a4a22', [X, y - 0.41, 0.12], [0, 0, 0.2]);
    for (const s of [-1, 1]) m.kugel(0.05, '#c9a040', [s * 1.4, y + 0.9, 0.12]);
  },
};
void misch; void HOLZ; void HOLZ_HELL;
