// Aussehen der Blöcke ("bloecke" in den Level-Dateien). Jeder Stil bekommt einen Maler mit dem Ursprung in der Mitte
// der Oberseite und s = { b, t, d (Breite, Tiefe, Dicke), rund (Radius r statt b, t), z() (Zufall 0..1), pal (Farben), farbe }.
import * as THREE from 'three';
import { ton, misch } from './maler.js';
import { kunst } from './bau.js';

const PI = Math.PI;
export const HOLZ = '#a0703f', HOLZ_HELL = '#c89459', HOLZ_DUNKEL = '#76502f', STEIN = '#b9b2a3', WEISS = '#f6f0e2';

const seiten = (s) => (s.rund ? 2 * PI * s.r : 2 * (s.b + s.t));
// Punkt auf dem Rand, l = 0..1: [x, z, Winkel nach außen]
function rand(s, l) {
  if (s.rund) { const w = l * PI * 2; return [Math.sin(w) * s.r, Math.cos(w) * s.r, w]; }
  let d = l * 2 * (s.b + s.t);
  if (d < s.b) return [d - s.b / 2, s.t / 2, 0]; d -= s.b;
  if (d < s.t) return [s.b / 2, s.t / 2 - d, PI / 2]; d -= s.t;
  if (d < s.b) return [s.b / 2 - d, -s.t / 2, PI]; d -= s.b;
  return [-s.b / 2, d - s.t / 2, -PI / 2];
}
function koerper(m, s, farbe, { y = 0, d = s.d, mehr = 0, unten, oben = 1, unter = 1 } = {}) {
  if (s.rund) m.rund((s.r + mehr) * oben, (s.r + mehr) * unter, d, farbe, [0, y - d / 2, 0], undefined, unten);
  else m.kasten(s.b + mehr * 2, d, s.t + mehr * 2, farbe, [0, y - d / 2, 0], undefined, unten);
}

// Boden-Block: weiche Oberkante (Gras, Schnee, Sand), Fels darunter
function erdblock(m, s, gras, fels, { lippe = 0.28, zotten = true } = {}) {
  const f = fels[Math.floor(s.z() * fels.length)];
  koerper(m, s, f, { y: -0.12, d: Math.max(0.2, s.d - 0.12), unten: 0.62, unter: s.rund ? (s.schwebt ? 0.45 : 1.08) : 1 });
  if (s.rund) { m.rund(s.r + 0.02, s.r + 0.1, 0.12, gras, [0, -0.06, 0]); m.rund(s.r + 0.1, s.r + 0.02, lippe - 0.12, ton(gras, 0.86), [0, -0.12 - (lippe - 0.12) / 2, 0]); }
  else m.rundkasten(s.b + 0.16, lippe, s.t + 0.16, 0.1, gras, [0, -lippe / 2, 0], undefined, 0.84);
  const n = zotten ? Math.min(40, Math.round(seiten(s) / 0.85)) : 0;
  for (let i = 0; i < n; i++) {
    const [x, z, w] = rand(s, (i + s.z() * 0.7) / n), l = 0.2 + s.z() * 0.32;
    m.kegel(0.16 + s.z() * 0.1, l, ton(gras, 0.86), [x + Math.sin(w) * 0.03, -lippe - l / 2 + 0.05, z + Math.cos(w) * 0.03], [PI, 0, 0]);
  }
  // ein paar Steine schauen aus der Wand
  const k = s.d > 1 ? Math.min(14, Math.round(seiten(s) * Math.min(4, s.d) / 9)) : 0;
  for (let i = 0; i < k; i++) {
    const [x, z] = rand(s, s.z()), y = -0.6 - s.z() * (Math.min(s.d, 6) - 0.9), r = 0.16 + s.z() * 0.26;
    m.brocken(r, ton(fels[i % fels.length], 1.12), [x * 0.99, y, z * 0.99], [1.2, 0.8, 1.2], [s.z() * 3, s.z() * 3, 0]);
  }
}

function bretter(m, s, hell, dunkel, dicke = 0.12) {
  const n = Math.max(2, Math.round((s.rund ? s.r * 2 : s.t) / 0.42)), tiefe = s.rund ? s.r * 2 : s.t;
  for (let i = 0; i < n; i++) {
    const z = -tiefe / 2 + (i + 0.5) * (tiefe / n);
    const b = s.rund ? 2 * Math.sqrt(Math.max(0.02, s.r * s.r - z * z)) : s.b;
    m.kasten(b, dicke, tiefe / n - 0.04, i % 2 ? hell : ton(hell, 0.9), [(s.z() - 0.5) * 0.05, -dicke / 2, z]);
  }
  void dunkel;
}

