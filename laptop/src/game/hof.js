// Alles, was auf dem Mühlenhof steht: Scheune mit Anbau und Silo, Windmühle, Holzbrücke, Steg, Zäune,
// Gemüsegarten, Bäume, Büsche, Steine, Blumen, Seerosen, Laternen, Wolken.
// Positionen kommen aus content/level1.json. Alles Unbewegte landet in EINEM Bau (wenige Draw Calls).
import * as THREE from 'three';
import { Bau, gelenk, kugel, kapsel, zylinder, ring, rundKasten, platte, stoff, laub as wehend, metall, leuchtend, gluehend } from '../engine/bau.js';
import { STIL } from '../engine/stil.js';
import { addBox, addCylinder } from '../engine/collision.js';
import { baueSchein } from './dinge.js';
import { baueWasserfall, baueFass, baueKuebel, baueRosenbogen, schmueckeScheune, schmueckeMuehle, schmueckeSilo, baueUfersteine, felsen } from './deko.js';

const PI = Math.PI;
const HOLZ = '#a9743f', HOLZ_DUNKEL = '#7d532f', HOLZ_HELL = '#cfa46a', STEIN = '#b9b3a4', DACH = '#8a4f35', ROT = '#c8402f', WEISS = '#fbf5e6';
export const GRUEN = ['#5fae4e', '#6fbe58', '#4f9c47', '#7cc65e'];

export function zufall(saat) {
  let a = saat >>> 0;
  return () => { a |= 0; a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
const kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);

// Balken von Punkt a nach Punkt b (für Zäune, Geländer, Streben)
function balken(bau, a, b, dicke, farbe) {
  const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz);
  bau.teil(kasten(dicke, dicke, l), stoff(farbe), {
    pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2],
    rot: [-Math.asin(dy / l), Math.atan2(dx, dz), 0],
  });
}

function baueScheune(b, solids, s, hoehe) {
  const { x, z, breite: W, tiefe: D } = s, y = hoehe(x, z), H = 4.0, vorn = z + D / 2;
  b.teil(kasten(W + 0.3, 0.5, D + 0.3), stoff(STEIN), { pos: [x, y + 0.2, z] });
  b.teil(kasten(W, H, D), stoff(ROT), { pos: [x, y + H / 2 + 0.3, z] });
  // Satteldach mit Giebel nach vorn
  const dreieck = new THREE.Shape();
  dreieck.moveTo(-W / 2 - 0.5, 0); dreieck.lineTo(W / 2 + 0.5, 0); dreieck.lineTo(0, 3.1); dreieck.closePath();
  b.teil(platte(dreieck, D + 0.9, 0.06), stoff(DACH), { pos: [x, y + H + 0.3, z] });
  const giebel = new THREE.Shape();
  giebel.moveTo(-W / 2, 0); giebel.lineTo(W / 2, 0); giebel.lineTo(0, 2.75); giebel.closePath();
  b.teil(platte(giebel, 0.12, 0.02), stoff(ROT), { pos: [x, y + H + 0.28, vorn + 0.42] });
  const schraeg = Math.atan2(3.1, W / 2 + 0.5), lang = Math.hypot(3.1, W / 2 + 0.5);
  for (const s2 of [1, -1]) b.teil(kasten(lang, 0.16, 0.18), stoff(WEISS), { pos: [x + s2 * (W / 4 + 0.25), y + H + 0.3 + 1.55, vorn + 0.5], rot: [0, 0, -s2 * schraeg] });
  // Eckleisten, Tor mit Kreuzstreben, Luke und Fenster
  for (const s2 of [1, -1]) b.teil(kasten(0.25, H, 0.25), stoff(WEISS), { pos: [x + s2 * W / 2, y + H / 2 + 0.3, vorn] });
  b.teil(kasten(W + 0.2, 0.22, 0.2), stoff(WEISS), { pos: [x, y + H + 0.25, vorn + 0.03] });
  b.teil(kasten(3.3, 3.2, 0.14), stoff(WEISS), { pos: [x, y + 1.9, vorn + 0.03] });
  for (const s2 of [1, -1]) {
    b.teil(kasten(1.42, 2.9, 0.1), stoff('#b23a2b'), { pos: [x + s2 * 0.76, y + 1.8, vorn + 0.08] });
    b.teil(kasten(0.14, 3.1, 0.06), stoff(WEISS), { pos: [x + s2 * 0.76, y + 1.8, vorn + 0.14], rot: [0, 0, 0.45] });
    b.teil(kasten(0.14, 3.1, 0.06), stoff(WEISS), { pos: [x + s2 * 0.76, y + 1.8, vorn + 0.14], rot: [0, 0, -0.45] });
    b.teil(kasten(1.1, 1.1, 0.12), stoff(WEISS), { pos: [x + s2 * 3.1, y + 2.4, vorn + 0.03] });
    b.teil(kasten(0.85, 0.85, 0.1), stoff('#3f5a78', 0.4), { pos: [x + s2 * 3.1, y + 2.4, vorn + 0.06] });
    b.teil(kasten(0.08, 0.9, 0.06), stoff(WEISS), { pos: [x + s2 * 3.1, y + 2.4, vorn + 0.1] });
    b.teil(kasten(0.9, 0.08, 0.06), stoff(WEISS), { pos: [x + s2 * 3.1, y + 2.4, vorn + 0.1] });
  }
  b.teil(kasten(1.3, 1.3, 0.12), stoff(WEISS), { pos: [x, y + H + 1.2, vorn + 0.47] });
  b.teil(kasten(1.0, 1.0, 0.1), stoff('#5a3524'), { pos: [x, y + H + 1.2, vorn + 0.5] });
  addBox(solids, x, z, W, D, y + H + 3.2, y).wand = true;
  // Anbau mit flachem Dach (darauf steht Milas Käfig, nur Hugo kommt hoch)
  const ax = x + W / 2 + 2.2, az = z + 0.6, AH = s.anbauHoehe;
  b.teil(kasten(4.2, AH - 0.16, 5), stoff('#b23a2b'), { pos: [ax, y + (AH - 0.16) / 2, az] });
  b.teil(kasten(4.7, 0.18, 5.5), stoff(DACH), { pos: [ax, y + AH - 0.09, az] });
  for (const s2 of [1, -1]) b.teil(kasten(0.2, AH - 0.16, 0.2), stoff(WEISS), { pos: [ax + s2 * 2.1, y + (AH - 0.16) / 2, az + 2.5] });
  b.teil(kasten(1.3, 1.7, 0.1), stoff(WEISS), { pos: [ax, y + 0.85, az + 2.52] });
  b.teil(kasten(1.05, 1.5, 0.08), stoff(HOLZ_DUNKEL), { pos: [ax, y + 0.78, az + 2.56] });
  addBox(solids, ax, az, 4.7, 5.5, y + AH, y).wand = true;
  // Silo hinter der Scheune
  const sx = x - W / 2 - 2.4, sz = z - 1.5;
  b.teil(zylinder(1.7, 1.8, 6.8, 18), stoff(STEIN), { pos: [sx, y + 3.4, sz] });
  for (const h of [1.6, 3.4, 5.2]) b.teil(ring(1.76, 0.06, 24), stoff('#8f897b'), { pos: [sx, y + h, sz], rot: [PI / 2, 0, 0] });
  b.teil(new THREE.ConeGeometry(2.05, 2.2, 18), stoff('#6f5a50'), { pos: [sx, y + 7.9, sz] });
  b.teil(kugel(0.16, 10), metall('#d9b24a'), { pos: [sx, y + 9.05, sz] });
  addCylinder(solids, sx, sz, 1.8, y + 9, y).wand = true;
  // Heuballen vor der Scheune
  for (const [hx, hz, hy, dreh] of [[-3.3, 1.4, 0, 0.2], [-4.5, 1.1, 0, -0.3], [-3.9, 1.3, 1.02, 0.1], [3.6, 1.6, 0, 1.2]]) {
    b.teil(zylinder(0.6, 0.6, 1.2, 16), stoff('#e6c45c'), { pos: [x + hx, y + 0.6 + hy, vorn + hz], rot: [0, dreh, PI / 2] });
    b.teil(ring(0.6, 0.03, 16), stoff('#c79f3c'), { pos: [x + hx, y + 0.6 + hy, vorn + hz], rot: [0, dreh + PI / 2, 0] });
    if (!hy) addCylinder(solids, x + hx, vorn + hz, 0.62, y + 1.2, y);
  }
}

