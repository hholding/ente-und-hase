// Gebäude und Schmuck für einen weicheren, liebevolleren Look (Richtung Konzeptbilder):
// runde Formen mit weichen Normalen, unten dunkler (falsche Umgebungsverdeckung, kostet nichts),
// Scheune mit Tor und Dachterrasse, Windmühle mit Flügeln, Brücke und Steg mit Geländer, Zäune.
// Alles Statische wandert in die eine Welt-Geometrie (kein zusätzlicher Draw Call).
// Nur die Mühlenflügel sind ein eigenes Mesh, weil sie sich drehen.
// Datenformat: "bauten" und "stil" bei Plattformen, siehe docs/datenformat.md.
import * as THREE from 'three';
import { part, faerbe, merge, toene } from '../engine/geo.js';
import { addBox, addCylinder } from '../engine/collision.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3();
const zahl = (v, s) => (typeof v === 'number' && isFinite(v) ? v : s);

const HOLZ = '#a0703f', HOLZ_HELL = '#c08a52', HOLZ_DUNKEL = '#7a5230';
const WEISS = '#f3ede0', ROT = '#c0473a', STEIN = '#b9b2a3', CREME = '#efe3c8';
const ZAUN_HOEHE = 0.8;
const HEU = '#e2bf5b', SAND = '#e3cf98', WIESE = '#8fbf6a', SCHILF = '#6f9a44';

