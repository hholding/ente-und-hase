// Die Reetdach-Kate am Strand von Nordlicht. Innen: ein eigenes Mesh, warm ausgeleuchtet (das Licht von Lampe und Ofen steckt in den
// Eckfarben, darum bleibt es drinnen warm, egal was draußen tobt). Wände zeigen nur nach innen, die Kamera schaut von Süden hindurch.
// Hülle: Außenwände und Dach, unsichtbar für die Kamera, deren Figur drinnen ist.
import * as THREE from 'three';
import { Maler, ton } from './maler.js';
import { HOLZ, HOLZ_HELL, HOLZ_DUNKEL } from './stile.js';

const PI = Math.PI;
export const KATE = { b: 8.4, t: 6.6, h: 3.1, tuer: [2.5, 1.7, 2.3], fenster: [-0.7, 4.6, 0.85, 2.45] }; // tuer: x, breit, hoch (Süden). fenster: x, breit, von, bis (Norden)
export const LAMPE = [-0.7, 2.15, -1.6], OFEN = [2.9, 0.75, -1.5];

// Wand aus Feldern, damit das Lampenlicht weich verläuft
const wand = (m, b, h, farbe, pos, rot) => { if (b > 0.01 && h > 0.01) m.teil(new THREE.PlaneGeometry(b, h, Math.max(1, Math.round(b / 0.55)), Math.max(1, Math.round(h / 0.55))), farbe, { pos, rot }); };
function leuchte(g) {
  const p = g.attributes.position, n = g.attributes.normal, c = g.attributes.color;
  for (let i = 0; i < p.count; i++) {
    let r = 0.34, gr = 0.29, b = 0.27;
    for (const [[x, y, z], f, st, weit] of [[LAMPE, [1, 0.74, 0.42], 1.15, 2.6], [OFEN, [1, 0.5, 0.2], 0.95, 1.7]]) { const dx = x - p.getX(i), dy = y - p.getY(i), dz = z - p.getZ(i), l = Math.hypot(dx, dy, dz) || 0.01, k = st * (0.3 + 0.7 * Math.max(0, (dx * n.getX(i) + dy * n.getY(i) + dz * n.getZ(i)) / l)) / (1 + (l / weit) * (l / weit)); r += f[0] * k; gr += f[1] * k; b += f[2] * k; }
    c.setXYZ(i, c.getX(i) * r, c.getY(i) * gr, c.getZ(i) * b);
  }
  return g;
}

