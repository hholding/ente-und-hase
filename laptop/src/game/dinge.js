// Dinge im Spiel, alle selbst gebaut: Käfig, Herz, Hinweistafel, Blechhuhn, Blechhecht, Kikeriki-Kaiser,
// goldenes Ei, Nest und ein weicher Lichtschein für alles, was leuchtet.
import * as THREE from 'three';
import { Bau, gelenk, kugel, kapsel, zylinder, ring, rundKasten, stoff, glanz, metall, leuchtend } from '../engine/bau.js';
import { STIL } from '../engine/stil.js';

const PI = Math.PI;
export const KAEFIG_RADIUS = 0.95;
export const KAEFIG_HOEHE = 1.95;

// Weicher Lichtschein (immer zur Kamera gedreht). Ersetzt hier das Bloom: kostet fast nichts.
let scheinBild = null;
export function baueSchein(farbe = '#ffd870', groesse = 2) {
  if (!scheinBild) {
    const c = document.createElement('canvas');
    c.width = c.height = 128;
    const g = c.getContext('2d'), v = g.createRadialGradient(64, 64, 0, 64, 64, 64);
    v.addColorStop(0, 'rgba(255,255,255,1)'); v.addColorStop(0.25, 'rgba(255,255,255,0.55)');
    v.addColorStop(0.6, 'rgba(255,255,255,0.14)'); v.addColorStop(1, 'rgba(255,255,255,0)');
    g.fillStyle = v; g.fillRect(0, 0, 128, 128);
    scheinBild = new THREE.CanvasTexture(c);
    scheinBild.colorSpace = THREE.SRGBColorSpace;
  }
  const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: scheinBild, color: farbe, transparent: true, opacity: 0.8, blending: THREE.AdditiveBlending, depthWrite: false, fog: false }));
  s.scale.setScalar(groesse);
  s.renderOrder = 4;
  return s;
}

// ---------------------------------------------------------------- Käfig
// Runder Käfig mit Holzboden, Eisenstäben, Kuppel und goldenem Schloss. Ursprung unten in der Mitte.
export function baueKaefig() {
  const g = new THREE.Group();
  const b = new Bau(g);
  const R = KAEFIG_RADIUS, eisen = metall('#7b8591'), dunkel = metall('#555e69'), gold = metall('#e3b94f');
  b.teil(zylinder(R + 0.06, R + 0.1, 0.14, 28), stoff('#8d6a43'), { pos: [0, 0.07, 0] });
  b.teil(ring(R, 0.05, 32), dunkel, { pos: [0, 0.15, 0], rot: [PI / 2, 0, 0] });
  b.teil(ring(R, 0.05, 32), dunkel, { pos: [0, 1.45, 0], rot: [PI / 2, 0, 0] });
  for (let i = 0; i < 12; i++) {
    const w = (i / 12) * PI * 2 + PI / 12;
    b.teil(zylinder(0.035, 0.035, 1.3, 8), eisen, { pos: [Math.sin(w) * R, 0.8, Math.cos(w) * R] });
  }
  for (let i = 0; i < 3; i++) b.teil(new THREE.TorusGeometry(R, 0.035, 8, 22, PI), eisen, { pos: [0, 1.45, 0], rot: [0, (i * PI) / 3, 0], scale: [1, 0.46, 1] });
  b.teil(kugel(0.1, 14), gold, { pos: [0, 1.45 + R * 0.46 + 0.06, 0] });
  // Schloss, zeigt nach vorn (+z)
  b.teil(rundKasten(0.26, 0.24, 0.1, 0.04), gold, { pos: [0, 0.8, R + 0.04] });
  b.teil(ring(0.08, 0.024, 14), gold, { pos: [0, 0.95, R + 0.04] });
  b.teil(kugel(0.03, 8), stoff('#3a2a14', 0.4), { pos: [0, 0.8, R + 0.095], scale: [1, 1.5, 0.5] });
  b.fertig();
  return g;
}

// ---------------------------------------------------------------- Herz
// Gibt Geometrie und Material für ein InstancedMesh zurück. Mitte im Ursprung, etwa 0,6 m breit.
export function baueHerz() {
  const g = new THREE.Group();
  const rot = glanz('#ee3f4e');
  new Bau(g)
    .teil(kugel(0.17, 18), rot, { pos: [-0.118, 0.08, 0], scale: [1, 1, 0.72] })
    .teil(kugel(0.17, 18), rot, { pos: [0.118, 0.08, 0], scale: [1, 1, 0.72] })
    .teil(new THREE.ConeGeometry(0.27, 0.4, 22), rot, { pos: [0, -0.175, 0], rot: [PI, 0, 0], scale: [1, 1, 0.66] })
    .fertig({ schatten: false });
  const mesh = g.children[0];
  return { geometry: mesh.geometry, material: mesh.material };
}