// Wie part(), aber mit weichen Normalen (runde Dinge sehen rund aus statt kantig).
// Nur für indizierte Geometrien (Kugel, Zylinder, Kegel, Torus).
export function glatt(geo, farbe, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  _m.compose(_p.set(pos[0], pos[1], pos[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s.set(scale[0], scale[1], scale[2]));
  geo.applyMatrix4(_m);
  geo.computeVertexNormals();
  const g = geo.index ? geo.toNonIndexed() : geo;
  if (g !== geo) geo.dispose();
  if (g.attributes.uv) g.deleteAttribute('uv');
  faerbe(g, farbe);
  return g;
}

// Runde Formen (Kugel, Zylinder, Kegel, Torus) weich, alles andere wie gehabt kantig.
const RUND = new Set(['SphereGeometry', 'CylinderGeometry', 'ConeGeometry', 'TorusGeometry']);
export function teil(geo, farbe, opts) {
  return RUND.has(geo.type) ? glatt(geo, farbe, opts) : part(geo, farbe, opts);
}

// Kugel statt Ikosaeder: rund statt eckig. detail 0 = kleine Kugel (Augen, Nasen).
export const kugel = (r, detail = 1) => new THREE.SphereGeometry(r, detail ? 16 : 8, detail ? 12 : 6);

// Unten dunkler, oben normal: wirkt, als läge das Ding im eigenen Schatten.
export function schattiere(g, unten = 0.72) {
  g.computeBoundingBox();
  const min = g.boundingBox.min.y, h = Math.max(0.001, g.boundingBox.max.y - min);
  const p = g.attributes.position.array, c = g.attributes.color.array;
  for (let i = 0; i < p.length; i += 3) {
    const t = Math.min(1, (p[i + 1] - min) / h);
    const f = unten + (1 - unten) * (t * (2 - t)); // weich nach oben auslaufen
    c[i] *= f; c[i + 1] *= f; c[i + 2] *= f;
  }
  return g;
}

const box = (b, h, t, farbe, pos, rot) => part(new THREE.BoxGeometry(b, h, t), farbe, { pos, rot });

// Dünner Kollisionskasten für Zäune und Geländer. "luftig": Die Kamera schaut hindurch,
// sie rückt deswegen nicht an die Figur heran (collision.js, strahl).
function gelaender(solids, x, z, breite, tiefe, oben, unten) {
  addBox(solids, x, z, breite, tiefe, oben, unten).luftig = true;
}

// ---------- Plattformen mit Stil ----------
// Gibt Teile für eine Kasten-Plattform zurück (x, z Mitte, oben = Oberseite).
export function stilPlattform(stil, x, z, b, t, oben, dicke) {
  const teile = [];
  const mitte = oben - dicke / 2;
  if (stil === 'heu') {
    teile.push(schattiere(box(b, dicke, t, HEU, [x, mitte, z]), 0.78));
    for (const v of [-0.28, 0.28]) {
      teile.push(box(b + 0.04, dicke + 0.02, 0.1, '#9c7a3a', [x, mitte, z + v * t]));
    }
    // ein paar abstehende Halme oben
    for (let i = 0; i < 6; i++) {
      const hx = x + ((i * 0.37) % 1 - 0.5) * b * 0.8, hz = z + ((i * 0.61) % 1 - 0.5) * t * 0.8;
      teile.push(box(0.04, 0.16, 0.04, toene(HEU, 1.1), [hx, oben + 0.05, hz], [0.4 * (i % 2 ? 1 : -1), i, 0]));
    }
  } else if (stil === 'holz') {
    teile.push(schattiere(box(b, dicke, t, HOLZ, [x, mitte, z]), 0.7));
    // Bretter oben
    const n = Math.max(2, Math.round(t / 0.45));
    for (let i = 0; i < n; i++) {
      teile.push(box(b - 0.06, 0.05, t / n - 0.05, i % 2 ? HOLZ_HELL : toene(HOLZ_HELL, 0.93), [x, oben + 0.02, z - t / 2 + (i + 0.5) * (t / n)]));
    }
    // dunkle Kanten wie bei einer Kiste
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      teile.push(box(0.12, dicke, 0.12, HOLZ_DUNKEL, [x + sx * (b / 2 - 0.05), mitte, z + sz * (t / 2 - 0.05)]));
    }
  } else {
    return null;
  }
  return teile;
}

// ---------- Gebäude ----------
function scheune(d, teile, solids) {
  const x = zahl(d.x, 0), z = zahl(d.z, 0), b = zahl(d.breite, 7), t = zahl(d.tiefe, 6), h = zahl(d.hoehe, 2.3);
  // Wände
  teile.push(schattiere(box(b, h - 0.14, t, ROT, [x, (h - 0.14) / 2, z]), 0.62));
  // Steinsockel
  teile.push(box(b + 0.1, 0.35, t + 0.1, STEIN, [x, 0.17, z]));
  // weiße Eckpfosten und Rahmen oben
  for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
    teile.push(box(0.22, h - 0.1, 0.22, WEISS, [x + sx * b / 2, (h - 0.1) / 2, z + sz * t / 2]));
  }
  teile.push(box(b + 0.2, 0.16, 0.2, WEISS, [x, h - 0.2, z - t / 2]));
  teile.push(box(b + 0.2, 0.16, 0.2, WEISS, [x, h - 0.2, z + t / 2]));
  teile.push(box(0.2, 0.16, t + 0.2, WEISS, [x - b / 2, h - 0.2, z]));
  teile.push(box(0.2, 0.16, t + 0.2, WEISS, [x + b / 2, h - 0.2, z]));
  // großes Tor auf der Westseite (zum Weg) mit weißem X
  const tx = x - b / 2 - 0.04, th = Math.min(1.7, h - 0.5);
  teile.push(box(0.08, th, 2.4, '#8e2f27', [tx, th / 2 + 0.2, z]));
  teile.push(box(0.1, th + 0.1, 0.14, WEISS, [tx - 0.02, th / 2 + 0.2, z - 1.2]));
  teile.push(box(0.1, th + 0.1, 0.14, WEISS, [tx - 0.02, th / 2 + 0.2, z + 1.2]));
  teile.push(box(0.1, 0.14, 2.5, WEISS, [tx - 0.02, th + 0.25, z]));
  const diag = Math.hypot(2.4, th), w = Math.atan2(th, 2.4);
  teile.push(box(0.1, 0.12, diag, WEISS, [tx - 0.03, th / 2 + 0.2, z], [w, 0, 0]));
  teile.push(box(0.1, 0.12, diag, WEISS, [tx - 0.03, th / 2 + 0.2, z], [-w, 0, 0]));
  // runde Fenster vorne und hinten
  for (const sz of [-1, 1]) {
    teile.push(glatt(new THREE.CylinderGeometry(0.42, 0.42, 0.1, 16), WEISS, { pos: [x + 1.2, h * 0.6, z + sz * (t / 2 + 0.03)], rot: [Math.PI / 2, 0, 0] }));
    teile.push(glatt(new THREE.CylinderGeometry(0.3, 0.3, 0.12, 16), '#3b4a5a', { pos: [x + 1.2, h * 0.6, z + sz * (t / 2 + 0.04)], rot: [Math.PI / 2, 0, 0] }));
  }
  // Dachterrasse aus Brettern
  const n = Math.round(t / 0.5);
  for (let i = 0; i < n; i++) {
    teile.push(box(b, 0.12, t / n - 0.04, i % 2 ? HOLZ_HELL : toene(HOLZ_HELL, 0.92), [x, h - 0.06, z - t / 2 + (i + 0.5) * (t / n)]));
  }
  // niedriges Geländer an drei Seiten, zum Tor hin offen. Man kann darüberspringen.
  const pfosten = (px, pz) => teile.push(box(0.1, 0.4, 0.1, WEISS, [px, h + 0.2, pz]));
  for (let i = 0; i <= 7; i++) { const px = x - b / 2 + (i / 7) * b; pfosten(px, z - t / 2 + 0.05); pfosten(px, z + t / 2 - 0.05); }
  for (let i = 1; i < 6; i++) { const pz = z - t / 2 + (i / 6) * t; pfosten(x + b / 2 - 0.05, pz); }
  teile.push(box(b, 0.07, 0.07, WEISS, [x, h + 0.38, z - t / 2 + 0.05]));
  teile.push(box(b, 0.07, 0.07, WEISS, [x, h + 0.38, z + t / 2 - 0.05]));
  teile.push(box(0.07, 0.07, t, WEISS, [x + b / 2 - 0.05, h + 0.38, z]));
  gelaender(solids, x, z - t / 2 + 0.05, b, 0.1, h + 0.42, h);
  gelaender(solids, x, z + t / 2 - 0.05, b, 0.1, h + 0.42, h);
  gelaender(solids, x + b / 2 - 0.05, z, 0.1, t, h + 0.42, h);
  // kleines Giebelhäuschen hinten rechts auf der Terrasse (mit Kollision)
  const gx = x + b / 2 - 1.1, gz = z - t / 2 + 1.0;
  teile.push(schattiere(box(1.6, 1.1, 1.4, ROT, [gx, h + 0.55, gz]), 0.75));
  teile.push(part(new THREE.CylinderGeometry(1.05, 1.05, 1.6, 3), '#7d4a3a', { pos: [gx, h + 1.62, gz], rot: [-Math.PI / 2, 0, 0] }));
  teile.push(box(0.5, 0.7, 0.06, '#3b2a20', [gx, h + 0.45, gz + 0.72]));
  addBox(solids, gx, gz, 1.6, 1.4, h + 1.1, h);
}

