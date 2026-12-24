// Kulisse: Schmuck, den eine Stimmung dazustellt (zier in stimmungen.js). Reine Optik ohne Kollision, immer außerhalb der Laufwege.
// Jede Bauweise bekommt den Maler (Ursprung steht schon), ihre Angaben und k mit hoehe(x, z). wimpelkette und dorf setzen ihre Orte selbst.
import * as THREE from 'three';
import { ton } from '../game/maler.js';
import { DEKO } from '../game/deko.js';
import { HOF } from '../game/bauten/hof.js';

const PI = Math.PI, HOLZ = '#8a5d39', DUNKEL = '#6b4629', SEIL = '#d9c59a', GOLD = '#f2bf3e', BUNT = ['#e5533d', '#ffd23c', '#4fb0a8', '#fbf6ea', '#f7a22e'];
const bogen = (a, b, tief, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t - tief * 4 * t * (1 - t), a[2] + (b[2] - a[2]) * t];
function laterne(m, x, y, z) { m.kegel(0.2, 0.18, DUNKEL, [x, y + 0.26, z]); m.art = 'licht'; m.kugel(0.15, '#ffd98a', [x, y + 0.05, z], [1, 1.15, 1]); m.art = undefined; m.rund(0.13, 0.13, 0.05, DUNKEL, [x, y - 0.13, z]); }

