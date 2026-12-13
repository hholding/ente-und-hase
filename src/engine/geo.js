// Hilfen, um viele einfache Formen zu EINER Geometrie mit Vertex-Farben zusammenzufassen.
// So braucht die ganze statische Welt (und jede Figur) nur einen Draw Call und keine Textur.
import * as THREE from 'three';

const _farbe = new THREE.Color();
const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _e = new THREE.Euler();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();

// Macht aus einer Three.js-Geometrie ein eingefärbtes, verschobenes Teil mit flachen Flächen.
// pos/rot/scale sind Arrays [x, y, z]. Die übergebene Geometrie wird dabei verbraucht.
export function part(geometry, farbe, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
  const g = geometry.index ? geometry.toNonIndexed() : geometry;
  if (g !== geometry) geometry.dispose();
  _m.compose(_p.set(pos[0], pos[1], pos[2]), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s.set(scale[0], scale[1], scale[2]));
  g.applyMatrix4(_m);
  g.computeVertexNormals(); // ohne Index: jede Fläche bekommt ihre eigene Normale (flat shading)
  faerbe(g, farbe);
  g.deleteAttribute('uv');
  return g;
}

// Setzt eine einheitliche Vertex-Farbe.
export function faerbe(g, farbe) {
  const n = g.attributes.position.count;
  const arr = new Float32Array(n * 3);
  _farbe.set(farbe);
  for (let i = 0; i < n; i++) {
    arr[i * 3] = _farbe.r;
    arr[i * 3 + 1] = _farbe.g;
    arr[i * 3 + 2] = _farbe.b;
  }
  g.setAttribute('color', new THREE.BufferAttribute(arr, 3));
  return g;
}

// Fasst Teile (aus part()) zu einer Geometrie zusammen. Die Teile werden dabei verbraucht.
export function merge(teile) {
  let n = 0;
  for (const t of teile) n += t.attributes.position.count;
  const pos = new Float32Array(n * 3);
  const nor = new Float32Array(n * 3);
  const col = new Float32Array(n * 3);
  let o = 0;
  for (const t of teile) {
    pos.set(t.attributes.position.array, o);
    nor.set(t.attributes.normal.array, o);
    col.set(t.attributes.color.array, o);
    o += t.attributes.position.count * 3;
    t.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  g.computeBoundingSphere();
  return g;
}

// Hellt eine Farbe auf (faktor > 1) oder dunkelt sie ab (faktor < 1).
export function toene(farbe, faktor) {
  return new THREE.Color(farbe).multiplyScalar(faktor);
}
