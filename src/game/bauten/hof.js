// Bauten auf dem Mühlenhof. Jeder Bau malt um seinen Ursprung (Fuß, Vorderseite nach +z). k: siehe welt.js (Bauten).
import * as THREE from 'three';
import { ton, male } from '../maler.js';
import { kunst } from '../bau.js';
import { HOLZ, HOLZ_HELL, HOLZ_DUNKEL, STEIN, WEISS } from '../stile.js';

const PI = Math.PI, ROT = '#c4493b', DACH = '#8a4a3c';

function fenster(m, x, y, z, b, h, w = 0, rahmen = WEISS, glas = '#ffe9a8') {
  const c = Math.cos(w), s = Math.sin(w), p = (dx, dy, dz) => [x + dx * c + dz * s, y + dy, z - dx * s + dz * c];
  m.kasten(b + 0.24, h + 0.24, 0.1, rahmen, p(0, 0, 0), [0, w, 0]);
  m.kasten(b, h, 0.12, glas, p(0, 0, 0.015), [0, w, 0]);
  m.kasten(0.07, h, 0.14, rahmen, p(0, 0, 0.02), [0, w, 0]); m.kasten(b, 0.07, 0.14, rahmen, p(0, 0, 0.02), [0, w, 0]);
  m.kasten(b + 0.4, 0.1, 0.26, ton(rahmen, 0.92), p(0, -h / 2 - 0.14, 0.086), [0, w, 0]);
}
// Satteldach, First entlang x
export function satteldach(m, b, t, y, h, farbe, ueber = 0.45) {
  const l = Math.hypot(t / 2 + ueber, h * (1 + ueber / (t / 2))), w = Math.atan2(h, t / 2);
  for (const s of [1, -1]) {
    m.kasten(b + ueber * 2, 0.18, l, farbe, [0, y + h - Math.sin(w) * l / 2 + 0.05, s * Math.cos(w) * l / 2], [s * w, 0, 0], 0.8);
    const n = Math.round(l / 0.55);
    for (let i = 1; i < n; i++) { const q = i / n * l; m.kasten(b + ueber * 2 + 0.03, 0.1, 0.1, ton(farbe, 0.8), [0, y + h - Math.sin(w) * q + 0.05 + Math.cos(w) * 0.095, s * (Math.cos(w) * q + Math.sin(w) * 0.095)], [s * w, 0, 0]); } // ragen rechtwinklig 5,5 cm heraus: Flachere Leisten versanken in den gröberen Formen von weitem im Dach
  }
  m.kasten(b + ueber * 2 + 0.1, 0.2, 0.3, ton(farbe, 0.85), [0, y + h + 0.12, 0]);
  for (const sx of [1, -1]) { // Giebel
    const f = new THREE.Shape(); f.moveTo(-t / 2, 0); f.lineTo(t / 2, 0); f.lineTo(0, h); f.closePath();
    m.teil(new THREE.ExtrudeGeometry(f, { depth: 0.2, bevelEnabled: false }).rotateY(PI / 2), satteldach.wand || WEISS, { pos: [sx * (b / 2 - 0.1) - 0.1, y, 0] });
  }
}

