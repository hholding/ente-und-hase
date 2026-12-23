// Runde Felsen: ein Körper aus zufälligen Schnittflächen, deren Kanten weich ineinander laufen. Jeder Fels sieht etwas anders aus.
import * as THREE from 'three';
import { zufall, rauschen } from '../game/gelaende.js';

let nr = 0;
export function fels(r, { saat = ++nr, fein = r > 1.4 ? 7 : r > 0.7 ? 5 : r > 0.4 ? 4 : 2, weich = 14 } = {}) {
  const z = zufall(saat * 97 + 5), E = []; for (let i = 0; i < 15; i++) { const y = 1 - 2 * (i + 0.5) / 15, q = Math.sqrt(1 - y * y), w = i * 2.39996 + z() * 0.9, n = new THREE.Vector3(Math.sin(w) * q, y + (z() - 0.5) * 0.3, Math.cos(w) * q).normalize(); E.push([n.x, n.y, n.z, 0.8 + z() * 0.2]); }
  const weit = (x, y, k) => { let s = 0; for (const e of E) { const d = x * e[0] + y * e[1] + k * e[2]; if (d > 0.12) s += Math.pow(d / e[3], weich); } return Math.min(1.16, Math.pow(s, -1 / weich)); };
  const g = new THREE.IcosahedronGeometry(1, fein), p = g.attributes.position, n = g.attributes.normal, a = new THREE.Vector3(), t = new THREE.Vector3(), b = new THREE.Vector3(), A = new THREE.Vector3(), B = new THREE.Vector3(), M = new THREE.Vector3(), e = 0.035;
  for (let i = 0; i < p.count; i++) { a.fromBufferAttribute(p, i).normalize(); t.set(Math.abs(a.y) > 0.8 ? 1 : 0, Math.abs(a.y) > 0.8 ? 0 : 1, 0).cross(a).normalize(); b.crossVectors(a, t); const pt = (o, u, v) => { o.copy(a).addScaledVector(t, u).addScaledVector(b, v).normalize(); return o.multiplyScalar(weit(o.x, o.y, o.z)); }; pt(M, 0, 0); pt(A, e, 0).sub(pt(new THREE.Vector3(), -e, 0)); pt(B, 0, e).sub(pt(new THREE.Vector3(), 0, -e)); A.cross(B).normalize(); if (A.dot(a) < 0) A.negate(); n.setXYZ(i, A.x, A.y, A.z); p.setXYZ(i, M.x * r, M.y * r, M.z * r); }
  return g;
}

// Felsturm für runde Blöcke: oben genau so breit wie seine Kollision, darunter gewachsene Schichten mit weichen Kanten
export function felsturm(oben, unten, hoch) {
  const saat = ++nr * 1.7, rund = Math.max(28, Math.round(oben * 26)), H = Math.max(6, Math.min(48, Math.round(hoch * 5))), g = new THREE.CylinderGeometry(oben, unten, hoch, rund, H, true), p = g.attributes.position, v = new THREE.Vector3(), teile = [];
  for (let i = 0; i < p.count; i++) { v.fromBufferAttribute(p, i); const w = Math.atan2(v.x, v.z), t = 0.5 - v.y / hoch, tief = t * hoch, q = Math.hypot(v.x, v.z), s = Math.sin(w), c = Math.cos(w), a = rauschen(s * 1.3 + saat, c * 1.3 + tief * 0.22), b = rauschen(s * 3.2 + 5, c * 3.2 + tief * 0.6 + saat), lage = tief * 0.75 + a * 0.9, f = lage - Math.floor(lage), bauch = Math.sin(Math.min(1, f * 1.25) * Math.PI) * 0.026; const ein = Math.min(1, tief / 0.5), kante = tief < 0.16 ? (1 - Math.sqrt(Math.max(0, 1 - (1 - tief / 0.16) ** 2))) * 0.13 : 0, r = q * (1 + ein * (bauch + a * 0.09 + b * 0.05)) - kante; p.setXYZ(i, s * r, v.y, c * r); }
  g.computeVertexNormals(); const n = g.attributes.normal; for (let j = 0; j <= H; j++) { const a = j * (rund + 1), b = a + rund; v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize(); n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z); } // Naht glätten
  teile.push(g.toNonIndexed()); const d = new THREE.CircleGeometry(oben - 0.12, rund).rotateX(-Math.PI / 2).translate(0, hoch / 2, 0); teile.push(d.toNonIndexed());
  const z = teile[0].attributes.position.count, m = teile[1].attributes.position.count, e = new THREE.BufferGeometry(); for (const k of ['position', 'normal']) { const f = new Float32Array((z + m) * 3); f.set(teile[0].attributes[k].array); f.set(teile[1].attributes[k].array, z * 3); e.setAttribute(k, new THREE.BufferAttribute(f, 3)); } return e;
}
