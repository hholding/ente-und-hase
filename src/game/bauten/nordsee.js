// Bauten am Strand von Nordlicht: Buhnen, Felsen, Schafe auf dem Deich, freistehender Bilderrahmen. Strandkorb, Kate und
// alles Bewegte steht in ../dinge_nordsee.js.
import * as THREE from 'three';
import { ton } from '../maler.js';
import { HOLZ_DUNKEL } from '../stile.js';
import { kunst } from '../bau.js';
import { INNEN } from './innen.js';

const PI = Math.PI;
export const NORDSEE = {
  // Zwei Reihen alter Pfähle ins Meer hinaus (l lang, nach -z), am Fuß dunkel und grün vom Wasser
  buhne(m, d, k) {
    const l = d.l || 14; for (let i = 0; i < l / 0.95; i++) for (const s of [-1, 1]) { const x = s * 0.24 + (k.zuf() - 0.5) * 0.1, z = -i * 0.95 - (s > 0 ? 0.4 : 0), [wx, wz] = k.ort(x, z), g = k.hoehe(wx, wz) - k.y, h = 0.75 + k.zuf() * 0.35 - i * 0.02; const tief = kunst && k.y + h + Math.max(g, -0.9) < 0.14 ? 0.6 : 0; /* am Laptop ragen nur Pfähle heraus, die man als Pfahl erkennt */ m.rund(0.13, 0.16, h + 1.2, kunst ? (i % 3 ? '#8f7a64' : '#a08a72') : i % 3 ? '#6d5c4c' : '#7b6856', [x, h / 2 - 0.6 + Math.max(g, -0.9) - tief, z], [(k.zuf() - 0.5) * 0.08, 0, (k.zuf() - 0.5) * 0.08], kunst ? '#5c6a4e' : '#3f4a3a'); if (s < 0) Object.assign(k.saeule(0, z, 0.42, h + Math.max(g, -0.9), -3), { luftig: true, glatt: true }); }
  },
  // Felsgruppe am Kap: große, nasse Brocken
  kapfelsen(m, d, k) {
    const f = ['#6c757b', '#7d868b', '#5c656b']; for (const [x, y, z, r, i] of [[0, 0.6, 0, 1.9, 0], [2.2, 0.2, -1.2, 1.5, 1], [-1.9, 0.1, -1.4, 1.3, 2], [0.4, 0, -3, 1.4, 1], [3.6, -0.2, 0.9, 1.2, 2], [-0.8, 1.9, 0.2, 0.9, 1], [-3.3, -0.3, 0.6, 0.9, 0], [1.9, -0.4, -4.6, 0.9, 2]]) { m.brocken(r, f[i], [x, y, z], [1.15, 0.85, 1], [r, x, z]); k.saeule(x, z, r * 0.92, y + r * 0.68, -3, { luftig: true, glatt: true }); }
    for (let i = 0; i < 9; i++) m.kugel(0.16, '#4f5f45', [Math.sin(i * 2.4) * 2.4, -0.1, Math.cos(i * 2.4) * 2.4 - 1], [2, 0.6, 1.6]);
  },
  // Schaf auf dem Deich, kaut und guckt
  schaf(m, d, k) {
    const w = '#eeeae0', s = '#4a4346'; m.kugel(0.52, w, [0, 0.72, 0], [0.86, 0.8, 1.2], 0.86); for (let i = 0; i < 9; i++) m.kugel(0.24, i % 2 ? w : '#e2ddd1', [Math.sin(i * 2.4) * 0.3, 0.86 + (i % 3) * 0.1, (i / 8 - 0.5) * 1.05]);
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.rund(0.07, 0.06, 0.42, s, [x * 0.22, 0.2, z * 0.34]); const hy = d.frisst ? 0.42 : 0.98, hz = d.frisst ? 0.78 : 0.7;
    m.kugel(0.21, s, [0, hy, hz], [0.8, 0.85, 1.2]); m.kugel(0.2, w, [0, hy + 0.17, hz - 0.1], [0.95, 0.6, 0.8]); for (const x of [-1, 1]) { m.kugel(0.1, s, [x * 0.22, hy + 0.05, hz - 0.08], [1.5, 0.5, 0.7]); m.kugel(0.03, '#17120f', [x * 0.12, hy + 0.05, hz + 0.18]); m.kugel(0.011, '#ffffff', [x * 0.12 + 0.01, hy + 0.065, hz + 0.205]); }
    Object.assign(k.saeule(0, 0, 0.55, 1.2, -1), { luftig: true });
  },
  // Goldener Rahmen, der einfach im Sand steht. Von hinten schaut man hindurch
  bilderrahmen(m, d, k) {
    const b = d.b || 2.3, h = d.h || 2.9; INNEN.gemaelde(m, { ...d, b, h, hoch: 0.4, motiv: d.motiv || 'stube' }); for (const s of [-1, 1]) { m.balken([s * (b / 2 + 0.1), 0.1, -0.2], [s * (b / 2 - 0.1), 2.4, -0.06], 0.14, HOLZ_DUNKEL); m.balken([s * (b / 2 - 0.1), 2.1, -0.1], [s * (b / 2), -0.1, -1.1], 0.12, HOLZ_DUNKEL); m.kugel(0.5, '#cfc19c', [s * (b / 2 + 0.1), -0.06, 0.05], [1.5, 0.4, 1.1]); }
    Object.assign(k.box(0, -0.35, b + 0.9, 0.5, h + 0.8, -1), { luftig: true, glatt: true });
  },
  // Treibholz und ein Netz mit Bojen
  strandgut(m, d, k) {
    m.balken([-1.3, 0.12, 0.2], [1.2, 0.2, -0.3], 0.26, '#a39582', 0.26, true); m.balken([0.2, 0.18, -0.1], [0.7, 0.62, 0.5], 0.13, '#b0a28e', 0.13, true); m.balken([-0.6, 0.1, 0.5], [0.9, 0.08, 0.7], 0.17, '#96897a', 0.17, true);
    for (const [x, z, f] of [[-0.9, 0.7, '#d9563f'], [-0.55, 0.86, '#e8e2d2'], [1.3, 0.2, '#e0a23a']]) { m.kugel(0.19, f, [x, 0.16, z]); m.ring(0.19, 0.03, ton(f, 0.75), [x, 0.16, z], [PI / 2, 0, 0]); } void k; m.teil(new THREE.TorusGeometry(0.42, 0.05, 6, 18), '#7f8a7a', { pos: [-0.8, 0.06, 0.8], rot: [PI / 2, 0, 0] });
  },
};