export const KULISSE = {
  // Ein Stück aus der Deko-Sammlung (deko.js) als reine Kulisse. form: Name dort
  deko(m, d) { DEKO[d.form].bau(m); },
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
    // Drei Bögen aus Eis hintereinander, nach innen dunkler, dazwischen Zapfen, ganz hinten leuchten Kristalle: So bekommt der Schlund Tiefe
    for (const [k, f1, f2] of [[2, '#2c62a4', '#3f7fc0'], [1, '#4f94cc', '#6cb2e0'], [0, '#8fcdee', '#b8e4f8']]) { const q = 0.93 - k * 0.2, z = 0.75 - k * 0.24; for (let i = 0; i <= 16; i++) { const w = i / 16 * PI, [x, y] = rand(w, q), g = (0.62 - k * 0.1) * (0.86 + (i * 7 % 5) * 0.08); m.brocken(g * 1.12, i % 2 ? f1 : f2, [x, y, z], [1.15, 1.0, 0.8], [i * 1.3, i * 2.1, i]); if (k < 2 && i > 2 && i < 14 && i % 2 === 0) { const l = 0.8 + (i * 5 % 4) * 0.28 - k * 0.2; m.teil(new THREE.ConeGeometry(0.15 - k * 0.03, l, 8).rotateX(PI), k ? '#8fc8ee' : '#d8f2ff', { pos: [x, y - g * 0.7 - l / 2 + 0.12, z + 0.12], art: 'eis' }); } } }
    for (let i = 0; i < 9; i++) { const v = (i / 8 - 0.5) * 2, l = 0.9 + (i * 5 % 4) * 0.34; m.teil(new THREE.CylinderGeometry(0.03, 0.2, l, 6), i % 2 ? '#7fd8ff' : '#5fb8f4', { pos: [v * b * 0.5, l * 0.4, 0.3 + (i % 2) * 0.14], rot: [0, i, -v * 0.3], unten: '#2f7fc8', art: 'licht' }); }
    for (let i = 0; i <= 13; i++) { const w = i / 13 * PI, [x, y] = rand(w, 1.12), g = 0.95 + (i * 7 % 5) * 0.16; m.brocken(g, F[i % 3], [x, y, 0.1 + (i % 2) * 0.25], [1.15, 0.9, 0.95], [i, i * 2, 0.3]); if (Math.sin(w) > 0.35) m.teil(new THREE.SphereGeometry(g, 18, 12), '#fbfdff', { pos: [x * 1.02, y + g * 0.62, 0.12 + (i % 2) * 0.25], scale: [1.22, 0.42, 1.02], unten: '#b4c8e8', art: 'schnee' }); }
    for (let i = 0; i < 11; i++) { const w = PI * (0.16 + 0.68 * i / 10), [x, y] = rand(w, 0.96), l = 0.7 + (i * 5 % 4) * 0.36; m.teil(new THREE.ConeGeometry(0.17, l, 8).rotateX(PI), '#cfeeff', { pos: [x, y - l / 2 + 0.1, 0.55], unten: '#8fd4f8', art: 'eis' }); }
    for (const v of [-1, 1]) for (let i = 0; i < 5; i++) { const l = 2.6 - i * 0.38 + (i % 2) * 0.5; m.teil(new THREE.CylinderGeometry(0.06, 0.36 - i * 0.03, l, 6), i % 2 ? '#d6f3ff' : '#8fd4f8', { pos: [v * (b * 0.78 + i * 0.42 - 0.3), l * 0.4, 0.9 + (i % 3) * 0.35], rot: [0.1 * (i % 3), i, -v * (0.12 + i * 0.13)], unten: '#5fb4ea', flach: true, art: 'eis' }); }
  },
  // Gefrorener Wasserfall in Stufen: An jeder Kante hängt ein Vorhang aus Eiszapfen senkrecht herab. x, z: Mitte der Oberkante, hang: [dx, dz] bergab, b: Breite, l: Länge in der Karte, stufen
  eisfall(m, d, k) {
    m.ab(); const [hx, hz] = d.hang, b = d.b || 6, l = d.l || 7, T = d.stufen || 4, rau = (i, s) => { const v = Math.sin(i * 127.1 + s * 311.7) * 43758.5; return v - Math.floor(v); }, F = ['#d3effa', '#b4dff2', '#e8f7fd', '#a0d3ec', '#c4e8f6'];
    const ort = (q, s, vor) => { const x = d.x - hz * q + hx * s, z = d.z + hx * q + hz * s; return [x + hx * vor, k.hoehe(x, z), z + hz * vor]; };
    if (d.strang !== 0) { const n = Math.round(b * 2.1), punkt = (q, s, vor) => { const x = d.x - hz * q + hx * s, z = d.z + hx * q + hz * s, h = k.hoehe(x, z), a = Math.min(3.5, Math.max(0.3, k.hoehe(x - hx * 0.5, z - hz * 0.5) - k.hoehe(x + hx * 0.5, z + hz * 0.5))), w = Math.hypot(1, a); return new THREE.Vector3(x + hx * vor * a / w, h + vor / w, z + hz * vor * a / w); };
      for (let i = 0; i < n; i++) { const q = ((i + 0.5) / n - 0.5) * b * 0.9, mitte = 1 - Math.abs(q) / b, bis = l * Math.min(1, 0.45 + mitte * (0.4 + rau(i, 13) * 0.5)), dick = 0.42 + rau(i, 14) * 0.34, vor = 0.85 + rau(i, 15) * 0.45, voll = bis > l * 0.95, P = []; for (let j = 0; j <= 9; j++) P.push(punkt(q * (1 + 0.14 * j / 9), bis * j / 9, vor));
        const kurve = new THREE.CatmullRomCurve3(P), g = new THREE.TubeGeometry(kurve, 34, 1, 9, false), o = g.attributes.position, c = new THREE.Vector3(); for (let v = 0; v < o.count; v++) { const h = Math.floor(v / 10) / 34; kurve.getPointAt(h, c); const r = dick * (voll ? 0.85 + h * 0.6 : Math.max(0.03, 1 - h ** 3.2)) * (1 + 0.2 * Math.sin(h * 21 + i * 2.3) + 0.1 * Math.sin(h * 47 + i)); o.setXYZ(v, c.x + (o.getX(v) - c.x) * r, c.y + (o.getY(v) - c.y) * r, c.z + (o.getZ(v) - c.z) * r); } g.computeVertexNormals(); m.teil(g, F[i % 5], { pos: [i % 4 * 0.02, 0, i % 3 * 0.02], unten: ton(F[i % 5], 0.8), art: 'eis' }); }
      // Oben quillt der Fall unter dicken Schneekissen hervor, an den Seiten fassen ihn runde Felsen ein
      for (let i = 0; i < 6; i++) { const p = punkt(((i + 0.5) / 6 - 0.5) * b * 1.12, 0.05, 0.75); m.teil(new THREE.SphereGeometry(1, 18, 12), '#fbfdff', { pos: [p.x, p.y + 0.12, p.z], rot: [0, i, 0], scale: [0.95 + rau(i, 21) * 0.35, 0.6 + rau(i, 22) * 0.22, 0.95 + rau(i, 23) * 0.3], unten: '#c4d6f0', art: 'schnee' }); }
      for (const s of [-1, 1]) for (let i = 0; i < 4; i++) { const p = punkt(s * b * (0.56 + rau(i, 24) * 0.08), l * (0.06 + i * 0.27), 0.35), r = 0.95 + rau(i + s, 25) * 0.4; m.teil(new THREE.SphereGeometry(r, 14, 10), ['#9aa6be', '#a8a6aa', '#8f9ab2'][i % 3], { pos: [p.x, p.y, p.z], rot: [i, s, i * 2], scale: [1, 0.78, 0.9], art: 'stein' }); m.teil(new THREE.SphereGeometry(r * 0.9, 14, 8), '#fbfdff', { pos: [p.x, p.y + r * 0.42, p.z], scale: [1, 0.42, 0.95], unten: '#c4d6f0', art: 'schnee' }); } }
    for (let t = 0; t < T; t++) { const s0 = l * t / T, breit = b * (0.62 + 0.38 * Math.sin((t + 1) / T * 2.2)), n = Math.round(breit * 2.3), fall = ort(0, s0, 0)[1] - ort(0, l * (t + 1) / T, 0)[1];
      for (let i = 0; i < n; i++) { const nr = i + t * 40, q = ((i + 0.5) / n - 0.5) * breit + (rau(nr, 1) - 0.5) * 0.25 + Math.sin(t * 2.1) * 0.5, rand = 1 - Math.abs((i + 0.5) / n - 0.5) * 1.3, vor = d.vor ?? 1.15, [x, y, z] = ort(q, s0 + 0.12, vor + rau(nr, 2) * 0.35), lang = Math.max(1, fall * (0.62 + rau(nr, 3) * 0.75) * rand), r = 0.24 + rau(nr, 4) * 0.2;
        const g = new THREE.CylinderGeometry(1, 1, 1, 9, 12, false), o = g.attributes.position; for (let v = 0; v < o.count; v++) { const h = 0.5 - o.getY(v), w = r * Math.pow(1 - h, 0.62) * (1 + 0.16 * Math.sin(h * 17 + nr * 2.3)) + 0.012; o.setXYZ(v, o.getX(v) * w + Math.sin(h * 5 + nr) * 0.05, -h * lang, o.getZ(v) * w); } g.computeVertexNormals(); m.teil(g, F[nr % 5], { pos: [x, y + 0.15, z], unten: ton(F[nr % 5], 0.84), art: 'eis' });
        m.teil(new THREE.SphereGeometry(1, 14, 10), F[(nr + 2) % 5], { pos: [x - hx * 0.55, y + 0.05, z - hz * 0.55], scale: [0.62 + r * 0.6, 0.42 + r * 0.5, 0.62 + r * 0.6], art: 'eis' }); if (i % 2 === 0 && t !== 1) m.teil(new THREE.SphereGeometry(1, 16, 10), '#fbfdff', { pos: [x - hx * 0.75, y + 0.42, z - hz * 0.75], scale: [0.95, 0.34 + rau(nr, 5) * 0.12, 0.95], unten: '#c4d6f0', art: 'schnee' }); } }
    for (let i = 0; i < 5; i++) { const [x, y, z] = ort((i - 2) * b * 0.17, l, 0.6); m.teil(new THREE.SphereGeometry(0.75 + rau(i, 6) * 0.4, 16, 10), i % 2 ? '#e4f6ff' : '#fbfdff', { pos: [x, y, z], scale: [1.25, 0.5, 1.25], unten: '#9fd6f4', art: i % 2 ? 'eis' : 'schnee' }); }
  },
  // Lianen, die über eine Felskante hängen. x, z: Mitte der Kante, hang: [dx, dz] zum Abgrund, b: Breite
  lianen(m, d, k) {
    m.ab(); const L = Math.hypot(...d.hang), hx = d.hang[0] / L, hz = d.hang[1] / L, n = Math.round(d.b * 1.7), rau = (i, s) => { const v = Math.sin(i * 91.7 + s * 47.3 + d.x) * 43758.5; return v - Math.floor(v); }, G = ['#5fa63f', '#7cc24c', '#4c8f3c'];
    for (let i = 0; i < n; i++) { const q = ((i + rau(i, 1)) / n - 0.5) * d.b, x = d.x - hz * q, z = d.z + hx * q; let o = -1.6, y0 = -Infinity; for (let s = -1.6; s < 1; s += 0.2) { const h = k.hoehe(x + hx * s, z + hz * s); if (h > y0 - 0.12) { y0 = Math.max(h, y0); o = s; } } // hier bricht der Boden ab
      const l = 1.6 + rau(i, 2) * 2.6, aus = 0.55 + rau(i, 3) * 0.35, P = [[-0.7, 0.05], [0, 0.12], [aus * 0.8, -0.25], [aus + 0.1, -l * 0.5], [aus, -l]].map(([s, h]) => new THREE.Vector3(x + hx * (o + s) - hz * 0.12 * Math.sin(h * 3 + i), y0 + h, z + hz * (o + s) + hx * 0.12 * Math.sin(h * 3 + i))), kurve = new THREE.CatmullRomCurve3(P); m.teil(new THREE.TubeGeometry(kurve, 18, 0.035, 5, false), '#4a7a34', { art: 'laub' });
      const zahl = Math.round(l * 5); for (let j = 1; j <= zahl; j++) { const p = kurve.getPointAt(j / zahl), v = j % 2 ? 1 : -1, g = 0.17 + rau(i * 31 + j, 4) * 0.12; m.teil(new THREE.SphereGeometry(g, 8, 6), G[(i + j) % 3], { pos: [p.x - hz * v * g * 0.8 + hx * 0.08, p.y, p.z + hx * v * g * 0.8 + hz * 0.08], rot: [0.5, Math.atan2(hx, hz), v * 0.7], scale: [1, 0.62, 0.22], unten: 0.75, art: 'blatt' }); } }
  },
  // Kleine Sandburg mit Muscheln, Fähnchen, Eimer und Schaufel
  sandburg(m) {
    const S1 = '#dcc48e', S2 = '#cfb57c', turm = (x, z, r, h) => { m.teil(new THREE.CylinderGeometry(r * 0.86, r * 1.08, h, 18), S1, { pos: [x, h / 2, z], unten: 0.84 }); m.rund(r * 1.0, r * 0.9, 0.07, S2, [x, h, z]); for (let i = 0; i < 7; i++) { const w = i / 7 * PI * 2; m.rundkasten(r * 0.42, 0.09, r * 0.3, 0.02, S1, [x + Math.sin(w) * r * 0.82, h + 0.07, z + Math.cos(w) * r * 0.82], [0, w, 0]); } };
    m.teil(new THREE.SphereGeometry(1, 22, 12), S2, { pos: [0, -0.06, 0], scale: [0.98, 0.2, 0.86] }); for (const [x, z] of [[-0.5, -0.36], [0.5, -0.36], [-0.5, 0.36], [0.5, 0.36]]) turm(x, z, 0.17, 0.42); turm(0, -0.05, 0.27, 0.72); for (const [x, z, b, t] of [[0, 0.38, 0.8, 0.13], [0, -0.38, 0.8, 0.13], [0.52, 0, 0.13, 0.6], [-0.52, 0, 0.13, 0.6]]) m.rundkasten(b, 0.32, t, 0.04, S1, [x, 0.14, z], undefined, 0.86);
    m.rund(0.09, 0.09, 0.04, '#8f7446', [0, 0.17, 0.45], [PI / 2, 0, 0]); m.kasten(0.18, 0.13, 0.04, '#8f7446', [0, 0.1, 0.45]); for (const [x, y, f] of [[-0.3, 0.22, '#f6d9cf'], [0.3, 0.22, '#fbf3e6'], [-0.17, 0.3, '#e9b9ae'], [0.17, 0.3, '#fbf3e6']]) m.kugel(0.05, f, [x, y, 0.45], [1, 0.8, 0.5]);
    m.rund(0.012, 0.012, 0.42, HOLZ, [0, 0.98, -0.05]); m.teil(new THREE.ConeGeometry(0.11, 0.24, 3).rotateZ(-PI / 2), '#e5533d', { pos: [0.12, 1.09, -0.05], scale: [1, 1, 0.14], art: 'stoff' });
    m.teil(new THREE.CylinderGeometry(0.19, 0.14, 0.3, 20, 1, true), '#3f7fc0', { pos: [1.02, 0.15, 0.34], rot: [0, 0, 0.1] }); m.ring(0.19, 0.022, '#fbf6ea', [1.0, 0.3, 0.34], [PI / 2, 0.1, 0]); m.rund(0.165, 0.16, 0.03, S2, [1.01, 0.25, 0.34]); m.balken([0.86, 0.02, 0.72], [1.24, 0.07, 0.86], 0.035, '#ffd23c', 0.035, true); m.rundkasten(0.16, 0.025, 0.2, 0.01, '#ffd23c', [0.78, 0.03, 0.69], [0.1, 1.2, 0]);
  },
  // Baumscheibe als Tritt im Gras
  baumscheibe(m) { m.teil(new THREE.CylinderGeometry(1, 1.06, 0.26, 30), '#6b4a30', { pos: [0, 0.02, 0], scale: [1, 1, 0.92], unten: 0.7, art: 'holz' }); m.teil(new THREE.CylinderGeometry(0.9, 0.9, 0.03, 30), '#b98a58', { pos: [0, 0.155, 0], scale: [1, 1, 0.92], art: 'holz' }); for (const r of [0.24, 0.46, 0.68]) m.teil(new THREE.TorusGeometry(r, 0.018, 6, 30).rotateX(PI / 2), '#94683e', { pos: [0.04, 0.166, 0.02], scale: [1, 0.6, 0.92], art: 'holz' }); },
  // Weg aus alten Planken. punkte: [[x, z], ...]
  bohlenweg(m, d, k) {
    m.ab(); let n = 0; for (let i = 0; i < d.punkte.length - 1; i++) { const [a, b] = d.punkte[i], [c, e] = d.punkte[i + 1], l = Math.hypot(c - a, e - b), w = Math.atan2(c - a, e - b), z = Math.round(l / 0.3); for (let j = 0; j < z; j++) { const t = (j + 0.5) / z, x = a + (c - a) * t, q = b + (e - b) * t, s = (n++ * 37 % 11) / 11 - 0.5; m.rundkasten(1.5 + s * 0.22, 0.06, 0.24, 0.02, ton('#a08b6c', 0.86 + (n * 5 % 7) * 0.045), [x + Math.cos(w) * s * 0.1, k.hoehe(x, q) + 0.035, q - Math.sin(w) * s * 0.1], [0, w + s * 0.09, s * 0.03]); } }
  },
  // Dünenzaun aus verwitterten Latten, an Drähten aufgefädelt. punkte: [[x, z], ...]
  duenenzaun(m, d, k) {
    m.ab(); let n = 0, alt = null; for (let i = 0; i < d.punkte.length - 1; i++) { const [a, b] = d.punkte[i], [c, e] = d.punkte[i + 1], l = Math.hypot(c - a, e - b), w = Math.atan2(c - a, e - b), z = Math.round(l / 0.17); for (let j = 0; j < z; j++, n++) { const t = j / z, s = Math.sin(n * 12.9) * 0.5, x = a + (c - a) * t + Math.sin(n * 0.31) * 0.08, q = b + (e - b) * t + Math.cos(n * 0.27) * 0.08, y = k.hoehe(x, q), pf = n % 9 === 0, h = pf ? 1.05 : 0.78 + s * 0.16; if (pf) m.rund(0.05, 0.06, h + 0.2, '#8a7a64', [x, y + h / 2 - 0.1, q], [s * 0.1, 0, s * 0.12]); else if (n % 23 !== 7) m.rundkasten(0.025, h, 0.075, 0.01, ton('#a99a84', 0.84 + (n * 5 % 7) * 0.05), [x, y + h / 2 - 0.08, q], [s * 0.12, w, s * 0.1]); const o = [x, y, q]; if (alt) for (const v of [0.24, 0.56]) m.balken([alt[0], alt[1] + v, alt[2]], [o[0], o[1] + v, o[2]], 0.014, '#5f5a52', 0.014, true); alt = o; } }
  },
  // Fischernetz mit Korkschwimmern, Tauring und Krabbenkorb
  fischernetz(m) {
    const P = (u, v) => [(u - 0.5) * 2.1 + Math.sin(v * 5) * 0.1, 0.05 + 0.1 * Math.max(0, Math.sin(u * 6.3 + v * 3)) * Math.sin(v * PI), (v - 0.5) * 1.3 + Math.sin(u * 7) * 0.09]; for (let i = 0; i <= 13; i++) for (let j = 0; j < 9; j++) { m.balken(P(i / 13, j / 9), P(Math.min(1, (i + 1) / 13), (j + 1) / 9), 0.017, '#5f7f78', 0.017, true); m.balken(P(i / 13, j / 9), P(Math.max(0, (i - 1) / 13), (j + 1) / 9), 0.017, '#6f8f84', 0.017, true); } for (let i = 0; i < 8; i++) { const p = P(i / 7, 0); m.kapsel(0.075, 0.09, i % 3 ? '#e08a3c' : '#fbf6ea', [p[0], 0.1, p[2]], [0, 0.3 * i, PI / 2]); }
    for (let i = 0; i < 4; i++) m.ring(0.3 - (i % 2) * 0.05, 0.035, SEIL, [1.55, 0.06 + i * 0.055, 0.2], [PI / 2, 0, 0]);
    m.rundkasten(0.8, 0.05, 0.52, 0.02, HOLZ, [-1.5, 0.08, -0.1], [0, 0.3, 0]); for (let i = 0; i < 6; i++) m.teil(new THREE.TorusGeometry(0.25, 0.022, 6, 18, PI), i % 5 ? '#c79a62' : HOLZ, { pos: [-1.5 + (i - 2.5) * 0.145 * Math.cos(0.3), 0.1, -0.1 - (i - 2.5) * 0.145 * Math.sin(0.3)], rot: [0, 0.3 + PI / 2, 0], scale: [1, 1.25, 1] }); for (const v of [-0.6, 0, 0.6]) m.balken([-1.86 + 0.25 * Math.sin(v) * 0.3, 0.1 + Math.cos(v) * 0.31, 0.01 + Math.sin(v) * 0.25], [-1.14 + 0.25 * Math.sin(v) * 0.3, 0.1 + Math.cos(v) * 0.31, -0.21 + Math.sin(v) * 0.25], 0.03, HOLZ, 0.03, true);
  },
  // Gestreiftes Strandtuch mit Korb, Buch und Sonnenhut
  strandtuch(m, d, k) {
    m.art = 'stoff'; const w = (d.dreh || 0) * PI / 180, g = d.gr || 1, cw = Math.cos(w), sw = Math.sin(w), h0 = k.hoehe(d.x, d.z), falte = (x, z) => (k.hoehe(d.x + (x * cw + z * sw) * g, d.z + (z * cw - x * sw) * g) - h0) / g + 0.035 + 0.014 * Math.sin(x * 5.2 + z * 3.1) + 0.01 * Math.sin(z * 9 - x * 4); // schmiegt sich an den Sand
    for (let i = 0; i < 9; i++) { const q = new THREE.BoxGeometry(0.222, 0.022, 1.34, 5, 1, 24), p = q.attributes.position; for (let j = 0; j < p.count; j++) { const x = p.getX(j) + (i - 4) * 0.22; p.setY(j, p.getY(j) + falte(x, p.getZ(j))); } q.computeVertexNormals(); m.teil(q, i % 2 ? '#fbf6ea' : '#d9564a', { pos: [(i - 4) * 0.22, 0, 0] }); } for (const s of [-1, 1]) for (let j = 0; j < 14; j++) m.kapsel(0.011, 0.07, '#fbf6ea', [s * 1.03, falte(s * 1.03, (j - 6.5) * 0.098), (j - 6.5) * 0.098], [0, 0, PI / 2]); m.art = undefined; const auf = (x, z) => m.ab(d.x, h0 - 0.1 + (d.auf || 0) + (falte(x, z) - 0.035) * g, d.z, w, g); auf(-0.62, -0.3);
    m.teil(new THREE.CylinderGeometry(0.24, 0.19, 0.24, 20), '#b98350', { pos: [-0.62, 0.17, -0.3], scale: [1.25, 1, 0.85], unten: 0.8, art: 'stroh' }); for (let i = 0; i < 3; i++) m.ring(0.225 + i * 0.006, 0.014, '#8a5d39', [-0.62, 0.1 + i * 0.08, -0.3], [PI / 2, 0, 0]); m.teil(new THREE.TorusGeometry(0.23, 0.02, 8, 20, PI), '#8a5d39', { pos: [-0.62, 0.28, -0.3], scale: [1.2, 1, 1] }); m.kugel(0.1, '#e5533d', [-0.72, 0.31, -0.27]); m.kugel(0.095, '#f2bf3e', [-0.53, 0.31, -0.32]); m.kugel(0.17, '#fbf6ea', [-0.6, 0.27, -0.38], [1, 0.5, 0.6]);
    auf(0.42, 0.12); m.teil(new THREE.CylinderGeometry(0.31, 0.33, 0.022, 26), '#ecd08a', { pos: [0.42, 0.075, 0.12], rot: [0.06, 0, 0.05], art: 'stroh' }); m.teil(new THREE.SphereGeometry(0.17, 20, 12), '#f2da9a', { pos: [0.42, 0.09, 0.12], scale: [1, 0.85, 1], art: 'stroh' }); m.ring(0.168, 0.02, '#3f7fc0', [0.42, 0.115, 0.12], [PI / 2, 0, 0]);
    auf(-0.05, 0.3); m.rundkasten(0.26, 0.05, 0.34, 0.015, '#3f7f86', [-0.05, 0.085, 0.3], [0, 0.4, 0]); m.rundkasten(0.22, 0.012, 0.02, 0.004, GOLD, [-0.05, 0.113, 0.25], [0, 0.4, 0]);
  },
  // Kleine Insel mit Leuchtturm am Horizont
  leuchtinsel(m) {
    for (let i = 0; i < 16; i++) { const w = i * 2.4, r = Math.sqrt(i / 16) * 6.5; m.brocken(1.9 + (i * 7 % 5) * 0.35, ['#8a8f94', '#767c84', '#9a9c9c'][i % 3], [Math.sin(w) * r * 1.5, 0.2, Math.cos(w) * r * 0.8], [1.3, 0.8, 1.1], [i, i * 2, 0]); } m.teil(new THREE.SphereGeometry(1, 24, 14), '#8fa06a', { pos: [0, 0.7, 0], scale: [7.4, 1.9, 4.4], unten: 0.8 });
    for (let i = 0; i < 5; i++) m.rund(1.28 - (i + 1) * 0.1, 1.28 - i * 0.1, 2.05, i % 2 ? '#fbf6ea' : '#d14a3e', [0, 3.2 + i * 2, 0], undefined, 0.9); m.rund(1.25, 1.1, 0.28, '#5a6470', [0, 12.3, 0]); m.ring(1.2, 0.05, '#fbf6ea', [0, 13, 0], [PI / 2, 0, 0]); for (let i = 0; i < 10; i++) m.rund(0.035, 0.035, 0.7, '#fbf6ea', [Math.sin(i * 0.628) * 1.2, 12.7, Math.cos(i * 0.628) * 1.2]); m.art = 'licht'; m.rund(0.62, 0.62, 1.2, '#ffe09a', [0, 13.1, 0]); m.art = undefined; m.kegel(1.0, 0.9, '#d14a3e', [0, 14.2, 0]); m.kugel(0.16, GOLD, [0, 14.75, 0]);
    m.rundkasten(3, 1.8, 2.2, 0.1, '#fbf1dc', [-3.2, 2.9, 0.2], undefined, 0.88); for (const s of [-1, 1]) m.kasten(3.4, 0.22, 1.6, '#b5533c', [-3.2, 4.2, 0.2 + s * 0.62], [s * 0.72, 0, 0]); m.kasten(0.5, 1, 0.06, '#5f7a9c', [-3.2, 2.7, 1.32]);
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
    m.rundkasten(5, 5, 8, 0.1, '#f6ead2', [0, 2.5, 0], undefined, 0.86); for (const s of [-1, 1]) m.kasten(3.7, 0.4, 8.6, '#b5533c', [s * 1.4, 6.0, 0], [0, 0, -s * 0.72]); m.rundkasten(3, 9.5, 3, 0.1, '#fbf1dc', [0, 4.74, 4.6], undefined, 0.88); m.teil(new THREE.ConeGeometry(2.6, 5.4, 4).rotateY(PI / 4), '#a84a38', { pos: [0, 12.1, 4.6], flach: true }); m.kugel(0.3, GOLD, [0, 15, 4.6]); m.kasten(1.2, 2, 0.1, '#7a4f33', [0, 1, 6.12]); m.rund(0.7, 0.7, 0.1, '#4a5a78', [0, 7.4, 6.12], [PI / 2, 0, 0]); for (const s of [-1, 1]) for (let i = 0; i < 3; i++) m.kasten(0.1, 1.8, 0.8, '#5f7a9c', [s * 2.52, 2.8, (i - 1.2) * 2]);
  },
  // Gewächshaus: weiße Sprossen, helles Glas, drinnen grünt es
  gewaechshaus(m) {
    const W = '#f6f2e6', B = 8, T = 4, H = 2.5, D = 1.7; m.rundkasten(B + 0.3, 0.7, T + 0.3, 0.08, '#b0665a', [0, 0.2, 0], undefined, 0.8); m.kasten(B - 0.5, 0.3, T - 0.5, '#6b4a34', [0, 0.6, 0]);
    for (let i = 0; i < 22; i++) m.kugel(0.42 + (i % 3) * 0.12, ['#7fbf4c', '#5fa644', '#97cc5a'][i % 3], [(i % 11 - 5) * 0.68, 1.1 + (i % 4) * 0.22, i < 11 ? 0.8 : -0.8], undefined, 0.7); for (let i = 0; i < 10; i++) m.kugel(0.15, '#e8452c', [(i - 4.5) * 0.74, 1.5 + (i % 3) * 0.24, 1.22]);
    m.art = 'eis'; for (const s of [-1, 1]) { m.kasten(B, 0.05, Math.hypot(T / 2, D) + 0.1, '#cfeaf2', [0, H + D / 2, s * T / 4], [s * Math.atan2(D, T / 2), 0, 0]); } m.art = undefined;
    for (let i = 0; i <= 8; i++) { const x = -B / 2 + i * B / 8; for (const s of [-1, 1]) { m.kasten(0.11, H, 0.11, W, [x, H / 2 + 0.3, s * T / 2]); m.balken([x, H + 0.05, s * (T / 2 + 0.06)], [x, H + D + 0.05, 0], 0.11, W); } } for (const y of [1.6, H]) for (const s of [-1, 1]) m.kasten(B + 0.2, 0.11, 0.13, W, [0, y, s * T / 2]); m.kasten(B + 0.3, 0.16, 0.2, W, [0, H + D + 0.08, 0]);
    for (const s of [-1, 1]) { for (const z of [-1.4, -0.7, 0.7, 1.4]) m.kasten(0.1, H + D * (1 - Math.abs(z) / 2), 0.1, W, [s * B / 2, (H + D * (1 - Math.abs(z) / 2)) / 2 + 0.2, z]); m.kasten(0.12, H + D, 0.12, W, [s * B / 2, (H + D) / 2, 0]); }
  },
  // Holzkübel voller Blumen
  blumenkuebel(m, d) {
    m.rund(0.62, 0.48, 0.66, '#9a6a3e', [0, 0.33, 0], undefined, 0.75); for (const y of [0.16, 0.52]) m.ring(0.53 + y * 0.13, 0.035, '#5d5a64', [0, y, 0], [PI / 2, 0, 0]); m.rund(0.55, 0.55, 0.06, '#5a3d28', [0, 0.65, 0]);
    for (let i = 0; i < 16; i++) { const w = i * 2.4, r = Math.sqrt(i / 16) * 0.56; m.teil(new THREE.IcosahedronGeometry(0.2, 1), ['#5f9a40', '#76b04c', '#4f8a3c'][i % 3], { pos: [Math.sin(w) * r, 0.78 + (1 - r) * 0.2, Math.cos(w) * r], scale: [1.1, 0.8, 1.1], art: 'laub' }); }
    const F = d.farben || ['#ffffff', '#ff9ac8', '#ffd23c', '#b89af0']; for (let i = 0; i < 18; i++) { const w = i * 2.4 + 0.5, r = Math.sqrt((i + 0.5) / 18) * 0.62, x = Math.sin(w) * r, z = Math.cos(w) * r, y = 1.12 - r * 0.42 + (i % 3) * 0.05; for (let j = 0; j < 6; j++) { const q = j * 1.047; m.teil(new THREE.SphereGeometry(0.075, 7, 5), F[i % F.length], { pos: [x + Math.sin(q) * 0.085, y, z + Math.cos(q) * 0.085], scale: [1, 0.4, 1], art: 'bluete' }); } m.kugel(0.05, F[i % F.length] === '#ffd23c' ? '#c9742e' : '#ffc93a', [x, y + 0.03, z]); }
  },
  // Schlanke Pappel (Ferne)
  pappel(m, d) {
    const f = d.farbe || '#6f9a44'; m.rund(0.2, 0.3, 2, DUNKEL, [0, 1, 0]); for (let i = 0; i < 78; i++) { const y = (i + 0.5) / 78, w = i * 2.4, r = Math.sin(Math.pow(y, 0.72) * PI) * 0.96 + 0.05, g = 0.46 - y * 0.17 + (i * 7 % 5) * 0.03; m.teil(new THREE.IcosahedronGeometry(g, 1), ton(f, 0.86 + (i * 3 % 7) * 0.05), { pos: [Math.sin(w) * r, 1.2 + y * 8.2, Math.cos(w) * r], scale: [0.95, 1.5, 0.95], unten: 0.66, art: 'laub' }); }
  },
};
// Häuser und Scheune in der Ferne stehen auf dem Vorland. Sie benutzen die Bauten vom Hof
export const FERNBAU = {
  ...HOF, kirche: KULISSE.kirche, pappel: KULISSE.pappel,
  muehle(m, d, k) { // mit stehenden Flügeln
    const nix = { position: { set() {} }, rotation: {}, userData: {} }; HOF.muehle(m, d, new Proxy(k, { get: (o, n) => (n === 'stapel' ? { form() {}, neu: () => nix } : n === 'jedesBild' ? { push() {} } : n === 'ort' ? () => [0, 0] : o[n]) }));
    for (let i = 0; i < 4; i++) { const w = i / 4 * PI * 2 + 0.4, c = Math.cos(w), s = Math.sin(w), p = (x, y) => [x * c - y * s, 5.3 + x * s + y * c, 2.2]; m.kasten(0.16, 3.7, 0.1, DUNKEL, p(0, 1.85), [0, 0, w]); m.kasten(0.86, 2.7, 0.05, '#fdf6e6', p(0.46, 2.2), [0, 0, w]); }
  },
};