function baueMuehle(b, solids, m, hoehe, scene) {
  const { x, z } = m, y = hoehe(x, z);
  b.teil(zylinder(2.95, 3.15, 1.1, 18), stoff(STEIN), { pos: [x, y + 0.45, z] });
  b.teil(zylinder(1.75, 2.75, 6.6, 18), stoff('#f3e7c8'), { pos: [x, y + 4.3, z] });
  b.teil(zylinder(3.55, 3.55, 0.16, 20), stoff(HOLZ), { pos: [x, y + 3.2, z] });
  b.teil(ring(3.45, 0.06, 28), stoff(HOLZ_DUNKEL), { pos: [x, y + 4.1, z], rot: [PI / 2, 0, 0] });
  for (let i = 0; i < 14; i++) {
    const w = (i / 14) * PI * 2;
    b.teil(kasten(0.1, 0.9, 0.1), stoff(HOLZ_DUNKEL), { pos: [x + Math.cos(w) * 3.45, y + 3.7, z + Math.sin(w) * 3.45] });
    b.teil(kasten(0.14, 1.1, 0.14), stoff(HOLZ_DUNKEL), { pos: [x + Math.cos(w) * 2.9, y + 2.75, z + Math.sin(w) * 2.9], rot: [0, -w, 0.55] });
  }
  b.teil(new THREE.ConeGeometry(2.25, 2.5, 18), stoff(DACH), { pos: [x, y + 8.85, z] });
  b.teil(zylinder(1.95, 1.8, 0.35, 18), stoff(HOLZ_DUNKEL), { pos: [x, y + 7.65, z] });
  // Tür und Fenster zeigen nach Südosten, zum Teich
  const blick = 0.5, vx = Math.sin(blick), vz = Math.cos(blick);
  b.teil(rundKasten(1.3, 2.1, 0.3, 0.1), stoff(HOLZ_DUNKEL), { pos: [x + vx * 2.62, y + 1.9, z + vz * 2.62], rot: [-0.15, blick, 0] });
  b.teil(kugel(0.07, 8), metall('#d9b24a'), { pos: [x + vx * 2.74 + vz * 0.35, y + 1.9, z + vz * 2.74 - vx * 0.35] });
  for (const [h, r] of [[5.3, 2.02], [6.7, 1.83]]) {
    b.teil(rundKasten(0.75, 0.95, 0.25, 0.08), stoff(WEISS), { pos: [x + vx * r, y + h, z + vz * r], rot: [-0.15, blick, 0] });
    b.teil(rundKasten(0.5, 0.7, 0.27, 0.06), stoff('#3f5a78', 0.4), { pos: [x + vx * r, y + h, z + vz * r], rot: [-0.15, blick, 0] });
  }
  addCylinder(solids, x, z, 3.0, y + 10, y - 1).wand = true;
  // Flügel: eigenes Gelenk, dreht sich
  const fluegel = new THREE.Group();
  fluegel.position.set(x + vx * 2.5, y + 7.3, z + vz * 2.5);
  fluegel.rotation.y = blick;
  const rad = gelenk(fluegel);
  const f = new Bau(rad);
  f.teil(zylinder(0.3, 0.36, 0.9, 12), stoff(HOLZ_DUNKEL), { rot: [PI / 2, 0, 0], pos: [0, 0, -0.1] });
  f.teil(kugel(0.2, 10), metall('#d9b24a'), { pos: [0, 0, 0.38] });
  for (let i = 0; i < 4; i++) {
    const w = (i / 4) * PI * 2;
    const dreh = (px, py) => [px * Math.cos(w) - py * Math.sin(w), px * Math.sin(w) + py * Math.cos(w)];
    const teil = (geo, farbe, px, py, pz) => { const [qx, qy] = dreh(px, py); f.teil(geo, stoff(farbe), { pos: [qx, qy, pz], rot: [0, 0, w] }); };
    teil(kasten(0.2, 5.6, 0.14), HOLZ_DUNKEL, 0, 2.9, 0.25);
    teil(kasten(1.25, 0.09, 0.08), HOLZ_HELL, 0.7, 1.5, 0.25);
    teil(kasten(1.25, 0.09, 0.08), HOLZ_HELL, 0.7, 5.55, 0.25);
    teil(kasten(0.09, 4.15, 0.08), HOLZ_HELL, 1.3, 3.52, 0.25);
    teil(kasten(1.1, 3.95, 0.03), '#f4e9cf', 0.7, 3.52, 0.25);
    for (let k = 1; k < 5; k++) teil(kasten(1.2, 0.06, 0.07), HOLZ_HELL, 0.7, 1.5 + k * 0.81, 0.27);
  }
  f.fertig();
  scene.add(fluegel);
  // Holzplattform mit Kisten daneben (hier steht Flitz' Käfig)
  const p = m.plattform, py = hoehe(p.x, p.z);
  b.teil(kasten(3.2, 0.18, 3.2), stoff(HOLZ), { pos: [p.x, p.hoehe - 0.09, p.z] });
  for (let i = -3; i <= 3; i++) b.teil(kasten(0.03, 0.02, 3.2), stoff(HOLZ_DUNKEL), { pos: [p.x + i * 0.45, p.hoehe + 0.005, p.z] });
  for (const [ox, oz] of [[1.4, 1.4], [-1.4, 1.4], [1.4, -1.4], [-1.4, -1.4]]) {
    const gy = hoehe(p.x + ox, p.z + oz);
    b.teil(zylinder(0.13, 0.15, p.hoehe - gy + 0.2, 8), stoff(HOLZ_DUNKEL), { pos: [p.x + ox, (p.hoehe + gy) / 2 - 0.1, p.z + oz] });
  }
  addBox(solids, p.x, p.z, 3.2, 3.2, p.hoehe, p.hoehe - 0.18);
  const kx = p.x + 0.4, kz = p.z + 2.3, ky = hoehe(kx, kz);
  b.teil(rundKasten(1.1, 1.0, 1.1, 0.05), stoff(HOLZ_HELL), { pos: [kx, ky + 0.45, kz] });
  b.teil(kasten(1.14, 0.1, 1.14), stoff(HOLZ), { pos: [kx, ky + 0.9, kz] });
  addBox(solids, kx, kz, 1.1, 1.1, ky + 0.95, ky - 0.5);
  return { fluegel: rad, plattformY: py };
}

