// Kulisse: Schmuck, den eine Stimmung dazustellt (zier in stimmungen.js). Reine Optik ohne Kollision, immer außerhalb der Laufwege.
// Jede Bauweise bekommt den Maler (Ursprung steht schon), ihre Angaben und k mit hoehe(x, z). wimpelkette und dorf setzen ihre Orte selbst.
import * as THREE from 'three';
import { ton } from '../game/maler.js';
import { HOF } from '../game/bauten/hof.js';

const PI = Math.PI, HOLZ = '#8a5d39', DUNKEL = '#6b4629', SEIL = '#d9c59a', GOLD = '#f2bf3e', BUNT = ['#e5533d', '#ffd23c', '#4fb0a8', '#fbf6ea', '#f7a22e'];
const bogen = (a, b, tief, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - tief * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
function laterne(m, x, y, z) { m.kegel(0.2, 0.18, DUNKEL, [x, y + 0.26, z]); m.art = 'licht'; m.kugel(0.15, '#ffd98a', [x, y + 0.05, z], [1, 1.15, 1]); m.art = undefined; m.rund(0.13, 0.13, 0.05, DUNKEL, [x, y - 0.13, z]); }

export const KULISSE = {
  // Pfosten mit Wimpeln dazwischen. punkte: [[x, z], ...] oder ring: [Radius, Zahl]. h: Höhe der Pfosten. licht: jeder zweite Pfosten trägt eine Laterne
  wimpelkette(m, d, k) {
    const h = d.h || 2.2, B = d.farben || BUNT, O = d.punkte ? d.punkte.slice() : Array.from({ length: d.ring[1] + 1 }, (_, i) => { const w = (i / d.ring[1]) * PI * 2 + (d.ab || 0); return [Math.sin(w) * d.ring[0], Math.cos(w) * d.ring[0]]; }), P = O.map(([x, z]) => [x, k.hoehe(x, z), z]); m.ab(); let n = 0;
    P.forEach(([x, y, z], i) => { if (d.ring && i === P.length - 1) return; m.rund(0.07, 0.1, h + 0.5, HOLZ, [x, y + h / 2 - 0.25, z]); m.kugel(0.13, GOLD, [x, y + h + 0.06, z]); if (d.schnee) m.kugel(0.2, '#fbfdff', [x, y + h + 0.16, z], [1, 0.5, 1]); if (d.licht && i % 2) laterne(m, x, y + h - 0.45, z + 0.24); });
    for (let i = 0; i < P.length - 1; i++) { const a = [P[i][0], P[i][1] + h - 0.08, P[i][2]], b = [P[i + 1][0], P[i + 1][1] + h - 0.08, P[i + 1][2]], l = Math.hypot(b[0] - a[0], b[2] - a[2]), z = Math.max(3, Math.round(l / 0.62)), w = Math.atan2(b[0] - a[0], b[2] - a[2]) + PI / 2; for (let j = 0; j < z; j++) { const p = bogen(a, b, l * 0.07, j / z), q = bogen(a, b, l * 0.07, (j + 1) / z), t = bogen(a, b, l * 0.07, (j + 0.5) / z); m.balken(p, q, 0.035, SEIL, 0.035, true); m.teil(new THREE.ConeGeometry(0.22, 0.46, 3).rotateX(PI), B[n++ % B.length], { pos: [t[0], t[1] - 0.23, t[2]], rot: [0, w, 0], scale: [1, 1, 0.12], art: 'stoff' }); } }
  },
  // Langes Banner mit Goldkrone, lehnt an der Mauer. Unten zwei Spitzen
  banner(m, d) {
    const f = d.farbe || '#c9403a', b = 0.95, l = 3.1, s = new THREE.Shape(); s.moveTo(-b, 0); s.lineTo(b, 0); s.lineTo(b, -l); s.lineTo(0, -l + 0.55); s.lineTo(-b, -l); s.closePath(); const n = d.neig ?? 0.5;
    const lege = (geo, farbe, vor, art) => m.teil(geo.translate(0, 0, vor).rotateX(-n), farbe, { art }); const platte = (form, dicke) => new THREE.ExtrudeGeometry(form, { depth: dicke, bevelEnabled: false, steps: 1 });
    lege(platte(s, 0.05), f, 0, 'stoff'); const r = new THREE.Shape(); r.moveTo(-b, -0.12); r.lineTo(b, -0.12); r.lineTo(b, -0.3); r.lineTo(-b, -0.3); lege(platte(r, 0.03), GOLD, 0.05, 'stoff');
    const c = new THREE.Shape(); [[-0.52, -1.9], [0.52, -1.9], [0.62, -1.02], [0.3, -1.4], [0, -0.86], [-0.3, -1.4], [-0.62, -1.02]].forEach(([x, y], i) => (i ? c.lineTo(x, y) : c.moveTo(x, y))); lege(platte(c, 0.05), GOLD, 0.05, 'stoff'); for (const [x, y] of [[-0.62, -0.98], [0, -0.8], [0.62, -0.98]]) lege(new THREE.SphereGeometry(0.1, 10, 8).translate(x, y, 0), '#ffe28a', 0.09, 'stoff');
    m.balken([-b - 0.25, 0.04, 0.02], [b + 0.25, 0.04, 0.02], 0.13, HOLZ, 0.13, true); for (const v of [-1, 1]) { m.kugel(0.13, GOLD, [v * (b + 0.28), 0.04, 0.02]); m.balken([v * b, 0.04, 0.02], [v * b, -0.7, -1.3], 0.1, DUNKEL, 0.1, true); }
  },
  // Eingang einer Eishöhle: dunkler Schlund mit blauem Schimmer, Felsen und Kristalle rahmen ihn, oben hängen Eiszapfen
  eishoehle(m, d) {
    const b = d.b || 4.4, h = d.h || 7, F = ['#9a9da8', '#878b98', '#aaa8ac'], rand = (w, q = 1) => [Math.cos(w) * b * q, Math.max(-0.4, Math.sin(w) * h * q)];
    const s = new THREE.Shape(); for (let i = 0; i <= 24; i++) { const [x, y] = rand(i / 24 * PI, 1.06); if (i) s.lineTo(x, y); else s.moveTo(x, y); } for (const [q, z, f, u] of [[1, 0, '#2c5c96', '#4f9ad0'], [0.8, 0.05, '#1d4276', '#3a7cb8'], [0.58, 0.1, '#132c56', '#275f9a']]) m.teil(new THREE.ShapeGeometry(s).scale(q, q, 1), f, { pos: [0, 0, z], unten: u, art: 'licht' });
    for (let i = 0; i <= 13; i++) { const w = i / 13 * PI, [x, y] = rand(w, 1.12), g = 0.95 + (i * 7 % 5) * 0.16; m.brocken(g, F[i % 3], [x, y, 0.1 + (i % 2) * 0.25], [1.15, 0.9, 0.95], [i, i * 2, 0.3]); if (Math.sin(w) > 0.35) m.teil(new THREE.SphereGeometry(g, 18, 12), '#fbfdff', { pos: [x * 1.02, y + g * 0.62, 0.12 + (i % 2) * 0.25], scale: [1.22, 0.42, 1.02], unten: '#b4c8e8', art: 'schnee' }); }
    for (let i = 0; i < 11; i++) { const w = PI * (0.16 + 0.68 * i / 10), [x, y] = rand(w, 0.96), l = 0.7 + (i * 5 % 4) * 0.36; m.teil(new THREE.ConeGeometry(0.17, l, 8).rotateX(PI), '#cfeeff', { pos: [x, y - l / 2 + 0.1, 0.55], unten: '#8fd4f8', art: 'eis' }); }
    for (const v of [-1, 1]) for (let i = 0; i < 5; i++) { const l = 2.6 - i * 0.38 + (i % 2) * 0.5; m.teil(new THREE.CylinderGeometry(0.06, 0.36 - i * 0.03, l, 6), i % 2 ? '#d6f3ff' : '#8fd4f8', { pos: [v * (b * 0.78 + i * 0.42 - 0.3), l * 0.4, 0.9 + (i % 3) * 0.35], rot: [0.1 * (i % 3), i, -v * (0.12 + i * 0.13)], unten: '#5fb4ea', flach: true, art: 'eis' }); }
  },
  // Schlitten mit Paketen
  schlitten(m) {
    for (const s of [-1, 1]) { m.balken([s * 0.42, 0.1, -0.95], [s * 0.42, 0.1, 0.8], 0.09, '#c9463c', 0.09, true); m.teil(new THREE.TorusGeometry(0.28, 0.045, 8, 14, PI * 0.9), '#c9463c', { pos: [s * 0.42, 0.38, 0.8], rot: [0, -PI / 2, 0], scale: [1, 1, 1] }); for (const z of [-0.7, 0.45]) m.rund(0.045, 0.045, 0.36, DUNKEL, [s * 0.42, 0.28, z]); }
    for (let i = 0; i < 5; i++) m.rundkasten(0.17, 0.06, 1.8, 0.02, i % 2 ? HOLZ : '#a87548', [(i - 2) * 0.2, 0.48, -0.1]); m.rundkasten(0.62, 0.5, 0.6, 0.06, '#4fa0a8', [-0.12, 0.76, -0.5]); m.kasten(0.64, 0.52, 0.12, '#ffd23c', [-0.12, 0.76, -0.5]); m.kasten(0.12, 0.52, 0.62, '#ffd23c', [-0.12, 0.76, -0.5]); m.rundkasten(0.46, 0.36, 0.46, 0.05, '#e5533d', [0.14, 0.69, 0.22]); m.kasten(0.48, 0.38, 0.09, '#fbf6ea', [0.14, 0.69, 0.22]); for (const v of [-1, 1]) m.kugel(0.1, '#ffd23c', [-0.12 + v * 0.11, 1.06, -0.5], [1.2, 0.7, 0.7]); m.kugel(0.4, '#fbfdff', [-0.12, 0.98, -0.62], [0.6, 0.14, 0.5]); m.balken([0, 0.3, 1.0], [0.5, 0.05, 1.9], 0.035, SEIL, 0.035, true);
  },
  // Skier stecken im Schnee
  skier(m) { [['#e5533d', -0.2, 0.12], ['#e5533d', 0.06, 0.02], ['#ffd23c', 0.42, -0.1], ['#ffd23c', 0.66, -0.2]].forEach(([f, x, r]) => { m.rundkasten(0.15, 1.75, 0.05, 0.02, f, [x, 0.8, 0], [0.08, 0, r]); m.kugel(0.09, f, [x - Math.sin(r) * 0.9, 1.68, 0.09], [0.85, 0.9, 0.5]); m.kasten(0.17, 0.2, 0.07, '#fbf6ea', [x, 0.8, 0.0], [0.08, 0, r]); }); m.kugel(0.6, '#fbfdff', [0.2, 0, 0], [1.3, 0.3, 0.8]); },
  // Kleine Kirche fürs Dorf in der Ferne
  kirche(m) {
    m.rundkasten(5, 5, 8, 0.1, '#f6ead2', [0, 2.5, 0], undefined, 0.86); for (const s of [-1, 1]) m.kasten(3.7, 0.4, 8.6, '#b5533c', [s * 1.4, 6.0, 0], [0, 0, -s * 0.72]); m.rundkasten(3, 9.5, 3, 0.1, '#fbf1dc', [0, 4.75, 4.6], undefined, 0.88); m.teil(new THREE.ConeGeometry(2.6, 5.4, 4).rotateY(PI / 4), '#a84a38', { pos: [0, 12.1, 4.6], flach: true }); m.kugel(0.3, GOLD, [0, 15, 4.6]); m.kasten(1.2, 2, 0.1, '#7a4f33', [0, 1, 6.12]); m.rund(0.7, 0.7, 0.1, '#4a5a78', [0, 7.4, 6.12], [PI / 2, 0, 0]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.kasten(0.1, 1.8, 0.8, '#5f7a9c', [s * 2.52, 2.8, (i - 1.2) * 2]);
  },
  // Schlanke Pappel (Ferne)
  pappel(m, d) { m.rund(0.2, 0.3, 2, DUNKEL, [0, 1, 0]); m.teil(new THREE.SphereGeometry(1, 14, 12), d.farbe || '#6f9a44', { pos: [0, 5.2, 0], scale: [1.15, 4.4, 1.15], unten: 0.6, art: 'laub' }); m.teil(new THREE.SphereGeometry(1, 12, 10), ton(d.farbe || '#6f9a44', 1.12), { pos: [0.35, 4.2, 0.3], scale: [1.0, 2.9, 1.0], unten: 0.7, art: 'laub' }); },
};
// Häuser und Scheune in der Ferne stehen auf dem Vorland. Sie benutzen die Bauten vom Hof
export const FERNBAU = {
  ...HOF, kirche: KULISSE.kirche, pappel: KULISSE.pappel,
  muehle(m, d, k) { // mit stehenden Flügeln
    const nix = { position: { set() {} }, rotation: {}, userData: {} }; HOF.muehle(m, d, new Proxy(k, { get: (o, n) => (n === 'stapel' ? { form() {}, neu: () => nix } : n === 'jedesBild' ? { push() {} } : n === 'ort' ? () => [0, 0] : o[n]) }));
    for (let i = 0; i < 4; i++) { const w = i / 4 * PI * 2 + 0.4, c = Math.cos(w), s = Math.sin(w), p = (x, y) => [x * c - y * s, 5.3 + x * s + y * c, 2.2]; m.kasten(0.16, 3.7, 0.1, DUNKEL, p(0, 1.85), [0, 0, w]); m.kasten(0.86, 2.7, 0.05, '#fdf6e6', p(0.46, 2.2), [0, 0, w]); }
  },
};
