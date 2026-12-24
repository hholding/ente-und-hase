// Innenräume (Haus im Mühlenhof): Zimmer, Gemälde, Kamin, Kronleuchter, Fernseher, Schneekugel, Möbel.
// Wände und Decke zeigen nur nach innen: Von außen schaut die Kamera hindurch.
import * as THREE from 'three';
import { ton } from '../maler.js';
import { kunst } from '../bau.js';
import { HOLZ, HOLZ_HELL, HOLZ_DUNKEL, STEIN } from '../stile.js';

const PI = Math.PI, GOLD = '#e8b84a';
const flaeche = (m, b, h, farbe, pos, rot, unten) => m.teil(new THREE.PlaneGeometry(b, h), farbe, { pos, rot, unten });
const dreieck = (m, r, farbe, pos, scale, dreh = 0) => m.teil(new THREE.CircleGeometry(r, 3), farbe, { pos, scale, rot: [0, 0, PI / 2 + dreh] });
const scheibe = (m, r, farbe, pos, scale) => m.teil(new THREE.CircleGeometry(r, 18), farbe, { pos, scale });
// Hügel, der unten am Bildrand beginnt
const huegel = (m, rx, ry, farbe, x, y, z) => m.teil(new THREE.CircleGeometry(1, 20, 0, PI), farbe, { pos: [x, y, z], scale: [rx, ry, 1] });

