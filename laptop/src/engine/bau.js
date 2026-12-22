// Bauhelfer für Figuren und Dinge aus weichen, runden Formen.
// Ein "Bau" sammelt Formen für ein Gelenk (eine THREE.Group) und fasst am Ende alle Formen mit
// demselben Material zu einem Mesh zusammen. So bleibt eine Figur bei wenigen Draw Calls,
// obwohl sie aus vielen Teilen besteht.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STIL } from './stil.js';
import { windMaterial, windTiefe } from './wind.js';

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
  // feld: Kantenlänge in Metern. Große Bauten wie der Hof werden damit in Felder geteilt, gezeichnet wird nur, was im Bild ist.
  constructor(gruppe, { feld = 0 } = {}) {
    this.gruppe = gruppe;
    this.feld = feld;
    this.jeMaterial = new Map(); // Schlüssel: Material und Feld
  }

  // geo: Geometrie, mat: Material, opt: { pos, rot, scale, wind }
  // wind (nur für laub()): [Stärke, Anker x, Anker z, Bodenhöhe], siehe wind.js
  teil(geo, stoffart, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], wind = null } = {}) {
    const mat = stoffart.m, farbe = stoffart.c;
    const sk = typeof scale === 'number' ? [scale, scale, scale] : scale;
    _m.compose(_p.set(pos[0], pos[1], pos[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2], rot[3] || 'XYZ')), _s.set(sk[0], sk[1], sk[2]));
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    g.applyMatrix4(_m);
    for (const name of Object.keys(g.attributes)) if (name !== 'position' && name !== 'normal') g.deleteAttribute(name);
    const n = g.attributes.position.count, farben = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) { farben[i * 3] = farbe.r; farben[i * 3 + 1] = farbe.g; farben[i * 3 + 2] = farbe.b; }
    g.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    if (mat.userData.wind) {
      const w = new Float32Array(n * 4);
      if (wind) for (let i = 0; i < n; i++) w.set(wind, i * 4);
      g.setAttribute('wind', new THREE.BufferAttribute(w, 4));
    }
    let key = mat.uuid;
    if (this.feld) { g.computeBoundingBox(); g.boundingBox.getCenter(_p); key += Math.round(_p.x / this.feld) + ',' + Math.round(_p.z / this.feld); g.boundingBox = null; }
    if (!this.jeMaterial.has(key)) this.jeMaterial.set(key, { mat, geos: [] });
    this.jeMaterial.get(key).geos.push(g);
    return this;
  }

  // Fasst alles zusammen und hängt die Meshes ans Gelenk.
  fertig({ schatten = true } = {}) {
    for (const { mat, geos } of this.jeMaterial.values()) {
      const g = geos.length === 1 ? geos[0] : mergeGeometries(geos, false);
      if (geos.length > 1) for (const x of geos) x.dispose();
      const mesh = new THREE.Mesh(g, mat);
      mesh.castShadow = schatten;
      mesh.receiveShadow = schatten;
      if (mat.userData.wind) mesh.customDepthMaterial = windTiefe();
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
  laub: windMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }), { durchsicht: true }),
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
// Alles, was sich im Wind wiegt (Bäume, Büsche, Schilf, Sonnenblumen). Im klassischen Look ganz normaler Stoff.
export const laub = (farbe) => (STIL.klassisch ? stoff(farbe) : art('laub', farbe));
// Leuchtet heller als Weiß, damit das Bloom anspringt (Laternen, Eier). Ohne Post-Processing einfach leuchtend.
export function gluehend(farbe, staerke = 2.4) {
  if (!STIL.nachbild) return leuchtend(farbe);
  const key = 'glut' + staerke + farbe;
  if (!_farben.has(key)) _farben.set(key, { m: MAT.licht, c: new THREE.Color(farbe).multiplyScalar(staerke) });
  return _farben.get(key);
}

// Freundliches Knopfauge: dunkel, hochoval, mit zwei Glanzpunkten. Kein Weiß außen herum, das wirkte starr.
// Sitzt an der Stelle (x, y, z) im Kopf-Gelenk und schaut vom Kopfmittelpunkt weg, aber vor allem nach vorn.
// Gibt das Gelenk zurück (zum Blinzeln: scale.y).
export function baueAuge(kopf, mitte, stelle, { groesse = 0.075, farbe = '#3b2416' } = {}) {
  const auge = gelenk(kopf, stelle[0], stelle[1], stelle[2]);
  const richtung = new THREE.Vector3(stelle[0] - mitte[0], stelle[1] - mitte[1], stelle[2] - mitte[2]).normalize();
  richtung.x *= 0.6; richtung.y *= 0.4; richtung.z += 0.3;
  auge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), richtung.normalize());
  const g = groesse;
  const b = new Bau(auge);
  b.teil(kugel(g, 24), glanz(farbe), { scale: [0.8, 1.12, 0.38] });
  b.teil(kugel(g * 0.62, 20), glanz('#120b08'), { pos: [0, -g * 0.05, g * 0.13], scale: [0.8, 1.12, 0.38] });
  b.teil(kugel(g * 0.27, 12), leuchtend('#ffffff'), { pos: [g * 0.2, g * 0.42, g * 0.3], scale: [1, 1.1, 0.4] });
  b.teil(kugel(g * 0.13, 10), leuchtend('#ffffff'), { pos: [-g * 0.2, -g * 0.32, g * 0.34], scale: [1, 1, 0.4] });
  b.fertig({ schatten: false });
  return auge;
}
