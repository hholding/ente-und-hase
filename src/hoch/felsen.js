// Runde Felsen: ein Körper aus zufälligen Schnittflächen, deren Kanten weich ineinander laufen. Jeder Fels sieht etwas anders aus.
import * as THREE from 'three';
import { zufall } from '../game/gelaende.js';

let nr = 0;
export function fels(r, { saat = ++nr, fein = r > 1.4 ? 7 : r > 0.7 ? 5 : r > 0.4 ? 4 : 2, weich = 14 } = {}) {
  const z = zufall(saat * 97 + 5), E = []; for (let i = 0; i < 15; i++) { const y = 1 - 2 * (i + 0.5) / 15, q = Math.sqrt(1 - y * y), w = i * 2.39996 + z() * 0.9, n = new THREE.Vector3(Math.sin(w) * q, y + (z() - 0.5) * 0.3, Math.cos(w) * q).normalize(); E.push([n.x, n.y, n.z, 0.8 + z() * 0.2]); }
  const weit = (x, y, k) => { let s = 0; for (const e of E) { const d = x * e[0] + y * e[1] + k * e[2]; if (d > 0.12) s += Math.pow(d / e[3], weich); } return Math.min(1.16, Math.pow(s, -1 / weich)); };
  const g = new THREE.IcosahedronGeometry(1, fein), p = g.attributes.position, n = g.attributes.normal, a = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), e = 0.035;
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).normalize(); t.set(Math.abs(a.y) > 0.8 ? 1 : 0, Math.abs(a.y) > 0.8 ? 0 : 1, 0).cross(a).normalize(); b.crossVectors(a, t); const pt = (o, u, v) => { o.copy(a).addScaledVector(t, u).addScaledVector(b, v).normalize(); return o.multiplyScalar(weit(o.x, o.y, o.z)); }; pt(M, 0, 0); pt(A, e, 0).sub(pt(new THREE.Vector3(), -e, 0)); pt(B, 0, e).sub(pt(new THREE.Vector3(), 0, -e)); A.cross(B).normalize(); if (A.dot(a) < 0) A.negate(); n.setXYZ(i, A.x, A.y, A.z); p.setXYZ(i, M.x * r, M.y * r, M.z * r); }
  return g;
}