export const STILE = {
  // ---------- Natur ----------
  wiese(m, s) { erdblock(m, s, s.farbe || s.pal.kante || s.pal.wiese[1], s.pal.fels); },
  sand(m, s) { erdblock(m, s, s.farbe || '#eed9a0', ['#c9a56e', '#b8935e'], { zotten: false }); },
  schnee(m, s) { erdblock(m, s, '#ffffff', ['#8f98a8', '#7e8798', '#a2abb9']); },
  erde(m, s) { erdblock(m, s, s.farbe || '#9c7046', ['#7a5335', '#6b472d']); },
  fels(m, s) {
    const f = s.farbe || s.pal.fels[Math.floor(s.z() * s.pal.fels.length)];
    if (s.rund && kunst) m.teil(kunst.felsturm(s.r, s.r * (s.schwebt ? 0.5 : 1.12), s.d), f, { pos: [0, -s.d / 2, 0], unten: 0.7, art: 'stein' });
    else if (s.rund) m.teil(new THREE.CylinderGeometry(s.r, s.r * (s.schwebt ? 0.5 : 1.12), s.d, Math.max(7, Math.round(s.r * 5)), Math.max(1, Math.round(s.d / 2))), f, { pos: [0, -s.d / 2, 0], unten: 0.7, flach: true });
    else m.rundkasten(s.b, s.d, s.t, 0.16, f, [0, -s.d / 2, 0], undefined, 0.68);
    const k = Math.min(10, Math.round(seiten(s) * Math.min(3, s.d) / 8));
    for (let i = 0; i < k; i++) { const [x, z] = rand(s, s.z()); m.brocken(0.25 + s.z() * 0.3, ton(f, 0.9 + s.z() * 0.25), [x * 0.98, -0.45 - s.z() * Math.max(0.1, s.d - 0.8), z * 0.98], [1.1, 0.8, 1.1], [s.z() * 3, s.z() * 3, 0]); }
  },
  // Seerose oder Blatt: flache Scheibe mit Kerbe und Adern
  blatt(m, s) {
    const f = s.farbe || '#5fb04a', r = s.rund ? s.r : Math.min(s.b, s.t) / 2;
    const g = new THREE.CylinderGeometry(r, r * 0.92, 0.14, 24, 1, false, 0.22, PI * 2 - 0.44);
    m.teil(g, f, { pos: [0, -0.07, 0], unten: 0.7 });
    m.teil(new THREE.TorusGeometry(r * 0.97, 0.06, 5, 26, PI * 2 - 0.44), ton(f, 1.15), { rot: [PI / 2, 0, -PI / 2 + 0.22 + PI], pos: [0, -0.02, 0] });
    for (let i = 0; i < 7; i++) { const w = 0.5 + i * 0.88; m.balken([0, 0.012, 0], [Math.sin(w) * r * 0.86, 0.012, Math.cos(w) * r * 0.86], 0.03, ton(f, 1.25), 0.07); }
    if (s.d > 1) m.rund(0.14, 0.2, s.d - 0.06, ton(f, 0.75), [0, -s.d / 2 - 0.03, 0]);
  },
  pilz(m, s) { // Hut ist die Plattform
    const f = s.farbe || '#e2574a', r = s.rund ? s.r : s.b / 2, h = Math.min(0.9, r * 0.5);
    m.teil(new THREE.SphereGeometry(r, 26, 10, 0, PI * 2, 0, PI / 2), f, { pos: [0, -h, 0], scale: [1, h / r, 1], unten: 0.8 });
    m.rund(r * 0.98, r * 0.35, 0.3, '#f6e7cf', [0, -h - 0.14, 0], undefined, 0.8);
    m.rund(r * 0.2 + 0.1, r * 0.28 + 0.16, Math.max(0.2, s.d - h), '#f3e6d0', [0, -h - Math.max(0.2, s.d - h) / 2, 0], undefined, 0.75);
    const n = 5 + Math.round(r * 2);
    for (let i = 0; i < n; i++) {
      const w = i * 2.4, q = Math.sqrt((i + 0.6) / n) * 0.85, y = Math.sqrt(1 - q * q) * h - h;
      m.kugel(0.12 + r * 0.07 * (0.6 + s.z() * 0.7), '#fff6e6', [Math.sin(w) * q * r, y, Math.cos(w) * q * r], [1, 0.35, 1]);
    }
  },
  sonnenblume(m, s) { // Blüte als Plattform auf dickem Stängel
    const r = s.r || 1.6;
    m.rund(r * 0.66, r * 0.6, 0.26, '#7a4a26', [0, -0.13, 0], undefined, 0.75);
    m.ring(r * 0.62, 0.1, '#96602f', [0, 0, 0], [PI / 2, 0, 0]);
    for (let i = 0; i < 16; i++) { const w = i / 16 * PI * 2; m.teil(new THREE.SphereGeometry(0.5, 8, 6), i % 2 ? '#ffd23f' : '#ffbf2b', { pos: [Math.sin(w) * r * 0.82, -0.12 - (i % 2) * 0.06, Math.cos(w) * r * 0.82], rot: [0, w, 0], scale: [r * 0.3, 0.14, r * 0.52], unten: 0.85 }); }
    for (let i = 0; i < 12; i++) { const w = i * 2.4, q = Math.sqrt(i / 12) * r * 0.5; m.kugel(0.07, '#5a3318', [Math.sin(w) * q, 0.0, Math.cos(w) * q], [1, 0.5, 1]); }
    if (s.d > 0.6) {
      m.rund(0.16 + r * 0.05, 0.24 + r * 0.06, s.d - 0.2, '#5c9a3c', [0, -0.2 - (s.d - 0.2) / 2, 0], undefined, 0.7);
      for (let i = 0; i < Math.min(4, Math.floor(s.d / 1.6)); i++) { const w = i * 2.3 + s.z(), y = -1.2 - i * 1.5; m.teil(new THREE.SphereGeometry(0.5, 9, 6), '#6fb04a', { pos: [Math.sin(w) * 0.62, y, Math.cos(w) * 0.62], rot: [0.35, w, 0, 'YXZ'], scale: [0.7, 0.1, 1.5], unten: 0.85 }); }
    }
  },
  koralle(m, s) {
    const f = s.farbe || '#f08a9a', r = s.rund ? s.r : Math.min(s.b, s.t) / 2;
    m.rund(r, r * 0.8, 0.35, f, [0, -0.175, 0], undefined, 0.8); m.ring(r * 0.97, 0.13, ton(f, 1.12), [0, -0.12, 0], [PI / 2, 0, 0]);
    if (s.d > 0.5) m.rund(r * 0.45, r * 0.62, s.d - 0.3, ton(f, 0.86), [0, -0.3 - (s.d - 0.3) / 2, 0], undefined, 0.6);
    for (let i = 0; i < 9; i++) { const w = i * 2.4, q = Math.sqrt(i / 9) * r * 0.8; m.kugel(0.1 + s.z() * 0.06, ton(f, 1.2), [Math.sin(w) * q, 0, Math.cos(w) * q], [1, 0.3, 1]); }
  },
  wolke(m, s) {
    const r = s.rund ? s.r : Math.max(s.b, s.t) / 2;
    for (let i = 0; i < 7; i++) { const w = i / 7 * PI * 2; m.kugel(r * 0.45, '#ffffff', [Math.sin(w) * r * 0.62, -r * 0.32, Math.cos(w) * r * 0.62], [1.1, 0.7, 1.1], '#cfdcf0'); }
    m.rund(r * 0.95, r * 0.8, 0.3, '#ffffff', [0, -0.15, 0], undefined, 0.92);
  },
  // ---------- Holz ----------
  holz(m, s) {
    const f = s.farbe || HOLZ_HELL;
    bretter(m, s, f);
    if (s.d > 0.35) {
      if (s.rund) m.rund(s.r * 0.94, s.r * 0.9, s.d - 0.12, HOLZ, [0, -0.12 - (s.d - 0.12) / 2, 0], undefined, 0.66);
      else {
        m.kasten(s.b - 0.12, s.d - 0.13, s.t - 0.12, ton(f, 0.78), [0, -0.12 - (s.d - 0.13) / 2, 0], undefined, 0.62);
        for (const x of [-1, 1]) for (const z of [-1, 1]) m.kasten(0.16, s.d - 0.1, 0.16, HOLZ_DUNKEL, [x * (s.b / 2 - 0.08), -0.1 - (s.d - 0.1) / 2, z * (s.t / 2 - 0.08)], undefined, 0.8);
      }
    } else if (!s.rund) for (const x of [-1, 1]) m.kasten(0.16, 0.16, s.t, HOLZ_DUNKEL, [x * (s.b / 2 - 0.2), -0.2, 0]);
  },
  // Steg oder Podest auf Pfosten: Dicke = Höhe der Pfosten
  pfahl(m, s) {
    bretter(m, s, s.farbe || HOLZ_HELL);
    const b = s.rund ? s.r * 1.3 : s.b, t = s.rund ? s.r * 1.3 : s.t;
    const nx = Math.max(1, Math.round(b / 3)), nz = Math.max(1, Math.round(t / 3));
    for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) {
      if (i > 0 && i < nx && j > 0 && j < nz) continue;
      m.rund(0.1, 0.13, s.d, HOLZ_DUNKEL, [-b / 2 + 0.15 + (b - 0.3) * i / nx, -s.d / 2 - 0.05, -t / 2 + 0.15 + (t - 0.3) * j / nz], undefined, 0.7);
    }
    for (const x of [-1, 1]) m.kasten(0.12, 0.16, t - 0.1, HOLZ, [x * (b / 2 - 0.15), -0.2, 0]);
  },
  kiste(m, s) {
    m.kasten(s.b - 0.08, s.d, s.t - 0.08, HOLZ_HELL, [0, -s.d / 2, 0], undefined, 0.7);
    for (const y of [-0.08, -s.d + 0.08]) { for (const z of [-1, 1]) m.kasten(s.b, 0.17, 0.12, HOLZ, [0, y, z * (s.t / 2 - 0.05)]); for (const x of [-1, 1]) m.kasten(0.12, 0.17, s.t, HOLZ, [x * (s.b / 2 - 0.05), y, 0]); }
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.kasten(0.17, s.d, 0.17, HOLZ, [x * (s.b / 2 - 0.07), -s.d / 2, z * (s.t / 2 - 0.07)], undefined, 0.8);
  },
  fass(m, s) {
    const r = s.rund ? s.r : s.b / 2;
    m.rund(r * 0.9, r * 1.0, s.d / 2, HOLZ_HELL, [0, -s.d / 4, 0]); m.rund(r * 1.0, r * 0.9, s.d / 2, HOLZ_HELL, [0, -s.d * 0.75, 0], undefined, 0.75);
    for (const y of [0.16, 0.5, 0.84]) m.rund(r * (y === 0.5 ? 1.03 : 0.98), r * (y === 0.5 ? 1.03 : 0.98), 0.1, '#6d6a72', [0, -s.d * y, 0]);
    m.rund(r * 0.8, r * 0.8, 0.02, HOLZ, [0, 0.005, 0]);
  },
  stamm(m, s) { // Baumstumpf oder dicker Stamm
    const f = s.farbe || '#8a5f3e', r = s.rund ? s.r : s.b / 2;
    m.rund(r, r * 1.12, s.d, f, [0, -s.d / 2, 0], undefined, 0.62); if (kunst && !s.schwebt) m.rund(r * 1.1, r * 1.3, 3.4, f, [0, -s.d - 1.6, 0], undefined, 0.7); // steckt auch am Hang im Boden
    m.rund(r * 0.92, r * 0.92, 0.03, '#d9b481', [0, 0.005, 0]);
    for (const q of [0.68, 0.44, 0.2]) m.ring(r * q, 0.025, '#b98d58', [0, 0.02, 0], [PI / 2, 0, 0]);
    if (!s.schwebt) for (let i = 0; i < 5; i++) { const w = i * 1.26 + s.z(); m.teil(new THREE.SphereGeometry(0.5, 8, 6), ton(f, 0.85), { pos: [Math.sin(w) * r * 1.05, -s.d + 0.2, Math.cos(w) * r * 1.05], rot: [0, w, 0], scale: [r * 0.4, 0.9, r * 0.8] }); }
  },
  heu(m, s) {
    const f = kunst ? '#ecc668' : '#e8c65f';
    if (s.rund) { m.rund(s.r, s.r, s.d, f, [0, -s.d / 2, 0], undefined, 0.76); for (const y of [0.3, 0.7]) m.rund(s.r + 0.02, s.r + 0.02, 0.09, '#a77f3a', [0, -s.d * y, 0]); }
    else {
      m.rundkasten(s.b, s.d, s.t, 0.14, f, [0, -s.d / 2, 0], undefined, 0.76);
      for (const v of [-0.28, 0.28]) if (kunst) for (const e of [-0.035, 0.035]) m.rundkasten(s.b + 0.03, s.d + 0.03, 0.035, 0.012, '#b8503c', [0, -s.d / 2, v * s.t + e]); else m.rundkasten(s.b + 0.04, s.d + 0.04, 0.1, 0.03, '#a77f3a', [0, -s.d / 2, v * s.t]);
    }
    const n = Math.min(26, Math.round(seiten(s) * 1.4));
    if (kunst) { // zottige Kanten: Halme stehen oben und an den Ecken heraus, unten liegt loses Stroh
      for (let i = 0; i < n * 4; i++) { const [x, z] = rand(s, s.z()), oben = i % 5 < 3, l = 0.22 + s.z() * 0.3; m.kasten(0.02, l, 0.02, ton(f, 0.86 + s.z() * 0.4), [x * (oben ? 0.96 : 1), oben ? -0.02 - s.z() * 0.1 : -0.1 - s.z() * s.d * 0.85, z * (oben ? 0.96 : 1)], [s.z() * 2.6 - 1.3, s.z() * 6, s.z() * 2.6 - 1.3]); }
      if (!s.schwebt) for (let i = 0; i < n * 2; i++) { const [x, z] = rand(s, s.z()), q = 1.04 + s.z() * 0.22; m.kasten(0.02, 0.24 + s.z() * 0.24, 0.02, ton(f, 0.9 + s.z() * 0.3), [x * q, -s.d + 0.03, z * q], [PI / 2, 0, s.z() * 6]); }
    } else for (let i = 0; i < n; i++) { const [x, z] = rand(s, s.z()); m.kasten(0.035, 0.26, 0.035, ton(f, 1.12), [x, -0.03 - s.z() * s.d * 0.9, z], [s.z() * 2 - 1, s.z() * 3, s.z() * 2 - 1]); }
  },
  // ---------- Gebautes ----------
  stein(m, s) { // Mauer aus Quadern
    const f = s.farbe || STEIN;
    koerper(m, s, ton(f, 0.86), { unten: 0.66, mehr: -0.05, y: -0.012, d: s.d - 0.012 }); // Oberseite knapp unter der Deckplatte, sonst flackern beide
    if (s.rund) { m.rund(s.r + 0.08, s.r + 0.05, 0.3, f, [0, -0.15, 0]); m.rund(s.r + 0.03, s.r + 0.1, 0.35, ton(f, 0.9), [0, -s.d + 0.17, 0]); }
    else m.rundkasten(s.b + 0.12, 0.3, s.t + 0.12, 0.07, f, [0, -0.15, 0]);
    const reihen = Math.min(9, Math.floor((s.d - 0.35) / 0.5)), l = seiten(s);
    for (let j = 0; j < reihen; j++) {
      const n = Math.max(4, Math.round(l / 1.15));
      for (let i = 0; i < n; i++) {
        if (s.z() < 0.45) continue;
        const [x, z, w] = rand(s, ((i + (j % 2) * 0.5) / n) % 1);
        m.rundkasten(l / n - 0.1, 0.42, 0.14 + (i % 3) * 0.008, 0.05, ton(f, 0.86 + s.z() * 0.26), [x * (1 - 0.02), -0.585 - j * 0.5, z * (1 - 0.02)], [0, w, 0]);
      }
    }
  },
  tempel(m, s) { // bemooster Tempelstein mit Zierleiste
    const f = s.farbe || '#a9ab8a';
    m.rundkasten(s.rund ? s.r * 2 : s.b, s.d - 0.012, s.rund ? s.r * 2 : s.t, 0.1, f, [0, -s.d / 2 - 0.006, 0], undefined, 0.62);
    const b = s.rund ? s.r * 2 : s.b, t = s.rund ? s.r * 2 : s.t;
    m.rundkasten(b + 0.2, 0.26, t + 0.2, 0.08, ton(f, 1.1), [0, -0.13, 0]);
    if (kunst) { // Platten obenauf: jede etwas anders getönt, dazwischen dunkle Fugen, in der Mitte großer Blöcke eine Sonne
      const nb = Math.max(1, Math.round((b - 0.2) / 1.15)), nt = Math.max(1, Math.round((t - 0.2) / 1.15)), pb = (b - 0.16) / nb, pt = (t - 0.16) / nt; m.kasten(b - 0.12, 0.012, t - 0.12, ton(f, 0.5), [0, 0.0, 0]);
      for (let i = 0; i < nb; i++) for (let j = 0; j < nt; j++) m.rundkasten(pb - 0.07, 0.06, pt - 0.07, 0.025, ton(f, 0.72 + s.z() * 0.3), [-b / 2 + 0.08 + (i + 0.5) * pb, -0.008, -t / 2 + 0.08 + (j + 0.5) * pt]);
      if (Math.min(b, t) > 3.2) { const r = Math.min(b, t) * 0.27; m.ring(r, 0.05, ton(f, 0.6), [0, 0.012, 0], [PI / 2, 0, 0], [1, 1, 0.5]); m.ring(r * 0.45, 0.05, ton(f, 0.6), [0, 0.012, 0], [PI / 2, 0, 0], [1, 1, 0.5]); for (let i = 0; i < 10; i++) { const w = i / 10 * PI * 2; m.kasten(0.09, 0.03, r * 0.34, ton(f, 0.6), [Math.sin(w) * r * 0.73, 0.015, Math.cos(w) * r * 0.73], [0, w, 0]); } }
    }
    if (s.d > 1) for (const z of [-1, 1]) for (let i = 0; i < Math.floor(b / 1.1); i++) m.rundkasten(0.6, 0.5, 0.1, 0.05, ton(f, i % 2 ? 0.8 : 1.12), [-b / 2 + 0.7 + i * ((b - 1.4) / Math.max(1, Math.floor(b / 1.1) - 1)), -0.65, z * (t / 2 + 0.01)]);
    // große Blöcke: Fugen, eckige Spiralen und Ranken an allen Seiten
    if (s.d > 2 && Math.max(b, t) > 1.6) for (const [w, l, q] of [[0, b, t], [PI, b, t], [PI / 2, t, b], [-PI / 2, t, b]]) {
      const S = Math.sin(w), C = Math.cos(w), an = (u, y, aus) => [S * (q / 2 + aus) + C * u, y, C * (q / 2 + aus) - S * u], tief = Math.min(s.d, 12), g = Math.min(1.5, l * 0.42), n = Math.max(1, Math.floor(l / 2.6)); if (l < 1.5) continue;
      for (let y = -2.6; y > -tief + 0.6; y -= 2.6) { m.rundkasten(w % PI ? 0.1 : l + 0.06, 0.12, w % PI ? l + 0.06 : 0.1, 0.03, ton(f, 0.74), an(0, y + 0.6, 0)); for (let i = 0; i < n; i++) if ((i + Math.round(y)) % 2 === 0 || n === 1) { const u = -l / 2 + (i + 0.5) * l / n, T = g * 0.13, k = ton(f, 0.76), B = (x, yy, bb, h) => m.kasten(bb, h, 0.1, k, an(u + x * g, y - 0.65 + yy * g, 0.02), [0, w, 0]); if (y - 0.65 - g * 0.6 < -tief) continue; B(0, 0.5, g, T); B(0.5, 0, T, g); B(0, -0.5, g, T); B(-0.5, -0.12, T, g * 0.76); B(-0.12, 0.24, g * 0.66, T); B(0.22, 0, T, g * 0.5); B(0.02, -0.22, g * 0.42, T); } }
      for (let i = 0; i < Math.min(5, Math.ceil(l / 1.6)); i++) { const u = (s.z() - 0.5) * (l - 0.4), L = 0.8 + s.z() * Math.min(4, s.d * 0.5), kn = Math.ceil(L / 0.6); m.rundkasten(0.09, L, 0.09, 0.03, '#5a8a3c', an(u, -L / 2 - 0.007, 0.16)); for (let j = 0; j < kn; j++) m.teil(new THREE.SphereGeometry(0.21, 6, 4), j % 2 ? '#8cc850' : '#6cab44', { pos: an(u + (j % 2 ? 0.12 : -0.12), -0.3 - j * 0.6, 0.22), rot: [0.5, w, j], scale: [1.1, 0.35, 0.8] }); }
    }
    for (let i = 0; i < 7; i++) { const [x, z] = rand({ b, t }, s.z()), l0 = 0.2 + s.z() * 0.5, l = [0.26, s.d].some((q) => Math.abs(l0 - q - 0.027 - (i % 2) * 0.017) < 0.016) ? l0 + 0.034 : l0; if (kunst) { kunst.gemuese.polster(m, x * 0.96, z * 0.96, 0.4 + s.z() * 0.7, l, i % 2 ? '#8cc850' : '#6cab44', b, t, (i % 2) * 0.018); continue; }
      const halb = Math.abs(Math.abs(x) - b / 2) < 1e-6 ? b / 2 : t / 2, vor = 0.25 + (i % 2) * 0.012 - 0.04 * halb, zu = [0.1, 0.205].some((q) => Math.abs(vor - q) < 0.012) ? 0.05 : 0; // nie auf einer Ebene mit Zierleiste oder Ranke
      m.rundkasten(0.4 + s.z() * 0.7, l, 0.5 + (i % 2) * 0.024 + zu, 0.06, i % 2 ? '#8cc850' : '#6cab44', [x * 0.96, -l / 2 + 0.027 + (i % 2) * 0.017, z * 0.96]); }
  },
  ziegel(m, s) {
    const f = s.farbe || '#c46a4e';
    m.kasten(s.b, s.d - 0.01, s.t, f, [0, -s.d / 2 - 0.005, 0], undefined, 0.7);
    m.rundkasten(s.b + 0.14, 0.24, s.t + 0.14, 0.06, '#e8dcc6', [0, -0.12, 0]);
    for (let j = 0; j < Math.min(12, Math.floor(s.d / 0.34) - 1); j++) for (let i = 0; i < 4; i++) { const [x, z, w] = rand(s, s.z()); m.kasten(0.5, 0.2, 0.05, ton(f, 0.84 + s.z() * 0.3), [x, -0.45 - j * 0.34, z], [0, w, 0]); }
  },
  putz(m, s) { m.kasten(s.b, s.d, s.t, s.farbe || '#efe3c8', [0, -s.d / 2, 0], undefined, 0.8); m.kasten(s.b + 0.1, 0.14, s.t + 0.1, HOLZ, [0, -0.07, 0]); },
  blech(m, s) { // Metall mit Nieten und Warnstreifen
    const f = s.farbe || '#8f9bb8';
    if (s.rund) { m.rund(s.r, s.r * 0.94, s.d, f, [0, -s.d / 2, 0], undefined, 0.66); m.ring(s.r - 0.06, 0.08, '#e8b84a', [0, 0, 0], [PI / 2, 0, 0]); }
    else {
      m.rundkasten(s.b, s.d, s.t, 0.07, f, [0, -s.d / 2, 0], undefined, 0.66);
      for (const z of [-1, 1]) m.kasten(s.b - 0.1, 0.1, 0.1, '#e8b84a', [0, -0.02, z * (s.t / 2 - 0.08)]);
      for (const x of [-1, 1]) m.kasten(0.1, 0.1, s.t - 0.1, '#e8b84a', [x * (s.b / 2 - 0.08), -0.02, 0]);
      for (const x of [-1, 1]) for (const z of [-1, 1]) m.rund(0.08, 0.08, 0.05, '#dfe5f2', [x * (s.b / 2 - 0.3), 0.01, z * (s.t / 2 - 0.3)]);
    }
  },
  neon(m, s) { // dunkler Block mit leuchtender Kante
    const f = s.farbe || '#38e8e0', k = '#343d63';
    if (s.rund) { m.rund(s.r, s.r * 0.9, s.d, k, [0, -s.d / 2, 0], undefined, 0.7); m.ring(s.r - 0.03, 0.09, f, [0, -0.02, 0], [PI / 2, 0, 0]); m.rund(s.r * 0.86, s.r * 0.86, 0.02, '#4a5688', [0, 0.005, 0]); }
    else {
      m.kasten(s.b, s.d, s.t, k, [0, -s.d / 2, 0], undefined, 0.72); m.kasten(s.b - 0.3, 0.03, s.t - 0.3, '#4a5688', [0, 0.0, 0]);
      for (const z of [-1, 1]) m.kasten(s.b + 0.06, 0.12, 0.12, f, [0, -0.05, z * (s.t / 2 - 0.03)]);
      for (const x of [-1, 1]) m.kasten(0.12, 0.12, s.t + 0.06, f, [x * (s.b / 2 - 0.03), -0.05, 0]);
      if (s.d > 2) for (let i = 0; i < Math.min(30, Math.round(seiten(s) * s.d / 14)); i++) { const [x, z, w] = rand(s, s.z()); m.kasten(0.42, 0.3, 0.05, s.z() < 0.5 ? '#ffd977' : s.z() < 0.5 ? '#8fe9ff' : '#ff9ad8', [x, -0.7 - Math.floor(s.z() * (Math.min(s.d, 14) - 1) / 0.7) * 0.7, z], [0, w, 0]); }
    }
  },
  eis(m, s) {
    const f = s.farbe || '#bdeafb';
    if (s.rund) m.teil(new THREE.CylinderGeometry(s.r, s.r * 0.86, s.d, 9), f, { pos: [0, -s.d / 2, 0], unten: '#6fb9e0', flach: true });
    else m.rundkasten(s.b, s.d, s.t, 0.1, f, [0, -s.d / 2, 0], undefined, '#6fb9e0');
    const n = 5;
    for (let i = 0; i < n; i++) { const b = (s.rund ? s.r * 1.3 : s.b) * 0.7, t = (s.rund ? s.r * 1.3 : s.t) * 0.7; m.kasten(0.5 + s.z() * 0.7, 0.015, 0.07, '#ffffff', [(s.z() - 0.5) * b, 0.005, (s.z() - 0.5) * t], [0, 0.7, 0]); }
  },
  teppich(m, s) { m.kasten(s.b, s.d, s.t, s.farbe || '#b8323f', [0, -s.d / 2, 0]); for (const x of [-1, 1]) m.kasten(0.12, s.d, s.t + 0.01, '#e8c25a', [x * (s.b / 2 - 0.2), -s.d / 2 + 0.008, 0]); },
  parkett(m, s) { m.kasten(s.b, s.d, s.t, '#7a5230', [0, -s.d / 2 - 0.02, 0]); const n = Math.round(s.t / 0.8); for (let i = 0; i < n; i++) for (let j = 0; j < 3; j++) m.kasten(s.b / 3 - 0.03, 0.05, s.t / n - 0.03, ton('#b07c49', 0.88 + s.z() * 0.22), [-s.b / 3 + j * s.b / 3 + (i % 2 ? 0.001 : 0), -0.025, -s.t / 2 + (i + 0.5) * s.t / n]); },
  kissen(m, s) { m.rundkasten(s.b, s.d, s.t, Math.min(0.3, s.d * 0.4), s.farbe || '#c8505a', [0, -s.d / 2, 0], undefined, 0.8); },
  // Topf, Kürbis, Kohl: Gemüse als Plattform (Welt 2)
  topf(m, s) {
    const f = s.farbe || '#c96f45', r = s.rund ? s.r : s.b / 2; if (kunst) m.art = 'matt'; // glatter Ton
    m.rund(r * 0.92, r * 0.92, 0.1, '#5f4029', [0, -0.05, 0]); if (kunst) { m.art = 'erde'; for (let i = 0; i < 90; i++) { const w = i * 2.4 + Math.sin(i * 5.1) * 0.7, q = Math.sqrt((i + 0.5) / 90) * r * 0.86, g = 0.035 + Math.pow((i * 7 % 13) / 13, 2) * 0.1; m.kugel(g, ton('#5f4029', 0.86 + (i % 4) * 0.09), [Math.sin(w) * q, -0.012, Math.cos(w) * q], [1.3 + Math.sin(i * 3.3) * 0.3, 0.42, 1]); } m.art = 'matt'; } // Krümel, flach genug zum Draufstehen
    m.ring(r, 0.14, ton(f, 1.1), [0, -0.1, 0], [PI / 2, 0, 0]); m.rund(r + 0.1, r + 0.05, 0.5, ton(f, 1.08), [0, -0.32, 0]);
    m.rund(r * 0.96, r * 0.72, s.d - 0.5, f, [0, -0.5 - (s.d - 0.5) / 2, 0], undefined, 0.66); m.art = undefined;
  },
  kohl(m, s) {
    const r = s.rund ? s.r : s.b / 2, h = Math.min(s.d, r * 1.5); if (kunst) { kunst.gemuese.kohl(m, { r: r * 1.02, h, y: -h, flach: true, saat: s.x || 0 }); return; }
    m.kugel(r * 0.92, '#a9d878', [0, -h * 0.5, 0], [1, h * 0.5 / (r * 0.92), 1], 0.7);
    for (let i = 0; i < 9; i++) { const w = i * 0.7 + (i % 2) * 0.2, k = i % 2 ? 1 : 0.9; m.teil(new THREE.SphereGeometry(r * 0.62, 12, 8, 0, PI * 2, 0, PI * 0.55), i % 2 ? '#7fbf52' : '#94cc62', { pos: [Math.sin(w) * r * 0.62 * k, -h * 0.72, Math.cos(w) * r * 0.62 * k], rot: [Math.cos(w) * 0.9, 0, -Math.sin(w) * 0.9], scale: [1, 0.8, 1], unten: 0.75 }); }
    m.rund(r * 0.62, r * 0.7, 0.1, '#c4e892', [0, -0.03, 0]);
  },
  kuerbis(m, s) {
    const r = s.rund ? s.r : s.b / 2, h = s.d, f = s.farbe || '#f08a2c';
    for (let i = 0; i < 10; i++) { const w = i / 10 * PI * 2; m.kugel(r * 0.52, i % 2 ? f : ton(f, 0.93), [Math.sin(w) * r * 0.5, -h * 0.5, Math.cos(w) * r * 0.5], [1, h * 0.52 / (r * 0.52), 1], 0.7); }
    m.rund(r * 0.55, r * 0.55, 0.1, ton(f, 1.05), [0, -0.05, 0]); m.rund(0.1, 0.16, 0.2, '#6c8a3a', [0, 0.02, 0]);
  },
};
void misch; void WEISS;