// ---------------------------------------------------------------- Hinweistafel
// Holzschild mit eingeschnitztem Maulwurfsgesicht. falsch: von Rotpelz in Fuchs-Orange übermalt.
export function baueTafel(falsch) {
  const g = new THREE.Group();
  const b = new Bau(g);
  const holz = stoff('#8a5f38'), brett = stoff(falsch ? '#f08a36' : '#d4a468'), zeile = stoff(falsch ? '#7a3a12' : '#6a4526');
  b.teil(rundKasten(0.15, 1.25, 0.15, 0.04), holz, { pos: [0, 0.62, 0] });
  b.teil(rundKasten(1.3, 0.78, 0.1, 0.04), brett, { pos: [0, 1.3, 0.07] });
  b.teil(rundKasten(1.42, 0.1, 0.16, 0.04), holz, { pos: [0, 1.72, 0.07] });
  // Maulwurf: dunkler Kopf, rosa Nase, runde Brille
  b.teil(kugel(0.17, 16), stoff('#5d4c44'), { pos: [-0.4, 1.3, 0.13], scale: [1, 0.92, 0.35] });
  b.teil(kugel(0.05, 10), glanz('#f4a0b4'), { pos: [-0.4, 1.25, 0.19] });
  for (const s of [1, -1]) {
    b.teil(ring(0.05, 0.012, 14), metall('#e3b94f'), { pos: [-0.4 + s * 0.065, 1.35, 0.185] });
    b.teil(kugel(0.04, 10), glanz('#d7e8f2'), { pos: [-0.4 + s * 0.065, 1.35, 0.175], scale: [1, 1, 0.3] });
  }
  for (const [breite, y] of [[0.6, 1.46], [0.52, 1.31], [0.44, 1.16]]) b.teil(rundKasten(breite, 0.05, 0.03, 0.012), zeile, { pos: [0.2 - (0.6 - breite) / 2, y, 0.125] });
  if (falsch) for (const [x, lang] of [[-0.5, 0.2], [0.1, 0.3], [0.48, 0.16]]) b.teil(kapsel(0.035, lang, 8), brett, { pos: [x, 0.9 - lang / 2, 0.1] }); // Farbnasen
  b.fertig();
  return g;
}

// ---------------------------------------------------------------- Aufziehschlüssel
function baueSchluessel() {
  const g = new THREE.Group();
  const gold = metall('#e9bd4a');
  new Bau(g)
    .teil(zylinder(0.03, 0.03, 0.24, 10), gold, { pos: [0, 0, -0.12], rot: [PI / 2, 0, 0] })
    .teil(ring(0.09, 0.03, 16), gold, { pos: [0.1, 0, -0.26] })
    .teil(ring(0.09, 0.03, 16), gold, { pos: [-0.1, 0, -0.26] })
    .fertig();
  return g;
}

// ---------------------------------------------------------------- Blechhuhn
// Aufziehhuhn aus Blech mit Nieten. Vorne ist +z, Ursprung bei den Füßen. Der Schlüssel ist ein eigenes Teil.
export function baueBlechhuhn() {
  const wurzel = new THREE.Group();
  const pose = gelenk(wurzel);
  const b = new Bau(pose);
  const blech = metall('#d3d8de'), dunkel = metall('#9099a3'), rot = stoff('#dd4640', 0.5), gelb = stoff('#f4a93e', 0.5), schwarz = glanz('#1d1a1a');
  b.teil(kugel(0.3, 26), blech, { pos: [0, 0.45, -0.02], scale: [1, 0.95, 1.15] });
  b.teil(ring(0.3, 0.02, 28), dunkel, { pos: [0, 0.45, -0.02], rot: [0, PI / 2, 0], scale: [1.16, 0.96, 1] }); // Naht
  for (let i = 0; i < 7; i++) {
    const w = -0.4 + (i / 6) * (PI + 0.8);
    b.teil(kugel(0.02, 8), dunkel, { pos: [0.035, 0.45 + Math.sin(w) * 0.29, -0.02 + Math.cos(w) * 0.345] });
  }
  b.teil(kugel(0.2, 22), blech, { pos: [0, 0.8, 0.14] });
  for (const [y, z, r] of [[1.0, 0.22, 0.06], [1.04, 0.13, 0.075], [1.0, 0.03, 0.06]]) b.teil(kugel(r, 12), rot, { pos: [0, y, z], scale: [0.55, 1, 1] });
  b.teil(kugel(0.05, 10), rot, { pos: [0, 0.64, 0.3], scale: [0.7, 1.3, 0.7] });
  b.teil(new THREE.ConeGeometry(0.075, 0.18, 14), gelb, { pos: [0, 0.78, 0.37], rot: [PI / 2, 0, 0] });
  for (const s of [1, -1]) {
    b.teil(kugel(0.045, 12), schwarz, { pos: [s * 0.1, 0.86, 0.29] });
    b.teil(kugel(0.014, 8), leuchtend('#ffffff'), { pos: [s * 0.11, 0.875, 0.328] });
    b.teil(rundKasten(0.12, 0.028, 0.04, 0.01), stoff('#3d434b', 0.4), { pos: [s * 0.1, 0.925, 0.3], rot: [0, 0, -s * 0.45] }); // grimmige Braue
    b.teil(kugel(0.17, 16), dunkel, { pos: [s * 0.29, 0.46, -0.03], scale: [0.22, 0.72, 0.95] }); // Flügel
    b.teil(zylinder(0.028, 0.028, 0.2, 8), gelb, { pos: [s * 0.11, 0.1, 0] });
    b.teil(kugel(0.075, 10), gelb, { pos: [s * 0.11, 0.025, 0.05], scale: [1, 0.3, 1.45] });
  }
  for (const [w, lang] of [[-0.9, 0.9], [-0.6, 1.1], [-0.3, 0.85]]) b.teil(kugel(0.13, 12), blech, { pos: [0, 0.62 - w * 0.08, -0.36], rot: [w, 0, 0], scale: [0.22, lang, 0.6] });
  b.fertig();
  return { wurzel, pose, schluessel: baueSchluessel() };
}