function baueBruecke(b, solids, br, hoehe) {
  const { x, z, breite: W, laenge: L, hoehe: H } = br;
  const bogen = (t) => 0.1 + H * Math.sin(PI * t); // t von 0 bis 1 über die Länge
  const n = 18;
  for (let i = 0; i < n; i++) {
    const t = (i + 0.5) / n, zz = z - L / 2 + t * L, neig = Math.atan(H * PI * Math.cos(PI * t) / L);
    b.teil(rundKasten(W, 0.1, L / n - 0.03, 0.02), stoff(i % 2 ? HOLZ : '#b27d46'), { pos: [x, bogen(t) - 0.05, zz], rot: [-neig, 0, 0] });
  }
  const kurve = (dx, dy) => new THREE.CatmullRomCurve3(Array.from({ length: 9 }, (_, i) => new THREE.Vector3(x + dx, bogen(i / 8) + dy, z - L / 2 + (i / 8) * L)));
  for (const s of [1, -1]) {
    b.teil(new THREE.TubeGeometry(kurve(s * (W / 2 - 0.05), -0.2), 24, 0.11, 8), stoff(HOLZ_DUNKEL));
    b.teil(new THREE.TubeGeometry(kurve(s * (W / 2 - 0.05), 0.95), 24, 0.075, 8), stoff(HOLZ_DUNKEL));
    b.teil(new THREE.TubeGeometry(kurve(s * (W / 2 - 0.05), 0.5), 24, 0.045, 8), stoff(HOLZ));
    for (let i = 0; i <= 4; i++) {
      const t = i / 4, zz = z - L / 2 + t * L, ende = i === 0 || i === 4;
      b.teil(rundKasten(0.2, ende ? 1.35 : 1.1, 0.2, 0.04), stoff(HOLZ_DUNKEL), { pos: [x + s * (W / 2 - 0.05), bogen(t) + (ende ? 0.5 : 0.45), zz] });
      if (ende) b.teil(kugel(0.14, 10), stoff(HOLZ_HELL), { pos: [x + s * (W / 2 - 0.05), bogen(t) + 1.25, zz] });
    }
  }
  // begehbar: acht Stufenstücke, die dem Bogen folgen
  for (let i = 0; i < 8; i++) {
    const t = (i + 0.5) / 8, top = bogen(t);
    addBox(solids, x, z - L / 2 + t * L, W, L / 8 + 0.02, top, top - 0.25);
  }
}