function muehle(d, teile, scene) {
  const x = zahl(d.x, 0), z = zahl(d.z, 0), r = zahl(d.radius, 2.2), h = zahl(d.hoehe, 3);
  teile.push(schattiere(glatt(new THREE.CylinderGeometry(r * 0.97, r * 1.08, h, 24, 1), CREME, { pos: [x, h / 2, z] }), 0.7));
  teile.push(glatt(new THREE.CylinderGeometry(r * 1.13, r * 1.16, 0.5, 24), STEIN, { pos: [x, 0.25, z] }));
  // Holzkranz oben und Geländerpfosten
  teile.push(glatt(new THREE.CylinderGeometry(r + 0.12, r + 0.05, 0.16, 24), HOLZ, { pos: [x, h - 0.08, z] }));
  for (let i = 0; i < 14; i++) {
    const w = (i / 14) * Math.PI * 2;
    if (Math.abs(Math.sin(w)) > 0.9 && Math.cos(w) > 0) continue; // Lücke Richtung Treppe (Osten)
    teile.push(box(0.09, 0.45, 0.09, HOLZ_DUNKEL, [x + Math.cos(w) * (r - 0.02), h + 0.22, z + Math.sin(w) * (r - 0.02)]));
  }
  // Tür (Westseite) und Fenster
  teile.push(box(0.1, 1.4, 0.9, HOLZ_DUNKEL, [x - r * 1.04, 0.95, z]));
  teile.push(glatt(new THREE.CylinderGeometry(0.45, 0.45, 0.1, 12), HOLZ_DUNKEL, { pos: [x - r * 1.04, 1.65, z], rot: [0, 0, Math.PI / 2] }));
  for (const w of [0.6, 2.4, 4.0]) teile.push(box(0.4, 0.5, 0.1, '#3b4a5a', [x + Math.cos(w) * r * 1.01, h * 0.6, z + Math.sin(w) * r * 1.01], [0, -w + Math.PI / 2, 0]));
  // Nabe auf der Südseite (zum Start hin, damit man die Flügel sieht)
  const ny = h * 0.85, nz = z + r * 1.02 + 0.25;
  teile.push(glatt(new THREE.CylinderGeometry(0.28, 0.32, 0.5, 12), HOLZ_DUNKEL, { pos: [x, ny, nz - 0.1], rot: [Math.PI / 2, 0, 0] }));
  // Flügel: eigenes Mesh, dreht sich
  const fluegelTeile = [];
  for (let i = 0; i < 4; i++) {
    const w = (i / 4) * Math.PI * 2;
    const len = 2.3;
    const cx = Math.cos(w), cy = Math.sin(w);
    fluegelTeile.push(box(0.12, len, 0.08, HOLZ_DUNKEL, [cx * len / 2, cy * len / 2, 0], [0, 0, w - Math.PI / 2]));
    // Segel neben der Stange
    const ox = -cy * 0.28, oy = cx * 0.28;
    fluegelTeile.push(box(0.5, len * 0.75, 0.04, WEISS, [cx * len * 0.58 + ox, cy * len * 0.58 + oy, -0.02], [0, 0, w - Math.PI / 2]));
  }
  fluegelTeile.push(glatt(new THREE.SphereGeometry(0.22, 10, 8), HOLZ, {}));
  const fluegel = new THREE.Mesh(merge(fluegelTeile), new THREE.MeshLambertMaterial({ vertexColors: true }));
  fluegel.position.set(x, ny, nz + 0.2);
  fluegel.name = 'muehlenfluegel';
  scene.add(fluegel);
  return (zeit) => { fluegel.rotation.z = zeit * 0.6; };
}