// ---------------------------------------------------------------- Blechhecht
// Langer Blechfisch mit Zähnen. Ursprung an der Wasserlinie, vorne ist +z.
export function baueBlechhecht() {
  const wurzel = new THREE.Group();
  const pose = gelenk(wurzel);
  const b = new Bau(pose);
  const blech = metall('#c9d6d0'), ruecken = metall('#5f8f72'), bauch = metall('#f0f4f1'), flosse = stoff('#e6733a', 0.5), schwarz = glanz('#1d1a1a');
  b.teil(kugel(0.25, 22), blech, { pos: [0, 0.3, 0], scale: [0.75, 0.8, 2.4] });
  b.teil(kugel(0.2, 18), ruecken, { pos: [0, 0.4, -0.05], scale: [0.62, 0.5, 2.5] });
  b.teil(kugel(0.2, 18), bauch, { pos: [0, 0.22, 0.05], scale: [0.7, 0.5, 2.2] });
  b.teil(new THREE.ConeGeometry(0.14, 0.42, 14), blech, { pos: [0, 0.31, 0.72], rot: [PI / 2, 0, 0], scale: [1, 1, 0.8] });
  b.teil(new THREE.ConeGeometry(0.1, 0.34, 12), metall('#a3b0aa'), { pos: [0, 0.2, 0.69], rot: [PI / 2 + 0.3, 0, 0] });
  for (const [x, z] of [[0.06, 0.7], [-0.06, 0.7], [0.035, 0.8], [-0.035, 0.8], [0.085, 0.6], [-0.085, 0.6]]) b.teil(new THREE.ConeGeometry(0.024, 0.07, 6), stoff('#ffffff', 0.4), { pos: [x, 0.225, z], rot: [PI, 0, 0] });
  for (const s of [1, -1]) {
    b.teil(kugel(0.07, 14), glanz('#f4d53e'), { pos: [s * 0.13, 0.39, 0.42] });
    b.teil(kugel(0.036, 10), schwarz, { pos: [s * 0.172, 0.395, 0.462] });
    b.teil(rundKasten(0.035, 0.035, 0.16, 0.01), stoff('#33403a', 0.4), { pos: [s * 0.13, 0.47, 0.43], rot: [0, 0, -s * 0.5] });
    b.teil(new THREE.ConeGeometry(0.07, 0.2, 8), flosse, { pos: [s * 0.2, 0.22, 0.2], rot: [0, 0, -s * 1.9], scale: [1, 1, 0.4] });
    for (let i = 0; i < 4; i++) b.teil(kugel(0.016, 6), metall('#8f9c96'), { pos: [s * 0.175, 0.3, -0.35 + i * 0.2] }); // Nieten
  }
  b.teil(new THREE.ConeGeometry(0.13, 0.28, 8), flosse, { pos: [0, 0.56, -0.3], rot: [-0.6, 0, 0], scale: [0.35, 1, 1] });
  b.teil(new THREE.ConeGeometry(0.15, 0.36, 8), flosse, { pos: [0, 0.42, -0.74], rot: [2.21, 0, 0], scale: [0.35, 1, 1] });
  b.teil(new THREE.ConeGeometry(0.15, 0.36, 8), flosse, { pos: [0, 0.18, -0.74], rot: [0.93, 0, 0], scale: [0.35, 1, 1] });
  b.fertig();
  wurzel.scale.setScalar(1.3);
  return { wurzel, pose, schluessel: baueSchluessel() };
}