// Am Laptop: Laub aus einzelnen Blättern, dazwischen gefüllte Rosen
function rosen(m, r, farbe, [x, y, z], n) {
  const blume = farbe !== '#5f9e4c'; for (let i = 0; i < (blume ? 9 : 17); i++) { const w = i * 2.4 + n, h = 1 - (i + 0.5) / (blume ? 9 : 17) * 2, q = Math.sqrt(1 - h * h), s = r * (blume ? 1.05 : 1.35); m.teil(new THREE.SphereGeometry(0.13, 7, 4), ['#5f9e4c', '#76b355', '#4b8a42'][(i + n) % 3], { pos: [x + Math.sin(w) * q * s, y + h * s, z + Math.cos(w) * q * s], rot: [h * 1.2 + 0.4, w, 0, 'YXZ'], scale: [0.66, 0.24, 1.1], art: 'blatt' }); }
  if (!blume) return; const vorn = z < 0 ? -1 : 1; for (const s of [vorn]) for (let ring = 0; ring < 3; ring++) for (let i = 0; i < 6 - ring; i++) { const w = i / (6 - ring) * PI * 2 + ring * 0.5, q = r * (0.72 - ring * 0.24); m.teil(new THREE.SphereGeometry(r * (0.52 - ring * 0.09), 9, 6), ton(farbe, 1.06 - ring * 0.09), { pos: [x + Math.sin(w) * q, y + Math.cos(w) * q, z + s * (r * 0.9 + ring * r * 0.2)], scale: [1, 1, 0.55], art: 'bluete' }); }
}
export const HOF = {
  // Scheune mit Tor (vorn), Dachterrasse in h und einem Heuboden-Giebel hinten
  scheune(m, d, k) {
    const b = d.b || 9, t = d.t || 7, h = d.h || 3.3;
    m.kasten(b, h - 0.12, t, ROT, [0, (h - 0.12) / 2 - 0.3, 0], undefined, 0.66); k.box(0, 0, b, t, h, -1);
    for (let i = 0; i < Math.round(b / 0.6); i++) for (const s of [1, -1]) m.kasten(0.04, h - 0.7, 0.04, ton(ROT, 0.82), [-b / 2 + 0.3 + i * 0.6, h / 2, s * (t / 2 + 0.005)]);
    for (let i = 0; i < Math.round(t / 0.6); i++) for (const s of [1, -1]) m.kasten(0.04, h - 0.7, 0.04, ton(ROT, 0.82), [s * (b / 2 + 0.005), h / 2, -t / 2 + 0.3 + i * 0.6]);
    m.kasten(b + 0.2, 0.55, t + 0.2, STEIN, [0, 0.05, 0], undefined, 0.8);
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) m.kasten(0.28, h - 0.1, 0.28, WEISS, [sx * b / 2, h / 2, sz * t / 2]);
    for (const sz of [-1, 1]) m.kasten(b + 0.3, 0.2, 0.26, WEISS, [0, h - 0.22, sz * t / 2]);
    for (const sx of [-1, 1]) m.kasten(0.26, 0.2, t + 0.3, WEISS, [sx * b / 2, h - 0.22, 0]);
    // Doppeltor mit weißen Kreuzen
    const th = Math.min(2.3, h - 0.7);
    for (const s of [-1, 1]) {
      const x = s * 0.82, z = t / 2 + 0.06;
      m.kasten(1.5, th, 0.1, '#96362b', [x, th / 2 + 0.2, z]);
      for (const q of [-1, 1]) m.kasten(0.14, th + 0.008, 0.14, WEISS, [x + q * 0.7, th / 2 + 0.2, z + 0.02]);
      for (const y of [0.266, th + 0.134]) m.kasten(1.5, 0.14, 0.14, WEISS, [x, y, z + 0.02]);
      const w = Math.atan2(th - 0.3, 1.25), l = Math.hypot(th - 0.3, 1.25);
      m.kasten(l, 0.12, 0.13, WEISS, [x, th / 2 + 0.2, z + 0.02], [0, 0, w]); m.kasten(l, 0.12, 0.13, WEISS, [x, th / 2 + 0.2, z + 0.02], [0, 0, -w]);
    }
    fenster(m, -b / 2 + 1.3, h * 0.62, t / 2 + 0.05, 0.8, 0.7); fenster(m, b / 2 - 1.3, h * 0.62, t / 2 + 0.05, 0.8, 0.7);
    fenster(m, b / 2 + 0.05, h * 0.62, 0, 0.9, 0.8, PI / 2); fenster(m, -b / 2 - 0.05, h * 0.62, 0, 0.9, 0.8, -PI / 2);
    // Terrasse
    const n = Math.round(t / 0.5);
    for (let i = 0; i < n; i++) m.kasten(b, 0.12, t / n - 0.04, ton(HOLZ_HELL, i % 2 ? 1 : 0.9), [0, h - 0.06, -t / 2 + (i + 0.5) * t / n]);
    for (const [x0, z0, x1, z1] of [[-b / 2, -t / 2, b / 2, -t / 2], [b / 2, -t / 2, b / 2, t / 2], [-b / 2, -t / 2, -b / 2, t / 2]]) {
      const l = Math.hypot(x1 - x0, z1 - z0), c = Math.round(l / 1.2);
      for (let i = 0; i <= c; i++) m.kasten(0.12, 0.55, 0.12, WEISS, [x0 + (x1 - x0) * i / c, h + 0.27, z0 + (z1 - z0) * i / c]);
      m.balken([x0, h + 0.52, z0], [x1, h + 0.52, z1], 0.1, WEISS);
      if (x0 === x1) k.box(x0, 0, 0.14, t, h + 0.56, h, { luftig: true, glatt: true }); else k.box(0, z0, b, 0.14, h + 0.56, h, { luftig: true, glatt: true });
    }
    // Aufbau mit Giebeldach
    m.kasten(3.6, 1.7, 2.4, ROT, [b / 2 - 2.1, h + 0.85, -t / 2 + 1.5], undefined, 0.8); k.box(b / 2 - 2.1, -t / 2 + 1.5, 3.6, 2.4, h + 1.7, h);
    m.kasten(1.1, 1.2, 0.1, '#5a3226', [b / 2 - 2.1, h + 0.75, -t / 2 + 2.72]); m.kasten(1.3, 0.12, 0.14, WEISS, [b / 2 - 2.1, h + 1.4, -t / 2 + 2.73]);
    const alt = [m.ox, m.oy, m.oz, m.w, m.f], c = Math.cos(m.w), s = Math.sin(m.w), dx = b / 2 - 2.1, dz = -t / 2 + 1.5;
    m.ab(alt[0] + dx * c + dz * s, alt[1], alt[2] - dx * s + dz * c, alt[3]); satteldach.wand = ROT; satteldach(m, 3.6, 2.4, h + 1.7, 1.1, DACH, 0.3); satteldach.wand = null; m.ab(...alt);
    k.box(dx, dz, 3.8, 0.7, h + 2.7, h + 1.7); k.box(dx, dz, 3.8, 1.8, h + 2.25, h + 1.7);
    // Wetterhahn
    m.rund(0.03, 0.04, 0.8, '#5b5560', [dx, h + 3.2, dz]); m.kugel(0.13, '#e8b84a', [dx, h + 3.6, dz], [1.3, 1, 0.4]); m.kugel(0.08, '#e8b84a', [dx + 0.17, h + 3.75, dz], [1, 1, 0.4]);
  },
  silo(m, d, k) {
    const h = d.h || 7;
    m.rund(1.5, 1.6, h, '#cfd6dc', [0, h / 2 - 0.3, 0], undefined, 0.7); for (let i = 0; i < h; i++) m.ring(1.55, 0.05, '#a9b3bc', [0, 0.4 + i, 0], [PI / 2, 0, 0]);
    m.teil(new THREE.SphereGeometry(1.55, 22, 10, 0, PI * 2, 0, PI / 2), ROT, { pos: [0, h - 0.3, 0], scale: [1, 0.8, 1], unten: 0.8 }); m.kugel(0.16, '#e8b84a', [0, h + 1, 0]);
    k.saeule(0, 0, 1.55, h - 0.3, -1); k.saeule(0, 0, 0.9, h + 0.75, h - 0.3);
    for (let i = 0; i < h * 2.4; i++) m.kasten(0.6, 0.06, 0.06, '#7d868f', [0, 0.3 + i * 0.4, 1.62]); for (const x of [-0.3, 0.3]) m.kasten(0.06, h - 0.3, 0.06, '#7d868f', [x, h / 2, 1.62]);
    if (d.leiter) k.box(0, 1.55, 0.8, 0.3, h - 0.3, 0, { kletter: 'alle', luftig: true });
  },
  // Windmühle: runder Turm mit Plattform in h (Umlauf), darüber die Kappe mit Flügeln
  muehle(m, d, k) {
    const r = d.r || 2.4, h = d.h || 3, hh = d.turm || 5.2;
    m.rund(r * 0.96, r * 1.1, h - 0.01, '#f1e6cc', [0, h / 2 - 0.195, 0], undefined, 0.7); m.rund(r * 1.16, r * 1.2, 0.7, STEIN, [0, 0.15, 0], undefined, 0.8);
    k.saeule(0, 0, r * 1.08, h, -1);
    m.rund(r + 0.9, r + 0.5, 0.2, HOLZ, [0, h - 0.1, 0], undefined, 0.8); for (let i = 0; i < 3; i++) m.ring(r + 0.2 + i * 0.28, 0.05, HOLZ_HELL, [0, h + 0.0, 0], [PI / 2, 0, 0]);
    k.saeule(0, 0, r + 0.9, h, h - 0.25);
    for (let i = 0; i < 18; i++) { const w = i / 18 * PI * 2; if (Math.abs(w - PI / 2) < 0.4) continue; m.rund(0.05, 0.05, 0.6, HOLZ_DUNKEL, [Math.sin(w) * (r + 0.8), h + 0.3, Math.cos(w) * (r + 0.8)]); m.balken([Math.sin(w) * (r + 0.8), h + 0.58, Math.cos(w) * (r + 0.8)], [Math.sin(w + PI / 9) * (r + 0.8), h + 0.58, Math.cos(w + PI / 9) * (r + 0.8)], 0.07, HOLZ); }
    m.rund(r * 0.62, r * 0.92, hh - h + 0.6, '#f6ecd6', [0, h + (hh - h) / 2 + 0.3, 0], undefined, 0.8); k.saeule(0, 0, r * 0.8, hh + 0.6, h);
    m.teil(new THREE.ConeGeometry(r * 0.86, 1.7, 22), DACH, { pos: [0, hh + 1.4, 0], unten: 0.75 }); if (kunst) { // Schindeln in Reihen, Balkenkranz unter dem Dach und ein Sockel aus Feldsteinen
      const nei = Math.atan2(r * 0.86, 1.7); for (let j = 0; j < 7; j++) { const q = 1 - j / 7.4, rr = r * 0.88 * q, n = Math.max(6, Math.round(rr * 11)), y = hh + 0.6 + (1 - q) * 1.7; for (let i = 0; i < n; i++) { const w = (i + (j % 2) * 0.5) / n * PI * 2; m.teil(new THREE.BoxGeometry(PI * 2 * rr / n * 0.95, 0.42, 0.05).rotateX(-nei + 0.1), ton('#a8503c', 0.82 + ((i * 7 + j * 5) % 6) * 0.06), { pos: [Math.sin(w) * rr * 0.965, y + 0.09, Math.cos(w) * rr * 0.965], rot: [0, w, 0] }); } }
      m.ring(r * 0.86, 0.07, HOLZ_DUNKEL, [0, hh + 0.56, 0], [PI / 2, 0, 0]); m.art = 'stein'; for (let j = 0; j < 2; j++) for (let i = 0; i < 26; i++) { const w = (i + j * 0.5) / 26 * PI * 2; if (Math.abs(Math.sin(w / 2)) < 0.17) continue; m.kugel(0.3 + (i * 5 % 4) * 0.03, ton(['#a39a8b', '#b3a994', '#948c80'][(i + j) % 3], 0.95), [Math.sin(w) * r * (1.17 - j * 0.05), 0.16 + j * 0.42, Math.cos(w) * r * (1.17 - j * 0.05)], [1.15, 0.85, 0.7]); } m.art = undefined; } m.kugel(0.14, '#e8b84a', [0, hh + 2.3, 0]);
    k.saeule(0, 0, r * 0.4, hh + 1.8, hh + 0.6);
    m.rundkasten(1.0, 1.7, 0.16, 0.06, HOLZ_DUNKEL, [0, 0.95, r * 1.06]); m.kasten(1.24, 0.14, 0.24, WEISS, [0, 1.86, r * 1.06]); m.kugel(0.05, '#e8b84a', [0.32, 0.95, r * 1.06 + 0.1]);
    for (const w of [PI / 2, -PI / 2, PI]) fenster(m, Math.sin(w) * r * 1.02, h * 0.6, Math.cos(w) * r * 1.02, 0.55, 0.65, w);
    fenster(m, 0, hh * 0.6 + h * 0.4 - 0.6, r * 0.86, 0.5, 0.6, 0);
    // Flügel
    k.stapel.form('muehlenfluegel', () => male((f) => {
      f.rund(0.24, 0.3, 0.6, HOLZ_DUNKEL, [0, 0, -0.1], [PI / 2, 0, 0]); f.kugel(0.24, '#e8b84a', [0, 0, 0.22]);
      for (let i = 0; i < 4; i++) {
        const w = i / 4 * PI * 2, c = Math.cos(w), s = Math.sin(w), p = (x, y) => [x * c - y * s, x * s + y * c, 0.05];
        f.kasten(0.14, 3.3, 0.1, HOLZ_DUNKEL, p(0, 1.65), [0, 0, w]); f.kasten(0.78, 2.4, 0.05, '#fdf6e6', p(0.42, 1.95), [0, 0, w]);
        for (let j = 0; j < 5; j++) f.kasten(0.84, 0.06, 0.08, HOLZ, p(0.42, 0.85 + j * 0.55), [0, 0, w]);
      }
    }), k.stapel.material);
    const kn = k.stapel.neu('muehlenfluegel'), [px, pz] = k.ort(0, r * 0.66 + 0.5);
    kn.position.set(px, k.y + hh + 0.1, pz); kn.rotation.y = k.w; kn.userData.immer = true;
    k.jedesBild.push((zeit) => { kn.rotation.z = zeit * 0.55; });
  },
  // Wohnhaus mit Satteldach, Tür vorn, Veranda
  haus(m, d, k) {
    const b = d.b || 9, t = d.t || 7, h = 3.4, putz = d.farbe || '#f3e8d0';
    m.kasten(b, h + 0.4, t, putz, [0, h / 2 - 0.2, 0], undefined, 0.74); m.kasten(b + 0.2, 0.7, t + 0.2, STEIN, [0, 0.1, 0], undefined, 0.8); k.box(0, 0, b, t, h, -1);
    for (const x of [-1, 1]) for (const z of [-1, 1]) m.kasten(0.26, h + 0.012, 0.26, HOLZ, [x * b / 2, h / 2, z * t / 2]);
    for (const z of [-1, 1]) { m.kasten(b, 0.2, 0.2, HOLZ, [0, h - 0.095, z * t / 2]); m.kasten(b, 0.14, 0.14, HOLZ, [0, 1.75, z * (t / 2 + 0.01)]); }
    satteldach.wand = putz; satteldach(m, b, t, h, 2.7, '#b8553f', 0.6); satteldach.wand = null;
    for (let i = 0; i < 6; i++) k.box(0, 0, b + 1, (t + 1.1) * (1 - i / 6), h + 0.05 + (i + 0.6) * 2.9 / 6, h - 0.1 + i * 2.9 / 6, { glatt: true });
    m.kasten(0.9, 2.4, 0.9, '#b5644a', [b * 0.28, h + 2.4, -t * 0.2], undefined, 0.8); m.kasten(1.1, 0.24, 1.1, STEIN, [b * 0.28, h + 3.6, -t * 0.2]); k.box(b * 0.28, -t * 0.2, 0.9, 0.9, h + 3.7, h);
    // Tür mit Vordach
    m.rundkasten(1.5, 2.3, 0.16, 0.06, '#4f7a5a', [0, 1.35, t / 2 + 0.07]); m.kasten(1.8, 0.16, 0.24, WEISS, [0, 2.6, t / 2 + 0.1]); for (const x of [-0.85, 0.85]) m.kasten(0.16, 2.4, 0.22, WEISS, [x, 1.35, t / 2 + 0.1]);
    m.kugel(0.07, '#e8b84a', [0.5, 1.3, t / 2 + 0.2]); fenster(m, 0, 1.95, t / 2 + 0.14, 0.6, 0.5);
    for (const x of [-1.7, 1.7]) m.rund(0.1, 0.12, 2.8, WEISS, [x, 1.4, t / 2 + 1.7]); m.kasten(4.2, 0.16, 2.2, '#b8553f', [0, 3.0, t / 2 + 0.95], [0.16, 0, 0]);
    for (let i = 0; i < 4; i++) m.kasten(4, 0.14, 0.46, ton(HOLZ_HELL, i % 2 ? 1 : 0.9), [0, 0.13, t / 2 + 0.25 + i * 0.5]); k.box(0, t / 2 + 1, 4, 2, 0.2, -0.5);
    for (const x of [-3.1, 3.1]) { fenster(m, x, 1.8, t / 2 + 0.05, 1.1, 1.1); m.kasten(1.52, 0.3, 0.36, HOLZ, [x, 0.98, t / 2 + 0.236]); for (let i = 0; i < 5; i++) m.kugel(0.13, ['#ef5a4c', '#f27aa0', '#ffd24a'][i % 3], [x - 0.55 + i * 0.28, 1.22, t / 2 + 0.26]); }
    for (const x of [-1, 1]) fenster(m, x * (b / 2 + 0.04), 1.9, 0, 1.1, 1.0, x * PI / 2);
    m.kugel(0.17, '#ffe08a', [1.7, 2.2, t / 2 + 1.95]);
  },
  zaun(m, d, k) { // bis: [dx, dz] im Maß des Baus; weißer Lattenzaun
    const F = d.farbe || (k.holzzaun ? HOLZ : WEISS), [dx, dz] = d.bis, l = Math.hypot(dx, dz), n = Math.max(1, Math.round(l / 1.4)), w = Math.atan2(dx, dz);
    for (let i = 0; i <= n; i++) { const q = i / n, [px, pz] = k.ort(dx * q, dz * q), y = k.hoehe(px, pz) - k.y; m.kasten(0.15, 1.0, 0.15, F, [dx * q, y + 0.42, dz * q], [0, w, 0]); m.teil(new THREE.ConeGeometry(0.12, 0.14, 4), F, { pos: [dx * q, y + 0.98, dz * q], rot: [0, w + PI / 4, 0], flach: true }); }
    for (let i = 0; i < n; i++) {
      const a = [dx * i / n, 0, dz * i / n], b = [dx * (i + 1) / n, 0, dz * (i + 1) / n], A = k.ort(a[0], a[2]), B = k.ort(b[0], b[2]);
      a[1] = k.hoehe(A[0], A[1]) - k.y; b[1] = k.hoehe(B[0], B[1]) - k.y;
      for (const y of [0.35, 0.72]) m.balken([a[0], a[1] + y, a[2]], [b[0], b[1] + y, b[2]], 0.1, F, 0.06);
      const c = Math.max(1, Math.ceil(l / n / 0.3));
      if (Math.abs(dx) < 0.01 || Math.abs(dz) < 0.01) k.box((a[0] + b[0]) / 2, (a[2] + b[2]) / 2, Math.abs(b[0] - a[0]) || 0.14, Math.abs(b[2] - a[2]) || 0.14, Math.max(a[1], b[1]) + 0.9, Math.min(a[1], b[1]) - 0.3, { luftig: true, glatt: true });
      else for (let j = 0; j < c; j++) { const q = (j + 0.5) / c; k.saeule(a[0] + (b[0] - a[0]) * q, a[2] + (b[2] - a[2]) * q, 0.1, a[1] + 0.9, a[1] - 0.3, { luftig: true, glatt: true }); }
    }
  },
  rosenbogen(m, d, k) {
    for (const x of [-1.3, 1.3]) { for (const z of [-0.3, 0.3]) m.kasten(0.12, 2.6, 0.12, WEISS, [x, 1.3, z]); for (let i = 0; i < 5; i++) m.kasten(0.06, 0.06, 0.6, WEISS, [x, 0.4 + i * 0.5, 0]); k.box(x, 0, 0.3, 0.8, 2.6, -0.5, { luftig: true, glatt: true }); }
    for (let i = 0; i <= 10; i++) { const w = i / 10 * PI; m.kasten(0.44, 0.1, 0.7, WEISS, [-Math.cos(w) * 1.3, 2.6 + Math.sin(w) * 0.9, 0], [0, 0, PI / 2 - w + PI]); }
    for (let i = 0; i < 46; i++) { const w = i / 46 * PI * 1.0, seite = i % 4 === 0, a = k.zuf(), x = seite ? (i % 8 ? 1.3 : -1.3) : -Math.cos(w) * 1.36, y = seite ? a * 2.6 : 2.6 + Math.sin(w) * 0.98; const r = 0.16 + k.zuf() * 0.1, farbe = i % 3 ? '#5f9e4c' : i % 2 ? '#f27a90' : '#ffd0da', ort = [x + (k.zuf() - 0.5) * 0.2, y + (i % 7) * 0.006, (k.zuf() - 0.5) * 0.7]; if (kunst) rosen(m, r, farbe, ort, i); else m.kugel(r, farbe, ort); }
  },
  heuwagen(m, d, k) {
    m.kasten(2.0, 0.16, 3.4, HOLZ_HELL, [0, 0.95, 0], undefined, 0.85); k.box(0, 0, 2.2, 3.6, 1.9, -0.5);
    for (const x of [-1, 1]) { for (let i = 0; i < 3; i++) m.kasten(0.08, 0.16, 3.4, HOLZ, [x * 1.02, 1.15 + i * 0.24, 0]); for (const z of [-1.1, 1.1]) { m.ring(0.55, 0.09, HOLZ_DUNKEL, [x * 1.2, 0.55, z], [0, PI / 2, 0]); for (let i = 0; i < 4; i++) m.kasten(0.06, 1.0, 0.08, HOLZ, [x * 1.2, 0.55, z], [i * PI / 4, 0, 0]); m.kugel(0.13, HOLZ_DUNKEL, [x * 1.2, 0.55, z]); } }
    m.balken([0, 0.8, 1.7], [0, 0.4, 3.2], 0.14, HOLZ_DUNKEL);
    if (kunst) m.art = 'stroh'; for (let i = 0; i < 12; i++) m.kugel(0.55 + k.zuf() * 0.25, ton('#e8c65f', 0.92 + k.zuf() * 0.16), [(k.zuf() - 0.5) * 1.3 + i * 0.006, 1.4 + k.zuf() * 0.25, (k.zuf() - 0.5) * 2.5], [1, 0.6, 1]);
    if (kunst) { for (let i = 0; i < 150; i++) { const w = i * 2.4, q = Math.sqrt((i + 0.5) / 150), x = Math.sin(w) * q * 0.98, z = Math.cos(w) * q * 1.62, y = 1.5 + Math.sqrt(1 - q * q * 0.96) * 0.5; m.teil(new THREE.ConeGeometry(0.022, 0.34 + (i % 4) * 0.07, 4), ton('#f0d070', 0.82 + (i % 5) * 0.09), { pos: [x, y, z], rot: [Math.cos(w * 1.7) * 1.25, w, Math.sin(w * 1.3) * 1.25] }); } m.art = undefined; }
  },
  brunnen(m, d, k) {
    m.rund(1.05, 1.15, 0.95, STEIN, [0, 0.4, 0], undefined, 0.75); m.ring(1.0, 0.17, ton(STEIN, 1.1), [0, 0.9, 0], [PI / 2, 0, 0]); m.rund(0.85, 0.85, 0.05, '#3f8fc0', [0, 0.82, 0]); k.saeule(0, 0, 1.15, 0.98, -1);
    for (const x of [-0.95, 0.95]) m.kasten(0.16, 2.2, 0.16, HOLZ, [x, 1.8, 0]); m.rund(0.108, 0.108, 2.0, HOLZ_DUNKEL, [0, 2.2, 0], [0, 0, PI / 2]);
    satteldach.wand = HOLZ_HELL; satteldach(m, 2.3, 1.7, 2.8, 0.75, DACH, 0.25); satteldach.wand = null; k.box(0, 0, 2.4, 1.9, 3.3, 2.8, { luftig: true });
    m.rund(0.02, 0.02, 0.9, '#d9b984', [0, 1.75, 0]); m.rund(0.2, 0.16, 0.3, HOLZ, [0, 1.3, 0]);
  },
  // Beet mit Erde und Gemüse (b x t)
  beet(m, d, k) {
    const b = d.b || 4, t = d.t || 2.4;
    m.rundkasten(b, 0.3, t, 0.1, '#7b4f30', [0, 0.05, 0]); for (const z of [-1, 1]) m.kasten(b + 0.2, 0.36, 0.14, HOLZ, [0, 0.08, z * t / 2]); for (const x of [-1, 1]) m.kasten(0.14, 0.36, t + 0.2, HOLZ, [x * b / 2, 0.08, 0]);
    k.box(0, 0, b, t, 0.2, -0.5);
    const n = Math.floor(b / 0.75), art = d.pflanze || 'salat';
    for (let i = 0; i < n; i++) for (let j = 0; j < Math.floor(t / 0.8); j++) {
      const x = -b / 2 + (i + 0.5) * b / n, z = -t / 2 + (j + 0.5) * t / Math.floor(t / 0.8);
      if (art === 'moehre') { m.kugel(0.13, '#f08a34', [x, 0.24, z], [1, 0.5, 1]); for (let q = 0; q < 4; q++) m.teil(new THREE.SphereGeometry(0.12, 6, 5), '#5fae48', { pos: [x + Math.sin(q * 1.6) * 0.08, 0.46, z + Math.cos(q * 1.6) * 0.08], scale: [0.35, 1.7, 0.35] }); }
      else if (art === 'kuerbis') { for (let q = 0; q < 6; q++) m.kugel(0.15, '#f08a2c', [x + Math.sin(q * 1.05) * 0.13, 0.36, z + Math.cos(q * 1.05) * 0.13], [1, 1.1, 1]); m.rund(0.03, 0.05, 0.12, '#6c8a3a', [x, 0.55, z]); }
      else { m.kugel(0.26, '#8fd05a', [x, 0.32, z], [1, 0.75, 1], 0.75); m.kugel(0.17, '#b9e27a', [x, 0.44, z]); }
    }
  },
  // Riesen-Sonnenblume (Eingang zu Welt 1)
  riesenblume(m) {
    m.balken([0, 0, 0], [0.15, 3.4, 0], 0.5, '#5c9a3c', 0.5, true); m.balken([0.15, 3.3, 0], [0, 4.6, 0.55], 0.44, '#66a544', 0.44, true);
    for (const [s, y] of [[1, 1.3], [-1, 2.1]]) m.teil(new THREE.SphereGeometry(1, 12, 7), '#6fb04a', { pos: [s * 1.0, y, 0.1], rot: [0.2, 0, s * 0.35], scale: [1.15, 0.12, 0.6], unten: 0.8 });
    const z = 0.8, y = 4.7;
    for (let ring = 0; ring < 2; ring++) for (let i = 0; i < 18; i++) { const w = (i + ring * 0.5) / 18 * PI * 2, r = 1.75 - ring * 0.12; m.teil(new THREE.SphereGeometry(0.5, 9, 6), ring ? '#ffcf3a' : '#ffb52a', { pos: [Math.sin(w) * r, y + Math.cos(w) * r, z - 0.1 + ring * 0.12], rot: [0, 0, -w], scale: [0.62, 1.55, 0.2] }); }
    m.rund(1.25, 1.25, 0.28, '#7a4a26', [0, y, z], [PI / 2, 0, 0]); m.ring(1.2, 0.14, '#96602f', [0, y, z + 0.12]);
  },
  // Riesen-Gießkanne (Eingang zu Welt 2)
  giesskanne(m, d, k) {
    const f = '#4fa3b8';
    m.rund(1.25, 1.45, 2.2, f, [0, 1.1, 0], undefined, 0.7); m.ring(1.27, 0.12, ton(f, 1.2), [0, 2.2, 0], [PI / 2, 0, 0]); m.ring(1.46, 0.1, ton(f, 0.85), [0, 0.1, 0], [PI / 2, 0, 0]);
    k.saeule(0, 0, 1.45, 2.2, -0.5);
    m.rund(1.05, 1.05, 0.04, '#2c5f70', [0, 2.21, 0]);
    m.balken([1.2, 0.6, 0], [2.9, 2.5, 0], 0.42, f, 0.42, true); m.rund(0.5, 0.24, 0.5, ton(f, 1.12), [3.05, 2.66, 0], [0, 0, -0.85]);
    m.teil(new THREE.TorusGeometry(1.0, 0.13, 8, 22, PI), ton(f, 1.15), { pos: [-0.1, 2.2, 0], rot: [0, 0, 0] }); m.teil(new THREE.TorusGeometry(0.75, 0.12, 8, 20, PI), ton(f, 1.15), { pos: [-1.35, 1.2, 0], rot: [0, 0, PI / 2] });
    for (let i = 0; i < 5; i++) { const w = i / 5 * PI * 2; m.kugel(0.22, '#fff4d8', [Math.sin(w) * 0.3, 1.2 + Math.cos(w) * 0.3, 1.38], [1, 1, 0.3]); } m.kugel(0.17, '#ffd24a', [0, 1.2, 1.44], [1, 1, 0.4]);
  },
  // Alte Eiche mit Baumhöhle (Eingang zu Welt 6), Höhle nach vorn
  eiche(m, d, k) {
    const f = '#7d5a3c';
    m.rund(1.35, 1.95, 5, f, [0, 2.4, 0], undefined, 0.62); k.saeule(0, 0, 1.75, 5.2, -1);
    for (let i = 0; i < 7; i++) { const w = i * 0.9 + 0.5; if (Math.cos(w) > 0.8) continue; m.teil(new THREE.SphereGeometry(0.6, 9, 7), ton(f, 0.86), { pos: [Math.sin(w) * 1.9, 0.15, Math.cos(w) * 1.9], rot: [0, w, 0], scale: [0.6, 0.8, 1.9] }); }
    for (const [a, b] of [[[0.5, 4.2, 0], [2.9, 6.2, 0.3]], [[-0.5, 4.2, 0], [-2.8, 6.0, -0.4]], [[0, 4.5, 0.3], [0.4, 7, 1.6]]]) m.balken(a, b, 0.7, f, 0.7, true);
    for (const [x, y, z, r, c] of [[0, 7.6, 0, 3.0, '#5e9c48'], [2.9, 6.9, 0.4, 2.1, '#6fae54'], [-2.9, 6.8, -0.4, 2.1, '#68a64e'], [0.6, 8.0, 1.8, 2.0, '#7cbb5c'], [-0.7, 8.9, -0.6, 2.1, '#74b356'], [1.4, 9.0, -0.8, 1.7, '#82c162']]) m.teil(new THREE.SphereGeometry(r, 18, 12), c, { pos: [x, y, z], scale: [1, 0.8, 1], unten: 0.72 });
    m.ring(0.78, 0.2, ton(f, 1.25), [0, 1.35, 1.72], undefined, [1, 1.25, 1]);
    m.teil(new THREE.CircleGeometry(0.8, 20), '#1d1712', { pos: [0, 1.35, 1.8], scale: [1, 1.25, 1] });
  },
  // Torbogen aus Stein (Eingänge, Ruinen)
  steinbogen(m, d, k) {
    const f = d.farbe || STEIN, b = d.b || 2.4, h = d.h || 2.6;
    for (const s of [-1, 1]) { for (let i = 0; i < Math.ceil(h / 0.6); i++) m.rundkasten(0.8, 0.58, 0.8, 0.08, ton(f, 0.86 + k.zuf() * 0.25), [s * (b / 2 + 0.4), 0.29 + i * 0.6, 0]); k.box(s * (b / 2 + 0.4), 0, 0.8, 0.8, h, -0.5); }
    const n = 9; for (let i = 0; i <= n; i++) { const w = i / n * PI, r = b / 2 + 0.4; m.rundkasten(0.66, 0.8, 0.82, 0.08, ton(f, 0.86 + k.zuf() * 0.25), [-Math.cos(w) * r, h + Math.sin(w) * r * 0.8, 0], [0, 0, PI / 2 - w]); }
  },
  ruderboot(m) {
    const f = '#b5643c';
    for (let i = 0; i < 9; i++) { const q = i / 8 * 2 - 1, b = Math.sqrt(1 - q * q * 0.86) * 0.95; m.kasten(b * 2, 0.12, 0.42, HOLZ_HELL, [0, 0.12, q * 1.7]); for (const s of [-1, 1]) m.kasten(0.12, 0.6, 0.46, i % 2 ? f : ton(f, 0.93), [s * b, 0.36 + q * q * 0.14, q * 1.7], [0, -s * q * 0.5, s * 0.18]); }
    m.kasten(1.7, 0.1, 0.4, HOLZ, [0, 0.5, -0.4]); m.kasten(1.5, 0.1, 0.4, HOLZ, [0, 0.5, 0.7]);
    for (const s of [-1, 1]) { m.balken([s * 0.9, 0.7, 0.2], [s * 1.9, 0.25, 0.9], 0.08, HOLZ_DUNKEL, 0.08, true); m.kasten(0.26, 0.05, 0.6, HOLZ_DUNKEL, [s * 2.05, 0.2, 1.05], [0, s * 0.9, 0]); }
  },
  wegweiser(m, d) {
    m.rund(0.08, 0.1, 2.0, HOLZ_DUNKEL, [0, 1.005, 0]);
    (d.arme || [20, 160]).forEach((g, i) => { const w = g * PI / 180; const F = new THREE.Shape(); F.moveTo(0, -0.17); F.lineTo(0.8, -0.17); F.lineTo(1.05, 0); F.lineTo(0.8, 0.17); F.lineTo(0, 0.17); F.closePath(); m.teil(new THREE.ExtrudeGeometry(F, { depth: 0.08, bevelEnabled: false }), HOLZ_HELL, { pos: [Math.sin(w) * 0.035, 1.8 - i * 0.42, Math.cos(w) * 0.035], rot: [0, w, 0] }); });
  },
};
