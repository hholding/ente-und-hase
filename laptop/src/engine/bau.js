// Bauhelfer für Figuren und Dinge aus weichen, runden Formen.
// Ein "Bau" sammelt Formen für ein Gelenk (eine THREE.Group) und fasst am Ende alle Formen mit
// demselben Material zu einem Mesh zusammen. So bleibt eine Figur bei wenigen Draw Calls,
// obwohl sie aus vielen Teilen besteht.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler();

export const kugel = (r, seg = 28) => new THREE.SphereGeometry(r, seg, Math.max(8, Math.round(seg * 0.7)));
export const kapsel = (r, laenge, seg = 16) => new THREE.CapsuleGeometry(r, laenge, 6, seg);
export const zylinder = (r1, r2, h, seg = 20) => new THREE.CylinderGeometry(r1, r2, h, seg);
export const ring = (r, dicke, seg = 28) => new THREE.TorusGeometry(r, dicke, 10, seg);

// Kasten mit runden Kanten (Breite x, Höhe y, Tiefe z), Mitte im Ursprung.
export function rundKasten(b, h, t, r = 0.03) {
  r = Math.min(r, b / 2 - 0.001, h / 2 - 0.001, t / 2 - 0.001);
  const f = new THREE.Shape();
  const x = b / 2 - r, y = h / 2 - r;
  f.moveTo(-x, -y - r + r); // Startpunkt, die Rundung kommt über den Bevel
  f.moveTo(-x, -y); f.lineTo(x, -y); f.lineTo(x, y); f.lineTo(-x, y); f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: t - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: 4, curveSegments: 4 });
  g.translate(0, 0, -(t - 2 * r) / 2);
  return g;
}

// Flache Form (THREE.Shape) mit Dicke und weicher Kante, Mitte der Dicke bei z = 0.
export function platte(form, dicke, kante = 0.01) {
  const g = new THREE.ExtrudeGeometry(form, { depth: Math.max(0.001, dicke - 2 * kante), bevelEnabled: true, bevelThickness: kante, bevelSize: kante, bevelSegments: 3, curveSegments: 10 });
  g.translate(0, 0, -(dicke - 2 * kante) / 2);
  return g;
}

export class Bau {
  constructor(gruppe) {
    this.gruppe = gruppe;
    this.jeMaterial = new Map();
  }

  // geo: Geometrie, mat: Material, opt: { pos, rot, scale }
  teil(geo, stoffart, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
    const mat = stoffart.m, farbe = stoffart.c;
    const sk = typeof scale === 'number' ? [scale, scale, scale] : scale;
    _m.compose(_p.set(pos[0], pos[1], pos[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s.set(sk[0], sk[1], sk[2]));
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.applyMatrix4(_m);
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    const n = g.attributes.position.count, farben = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { farben[i * 3] = farbe.r; farben[i * 3 + 1] = farbe.g; farben[i * 3 + 2] = farbe.b; }
    g.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    if (!this.jeMaterial.has(mat)) this.jeMaterial.set(mat, []);
    this.jeMaterial.get(mat).push(g);
    return this;
  }

  // Fasst alles zusammen und hängt die Meshes ans Gelenk.
  fertig({ schatten = true } = {}) {
    for (const [mat, geos] of this.jeMaterial) {
      const g = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (geos.length > 1) for (const x of geos) x.dispose();
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = schatten;
      mesh.receiveShadow = schatten;
      this.gruppe.add(mesh);
    }
    this.jeMaterial.clear();
    return this.gruppe;
  }
}

// Gelenk: eine Gruppe an einer Stelle, an der sich später etwas dreht.
export function gelenk(eltern, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  eltern.add(g);
  return g;
}

// Stoffarten. Jede Art ist EIN Material für alle Figuren, die Farbe steckt in den Ecken der Form.
// So wird eine Figur mit vielen Farben trotzdem in wenigen Draw Calls gezeichnet.
// Rückgabe: { m: Material, c: Farbe } für Bau.teil().
const MAT = {
  // Fell und Federn: weicher heller Schimmer am Rand, das wirkt flauschig
  fell: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.88, metalness: 0, sheen: 0.7, sheenRoughness: 0.5, sheenColor: new THREE.Color('#fff4e0') }),
  stoff: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 }),
  glatt: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.45, metalness: 0 }),
  glanz: new THREE.MeshPhysicalMaterial({ vertexColors: true, roughness: 0.16, metalness: 0, clearcoat: 1, clearcoatRoughness: 0.06 }),
  metall: new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.85 }),
  licht: new THREE.MeshBasicMaterial({ vertexColors: true }),
};
const _farben = new Map();
function art(name, farbe) {
  const key = name + farbe;
  if (!_farben.has(key)) _farben.set(key, { m: MAT[name], c: new THREE.Color(farbe) });
  return _farben.get(key);
}
export const fell = (farbe) => art('fell', farbe);
export const stoff = (farbe, rau = 0.8) => art(rau < 0.65 ? 'glatt' : 'stoff', farbe);
export const glanz = (farbe) => art('glanz', farbe);
export const metall = (farbe) => art('metall', farbe);
export const leuchtend = (farbe) => art('licht', farbe);

// Großes glänzendes Auge wie in den Konzeptbildern. Sitzt an der Stelle (x, y, z) auf dem Kopf und
// schaut vom Kopfmittelpunkt weg. Gibt das Gelenk zurück (zum Blinzeln: scale.y).
export function baueAuge(kopf, mitte, stelle, { groesse = 0.095, iris = '#7a4a2b', nachInnen = 1 } = {}) {
  const auge = gelenk(kopf, stelle[0], stelle[1], stelle[2]);
  // Blickrichtung: vom Kopfmittelpunkt weg, aber deutlich mehr nach vorne als die Kopfrundung vorgibt
  const richtung = new THREE.Vector3(stelle[0] - mitte[0], stelle[1] - mitte[1], stelle[2] - mitte[2]).normalize();
  richtung.x *= 0.55; richtung.y *= 0.35; richtung.z += 0.35;
  auge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), richtung.normalize());
  const g = groesse;
  const b = new Bau(auge);
  b.teil(kugel(g, 24), glanz('#ffffff'), { scale: [1, 1.14, 0.5] });
  b.teil(kugel(g * 0.74, 24), glanz(iris), { pos: [-nachInnen * g * 0.1, -g * 0.02, g * 0.25], scale: [1, 1.1, 0.42] });
  b.teil(kugel(g * 0.47, 20), glanz('#1a120e'), { pos: [-nachInnen * g * 0.1, -g * 0.02, g * 0.38], scale: [1, 1.1, 0.4] });
  b.teil(kugel(g * 0.2, 12), leuchtend('#ffffff'), { pos: [-nachInnen * g * 0.1 + g * 0.24, g * 0.3, g * 0.52], scale: [1, 1, 0.4] });
  b.teil(kugel(g * 0.09, 10), leuchtend('#ffffff'), { pos: [-nachInnen * g * 0.1 - g * 0.22, -g * 0.25, g * 0.55], scale: [1, 1, 0.4] });
  b.fertig({ schatten: false });
  return auge;
}