// ---------------------------------------------------------------- Kikeriki-Kaiser
// Ein riesiger Blechhahn mit Krone und prächtigen Schwanzfedern, dreimal so groß wie ein Blechhuhn.
export function baueKaiser(groesse = 3) {
  const huhn = baueBlechhuhn();
  const wurzel = new THREE.Group();
  wurzel.add(huhn.wurzel);
  huhn.wurzel.scale.setScalar(groesse);
  const extra = new THREE.Group();
  const b = new Bau(extra);
  const gold = metall('#f2c94c');
  b.teil(new THREE.CylinderGeometry(0.125, 0.11, 0.09, 18), gold, { pos: [0, 1.1, 0.12] });
  for (let i = 0; i < 5; i++) {
    const w = (i / 5) * PI * 2;
    b.teil(new THREE.ConeGeometry(0.036, 0.11, 8), gold, { pos: [Math.sin(w) * 0.1, 1.19, 0.12 + Math.cos(w) * 0.1] });
    b.teil(kugel(0.02, 8), glanz(i % 2 ? '#d64541' : '#4fa3e0'), { pos: [Math.sin(w) * 0.118, 1.1, 0.12 + Math.cos(w) * 0.118] });
  }
  // Bunte Schwanzfedern und ein roter Umhangkragen
  const federn = ['#d64541', '#f2a541', '#3f9a6a', '#4f7fd0', '#d64541'];
  federn.forEach((f, i) => {
    const w = (i - 2) * 0.3;
    b.teil(kugel(0.16, 12), metall(f), { pos: [Math.sin(w) * 0.2, 0.78 + Math.cos(w) * 0.08, -0.42], rot: [-0.75, 0, -w], scale: [0.2, 1.7, 0.5] });
  });
  b.teil(ring(0.19, 0.04, 20), stoff('#b3262b', 0.5), { pos: [0, 0.66, 0.1], rot: [PI / 2 - 0.3, 0, 0] });
  b.fertig();
  huhn.pose.add(extra);
  huhn.schluessel.position.set(0, 0.55, -0.24);
  huhn.pose.add(huhn.schluessel);
  return { wurzel, pose: huhn.pose, schluessel: huhn.schluessel };
}

// ---------------------------------------------------------------- Goldenes Ei
const eiMaterial = new THREE.MeshStandardMaterial({ color: '#ffd24a', emissive: '#ffae1a', emissiveIntensity: 0.85, roughness: 0.22, metalness: 0.35 });
if (STIL.nachbild) eiMaterial.emissiveIntensity = 1.5; // heller als Weiß: das Ei leuchtet mit Bloom
export function baueEi(groesse = 0.35, mitSchein = true) {
  const g = new THREE.Group();
  const ei = new THREE.Mesh(kugel(groesse, 24), eiMaterial);
  ei.scale.set(1, 1.3, 1);
  ei.castShadow = true;
  g.add(ei);
  if (mitSchein) g.add(baueSchein('#ffd870', groesse * (STIL.nachbild ? 4.5 : 7)));
  return g;
}

// ---------------------------------------------------------------- Nest
// Emmis Nest am Teich: ein Kranz aus Stroh. Die Eier kommen einzeln dazu (szenen.js).
export function baueNest() {
  const g = new THREE.Group();
  const b = new Bau(g);
  const stroh = ['#d9b25c', '#c79a45', '#e6c574'];
  b.teil(zylinder(0.62, 0.5, 0.12, 20), stoff('#b98f42'), { pos: [0, 0.06, 0] });
  for (let i = 0; i < 3; i++) b.teil(ring(0.6 - i * 0.03, 0.11 - i * 0.015, 24), stoff(stroh[i]), { pos: [0, 0.13 + i * 0.09, 0], rot: [PI / 2, 0, i], scale: [1, 1, 0.9] });
  for (let i = 0; i < 16; i++) {
    const w = (i / 16) * PI * 2 + (i % 3) * 0.2;
    b.teil(kapsel(0.018, 0.32, 6), stoff(stroh[i % 3]), { pos: [Math.sin(w) * 0.68, 0.2 + (i % 4) * 0.04, Math.cos(w) * 0.68], rot: [Math.cos(w) * 1.1, 0, -Math.sin(w) * 1.1] });
  }
  b.fertig();
  return g;
}