function baueSteg(b, solids, s, gelaende) {
  const lang = s.z0 - s.z1, n = Math.round(lang / 0.42);
  for (let i = 0; i < n; i++) {
    const zz = s.z0 - (i + 0.5) * (lang / n);
    b.teil(rundKasten(s.breite, 0.09, lang / n - 0.04, 0.02), stoff(i % 3 === 1 ? '#b27d46' : HOLZ), { pos: [s.x + (i % 2 ? 0.03 : -0.03), s.hoehe - 0.045, zz] });
  }
  for (const sx of [1, -1]) {
    b.teil(kasten(0.16, 0.2, lang), stoff(HOLZ_DUNKEL), { pos: [s.x + sx * (s.breite / 2 - 0.18), s.hoehe - 0.19, (s.z0 + s.z1) / 2] });
    for (let k = 0; k <= 3; k++) {
      const zz = s.z0 - 0.3 - (k / 3) * (lang - 0.6), gy = gelaende.hoehe(s.x + sx * s.breite / 2, zz), hoch = k === 0 || k === 3 ? 0.75 : 0.25;
      b.teil(zylinder(0.12, 0.13, s.hoehe + hoch - gy + 0.3, 10), stoff(HOLZ_DUNKEL), { pos: [s.x + sx * (s.breite / 2 + 0.02), (s.hoehe + hoch + gy - 0.3) / 2, zz] });
    }
  }
  addBox(solids, s.x, (s.z0 + s.z1) / 2, s.breite, lang, s.hoehe, s.hoehe - 0.25);
}

export function baueZaun(b, solids, a, e, hoehe) {
  const lang = Math.hypot(e[0] - a[0], e[1] - a[1]), n = Math.max(1, Math.round(lang / 2.1));
  for (let i = 0; i <= n; i++) {
    const x = a[0] + (e[0] - a[0]) * (i / n), z = a[1] + (e[1] - a[1]) * (i / n), y = hoehe(x, z);
    b.teil(rundKasten(0.17, 1.15, 0.17, 0.04), stoff(HOLZ), { pos: [x, y + 0.5, z], rot: [0, i * 0.7, 0] });
    if (i < n) {
      const x2 = a[0] + (e[0] - a[0]) * ((i + 1) / n), z2 = a[1] + (e[1] - a[1]) * ((i + 1) / n), y2 = hoehe(x2, z2);
      balken(b, [x, y + 0.85, z], [x2, y2 + 0.85, z2], 0.1, HOLZ_HELL);
      balken(b, [x, y + 0.45, z], [x2, y2 + 0.45, z2], 0.1, HOLZ_HELL);
    }
  }
  for (let d = 0; d <= lang; d += 0.45) addCylinder(solids, a[0] + (e[0] - a[0]) * (d / lang), a[1] + (e[1] - a[1]) * (d / lang), 0.2, hoehe(a[0], a[1]) + 0.95, -1);
}

// laub: Sammler aus laub.js, im neuen Look bekommen die Kronen Blätter. fern: Baum auf den Hügeln, mit weniger Blättern.
export function baueBaum(b, solids, x, z, g, y, rnd, laub = null, fern = false, schnee = 0) {
  const wind = [0.022, x, z, y + 0.4 * g], seg = STIL.klassisch ? 0 : 6;
  b.teil(zylinder(0.2 * g, 0.34 * g, 1.9 * g, 10), wehend('#8a5f3c'), { pos: [x, y + 0.95 * g, z], wind });
  b.teil(zylinder(0.1 * g, 0.16 * g, 0.9 * g, 6), wehend('#8a5f3c'), { pos: [x + 0.3 * g, y + 1.9 * g, z], rot: [0, 0, -0.7], wind });
  const kern = laub ? 0.93 : 1; // die Kugel steckt etwas tiefer, damit die Blätter sie ganz bedecken
  const krone = (px, py, pz, r, sy, farbe) => { if (laub) laub.kugel({ x: px, y: py, z: pz, r, sy, farbe, wind, dicht: fern ? 8 : 22, gross: fern ? 0.5 : 0.31, gruppe: 'b' + x + ',' + z, schnee }); };
  const f = Math.floor(rnd() * GRUEN.length);
  b.teil(kugel(1.35 * g * kern, 14 + seg), wehend(GRUEN[f]), { pos: [x, y + 3.0 * g, z], scale: [1, 0.92, 1], wind });
  krone(x, y + 3.0 * g, z, 1.35 * g, 0.92, GRUEN[f]);
  for (let i = 0; i < 4; i++) {
    const w = rnd() * 6.28, r = (0.75 + rnd() * 0.35) * g;
    const pos = [x + Math.cos(w) * 0.95 * g, y + (2.4 + rnd() * 1.1) * g, z + Math.sin(w) * 0.95 * g], farbe = GRUEN[(f + 1 + i) % GRUEN.length];
    b.teil(kugel(r * kern, 12 + seg), wehend(farbe), { pos, wind });
    krone(pos[0], pos[1], pos[2], r, 1, farbe);
  }
  if (solids) addCylinder(solids, x, z, 0.36 * g, y + 4, y - 1);
}

