// Bauten im Sonnenblumenfeld (Welt 1), auch anderswo zu gebrauchen: Frostturm, Vogelscheuche, Aquädukt.
import * as THREE from 'three';
import { ton } from '../maler.js';
import { HOLZ, HOLZ_HELL, HOLZ_DUNKEL, STEIN } from '../stile.js';

const PI = Math.PI;
export const FELD = {
  // Frostturm: Rotpelz' Turm aus Blech und Eis. Tür vorn (das Portal dazu ist ein Ding). Steht in jeder Welt.
  frostturm(m, d, k) {
    const h = d.h || 9, f = d.farbe || '#8a96b8', e = '#bfeafc';
    m.rund(2.5, 3.0, 0.7, ton(f, 0.8), [0, 0.2, 0], undefined, 0.8); m.rund(1.55, 2.25, h, f, [0, h / 2, 0], undefined, 0.68); k.saeule(0, 0, 2.2, h, -1, { glatt: true }); k.saeule(0, 0, 2.9, 0.55, -1);
    for (let i = 0; i < 4; i++) { const y = 1.8 + i * (h - 2.4) / 3.2, r = 2.2 - i * 0.16; m.ring(r, 0.12, '#e8b84a', [0, y, 0], [PI / 2, 0, 0]); for (let j = 0; j < 12; j++) { const w = j / 12 * PI * 2; m.kugel(0.08, '#dfe5f2', [Math.sin(w) * r * 1.02, y + 0.3, Math.cos(w) * r * 1.02]); } }
    // Kopf: Fuchsohren und Eiskristall
    m.rund(2.2, 1.6, 0.9, '#e07b3a', [0, h + 0.3, 0], undefined, 0.8); m.ring(2.15, 0.14, '#fff1dc', [0, h + 0.75, 0], [PI / 2, 0, 0]);
    for (const s of [-1, 1]) { m.teil(new THREE.ConeGeometry(0.62, 1.5, 4), '#e07b3a', { pos: [s * 1.35, h + 1.4, 0], rot: [0, PI / 4, -s * 0.2], flach: true }); m.teil(new THREE.ConeGeometry(0.34, 0.9, 4), '#fff1dc', { pos: [s * 1.33, h + 1.35, 0.22], rot: [0, PI / 4, -s * 0.2], flach: true }); }
    for (let i = 0; i < 7; i++) { const w = i * 0.9, l = i ? 1.4 + (i % 3) * 0.5 : 3.2; m.teil(new THREE.ConeGeometry(i ? 0.3 : 0.6, l, 6), i % 2 ? e : '#e4f8ff', { pos: [Math.sin(w) * (i ? 0.6 : 0), h + 0.7 + l / 2, Math.cos(w) * (i ? 0.6 : 0)], rot: [Math.cos(w) * (i ? 0.4 : 0), 0, -Math.sin(w) * (i ? 0.4 : 0)], flach: true }); }
    // Eis am Fuß
    for (let i = 0; i < 16; i++) { const w = i / 16 * PI * 2 + k.zuf() * 0.2; if (Math.abs(Math.sin(w)) < 0.45 && Math.cos(w) > 0) continue; const l = 0.8 + k.zuf() * 1.5; m.teil(new THREE.ConeGeometry(0.32, l, 5), i % 2 ? e : '#dff6ff', { pos: [Math.sin(w) * 2.6, 0.3 + l / 2, Math.cos(w) * 2.6], rot: [Math.cos(w) * 0.25, 0, -Math.sin(w) * 0.25], flach: true }); }
    // Türrahmen
    m.rundkasten(2.3, 2.9, 0.5, 0.1, ton(f, 0.7), [0, 1.6, 2.15]); m.rundkasten(1.7, 2.4, 0.56, 0.06, '#252b45', [0, 1.45, 2.17]);
    for (const s of [-1, 1]) m.rund(0.13, 0.13, 2.6, '#8fe0ff', [s * 1.02, 1.5, 2.45]); m.kasten(2.2, 0.16, 0.16, '#8fe0ff', [0, 2.85, 2.45]);
    k.box(0, 2.1, 2.3, 0.6, 3.05, -0.5, { glatt: true });
  },
  vogelscheuche(m, d, k) {
    m.rund(0.09, 0.12, 2.6, HOLZ, [0, 1.3, 0]); m.rund(0.07, 0.07, 2.4, HOLZ, [0, 1.75, 0], [0, 0, PI / 2]); k.saeule(0, 0, 0.35, 2.6, -0.3, { luftig: true, glatt: true });
    m.teil(new THREE.CylinderGeometry(0.34, 0.5, 1.0, 10), '#5b7fb0', { pos: [0, 1.4, 0], unten: 0.8 }); for (const s of [-1, 1]) { m.rund(0.17, 0.2, 0.9, '#c8564a', [s * 0.7, 1.75, 0], [0, 0, PI / 2]); for (let i = 0; i < 4; i++) m.kasten(0.03, 0.3, 0.03, '#e8c65f', [s * (1.2 + i * 0.03), 1.7, (i - 1.5) * 0.06], [0, 0, s * 0.8]); }
    m.kugel(0.34, '#e9cf9a', [0, 2.35, 0]); m.rund(0.3, 0.36, 0.36, HOLZ_DUNKEL, [0, 2.72, 0]); m.rund(0.62, 0.62, 0.06, HOLZ_DUNKEL, [0, 2.56, 0]); for (const s of [-1, 1]) m.kugel(0.05, '#2e2320', [s * 0.12, 2.4, 0.3]); m.kegel(0.06, 0.2, '#f08a34', [0, 2.3, 0.38], [PI / 2, 0, 0]);
  },
  // Wasserrinne auf Bögen: l lang (entlang x), oben in Höhe h begehbar
  aquaedukt(m, d, k) {
    const l = d.l || 16, h = d.h || 5, n = Math.max(1, Math.round(l / 4));
    for (let i = 0; i <= n; i++) { const x = -l / 2 + i * l / n; m.rundkasten(0.888, h, 1.3, 0.08, STEIN, [x, h / 2 - 0.4, 0], undefined, 0.7); k.box(x, 0, 0.9, 1.3, h, -1); if (i < n) for (let j = 1; j < 6; j++) { const w = j / 6 * PI, r = l / n / 2 - 0.3; m.rundkasten(0.6, 0.6, 1.212, 0.06, ton(STEIN, 0.86 + k.zuf() * 0.2), [x + l / n / 2 - Math.cos(w) * r, h - 1.5 + Math.sin(w) * 0.9, 0], [0, 0, PI / 2 - w]); } }
    m.kasten(l + 0.9, 0.5, 2.0, ton(STEIN, 1.05), [0, h - 0.25, 0], undefined, 0.85); k.box(0, 0, l + 0.9, 2.0, h, h - 0.6); for (const s of [-1, 1]) { m.kasten(l + 0.91, 0.34, 0.3, ton(STEIN, 1.1), [0, h + 0.15, s * 0.885]); k.box(0, s * 0.88, l + 0.9, 0.3, h + 0.3, h); }
    m.kasten(l + 0.8, 0.06, 1.4, '#8fe0ea', [0, h + 0.06, 0]);
  },
  // Gitterdach b x t in Höhe h (über dem Fuß): Man sieht hindurch, kommt aber nicht hinein. glas: Scheiben wie beim Frühbeet
  gitterdach(m, d, k) {
    const { b, t, h } = d, f = d.glas ? '#f4f7f0' : HOLZ, nx = Math.round(b / 1.1), nz = Math.round(t / 1.1); for (let i = 0; i <= nx; i++) m.kasten(0.12, 0.14, t, f, [-b / 2 + i * b / nx, h - 0.07, 0]); for (let i = 0; i <= nz; i++) m.kasten(b, 0.1, 0.15, ton(f, 0.92), [0, h - 0.056, -t / 2 + i * t / nz]); k.box(0, 0, b, t, h, h - 0.2, { luftig: true });
    if (d.glas) { const g = new THREE.Mesh(new THREE.PlaneGeometry(b, t).rotateX(-PI / 2), new THREE.MeshBasicMaterial({ color: '#dff6ff', transparent: true, opacity: 0.18, depthWrite: false })); g.position.set(k.x, k.y + h - 0.04, k.z); g.name = 'glas'; k.scene.add(g); }
    else for (let i = 0; i < 9; i++) { const x = (k.zuf() - 0.5) * b, z = (k.zuf() - 0.5) * t; for (let j = 0; j < 3; j++) m.teil(new THREE.SphereGeometry(0.26, 7, 4), j % 2 ? '#7dbb5b' : '#5fa348', { pos: [x + j * 0.2, h + 0.03, z + (j % 2) * 0.22], rot: [0, j * 2, 0.2], scale: [1, 0.3, 0.7] }); }
  },
  // Holzgerüst: Turm aus Balken, oben Plattform in h
  geruest(m, d, k) {
    const b = d.b || 3, h = d.h || 4;
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.balken([x * b / 2, -0.5, z * b / 2], [x * b * 0.42, h, z * b * 0.42], 0.22, HOLZ_DUNKEL);
    for (let y = 0; y < h - 1; y += 2) for (const s of [-1, 1]) { m.balken([-b / 2, y, s * b * 0.47], [b / 2, y + 1.9, s * b * 0.45], 0.12, HOLZ); m.balken([s * b * 0.47, y + 1.9, -b / 2], [s * b * 0.45, y, b / 2], 0.12, HOLZ); }
    for (let i = 0; i < Math.round(b / 0.45); i++) m.kasten(b + 0.2, 0.14, 0.4, ton(HOLZ_HELL, i % 2 ? 1 : 0.9), [0, h - 0.07, -b / 2 + 0.22 + i * 0.45]); k.box(0, 0, b + 0.2, b + 0.1, h, h - 0.3);
  },
};