// roh: ohne eingebranntes Licht (am Laptop rechnet src/hoch/nordlicht.js es je Bildpunkt)
export function baueInnen(roh = false) {
  const m = new Maler(), { b, t, h, tuer, fenster } = KATE, putz = '#f0dcb8', [fx, fb, f0, f1] = fenster, [tx, tb, th] = tuer, N = -t / 2, S = t / 2;
  // Boden: Dielen, darauf ein Flickenteppich
  for (let i = 0; i < 12; i++) m.kasten(b, 0.08, t / 12 - 0.015, ton('#b98350', 0.9 + (i * 37 % 10) * 0.02), [0, -0.04, N + (i + 0.5) * t / 12]); for (let i = 0; i < 9; i++) m.kasten(3.4 - (i % 2) * 0.06, 0.02, 0.24, ['#b8433c', '#e9dcc0', '#3f6f8c', '#d9a441'][i % 4], [-0.5, 0.015, 0.3 + i * 0.24]);
  // Wände von innen, Norden mit dem großen Fenster, Süden mit der Tür
  const nw = (x0, x1, y0, y1) => wand(m, x1 - x0, y1 - y0, putz, [(x0 + x1) / 2, (y0 + y1) / 2, N]); nw(-b / 2, fx - fb / 2, 0, h); nw(fx + fb / 2, b / 2, 0, h); nw(fx - fb / 2, fx + fb / 2, 0, f0); nw(fx - fb / 2, fx + fb / 2, f1, h);
  const sw = (x0, x1, y0, y1) => wand(m, x1 - x0, y1 - y0, putz, [(x0 + x1) / 2, (y0 + y1) / 2, S], [0, PI, 0]); sw(-b / 2, tx - tb / 2, 0, h); sw(tx + tb / 2, b / 2, 0, h); sw(tx - tb / 2, tx + tb / 2, th, h);
  wand(m, t, h, putz, [-b / 2, h / 2, 0], [0, PI / 2, 0]); wand(m, t, h, putz, [b / 2, h / 2, 0], [0, -PI / 2, 0]); wand(m, b, t, '#a8784c', [0, h, 0], [PI / 2, 0, 0]);
  for (let i = 0; i < 5; i++) m.kasten(b, 0.2, 0.18, HOLZ_DUNKEL, [0, h - 0.1, N + 0.5 + i * (t - 1) / 4]);
  // Delfter Fliesen als Sockel, blau auf weiß
  for (const [seite, von, bis] of [['n', -b / 2, b / 2], ['w', N, S], ['o', N, S]]) for (let q = von + 0.17; q < bis; q += 0.34) for (let j = 0; j < 2; j++) { const pos = seite === 'n' ? [q, 0.17 + j * 0.34, N + 0.02] : [seite === 'w' ? -b / 2 + 0.02 : b / 2 - 0.02, 0.17 + j * 0.34, q], rot = seite === 'n' ? [0, 0, 0] : [0, seite === 'w' ? PI / 2 : -PI / 2, 0], vor = (o) => (seite === 'n' ? [pos[0], pos[1], pos[2] + o] : [pos[0] + (seite === 'w' ? o : -o), pos[1], pos[2]]); m.teil(new THREE.PlaneGeometry(0.32, 0.32), '#f4f2ea', { pos, rot }); m.teil(new THREE.CircleGeometry(0.07 + ((q * 10 | 0) % 3) * 0.012, 6), '#4a76b8', { pos: vor(0.006), rot }); }
  // Fensterrahmen, Sprossen, Bank mit Buddelschiff und Leuchtturm, Gardinen
  m.kasten(fb + 0.3, 0.12, 0.42, '#f6f2e6', [fx, f0 - 0.04, N + 0.12]); m.kasten(fb + 0.3, 0.14, 0.2, '#f6f2e6', [fx, f1 + 0.05, N]); for (const s of [-1, 0, 1]) m.kasten(s ? 0.14 : 0.09, f1 - f0, 0.16, '#f6f2e6', [fx + s * fb / 2, (f0 + f1) / 2, N]); for (const s of [-1, 1]) m.kasten(0.05, f1 - f0, 0.08, '#f6f2e6', [fx + s * fb / 4, (f0 + f1) / 2, N]); m.kasten(fb, 0.05, 0.08, '#f6f2e6', [fx, f1 - 0.5, N]);
  for (const s of [-1, 1]) for (let i = 0; i < 4; i++) m.kapsel(0.09, f1 - f0 + 0.1, i % 2 ? '#b8433c' : '#f1e6d0', [fx + s * (fb / 2 + 0.02 - i * 0.13), (f0 + f1) / 2 + 0.05, N + 0.2], undefined, [1, 1, 0.6]); m.balken([fx - fb / 2 - 0.4, f1 + 0.16, N + 0.2], [fx + fb / 2 + 0.4, f1 + 0.16, N + 0.2], 0.07, HOLZ, 0.07, true);
  m.kapsel(0.13, 0.42, '#bfe0dc', [fx + 1.72, f0 + 0.17, N + 0.18], [0, 0, PI / 2]); m.kasten(0.3, 0.05, 0.09, HOLZ_DUNKEL, [fx + 1.72, f0 + 0.13, N + 0.32]); m.teil(new THREE.ConeGeometry(0.11, 0.2, 3), '#fffaf0', { pos: [fx + 1.72, f0 + 0.24, N + 0.33], scale: [1, 1, 0.2] }); m.rund(0.045, 0.045, 0.12, '#c08a52', [fx + 2.08, f0 + 0.17, N + 0.18], [0, 0, PI / 2]);
  for (let i = 0; i < 4; i++) m.rund(0.1 - i * 0.012, 0.11 - i * 0.012, 0.11, i % 2 ? '#f6f2e6' : '#c94a3f', [fx - 1.8, f0 + 0.08 + i * 0.11, N + 0.2]); m.kugel(0.07, '#ffe08a', [fx - 1.8, f0 + 0.52, N + 0.2]); m.kegel(0.09, 0.1, '#c94a3f', [fx - 1.8, f0 + 0.62, N + 0.2]);
  // Lampe über dem Tisch
  m.balken([LAMPE[0], h, LAMPE[2]], [LAMPE[0], LAMPE[1] + 0.3, LAMPE[2]], 0.035, '#3a3230', 0.035, true); m.teil(new THREE.CylinderGeometry(0.14, 0.44, 0.3, 18, 1, true), '#c8574a', { pos: [LAMPE[0], LAMPE[1] + 0.2, LAMPE[2]] }); m.teil(new THREE.CylinderGeometry(0.13, 0.43, 0.29, 18, 1, true).scale(-1, 1, 1), '#ffe3a0', { pos: [LAMPE[0], LAMPE[1] + 0.2, LAMPE[2]] });
  // Ofen: Kacheln, Messingkante, unten das Feuerloch (die Flammen bewegt dinge_nordsee.js), Rohr in die Decke
  const [ox, , oz] = OFEN; m.rundkasten(1.5, 0.16, 1.3, 0.05, '#5a5450', [ox, 0.08, oz - 0.3]); m.rundkasten(1.3, 1.95, 1.05, 0.05, '#e9ece8', [ox, 1.1, oz - 0.35]); for (let i = 0; i < 4; i++) for (let j = 0; j < 6; j++) { if (j < 2 && i > 0 && i < 3) continue; m.kasten(0.28, 0.28, 0.02, '#f7f7f1', [ox - 0.45 + i * 0.3, 0.34 + j * 0.3, oz + 0.18]); m.teil(new THREE.CircleGeometry(0.07, 8), '#3f6bb0', { pos: [ox - 0.45 + i * 0.3, 0.34 + j * 0.3, oz + 0.195] }); m.kasten(0.02, 0.28, 0.26, '#f7f7f1', [ox - 0.66, 0.34 + j * 0.3, oz - 0.75 + i * 0.27]); m.teil(new THREE.CircleGeometry(0.07, 8), '#3f6bb0', { pos: [ox - 0.675, 0.34 + j * 0.3, oz - 0.75 + i * 0.27], rot: [0, -PI / 2, 0] }); }
  m.rundkasten(1.42, 0.1, 1.16, 0.04, '#d9a441', [ox, 2.1, oz - 0.35]); m.rundkasten(1.42, 0.08, 1.16, 0.03, '#d9a441', [ox, 0.2, oz - 0.35]); m.rund(0.13, 0.13, h - 2.1, '#4a4644', [ox + 0.25, (h + 2.1) / 2, oz - 0.55]); m.rundkasten(0.62, 0.62, 0.1, 0.04, '#3a3432', [ox, 0.49, oz + 0.17]); m.kasten(0.48, 0.46, 0.04, '#ff8a2a', [ox, 0.48, oz + 0.215]); for (let i = 0; i < 3; i++) m.rund(0.055, 0.065, 0.42, '#5a3a26', [ox - 0.06 + i * 0.06, 0.3 + (i % 2) * 0.07, oz + 0.26], [0, 0, PI / 2]);
  for (let i = 0; i < 7; i++) m.rund(0.09, 0.1, 0.55, ton('#a8764a', 0.9 + (i % 3) * 0.08), [ox + 0.95 + (i % 2) * 0.02, 0.1 + Math.floor(i / 3) * 0.17, oz + 0.05 + (i % 3) * 0.19], [0, 0, PI / 2]);
  // Tisch, Stövchen mit Kerze, Schale mit Kluntje, Untertassen
  const T = TISCH; m.rund(0.78, 0.76, 0.07, HOLZ_HELL, [T.x, T.y - 0.035, T.z]); m.rund(0.09, 0.12, T.y - 0.07, HOLZ, [T.x, (T.y - 0.07) / 2, T.z]); m.rund(0.36, 0.42, 0.06, HOLZ, [T.x, 0.03, T.z]); m.rund(0.5, 0.5, 0.012, '#f3ead6', [T.x, T.y + 0.006, T.z]); m.ring(0.5, 0.018, '#4a76b8', [T.x, T.y + 0.012, T.z], [PI / 2, 0, 0]);
  m.rund(0.16, 0.18, 0.09, '#d9a441', [T.kanne[0], T.y + 0.05, T.kanne[2]]); m.kugel(0.045, '#fff0b0', [T.kanne[0], T.y + 0.07, T.kanne[2] + 0.15]); m.rund(0.12, 0.08, 0.09, '#f7f7f1', [T.x + 0.02, T.y + 0.055, T.z + 0.42]); for (let i = 0; i < 6; i++) m.brocken(0.042, i % 2 ? '#fff6e4' : '#f2e2c4', [T.x + 0.02 + Math.sin(i * 1.1) * 0.05, T.y + 0.11 + (i % 2) * 0.02, T.z + 0.42 + Math.cos(i * 1.1) * 0.05]);
  // Zwei Ohrensessel vor dem Fenster (Rücken zur Kamera niedrig, damit man die Köpfe sieht)
  if (roh) for (const p of SESSEL) { const f = p.farbe; m.ab(p.x, 0, p.z, p.w + PI); m.rundkasten(1.2, 0.4, 1.06, 0.18, f, [0, 0.3, 0]); m.teil(new THREE.SphereGeometry(0.5, 24, 16), ton(f, 1.14), { pos: [0, 0.5, -0.08], scale: [0.98, 0.26, 0.92] }); m.kapsel(0.17, 0.86, ton(f, 0.96), [0, 0.94, 0.5], [0, 0, PI / 2], [1, 1, 0.85]); m.rundkasten(1.14, 0.7, 0.3, 0.14, ton(f, 0.94), [0, 0.62, 0.5]); for (let i = 0; i < 5; i++) m.kugel(0.028, ton(f, 1.3), [(i - 2) * 0.2, 0.8 - (i % 2) * 0.2, 0.655], [1, 1, 0.5]); for (const s of [-1, 1]) { m.kapsel(0.17, 0.72, ton(f, 1.04), [s * 0.58, 0.72, -0.02], [PI / 2, 0, 0]); m.rundkasten(0.26, 0.56, 0.98, 0.12, ton(f, 0.95), [s * 0.58, 0.44, -0.02]); m.teil(new THREE.TorusGeometry(0.09, 0.035, 8, 18), ton(f, 1.2), { pos: [s * 0.58, 0.72, -0.55] }); m.kugel(0.08, HOLZ_DUNKEL, [s * 0.46, 0.06, -0.4]); m.kugel(0.08, HOLZ_DUNKEL, [s * 0.46, 0.06, 0.42]); } m.ab(); }
  else for (const p of SESSEL) { const f = p.farbe; m.ab(p.x, 0, p.z, p.w + PI); m.rundkasten(1.24, 0.36, 1.1, 0.12, f, [0, 0.3, 0]); m.rundkasten(1.16, 0.62, 0.26, 0.12, ton(f, 0.94), [0, 0.66, 0.5]); for (const s of [-1, 1]) { m.rundkasten(0.24, 0.6, 1.06, 0.1, ton(f, 0.97), [s * 0.6, 0.42, 0]); m.kugel(0.17, ton(f, 1.05), [s * 0.6, 0.74, -0.36], [0.8, 0.7, 1]); m.rund(0.05, 0.04, 0.16, HOLZ_DUNKEL, [s * 0.5, 0.06, -0.42]); } m.rundkasten(0.96, 0.14, 0.86, 0.06, ton(f, 1.12), [0, 0.5, -0.06]); m.ab(); }
  // Butze: Bett in der Wand mit rot kariertem Vorhang
  m.ab(-b / 2, 0, 1.35, PI / 2); m.rundkasten(2.6, 0.55, 1.1, 0.05, HOLZ, [0, 0.28, 0.55]); m.rundkasten(2.4, 0.2, 1.0, 0.09, '#f4efe2', [0, 0.62, 0.55]); m.rundkasten(1.6, 0.16, 1.04, 0.07, '#4a76b8', [0.36, 0.72, 0.55]); for (let i = 0; i < 4; i++) m.kasten(0.07, 0.02, 1.02, '#f1e6d0', [-0.2 + i * 0.4, 0.805, 0.55]); m.rundkasten(0.62, 0.2, 0.8, 0.09, '#fffaf0', [-0.86, 0.78, 0.55]); for (const s of [-1, 1]) { m.kasten(0.16, 2.3, 0.16, HOLZ_DUNKEL, [s * 1.28, 1.15, 1.08]); for (let i = 0; i < 3; i++) m.kapsel(0.09, 1.5, i % 2 ? '#f1e6d0' : '#b8433c', [s * (1.12 - i * 0.15), 1.42, 1.1], undefined, [1, 1, 0.6]); } m.kasten(2.7, 0.24, 0.18, HOLZ_DUNKEL, [0, 2.36, 1.08]); m.ab();
  // Rechts neben der Tür: Haken mit Friesennerz, darunter Gummistiefel. Über dem Ofen Regal mit blauem Geschirr
  m.kasten(0.06, 0.12, 1.3, HOLZ, [b / 2 - 0.05, 1.8, 1.4]); for (const [z, g] of [[1.05, 1], [1.72, 0.72]]) { m.teil(new THREE.ConeGeometry(0.34 * g, 0.95 * g, 12), '#f3c41c', { pos: [b / 2 - 0.2, 1.36, z], scale: [0.5, 1, 1] }); m.kugel(0.16 * g, '#f7d23c', [b / 2 - 0.19, 1.74, z], [0.7, 1, 1]); for (const s of [-1, 1]) m.kapsel(0.075 * g, 0.42 * g, '#eab916', [b / 2 - 0.2, 1.36, z + s * 0.3 * g], [s * 0.35, 0, 0]); for (let i = 0; i < 3; i++) m.kugel(0.022, '#fffaf0', [b / 2 - 0.36, 1.2 + i * 0.16, z]); }
  for (const [z, f] of [[0.92, '#3f6f8c'], [1.12, '#3f6f8c'], [1.62, '#c94a3f'], [1.78, '#c94a3f']]) { m.rund(0.085, 0.09, 0.32, f, [b / 2 - 0.24, 0.2, z]); m.kugel(0.09, f, [b / 2 - 0.32, 0.07, z], [1.5, 0.75, 1]); }
  m.kasten(0.3, 0.05, 1.5, HOLZ, [-b / 2 + 0.17, 1.75, -1.7]); for (let i = 0; i < 5; i++) { m.rund(0.15, 0.15, 0.03, '#f7f7f1', [-b / 2 + 0.1, 1.94, -2.3 + i * 0.3], [0, 0, PI / 2 - 0.15]); m.teil(new THREE.CircleGeometry(0.09, 10), '#4a76b8', { pos: [-b / 2 + 0.125, 1.945, -2.3 + i * 0.3], rot: [0, PI / 2, 0] }); }
  const g = roh ? m.geometrie() : leuchte(m.geometrie()), mat = new THREE.MeshBasicMaterial({ vertexColors: true }), mesh = new THREE.Mesh(g, mat); mesh.name = 'kate-innen'; return mesh;
}
export const TISCH = { x: -0.7, y: 0.66, z: -2.05, kanne: [-0.7, 0.66, -2.3], tassen: [[-1.12, -1.8], [-0.28, -1.8]] };
export const SESSEL = [{ x: -1.75, z: -0.55, w: PI - 0.16, farbe: '#4f7a72' }, { x: 0.35, z: -0.55, w: PI + 0.16, farbe: '#a8543f' }];