// Kegel mit gezacktem, hängendem Rand: wirkt wie Zweige statt wie ein Hütchen
function zweige(r, hoch) {
  const g = new THREE.ConeGeometry(r, hoch, 22, 3), p = g.attributes.position;
  for (let i = 0; i < p.count; i++) {
    const t = 0.5 - p.getY(i) / hoch; // 0 Spitze, 1 Rand
    if (t < 0.01) continue;
    const zacke = Math.round((Math.atan2(p.getX(i), p.getZ(i)) / (Math.PI * 2)) * 22) % 2 ? 1 : 0;
    const f = 1 + (zacke ? 0.1 : -0.12) * t - 0.1 * Math.sin(t * Math.PI);
    p.setXYZ(i, p.getX(i) * f, p.getY(i) - (zacke ? 0.12 : 0) * t * hoch * 0.5, p.getZ(i) * f);
  }
  g.computeVertexNormals();
  return g;
}

function baueTanne(b, x, z, g, y, schnee) {
  if (STIL.schick) {
    const wind = [0.012, x, z, y];
    b.teil(zylinder(0.16 * g, 0.24 * g, 1.1 * g, 8), wehend('#6e4a30'), { pos: [x, y + 0.45 * g, z], wind });
    for (let i = 0; i < 5; i++) {
      const r = (1.35 - i * 0.24) * g, hh = 1.35 * g, py = y + (1.35 + i * 0.62) * g;
      b.teil(zweige(r, hh), wehend(['#2f7345', '#377d4a', '#3f8a52', '#48955a', '#52a064'][i]), { pos: [x, py, z], rot: [0, i * 0.5 + x, 0], wind });
      if (schnee) b.teil(zweige(r * 0.93, hh * 0.86), wehend('#f1f8fd'), { pos: [x, py + 0.13 * g, z], rot: [0, i * 0.5 + x + 0.14, 0], wind });
    }
    return;
  }
  b.teil(zylinder(0.16 * g, 0.22 * g, 0.9 * g, 6), stoff('#6e4a30'), { pos: [x, y + 0.45 * g, z] });
  for (let i = 0; i < 3; i++) b.teil(new THREE.ConeGeometry((1.25 - i * 0.3) * g, 1.6 * g, 9), stoff(schnee ? '#eef6fb' : (i % 2 ? '#3f8a52' : '#377d4a')), { pos: [x, y + (1.5 + i * 0.95) * g, z] });
}