// Was auf den Bildern zu sehen ist: flache Formen in mehreren Ebenen, b x h, Mitte im Ursprung
const MOTIVE = {
  feld(m, b, h) { flaeche(m, b, h, '#8fd0ff', [0, 0, 0]); scheibe(m, 0.4, '#fff4d8', [b * 0.3, h * 0.33, 0.01]); huegel(m, b * 0.5, h * 0.42, '#a6cf58', 0, -h / 2, 0.02); for (let i = 0; i < 12; i++) { const x = -b * 0.4 + (i % 4) * b * 0.27, y = -h * 0.08 - Math.floor(i / 4) * h * 0.16; scheibe(m, 0.26, '#ffc72e', [x, y, 0.03 + i * 0.002]); scheibe(m, 0.12, '#6b3f1e', [x, y, 0.035 + i * 0.002]); } },
  riff(m, b, h) { flaeche(m, b, h, '#2f9fdc', [0, 0, 0], undefined, '#1c5fa8'); for (let i = 0; i < 7; i++) { const x = -b * 0.42 + i * b * 0.14, f = ['#ff7fa8', '#ff9a4a', '#b07be0', '#ffd45e'][i % 4]; for (let j = 0; j < 3; j++) scheibe(m, 0.3 - j * 0.05, f, [x + (j - 1) * 0.12, -h * 0.42 + j * 0.3, 0.02 + j * 0.004], [0.6, 1.5, 1]); } for (const [x, y] of [[-0.5, 0.6], [0.7, 0.2], [0.1, 1.1]]) { scheibe(m, 0.18, '#ffe27a', [x, y, 0.04], [1.4, 0.8, 1]); dreieck(m, 0.16, '#ffe27a', [x - 0.3, y, 0.04], undefined, -PI / 2); } },
  dschungel(m, b, h) { flaeche(m, b, h, '#bfe8c8', [0, 0, 0]); flaeche(m, 0.5, h * 0.7, '#e6fbff', [b * 0.12, h * 0.02, 0.01]); for (const [x, y, r, f] of [[-0.38, 0.1, 0.9, '#3f8f4a'], [0.4, 0.2, 0.8, '#4fa455'], [-0.3, -0.3, 1.0, '#2f7a42'], [0.32, -0.3, 0.9, '#3a8a48']]) scheibe(m, r * 0.8, f, [x * b * 0.8, y * h, 0.02 + r * 0.01], [1, 0.8, 1]); huegel(m, b * 0.5, h * 0.2, '#5cb05a', 0, -h / 2, 0.035); for (const x of [-0.42, -0.2, 0.3, 0.44]) { flaeche(m, 0.08, h * 0.5, '#5a7a3a', [x * b, h * 0.26, 0.04]); for (let i = 0; i < 4; i++) scheibe(m, 0.1, '#7cc05e', [x * b + (i % 2 ? 0.09 : -0.09), h * 0.44 - i * 0.4, 0.045]); } for (const [x, y] of [[-0.3, -0.05], [0.28, -0.12], [0.08, -0.36]]) scheibe(m, 0.16, '#ff9f3a', [x * b, y * h, 0.05]); },
  alm(m, b, h) { flaeche(m, b, h, '#a9d4f5', [0, 0, 0]); for (const [x, s, f] of [[-0.2, 1.2, '#8fa3bd'], [0.18, 1.35, '#7c91ad']]) { dreieck(m, s, f, [x * b, -h * 0.1, 0.02 + (s - 1.2) * 0.04]); dreieck(m, s * 0.42, '#ffffff', [x * b, -h * 0.1 + s * 0.58, 0.03]); } huegel(m, b * 0.5, h * 0.3, '#ffffff', 0, -h / 2, 0.04); for (let i = 0; i < 4; i++) for (let j = 0; j < 3; j++) dreieck(m, 0.36 - j * 0.07, j % 2 ? '#eef6ff' : '#3f7a5e', [-b * 0.36 + i * b * 0.24, -h * 0.34 + j * 0.26, 0.05 + j * 0.004]); },
  stadt(m, b, h) { flaeche(m, b, h, '#3a1f6e', [0, 0, 0], undefined, '#a04fc0'); for (let i = 0; i < 8; i++) { const w = b * 0.1, x = -b * 0.42 + i * b * 0.12, l = h * (0.35 + ((i * 7) % 5) * 0.09); flaeche(m, w, l, i % 2 ? '#241a52' : '#2f2468', [x, -h / 2 + l / 2, 0.02 + (i % 2) * 0.01]); for (let j = 0; j < 4; j++) flaeche(m, w * 0.6, 0.07, ['#4ff0e0', '#ff6fd0', '#ffd45e'][(i + j) % 3], [x, -h / 2 + l * (0.25 + j * 0.2), 0.04]); } scheibe(m, 0.4, '#ffd9f4', [b * 0.26, h * 0.34, 0.01]); },
  // Das Bild, das es erst nach dem Abspann gibt: graues Meer, der Mond ist ein Ei (führt nach Nordlicht)
  geheim(m, b, h) { flaeche(m, b, h, '#a3bccb', [0, 0, 0], undefined, '#d3dfe4'); scheibe(m, 0.4, '#ffd45e', [b * 0.2, h * 0.24, 0.012], [0.84, 1.14, 1]); scheibe(m, 0.11, '#fff3c0', [b * 0.2 - 0.12, h * 0.24 + 0.17, 0.016], [0.8, 1.2, 1]); for (const [x, y, r] of [[-0.3, 0.36, 0.42], [-0.12, 0.38, 0.34], [0.32, 0.4, 0.3], [-0.36, 0.14, 0.24]]) scheibe(m, r, '#bcc8cd', [x * b, y * h, 0.0185], [1, 0.42, 1]); for (let j = 0; j < 6; j++) { const y = h * (0.02 - j * 0.085), f = ['#7b9db0', '#6790a6', '#54809a', '#436f8b', '#35607c', '#2a526e'][j]; flaeche(m, b, h / 2 + y, f, [0, (y - h / 2) / 2, 0.02 + j * 0.006]); for (let q = 0; q < 5; q++) { const x = -b * 0.4 + q * b * 0.2 + (j % 2) * b * 0.08; if (Math.abs(x) < b * 0.44) scheibe(m, 0.09 + j * 0.012, q % 2 ? f : '#e9f0f1', [x, y, 0.022 + j * 0.006], [1.5, 0.45, 1]); } } huegel(m, b * 0.5, h * 0.08, '#cfc19c', 0, -h / 2, 0.06); },
  // Der Blick zurück ins große Haus: Kaminzimmer (Rahmen am Strand von Nordlicht)
  stube(m, b, h) { flaeche(m, b, h, '#c98a55', [0, 0, 0], undefined, '#8a5230'); flaeche(m, b, h * 0.2, '#6b4228', [0, -h * 0.4, 0.01]); flaeche(m, b * 0.5, h * 0.42, '#b9a58c', [b * 0.12, -h * 0.1, 0.014]); flaeche(m, b * 0.6, h * 0.05, '#7c4a2a', [b * 0.12, h * 0.13, 0.018]); huegel(m, b * 0.15, h * 0.26, '#3a1f18', b * 0.12, -h * 0.3, 0.02); for (const [x, r, f] of [[0.08, 0.2, '#ff8a3a'], [0.16, 0.17, '#ff9f3e'], [0.12, 0.13, '#ffd45e']]) scheibe(m, r, f, [x * b, -h * 0.24, 0.024 + (0.2 - r) * 0.09], [0.7, 1.3, 1]); flaeche(m, b * 0.2, h * 0.2, '#e8b84a', [-b * 0.28, h * 0.22, 0.02]); flaeche(m, b * 0.16, h * 0.16, '#8fd0ff', [-b * 0.28, h * 0.22, 0.024]); scheibe(m, b * 0.16, '#a8433c', [-b * 0.24, -h * 0.3, 0.026], [1, 1.1, 1]); for (const x of [-0.05, 0.12, 0.3]) scheibe(m, 0.07, '#ffe9a8', [x * b, h * 0.19, 0.026], [0.7, 1.2, 1]); },
};
function rahmen(m, b, h) {
  if (kunst) { // geschnitzter Goldrahmen: Hohlkehle, Perlstab, Blattwerk an Ecken und Mitte
    const A = '#e6ac3e', B = '#ffd36c', C = '#b87f28'; m.art = 'metall';
    for (const s of [-1, 1]) { m.rundkasten(b + 1.0, 0.44, 0.24, 0.09, A, [0, s * (h / 2 + 0.22), 0.03], undefined, 0.8); m.rundkasten(0.44, h + 0.9, 0.23, 0.09, A, [s * (b / 2 + 0.22), 0, 0.03], undefined, 0.8); m.rundkasten(b + 0.96, 0.1, 0.34, 0.04, B, [0, s * (h / 2 + 0.38), 0.05]); m.rundkasten(0.1, h + 0.86, 0.34, 0.04, B, [s * (b / 2 + 0.38), 0, 0.05]); m.rundkasten(b + 0.1, 0.07, 0.3, 0.03, C, [0, s * (h / 2 + 0.03), 0.04]); m.rundkasten(0.07, h + 0.1, 0.3, 0.03, C, [s * (b / 2 + 0.03), 0, 0.04]);
      const nx = Math.round(b / 0.2), ny = Math.round(h / 0.2); for (let i = 1; i < nx; i++) m.teil(new THREE.SphereGeometry(0.058, 8, 6), B, { pos: [-b / 2 + i * b / nx, s * (h / 2 + 0.14), 0.16] }); for (let i = 1; i < ny; i++) m.teil(new THREE.SphereGeometry(0.058, 8, 6), B, { pos: [s * (b / 2 + 0.14), -h / 2 + i * h / ny, 0.16] });
      const zier = (x, y, w, g) => { for (let i = -2; i <= 2; i++) { const a = w + i * 0.5, l = (0.36 - Math.abs(i) * 0.05) * g; m.teil(new THREE.SphereGeometry(1, 10, 6), i % 2 ? A : B, { pos: [x + Math.sin(a) * l * 0.62, y + Math.cos(a) * l * 0.62, 0.19], rot: [0, 0, -a], scale: [0.085 * g, l * 0.62, 0.075] }); } m.kugel(0.11 * g, B, [x, y, 0.22], [1, 1, 0.8]); };
      for (const q of [-1, 1]) zier(s * (b / 2 + 0.2), q * (h / 2 + 0.2), Math.atan2(s, q), 1.05); zier(0, s * (h / 2 + 0.2), s > 0 ? 0 : PI, s > 0 ? 1.35 : 0.9); zier(s * (b / 2 + 0.22), 0, s * PI / 2, 0.8); }
    m.art = undefined; return;
  }
  m.art = 'gold';
  for (const s of [-1, 1]) { m.rundkasten(b + 0.9, 0.42, 0.3, 0.1, GOLD, [0, s * (h / 2 + 0.2), 0.05], undefined, 0.75); m.rundkasten(0.42, h + 0.8, 0.29, 0.1, GOLD, [s * (b / 2 + 0.2), 0, 0.05], undefined, 0.75); for (const q of [-1, 1]) { m.kugel(0.28, '#f6cf68', [s * (b / 2 + 0.2), q * (h / 2 + 0.2), 0.12], [1, 1, 0.6]); m.kugel(0.13, '#f6cf68', [s * (b / 2 - 0.25), q * (h / 2 + 0.22), 0.2]); } }
  m.kugel(0.34, '#f6cf68', [0, h / 2 + 0.36, 0.1], [1.6, 0.8, 0.5]); m.art = undefined;
}