// Außen: Backstein, weiße Fensterrahmen, Reetdach mit grünem First. Fenster und Tür sind echte Öffnungen
export function baueHuelle() {
  const m = new Maler(), { b, t, h, tuer, fenster } = KATE, d = 0.26, B = b / 2 + d, T = t / 2 + d, ROT = '#a4523f', [fx, fb, f0, f1] = fenster, [tx, tb, th] = tuer, WEISS = '#f4f1e8';
  const mauer = (x0, x1, y0, y1, z) => m.kasten(x1 - x0, y1 - y0, d, ROT, [(x0 + x1) / 2, (y0 + y1) / 2, z], undefined, y0 < 0.1 ? 0.72 : undefined), N = -T + d / 2, S = T - d / 2;
  mauer(-B, fx - fb / 2, -0.6, h, N); mauer(fx + fb / 2, B, -0.6, h, N); mauer(fx - fb / 2, fx + fb / 2, -0.6, f0, N); mauer(fx - fb / 2, fx + fb / 2, f1, h, N); mauer(-B, tx - tb / 2, -0.6, h, S); mauer(tx + tb / 2, B, -0.6, h, S); mauer(tx - tb / 2, tx + tb / 2, th, h, S); for (const s of [-1, 1]) m.kasten(d, h + 0.6, 2 * T, ROT, [s * (B - d / 2), h / 2 - 0.3, 0], undefined, 0.72);
  for (let j = 0; j < 7; j++) for (const s of [-1, 1]) m.kasten(0.02, 0.03, 2 * T - 0.1, '#c98f78', [s * (B + 0.005), 0.3 + j * 0.4, 0]);
  for (let j = 0; j < 8; j++) { const y = 0.1 + j * 0.4, z = (x0, x1, s) => { if (x1 - x0 > 0.1) m.kasten(x1 - x0, 0.03, 0.02, '#c98f78', [(x0 + x1) / 2, y, s * (T + 0.005)]); }; if (y > h) break; z(-B + 0.03, tx - tb / 2 - 0.14, 1); z(tx + tb / 2 + 0.14, B - 0.03, 1); if (y > f0 - 0.12 && y < f1 + 0.12) { z(-B + 0.03, fx - fb / 2 - 0.16, -1); z(fx + fb / 2 + 0.16, B - 0.03, -1); } else z(-B + 0.03, B - 0.03, -1); }
  // Rahmen, Klöntür (obere Hälfte steht offen), kleine leuchtende Fenster
  m.kasten(fb + 0.34, 0.12, 0.4, WEISS, [fx, f0 - 0.05, N - 0.02]); m.kasten(fb + 0.34, 0.14, 0.34, WEISS, [fx, f1 + 0.05, N]); for (const s of [-1, 1]) { m.kasten(0.16, f1 - f0, 0.34, WEISS, [fx + s * (fb / 2 + 0.06), (f0 + f1) / 2, N]); m.kasten(0.5, f1 - f0 + 0.1, 0.07, '#3f7a5c', [fx + s * (fb / 2 + 0.42), (f0 + f1) / 2, -T - 0.05]); }
  for (const s of [-1, 1]) m.kasten(0.14, th, 0.36, WEISS, [tx + s * (tb / 2 + 0.05), th / 2, S]); m.kasten(tb + 0.38, 0.16, 0.38, WEISS, [tx, th + 0.06, S]); m.kasten(0.09, 1.02, 0.86, '#3f7a5c', [tx + tb / 2 + 0.06, 0.6, T + 0.42]); m.kasten(0.09, 1.02, 0.86, '#4a8a69', [tx + tb / 2 + 0.06, 1.7, T + 0.42]); m.kugel(0.05, '#e8b84a', [tx + tb / 2 - 0.02, 1.02, T + 0.76]); m.rundkasten(tb + 0.5, 0.14, 0.8, 0.04, '#8d8a84', [tx, -0.06, T + 0.4]);
  for (const [x, z, w] of [[-B - 0.01, -0.7, -PI / 2], [B + 0.01, 0.9, PI / 2], [-1.6, T + 0.01, 0]]) { m.ab(x, 0, z, w); m.teil(new THREE.PlaneGeometry(1.0, 0.95), '#ffd98a', { pos: [0, 1.7, 0.03] }); for (const s of [-1, 1]) { m.kasten(0.1, 1.15, 0.1, WEISS, [s * 0.55, 1.7, 0.04]); m.kasten(0.34, 1.1, 0.06, '#3f7a5c', [s * 0.8, 1.7, 0.03]); } for (const y of [1.18, 2.22, 1.7]) m.kasten(1.1, y === 1.7 ? 0.05 : 0.1, 0.1, WEISS, [0, y, 0.04]); m.kasten(0.05, 1, 0.08, WEISS, [0, 1.7, 0.04]); m.ab(); }
  // Reetdach: zwei dicke, weiche Flächen, Giebel aus Holz, First aus Gras
  const fh = 3.5, ueb = 0.75, l = Math.hypot(T + ueb, fh * (T + ueb) / T), w = Math.atan2(fh, T); for (const s of [-1, 1]) { m.rundkasten(2 * B + 1.1, 0.5, l + 0.2, 0.22, '#9b8761', [0, h + fh - (fh * (T + ueb) / T) / 2 + 0.16, s * (T + ueb) / 2], [s * w, 0, 0], 0.82); for (let i = 0; i < 4; i++) m.rundkasten(2 * B + 1.14, 0.12, 0.12, 0.05, '#86734f', [0, h + fh + 0.44 - (i + 0.7) * fh / 3.6, s * ((i + 0.7) * T / 3.6 + 0.12)], [s * w, 0, 0]); }
  m.kapsel(0.34, 2 * B + 0.6, '#7d8a4e', [0, h + fh + 0.34, 0], [0, 0, PI / 2], [0.8, 1, 1.1]); const G = new THREE.Shape(); G.moveTo(-T, 0); G.lineTo(T, 0); G.lineTo(0, fh); for (const s of [-1, 1]) { m.teil(new THREE.ExtrudeGeometry(G, { depth: d, bevelEnabled: false }).rotateY(PI / 2), '#d9d2c0', { pos: [s > 0 ? B - d : -B, h, 0] }); m.ab(s * B, 0, 0, s * PI / 2); m.teil(new THREE.PlaneGeometry(0.7, 0.8), '#ffd98a', { pos: [0, h + 1.2, 0.02] }); m.kasten(0.05, 0.8, 0.06, WEISS, [0, h + 1.2, 0.03]); m.kasten(0.9, 0.09, 0.09, '#3f7a5c', [0, h + 0.78, 0.03]); for (const q of [-1, 1]) m.kasten(0.09, 0.8, 0.09, '#3f7a5c', [q * 0.4, h + 1.2, 0.03]); m.ab(); }
  m.kasten(0.75, 1.9, 0.75, '#8f4636', [2.4, h + fh + 0.3, -0.5]); m.kasten(0.9, 0.16, 0.9, '#c9c2b4', [2.4, h + fh + 1.28, -0.5]);
  return m.geometrie();
}