// laub: Sammler für Blätter (laub.js), nur im neuen Look
export function createHof({ scene, level, gelaende, solids, laub = null }) {
  const schick = STIL.schick, extra = zufall(303); // eigener Zufall, damit die alten Dinge stehen bleiben, wo sie waren
  const h = gelaende.hoehe, rnd = zufall(11);
  const welt = new THREE.Group();
  welt.name = 'hof';
  const b = new Bau(welt, { feld: STIL.schick ? 24 : 0 });

  baueScheune(b, solids, level.scheune, h);
  const muehle = baueMuehle(b, solids, level.muehle, h, scene);
  baueBruecke(b, solids, level.bruecke, h);
  baueSteg(b, solids, level.steg, gelaende);
  for (const [a, e] of level.zaeune || []) baueZaun(b, solids, a, e, h);

  // Bäume auf dem Hof, Tannen auf den Hügeln (im Nordosten schon verschneit)
  for (const [x, z, g] of level.baeume || []) baueBaum(b, solids, x, z, g, h(x, z), rnd, laub);
  const wf = schick ? level.wasserfall : null, baumOrte = (level.baeume || []).map(([x, z, g]) => ({ x, z, g, y: h(x, z) }));
  const imWeg = (x, z) => (wf && x < wf.x + 9 && Math.abs(z - wf.z) < 7.5) || (schick && (level.felder || []).some((f) => Math.abs(x - f.x) < f.breite / 2 + 1.5 && Math.abs(z - f.z) < f.tiefe / 2 + 1.5));
  for (let i = 0; i < 70; i++) {
    const w = rnd() * PI * 2, d = level.groesse + 6 + rnd() * 22, x = Math.cos(w) * d, z = Math.sin(w) * d;
    if (gelaende.wasserTiefe(x, z) > 0 || imWeg(x, z)) continue;
    const nordost = (x - z) / (d * 1.414);
    if (rnd() > 0.45) baueTanne(b, x, z, 1.3 + rnd() * 1.2, h(x, z), nordost > 0.45);
    else baueBaum(b, null, x, z, 1.1 + rnd() * 0.8, h(x, z), rnd, laub, true, nordost > 0.4 ? 0.85 : 0);
  }
  if (schick) for (let i = 0; i < 26; i++) { // Rotpelz' Winterwald: mehr verschneite Tannen im Nordosten
    const w = -0.15 - extra() * 1.3, d = level.groesse + 9 + extra() * 18, x = Math.cos(w) * d, z = Math.sin(w) * d;
    baueTanne(b, x, z, 1.1 + extra() * 1.3, h(x, z), true);
  }
  for (const [x, z, g] of level.buesche || []) {
    const y = h(x, z);
    for (let i = 0; i < 3; i++) {
      const r = (0.5 + rnd() * 0.25) * g, farbe = GRUEN[(i + Math.floor(x + 40)) % GRUEN.length], pos = [x + (i - 1) * 0.5 * g, y + 0.35 * g, z + (rnd() - 0.5) * 0.4], wind = [0.05, x, z, y];
      b.teil(kugel(laub ? r * 0.93 : r, schick ? 16 : 12), wehend(farbe), { pos, scale: [1, 0.85, 1], wind });
      if (laub) laub.kugel({ x: pos[0], y: pos[1], z: pos[2], r, sy: 0.85, farbe, wind, dicht: 34, gross: 0.24, gruppe: 'u' + x + ',' + z });
    }
    addCylinder(solids, x, z, 0.7 * g, y + 0.8 * g, y - 1);
  }
  for (const [x, z, g] of level.steine || []) {
    const y = h(x, z);
    b.teil(schick ? felsen(g, x + z, 18) : kugel(g, 10), stoff(rnd() > 0.5 ? '#aaa69c' : '#bdb8ac'), { pos: [x, y + g * 0.3, z], rot: [0, rnd() * 3, 0], scale: [1.25, 0.75, 1] });
    b.teil(schick ? felsen(g * 0.55, x, 12) : kugel(g * 0.55, 8), stoff('#9d998f'), { pos: [x + g * 0.9, y + g * 0.15, z + g * 0.4], scale: [1.1, 0.7, 1] });
    addCylinder(solids, x, z, g * 0.95, y + g * 0.95, y - 2);
  }

  // Blumen auf der Wiese
  const BLUETEN = ['#ffffff', '#ffd84f', '#ff9ac1', '#ffffff', '#ffb347', '#c9a0ff'];
  let blumen = 0;
  const blumenOrte = []; // im neuen Look zeichnet sie bewuchs.js, mit Blütenblättern und im Wind
  for (let i = 0; i < 1400 && blumen < 420; i++) {
    const x = (rnd() * 2 - 1) * level.groesse, z = (rnd() * 2 - 1) * level.groesse;
    if (!gelaende.istWiese(x, z)) continue;
    const y = h(x, z), g = 0.8 + rnd() * 0.6, farbe = BLUETEN[Math.floor(rnd() * BLUETEN.length)];
    if (schick) { blumenOrte.push({ x, z, g: g * 1.05, farbe }); blumen++; continue; }
    b.teil(zylinder(0.012, 0.014, 0.2 * g, 4), stoff('#4f9a3a'), { pos: [x, y + 0.1 * g, z] });
    b.teil(kugel(0.06 * g, 6), stoff(farbe), { pos: [x, y + 0.2 * g, z], scale: [1, 0.4, 1] });
    b.teil(kugel(0.024 * g, 5), stoff('#f2b632'), { pos: [x, y + 0.215 * g, z] });
    blumen++;
  }

  // Seerosen auf dem Teich
  for (const [x, z, g] of level.seerosen || []) {
    const y = gelaende.wasserY + 0.02;
    b.teil(new THREE.CylinderGeometry(0.55 * g, 0.55 * g, 0.03, 18, 1, false, 0.3, PI * 2 - 0.6), stoff('#4f9a4a'), { pos: [x, y, z], rot: [0, x * 3, 0] });
    b.teil(new THREE.CylinderGeometry(0.34 * g, 0.34 * g, 0.03, 14, 1, false, 0.3, PI * 2 - 0.6), stoff('#62ad55'), { pos: [x + 0.75 * g, y, z + 0.35 * g], rot: [0, z * 2, 0] });
    if (Math.round(x + z) % 2 === 0) {
      for (let k = 0; k < 7; k++) { const w = (k / 7) * PI * 2; b.teil(kugel(0.09 * g, 8), stoff(k % 2 ? '#ffd3e4' : '#ff9fc4'), { pos: [x + Math.cos(w) * 0.11 * g, y + 0.09, z + Math.sin(w) * 0.11 * g], rot: [0, -w, 0.7], scale: [1.4, 0.5, 0.7] }); }
      b.teil(kugel(0.07 * g, 8), stoff('#ffd84f'), { pos: [x, y + 0.11, z] });
    }
  }
  // Schilf auf der Insel und am Ufer
  for (let i = 0; i < 26; i++) {
    const w = rnd() * PI * 2, amUfer = i > 9;
    const x = amUfer ? level.teich.x + Math.cos(w) * level.teich.rx * 0.97 : level.insel.x + Math.cos(w) * (level.insel.radius - 0.2);
    const z = amUfer ? level.teich.z + Math.sin(w) * level.teich.rz * 0.97 : level.insel.z + Math.sin(w) * (level.insel.radius - 0.2);
    if (amUfer && Math.abs(x - level.steg.x) < 2) continue;
    const y = Math.max(h(x, z), gelaende.wasserY - 0.3), hoch = 1.0 + rnd() * 0.7;
    const wind = [0.13, x, z, y];
    b.teil(zylinder(0.02, 0.03, hoch, 5), wehend('#5b9a45'), { pos: [x, y + hoch / 2, z], rot: [(rnd() - 0.5) * 0.2, 0, (rnd() - 0.5) * 0.2], wind });
    b.teil(kapsel(0.05, 0.2, 6), wehend('#7a4d2c'), { pos: [x, y + hoch, z], wind });
    if (schick) for (let k = 0; k < 4; k++) { // lange, gebogene Blätter um den Kolben
      const a = k * 1.57 + extra(), l = hoch * (0.6 + extra() * 0.35);
      b.teil(new THREE.ConeGeometry(0.035, l, 4), wehend(k % 2 ? '#6bab4f' : '#58973f'), { pos: [x + Math.cos(a) * 0.09, y + l / 2, z + Math.sin(a) * 0.09], rot: [Math.sin(a) * 0.22, 0, -Math.cos(a) * 0.22], scale: [1, 1, 0.35], wind });
    }
  }

  // Gemüsegarten: Kürbisse, Kohl, Möhren, Sonnenblumen, Heuwagen
  const g = level.garten;
  if (g) {
    const gy = h(g.x, g.z);
    for (let r = 0; r < 7; r++) for (let k = 0; k < 8; k++) {
      const x = g.x - g.breite / 2 + 0.9 + k * ((g.breite - 1.8) / 7), z = g.z - g.tiefe / 2 + 1.3 + r * 1.0;
      if (r < 2) { // Kürbisse
        if (k % 2) continue;
        b.teil(kugel(0.36, 12), stoff('#f08a2c'), { pos: [x, gy + 0.25, z], scale: [1, 0.72, 1] });
        b.teil(zylinder(0.04, 0.06, 0.16, 5), stoff('#5b8a3a'), { pos: [x, gy + 0.55, z] });
        b.teil(kugel(0.2, 8), stoff('#5fae4e'), { pos: [x + 0.45, gy + 0.06, z + 0.2], scale: [1.3, 0.25, 1] });
      } else if (r < 4) { // Kohl
        b.teil(kugel(0.24, 10), stoff(k % 2 ? '#8fcf7a' : '#7cc06a'), { pos: [x, gy + 0.18, z], scale: [1, 0.8, 1] });
      } else { // Möhren
        b.teil(new THREE.ConeGeometry(0.07, 0.2, 6), stoff('#f28a2c'), { pos: [x, gy + 0.06, z], rot: [PI, 0, 0] });
        for (let t = 0; t < 3; t++) b.teil(kugel(0.07, 6), stoff('#5fae4e'), { pos: [x + (t - 1) * 0.07, gy + 0.3, z], scale: [0.5, 2.2, 0.5], rot: [0, 0, (t - 1) * 0.4] });
      }
    }
    for (let k = 0; k < 7; k++) baueSonnenblume(b, g.x - g.breite / 2 + 0.8 + k * 1.25, g.z - g.tiefe / 2 + 0.35, gy, 1.7 + (k % 3) * 0.3, 0.2 + (k % 2) * 0.3);
    // Heuwagen
    const wx = g.x + g.breite / 2 + 2.2, wz = g.z + g.tiefe / 2 + 2.2, wy = h(wx, wz);
    b.teil(rundKasten(2.6, 0.5, 1.5, 0.06), stoff(HOLZ), { pos: [wx, wy + 0.85, wz], rot: [0, 0.5, 0] });
    b.teil(kugel(0.95, 12), stoff('#e6c45c'), { pos: [wx, wy + 1.15, wz], scale: [1.35, 0.75, 0.8], rot: [0, 0.5, 0] });
    for (const [ox, oz] of [[-0.9, 0.8], [0.9, 0.8], [-0.9, -0.8], [0.9, -0.8]]) {
      const rx = wx + ox * Math.cos(0.5) + oz * Math.sin(0.5), rz = wz - ox * Math.sin(0.5) + oz * Math.cos(0.5);
      b.teil(zylinder(0.42, 0.42, 0.12, 14), stoff(HOLZ_DUNKEL), { pos: [rx, wy + 0.42, rz], rot: [PI / 2, 0.5, 0] });
      b.teil(zylinder(0.1, 0.1, 0.16, 8), stoff(HOLZ_HELL), { pos: [rx, wy + 0.42, rz], rot: [PI / 2, 0.5, 0] });
    }
    addCylinder(solids, wx, wz, 1.3, wy + 1.6, wy - 1);
  }
  // Die große Sonnenblume (später der Eingang zu Welt 1)
  const sb = level.sonnenblume;
  const grosse = sb ? baueSonnenblume(b, sb.x, sb.z, h(sb.x, sb.z), 3.6, 0.4, 2.3) : null;
  if (sb) addCylinder(solids, sb.x, sb.z, 0.3, 4, -1);

  // Laternen
  for (const [x, z] of level.laternen || []) {
    const y = h(x, z);
    b.teil(rundKasten(0.2, 2.6, 0.2, 0.05), stoff(HOLZ_DUNKEL), { pos: [x, y + 1.3, z] });
    b.teil(rundKasten(0.9, 0.14, 0.14, 0.04), stoff(HOLZ_DUNKEL), { pos: [x + 0.35, y + 2.45, z] });
    b.teil(zylinder(0.012, 0.012, 0.3, 4), metall('#4a4a4a'), { pos: [x + 0.68, y + 2.25, z] });
    b.teil(rundKasten(0.26, 0.34, 0.26, 0.04), schick ? gluehend('#ffae2e', 1.9) : leuchtend('#ffe39a'), { pos: [x + 0.68, y + 1.95, z] });
    b.teil(new THREE.ConeGeometry(0.24, 0.16, 4), metall('#4a4a4a'), { pos: [x + 0.68, y + 2.19, z], rot: [0, PI / 4, 0] });
    b.teil(kasten(0.3, 0.04, 0.3), metall('#4a4a4a'), { pos: [x + 0.68, y + 1.77, z] });
    addCylinder(solids, x, z, 0.16, y + 2.6, y - 1);
    if (schick && !STIL.nachbild) { const s = baueSchein('#ffb84a', 1.5); s.material.opacity = 0.55; s.position.set(x + 0.68, y + 1.95, z); scene.add(s); }
  }
  // --- Details, die erst der neue Look mitbringt ---
  let fall = null;
  if (schick) {
    schmueckeScheune(b, level.scheune, h, extra);
    schmueckeMuehle(b, level.muehle, h, extra);
    schmueckeSilo(b, level.scheune, h, extra);
    baueUfersteine(b, level, gelaende, extra);
    if (wf) fall = baueWasserfall(b, scene, wf, h, gelaende.wasserY, extra);
    const D = level.deko || {};
    for (const [x, z, liegt] of D.faesser || []) baueFass(b, solids, x, z, h(x, z), !!liegt);
    (D.kuebel || []).forEach(([x, z, farbe], i) => baueKuebel(b, solids, laub, x, z, h(x, z), farbe || '#ff9ac1', extra, i));
    for (const bogen of D.rosenbogen || []) baueRosenbogen(b, solids, laub, bogen, h, extra);
    // Blumeninseln: dichte Gruppen an Zäunen, Steinen und Büschen
    const inseln = [...(level.steine || []).map(([x, z, g]) => [x, z, g + 0.35]), ...(level.buesche || []).map(([x, z, g]) => [x, z, g * 0.9]), ...(level.laternen || []).map(([x, z]) => [x, z, 0.4])];
    for (const [a, e] of level.zaeune || []) for (let t = 0.12; t < 1; t += 2.6 / Math.hypot(e[0] - a[0], e[1] - a[1])) inseln.push([a[0] + (e[0] - a[0]) * t, a[1] + (e[1] - a[1]) * t, 0.35]);
    for (const [ix, iz, r] of inseln) {
      const farbe = BLUETEN[Math.floor(extra() * 6)], n = 5 + Math.floor(extra() * 8), w0 = extra() * 6.28;
      for (let i = 0; i < n; i++) {
        const w = w0 + (extra() - 0.5) * 2.4, d = r + extra() * 0.75, x = ix + Math.cos(w) * d, z = iz + Math.sin(w) * d;
        if (gelaende.istWiese(x, z)) blumenOrte.push({ x, z, g: 1.1 + extra() * 0.75, farbe: extra() > 0.25 ? farbe : '#ffffff' });
      }
    }
  }
  b.fertig();
  scene.add(welt);

  // Wolken: ziehen langsam, werfen keinen Schatten
  const wolken = new THREE.Group();
  const wb = new Bau(wolken);
  for (let i = 0; i < 9; i++) {
    const w = (i / 9) * PI * 2 + rnd(), d = 120 + rnd() * 70, x = Math.cos(w) * d, z = Math.sin(w) * d, y = 26 + rnd() * 22, gr = 7 + rnd() * 5;
    for (let k = 0; k < 5; k++) wb.teil(kugel(gr * (0.6 + rnd() * 0.5), 12), stoff('#ffffff'), { pos: [x + (k - 2) * gr * 0.8, y + (k % 2) * gr * 0.25, z + (rnd() - 0.5) * gr], scale: [1, 0.6, 1] });
  }
  wb.fertig({ schatten: false });
  wolken.traverse((o) => { if (o.isMesh) { o.material = o.material.clone(); o.material.fog = false; o.material.emissive = new THREE.Color('#9fb6c8'); o.material.emissiveIntensity = 0.55; } });
  scene.add(wolken);

  return {
    welt, muehle, sonnenblume: grosse, blumenOrte, baumOrte, wasserfall: fall,
    // nachts leuchten die Wolken nicht
    nacht(an) { if (fall) fall.nacht(an); wolken.traverse((o) => { if (o.isMesh) o.material.emissiveIntensity = an ? 0.06 : 0.55; }); },
    update(dt, zeit) {
      muehle.fluegel.rotation.z = -zeit * 0.45;
      wolken.rotation.y = zeit * 0.004;
      if (fall) fall.update(zeit);
    },
  };
}