export const INNEN = {
  // Dachkammer hinter einer Wand: drei Wände und Schräge, nur von innen zu sehen, dazu Gerümpel. Offen nach -x (dort steht der Kamin)
  kammer(m, d, k) {
    const b = d.b || 5, t = d.t || 5, h = d.h || 3.6, f = '#9c6b47'; flaeche(m, b, h, f, [0, h / 2, -t / 2], undefined, 0.7); flaeche(m, b, h, f, [0, h / 2, t / 2], [0, PI, 0], 0.7); flaeche(m, t, h, f, [b / 2, h / 2, 0], [0, -PI / 2, 0], 0.7);
    for (let i = 0; i <= 3; i++) m.kasten(0.2, h, 0.2, HOLZ_DUNKEL, [-b / 2 + 0.2 + i * (b - 0.4) / 3, h / 2, -t / 2 + 0.1]); m.kasten(b, 0.22, 0.24, HOLZ, [0, h - 0.3, -t / 2 + 0.126]); m.balken([b / 2 - 0.1, h - 1.2, -t / 2 + 0.3], [b / 2 - 1.3, h, -t / 2 + 0.3], 0.2, HOLZ);
    m.teil(new THREE.CircleGeometry(0.55, 18), '#fff3b8', { pos: [0.5, h * 0.66, -t / 2 + 0.04] }); m.ring(0.57, 0.1, HOLZ, [0.5, h * 0.66, -t / 2 + 0.05]); m.kasten(0.07, 1.1, 0.06, HOLZ, [0.5, h * 0.66, -t / 2 + 0.07]); m.kasten(1.1, 0.07, 0.06, HOLZ, [0.5, h * 0.66, -t / 2 + 0.07]);
    m.rundkasten(1.5, 0.8, 0.9, 0.08, '#8a4a3c', [-1.1, 0.4, -t / 2 + 0.7]); m.kasten(1.54, 0.1, 0.94, GOLD, [-1.1, 0.62, -t / 2 + 0.7]); k.box(-1.1, -t / 2 + 0.7, 1.5, 0.9, 0.8, -1);
    m.rund(0.34, 0.34, 0.5, '#d96a4a', [1.2, 1.0, -t / 2 + 0.5]); m.kegel(0.5, 0.5, '#ffe2a0', [1.2, 1.4, -t / 2 + 0.5]); m.rund(0.06, 0.06, 1.0, HOLZ_DUNKEL, [1.2, 0.5, -t / 2 + 0.5]);
    for (const [x, z, bb, tt] of [[0, -t / 2 - 0.3, b + 1, 0.6], [0, t / 2 + 0.3, b + 1, 0.6], [b / 2 + 0.3, 0, 0.6, t + 1]]) k.box(x, z, bb, tt, h, -1, { luftig: true, glatt: true });
  },
  // Raum b x t, Höhe h, Boden bei 0. Vorn (+z) ist die Tür. loch: [z, breite, höhe] Öffnung in der Ostwand
  zimmer(m, d, k) {
    const b = d.b || 16, t = d.t || 24, h = d.h || 8, putz = d.wand || '#f3dfbd', loch = d.loch;
    flaeche(m, b, h, putz, [0, h / 2, -t / 2], undefined, 0.8); flaeche(m, b, h, putz, [0, h / 2, t / 2], [0, PI, 0], 0.8);
    flaeche(m, t, h, putz, [-b / 2, h / 2, 0], [0, PI / 2, 0], 0.8);
    if (loch) { const [z, lb, lh] = loch, a = z - lb / 2 + t / 2, c = t / 2 - (z + lb / 2); flaeche(m, a, h, putz, [b / 2, h / 2, -t / 2 + a / 2], [0, -PI / 2, 0], 0.8); flaeche(m, c, h, putz, [b / 2, h / 2, t / 2 - c / 2], [0, -PI / 2, 0], 0.8); flaeche(m, lb, h - lh, putz, [b / 2, lh + (h - lh) / 2, z], [0, -PI / 2, 0]); k.box(b / 2 + 0.3, -t / 2 + a / 2, 0.6, a, h, -1, { luftig: true, glatt: true }); k.box(b / 2 + 0.3, t / 2 - c / 2, 0.6, c, h, -1, { luftig: true, glatt: true }); k.box(b / 2 + 0.3, z, 0.6, lb, h, lh, { luftig: true, glatt: true }); }
    else { flaeche(m, t, h, putz, [b / 2, h / 2, 0], [0, -PI / 2, 0], 0.8); k.box(b / 2 + 0.3, 0, 0.6, t + 1, h, -1, { luftig: true, glatt: true }); }
    k.box(-b / 2 - 0.3, 0, 0.6, t + 1, h, -1, { luftig: true, glatt: true }); k.box(0, -t / 2 - 0.3, b + 1, 0.6, h, -1, { luftig: true, glatt: true }); k.box(0, t / 2 + 0.3, b + 1, 0.6, h, -1, { luftig: true, glatt: true });
    // Decke aus Brettern (nur von unten zu sehen), Balken an den Wänden
    if (!kunst) flaeche(m, b, t, '#b98350', [0, h, 0], [PI / 2, 0, 0]); // in "hoch" steht darüber ein Dachstuhl (src/hoch/innen.js)
    const n = Math.max(2, Math.round(t / 5)); for (let i = 0; i <= n; i++) { const z = -t / 2 + i * t / n; for (const s of [-1, 1]) { m.kasten(0.3, h, 0.42, HOLZ_DUNKEL, [s * (b / 2 - 0.12), h / 2, z]); m.balken([s * (b / 2 - 0.2), h - 2, z], [s * (b / 2 - 2), h - 0.1, z], 0.26, HOLZ_DUNKEL); } }
    for (const s of [-1, 1]) { m.kasten(0.24, 0.3, t, HOLZ, [s * (b / 2 - 0.08), 0.156, 0]); m.kasten(0.26, 0.26, t, HOLZ, [s * (b / 2 - 0.106), h * 0.68, 0]); } m.kasten(b, 0.3, 0.24, HOLZ, [0, 0.162, -t / 2 + 0.08]); m.kasten(b, 0.26, 0.26, HOLZ, [0, h * 0.68, -t / 2 + 0.1]);
    for (const [seite, p] of d.fenster || []) { const w = seite === 'n' ? 0 : seite === 'w' ? PI / 2 : -PI / 2, x = seite === 'n' ? p : seite === 'w' ? -b / 2 + 0.06 : b / 2 - 0.06, z = seite === 'n' ? -t / 2 + 0.06 : p, y = h * 0.83; const dx = Math.sin(w) * 0.03, dz = Math.cos(w) * 0.03; m.teil(new THREE.CircleGeometry(0.95, 20), '#fff3b8', { pos: [x + dx, y, z + dz], rot: [0, w, 0] }); m.ring(0.98, 0.16, HOLZ, [x, y, z], [0, w, 0]); m.kasten(seite === 'n' ? 1.9 : 0.1, 0.1, seite === 'n' ? 0.1 : 1.9, HOLZ, [x + dx * 2, y, z + dz * 2]); m.kasten(0.1, 1.9, 0.1, HOLZ, [x + dx * 2, y, z + dz * 2]); }
    // Tür nach draußen
    flaeche(m, 2.4, 3.1, HOLZ_DUNKEL, [0, 1.5, t / 2 - 0.02], [0, PI, 0]); flaeche(m, 1.9, 2.8, '#3f7a4c', [0, 1.4, t / 2 - 0.04], [0, PI, 0]);
  },
  // Gemälde an der Wand: motiv feld, riff, dschungel, alm, stadt, geheim. Unterkante in Höhe "hoch"
  gemaelde(m, d) {
    const b = d.b || 3.2, h = d.h || 3.8, y = (d.hoch === undefined ? 0.7 : d.hoch) + h / 2, oy = m.oy; m.oy = oy + y * m.f;
    m.art = 'bild'; MOTIVE[d.motiv || 'feld'](m, b, h); m.art = undefined; rahmen(m, b, h); m.oy = oy;
  },
  kronleuchter(m, d, k) {
    const r = d.r || 2; m.ring(r, 0.26, '#4a3a30', [0, 0, 0], [PI / 2, 0, 0]); m.rund(r * 0.98, r * 0.9, 0.16, '#6b523f', [0, -0.05, 0]); m.kugel(0.3, '#4a3a30', [0, 0.2, 0]);
    for (let i = 0; i < 8; i++) { const w = i / 8 * PI * 2, x = Math.sin(w) * r * 0.94, z = Math.cos(w) * r * 0.94; m.rund(0.11, 0.12, 0.5, '#fff4dc', [x, 0.36, z]); m.kugel(0.12, '#ffc94a', [x, 0.72, z], [0.7, 1.4, 0.7]); m.kugel(0.06, '#fff6c0', [x, 0.7, z]); }
    for (let i = 0; i < 4; i++) { const w = i / 4 * PI * 2 + 0.4; m.balken([Math.sin(w) * r * 0.9, 0.1, Math.cos(w) * r * 0.9], [0, 2.6, 0], 0.07, '#4a3a30', 0.07, true); } m.balken([0, 2.6, 0], [0, kunst ? 9 : d.kette || 6, 0], 0.1, '#4a3a30', 0.1, true);
    k.saeule(0, 0, r + 0.1, 0.04, -0.24, { luftig: true });
  },
  // Kamin mit Durchgang nach hinten (nur geduckt): Öffnung 1,8 breit, 0,95 hoch
  kamin(m, d, k) {
    for (const s of [-1, 1]) { m.rundkasten(0.8, 3.2, 1.5, 0.08, STEIN, [s * 1.35, 1.6, 0], undefined, 0.75); k.box(s * 1.35, 0, 0.8, 1.5, 3.2, -1); } m.rundkasten(3.6, 1.0, 1.6, 0.08, ton(STEIN, 1.08), [0, 1.48, 0]); k.box(0, 0, 1.9, 1.5, 3.2, 0.95);
    m.rundkasten(4.2, 0.3, 1.9, 0.08, HOLZ, [0, 3.3, 0.05]); k.box(0, 0.05, 4.2, 1.9, 3.45, 3.1); m.kasten(2.6, 4.6, 1.1, ton(STEIN, 0.95), [0, 5.7, -0.1], undefined, 0.85); for (let i = 0; i < 3; i++) m.kegel(0.16, 0.5 - i * 0.08, i % 2 ? '#ffd45e' : '#ff9a3a', [-0.3 + i * 0.3, 0.4, 0.7]);
    for (const [x, f] of [[-1.3, '#c94f4f'], [1.2, '#4f7fb0']]) m.kugel(0.24, f, [x, 3.7, 0.2], [0.8, 1.2, 0.8]); m.rundkasten(0.7, 0.9, 0.1, 0.04, GOLD, [0, 4.0, 0.52]); m.kasten(0.52, 0.7, 0.12, '#fff4dc', [0, 4.0, 0.53]);
    for (const s of [-1, 1]) m.rund(0.13, 0.15, 0.9, HOLZ_DUNKEL, [s * 0.5, 0.14, 0.7], [0, 0, PI / 2]);
  },
  fernseher(m, d, k) {
    m.rundkasten(5.2, 0.8, 1.5, 0.1, HOLZ, [0, 0.4, 0], undefined, 0.8); k.box(0, 0, 5.2, 1.5, 0.8, -1); m.rundkasten(4.6, 3.4, 1.0, 0.2, '#b5623f', [0, 2.5, -0.1], undefined, 0.8); k.box(0, -0.1, 4.6, 1.0, 4.2, 0.8, { glatt: true });
    m.rundkasten(3.5, 2.7, 0.12, 0.05, '#2b2440', [-0.35, 2.55, 0.42]); MOTIVE.stadt({ teil: (g, f, o = {}) => m.teil(g, f, { ...o, pos: [o.pos[0] - 0.35, o.pos[1] + 2.55, o.pos[2] + 0.5] }) }, 3.2, 2.4);
    for (const y of [3.4, 2.7]) m.rund(0.2, 0.2, 0.16, GOLD, [1.86, y, 0.45], [PI / 2, 0, 0]); for (let i = 0; i < 4; i++) m.kasten(0.6, 0.06, 0.1, '#7c3f28', [1.86, 1.5 + i * 0.18, 0.42]);
    for (const s of [-1, 1]) { m.balken([0, 4.2, -0.1], [s * 1.2, 5.9, -0.1], 0.06, '#c9ced8', 0.06, true); m.kugel(0.12, '#ff7a4a', [s * 1.2, 5.9, -0.1]); }
  },
  // Schneekugel auf einem Sockel, das Glas ist nur angedeutet (Schneeflocken und Glanz)
  schneekugel(m, d, k) {
    m.rund(1.75, 2.0, 0.7, '#8a4a3c', [0, 0.35, 0], undefined, 0.8); m.ring(1.8, 0.14, GOLD, [0, 0.68, 0], [PI / 2, 0, 0]); k.saeule(0, 0, 1.95, 0.7, -1);
    m.kugel(1.5, '#f4faff', [0, 0.7, 0], [1, 0.32, 1]); for (const [x, z, s] of [[-0.75, -0.35, 1], [0.15, -0.8, 1.35], [0.8, -0.2, 0.9]]) for (let j = 0; j < 3; j++) m.kegel((0.42 - j * 0.09) * s, 0.5 * s, j ? '#eaf6ff' : '#3f7a5e', [x, 1.2 + j * 0.32 * s, z]);
    m.kasten(0.6, 0.4, 0.5, '#a9693f', [0, 1.2, 0.45]); m.teil(new THREE.ConeGeometry(0.55, 0.4, 4), '#ffffff', { pos: [0, 1.6, 0.45], rot: [0, PI / 4, 0], flach: true });
    for (let i = 0; i < 26; i++) { const w = k.zuf() * 6.28, r = Math.sqrt(k.zuf()) * 1.45; m.kugel(0.045, '#ffffff', [Math.sin(w) * r, 1.3 + k.zuf() * 1.5, Math.cos(w) * r]); }
    for (const w of [0.4, 1.7, 2.9, 4.1, 5.4]) m.teil(new THREE.TorusGeometry(1.68, 0.025, 6, 30, 1.9), '#dff3ff', { pos: [0, 1.75, 0], rot: [0, w, 0] }); m.kugel(0.12, GOLD, [0, 3.5, 0]);
  },
  regal(m, d, k) { // Bretter bei den Höhen in "faecher", an der Rückwand
    const b = d.b || 2.4, F = d.faecher || [1, 2, 3], h = F[F.length - 1]; for (const s of [-1, 1]) m.kasten(0.14, h + 0.1, 0.9, HOLZ_DUNKEL, [s * b / 2, h / 2, 0]); m.kasten(b, h - 0.02, 0.06, ton(HOLZ_DUNKEL, 0.8), [0, h / 2, -0.44]);
    F.forEach((y, j) => { m.kasten(b + 0.1, 0.12, 1.0, HOLZ, [0, y - 0.06, 0]); for (let i = 0; i < 7; i++) { if (j === F.length - 1 || (i + j) % 5 === 4) continue; const bh = 0.36 + ((i * 7 + j * 3) % 4) * 0.07; m.kasten(0.17, bh, 0.5, ['#c94f4f', '#4f7fb0', '#d9a441', '#5b9a62', '#8a5fa8'][(i + j) % 5], [-b / 2 + 0.3 + i * (b - 0.5) / 7, y + bh / 2, -0.15]); } }); k.box(0, 0, b + 0.1, 1.0, h, -1);
  },
  sofa(m, d, k) { const f = d.farbe || '#4f7f8c'; m.rundkasten(4, 0.8, 1.7, 0.2, f, [0, 0.45, 0], undefined, 0.8); m.rundkasten(4, 1.1, 0.5, 0.2, ton(f, 0.92), [0, 1.1, -0.7]); for (const s of [-1, 1]) { m.rundkasten(0.5, 1.15, 1.7, 0.2, ton(f, 0.95), [s * 1.9, 0.6, 0]); m.rundkasten(0.8, 0.6, 0.3, 0.12, s > 0 ? '#ffd45e' : '#ff9a8a', [s * 1.2, 1.1, -0.35], [-0.3, 0, 0]); } k.box(0, 0, 4.3, 1.7, 0.85, -1); k.box(0, -0.7, 4.3, 0.5, 1.65, 0.8); },
  topfpflanze(m, d, k) { m.rund(0.42, 0.3, 0.6, '#c9794f', [0, 0.3, 0], undefined, 0.8); m.ring(0.42, 0.08, '#b5683f', [0, 0.58, 0], [PI / 2, 0, 0]); for (let i = 0; i < 9; i++) { const w = i * 0.7; m.kugel(0.3, i % 2 ? '#4f9a4a' : '#65b058', [Math.sin(w) * 0.34, 0.9 + (i % 3) * 0.24, Math.cos(w) * 0.34], [0.5, 1.3, 0.5]); } k.saeule(0, 0, 0.42, 0.6, -1); },
};