function bruecke(d, teile, solids) {
  const x = zahl(d.x, 0), z = zahl(d.z, 0), b = zahl(d.breite, 2.4), t = zahl(d.tiefe, 5), h = zahl(d.hoehe, 1.9);
  const n = Math.round(t / 0.42);
  for (let i = 0; i < n; i++) {
    teile.push(box(b, 0.14, t / n - 0.05, i % 2 ? HOLZ_HELL : toene(HOLZ_HELL, 0.9), [x, h - 0.07, z - t / 2 + (i + 0.5) * (t / n)]));
  }
  teile.push(box(0.18, 0.3, t, HOLZ_DUNKEL, [x - b / 2 + 0.09, h - 0.25, z]));
  teile.push(box(0.18, 0.3, t, HOLZ_DUNKEL, [x + b / 2 - 0.09, h - 0.25, z]));
  // Pfosten bis ins Wasser und Geländer
  for (const sx of [-1, 1]) {
    for (let i = 0; i <= 3; i++) {
      const pz = z - t / 2 + 0.1 + (i / 3) * (t - 0.2);
      teile.push(box(0.14, 0.75, 0.14, HOLZ_DUNKEL, [x + sx * (b / 2 - 0.07), h + 0.37, pz]));
    }
    teile.push(box(0.1, 0.1, t, HOLZ, [x + sx * (b / 2 - 0.07), h + 0.72, z]));
    gelaender(solids, x + sx * (b / 2 - 0.07), z, 0.14, t, h + 0.77, h);
    teile.push(box(0.14, h, 0.14, HOLZ_DUNKEL, [x + sx * (b / 2 - 0.15), h / 2, z - t / 2 + 0.3]));
    teile.push(box(0.14, h, 0.14, HOLZ_DUNKEL, [x + sx * (b / 2 - 0.15), h / 2, z + t / 2 - 0.3]));
  }
}

function steg(d, teile) {
  const x = zahl(d.x, 0), z = zahl(d.z, 0), b = zahl(d.breite, 2.2), t = zahl(d.tiefe, 5), h = zahl(d.hoehe, 0.3);
  const n = Math.round(t / 0.4);
  for (let i = 0; i < n; i++) {
    teile.push(box(b, 0.12, t / n - 0.05, i % 2 ? HOLZ_HELL : toene(HOLZ_HELL, 0.9), [x, h - 0.06, z - t / 2 + (i + 0.5) * (t / n)]));
  }
  for (const sx of [-1, 1]) for (const sz of [-0.45, 0, 0.45]) {
    teile.push(glatt(new THREE.CylinderGeometry(0.1, 0.12, 1.6, 8), HOLZ_DUNKEL, { pos: [x + sx * (b / 2 - 0.05), h - 0.65, z + sz * t] }));
  }
}

