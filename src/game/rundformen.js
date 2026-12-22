// Kleine Helfer für runde, weiche Formen mit Vertex-Farben (Accessoires, Podeste der Figurenwahl).
import * as THREE from 'three';
import { part, faerbe } from '../engine/geo.js';

const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler();
const _p = new THREE.Vector3(), _s = new THREE.Vector3();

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