// Sonnenblume mit Stiel, Blättern, braunem Kern und gelben Blütenblättern. blick: Drehung um die Hochachse.
function baueSonnenblume(b, x, z, y, hoch, blickWunsch, g = 1) {
  const blick = 0; // alle schauen nach Süden zur Sonne (und zum Start)
  const wind = [0.035, x, z, y];
  b.teil(zylinder(0.035 * g, 0.05 * g, hoch, 6), wehend('#5b9a45'), { pos: [x, y + hoch / 2, z], wind });
  for (const [hh, s] of [[0.4, 1], [0.62, -1]]) b.teil(kugel(0.2 * g, 8), wehend('#5fae4e'), { pos: [x + s * 0.2 * g, y + hoch * hh, z], scale: [1.4, 0.2, 0.8], rot: [0, 0, s * 0.4], wind });
  const kx = x + Math.sin(blick) * 0.06 * g, kz = z + Math.cos(blick) * 0.06 * g, ky = y + hoch;
  b.teil(zylinder(0.2 * g, 0.2 * g, 0.08 * g, 14), wehend('#6b4426'), { pos: [kx, ky, kz], rot: [PI / 2 - 0.25, blick, 0], wind });
  for (let k = 0; k < 14; k++) {
    const w = (k / 14) * PI * 2, r = 0.3 * g;
    const lx = Math.cos(w) * r, ly = Math.sin(w) * r;
    b.teil(kugel(0.11 * g, 6), wehend(k % 2 ? '#ffd23f' : '#ffc21f'), {
      wind,
      pos: [kx + lx * Math.cos(blick), ky + ly * 0.97, kz - lx * Math.sin(blick)],
      rot: [-0.25, blick, w], scale: [1.5, 0.55, 0.25],
    });
  }
  return { x: kx, y: ky, z: kz };
}