function insel(d, teile) {
  const x = zahl(d.x, 0), z = zahl(d.z, 0), r = zahl(d.radius, 2.6), h = zahl(d.hoehe, 0.3);
  teile.push(schattiere(glatt(new THREE.CylinderGeometry(r * 0.98, r * 1.18, 1.3, 24), SAND, { pos: [x, h - 0.65, z] }), 0.6));
  teile.push(glatt(new THREE.CylinderGeometry(r * 0.82, r * 0.86, 0.1, 24), WIESE, { pos: [x, h + 0.02, z] }));
  // Schilf am Rand
  for (let i = 0; i < 9; i++) {
    const w = i * 0.75 + 0.3, rr = r * (0.88 + (i % 3) * 0.04);
    const hh = 0.6 + (i % 3) * 0.2;
    teile.push(glatt(new THREE.CylinderGeometry(0.03, 0.04, hh, 5), SCHILF, { pos: [x + Math.cos(w) * rr, h + hh / 2, z + Math.sin(w) * rr], rot: [(i % 2 ? 0.15 : -0.12), 0, 0.1] }));
    if (i % 2 === 0) teile.push(glatt(new THREE.CylinderGeometry(0.06, 0.06, 0.22, 6), '#6b4a2b', { pos: [x + Math.cos(w) * rr, h + hh + 0.05, z + Math.sin(w) * rr] }));
  }
}

function zaun(d, teile, solids) {
  const ax = zahl(d.x, 0), az = zahl(d.z, 0), bis = d.bis || {};
  const bx = zahl(bis.x, ax), bz = zahl(bis.z, az);
  const len = Math.hypot(bx - ax, bz - az);
  if (len < 0.1) return;
  const w = Math.atan2(bx - ax, bz - az);
  const n = Math.max(1, Math.round(len / 1.3));
  for (let i = 0; i <= n; i++) {
    const t = i / n;
    teile.push(box(0.12, 0.8, 0.12, WEISS, [ax + (bx - ax) * t, 0.4, az + (bz - az) * t], [0, w, 0]));
  }
  for (const y of [0.35, 0.65]) teile.push(box(0.06, 0.09, len, WEISS, [(ax + bx) / 2, y, (az + bz) / 2], [0, w, 0]));
  // Kollision: 0,8 m hoch, also überspringbar. Gerade Zäune sind ein dünner Kasten,
  // schräge eine Kette kleiner Säulen (Kästen gibt es nur entlang der Achsen).
  if (Math.abs(bx - ax) < 0.01) gelaender(solids, ax, (az + bz) / 2, 0.12, len, ZAUN_HOEHE, 0);
  else if (Math.abs(bz - az) < 0.01) gelaender(solids, (ax + bx) / 2, az, len, 0.12, ZAUN_HOEHE, 0);
  else {
    const m = Math.ceil(len / 0.25);
    for (let i = 0; i <= m; i++) {
      addCylinder(solids, ax + (bx - ax) * (i / m), az + (bz - az) * (i / m), 0.08, ZAUN_HOEHE, 0).luftig = true;
    }
  }
}

// Baut alle "bauten" aus der Level-Datei in die Teile-Liste. Gibt eine Funktion fürs Bild zurück.
export function baueBauten(level, teile, solids, scene) {
  const jedesBild = [];
  for (const d of level.bauten || []) {
    if (d.art === 'scheune') scheune(d, teile, solids);
    else if (d.art === 'muehle') jedesBild.push(muehle(d, teile, scene));
    else if (d.art === 'bruecke') bruecke(d, teile, solids);
    else if (d.art === 'steg') steg(d, teile);
    else if (d.art === 'insel') insel(d, teile);
    else if (d.art === 'zaun') zaun(d, teile, solids);
    else console.warn('Unbekannter Bau in level1.json:', d.art);
  }
  return (zeit) => { for (const f of jedesBild) f(zeit); };
}

// Weichere Bäume und Büsche: runde Kronen statt kantiger Klötze.
export function weicherBaum() {
  return merge([
    schattiere(glatt(new THREE.CylinderGeometry(0.2, 0.3, 1.8, 8), '#8a5a3b', { pos: [0, 0.9, 0] }), 0.7),
    glatt(new THREE.SphereGeometry(1.25, 14, 10), '#5f9e4c', { pos: [0, 2.55, 0], scale: [1, 0.9, 1] }),
    glatt(new THREE.SphereGeometry(0.9, 12, 9), '#6fae55', { pos: [0.55, 3.25, 0.25] }),
    glatt(new THREE.SphereGeometry(0.8, 12, 9), '#78b35a', { pos: [-0.6, 3.0, -0.2] }),
  ]);
}

export function weicherBusch() {
  return merge([
    glatt(new THREE.SphereGeometry(0.6, 12, 8), '#5f9e4c', { pos: [0, 0.4, 0], scale: [1, 0.85, 1] }),
    glatt(new THREE.SphereGeometry(0.45, 10, 8), '#78b35a', { pos: [0.5, 0.32, 0.1] }),
    glatt(new THREE.SphereGeometry(0.4, 10, 8), '#6aa852', { pos: [-0.4, 0.28, 0.25] }),
  ]);
}
