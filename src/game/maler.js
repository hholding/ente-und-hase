// Maler: sammelt eingefärbte Formen und macht daraus EINE Geometrie (Welt, Deko, Dinge). Wie Bau in bau.js, nur
// ohne Gelenke. Runde Formen behalten weiche Normalen, Kästen bleiben kantig.
import * as THREE from 'three';
import { kunst, kugel, zylinder, kegel, ring, kasten, kapsel, rundKasten, platte } from './bau.js';

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color(), _d = new THREE.Color();

export class Maler {
  constructor() { this.t = []; this.ox = 0; this.oy = 0; this.oz = 0; this.w = 0; this.f = 1; }
  // Ursprung für alles Folgende: Lage, Drehung um die Hochachse (Radiant), Größe
  ab(x = 0, y = 0, z = 0, w = 0, f = 1) { this.ox = x; this.oy = y; this.oz = z; this.w = w; this.f = f; return this; }

  // opt: pos, rot, scale, unten (Farbe am Fuß: Faktor 0..1 oder Farbe), wert (Zufallston 0..1), flach (kantige Normalen)
  teil(geo, farbe, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1], unten, flach, art } = {}) {
    const sk = typeof scale === 'number' ? [scale, scale, scale] : scale;
    let g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    const stoff = kunst ? kunst.vorher(this, geo, g, farbe, { art: art || this.art }, sk) : null; // nur Stufe "hoch"
    _m.compose(_p.fromArray(pos), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2], rot[3] || 'XYZ')), _s.fromArray(sk));
    g.applyMatrix4(_m);
    if (this.f !== 1 || this.w || this.ox || this.oy || this.oz) {
      _m.compose(_p.set(this.ox, this.oy, this.oz), _q.setFromAxisAngle(_s.set(0, 1, 0), this.w), _s.clone().set(this.f, this.f, this.f));
      g.applyMatrix4(_m);
    }
    if (flach) g.computeVertexNormals();
    const p = g.attributes.position, n = p.count, col = new Float32Array(n * 3);
    _c.set(farbe);
    if (unten === undefined) for (let i = 0; i < n; i++) { col[i * 3] = _c.r; col[i * 3 + 1] = _c.g; col[i * 3 + 2] = _c.b; }
    else {
      let min = Infinity, max = -Infinity;
      for (let i = 0; i < n; i++) { const y = p.getY(i); if (y < min) min = y; if (y > max) max = y; }
      if (typeof unten === 'number') _d.copy(_c).multiplyScalar(unten); else _d.set(unten);
      const h = Math.max(0.001, max - min);
      for (let i = 0; i < n; i++) {
        const t = (p.getY(i) - min) / h, k = t * (2 - t);
        col[i * 3] = _d.r + (_c.r - _d.r) * k; col[i * 3 + 1] = _d.g + (_c.g - _d.g) * k; col[i * 3 + 2] = _d.b + (_c.b - _d.b) * k;
      }
    }
    g.setAttribute('color', new THREE.BufferAttribute(col, 3));
    if (g.attributes.uv) g.deleteAttribute('uv');
    if (stoff) kunst.nachher(this, g, stoff, farbe);
    this.t.push(g);
    return this;
  }
  kasten(b, h, t, farbe, pos, rot, unten) { return this.teil(kasten(b, h, t), farbe, { pos, rot, unten }); }
  rundkasten(b, h, t, r, farbe, pos, rot, unten) { return this.teil(rundKasten(b, h, t, r), farbe, { pos, rot, unten }); }
  kugel(r, farbe, pos, scale, unten) { return this.teil(kugel(r, r > 0.6 ? 24 : r > 0.2 ? 16 : 9), farbe, { pos, scale, unten }); }
  rund(r1, r2, h, farbe, pos, rot, unten) { return this.teil(zylinder(r1, r2, h, Math.max(r1, r2) > 1.5 ? 36 : Math.max(r1, r2) > 0.4 ? 22 : 11), farbe, { pos, rot, unten }); }
  kegel(r, h, farbe, pos, rot, unten) { return this.teil(kegel(r, h, r > 0.8 ? 20 : 11), farbe, { pos, rot, unten }); }
  ring(r, d, farbe, pos, rot, scale) { return this.teil(ring(r, d, r > 1 ? 40 : 24), farbe, { pos, rot, scale }); }
  kapsel(r, l, farbe, pos, rot, scale) { return this.teil(kapsel(r, l, 10), farbe, { pos, rot, scale }); }
  platte(form, dicke, farbe, pos, rot, scale) { return this.teil(platte(form, dicke, Math.min(0.02, dicke * 0.3)), farbe, { pos, rot, scale }); }
  // kantiger Brocken (Fels, Kristall)
  brocken(r, farbe, pos, scale, rot) { if (kunst) return this.teil(kunst.fels(r), farbe, { pos, scale, rot, art: 'stein' }); return this.teil(new THREE.DodecahedronGeometry(r, 0), farbe, { pos, scale, rot, flach: true }); }
  // Balken (oder mit rund: Rohr, Seil) von A nach B
  balken(a, b, dicke, farbe, breite, rund) {
    const dx = b[0] - a[0], dy = b[1] - a[1], dz = b[2] - a[2], l = Math.hypot(dx, dy, dz) || 0.01;
    const g = rund ? zylinder(dicke / 2, dicke / 2, l, 9).rotateX(Math.PI / 2) : kasten(breite || dicke, dicke, l);
    _e.set(-Math.asin(dy / l), Math.atan2(dx, dz), 0, 'YXZ'); _q.setFromEuler(_e); _e.set(0, 0, 0, 'XYZ');
    g.applyQuaternion(_q);
    return this.teil(g, farbe, { pos: [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (a[2] + b[2]) / 2] });
  }
  geometrie() { return fuege(this.t); }
}
export function fuege(teile) {
  let n = 0;
  for (const t of teile) n += t.attributes.position.count;
  const ort = kunst ? kunst.fuege(teile, n) : null;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3);
  let o = 0;
  for (const t of teile) {
    pos.set(t.attributes.position.array, o); nor.set(t.attributes.normal.array, o); col.set(t.attributes.color.array, o);
    o += t.attributes.position.count * 3; t.dispose();
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.BufferAttribute(nor, 3)); g.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (ort) g.setAttribute('ort', ort);
  g.computeBoundingSphere();
  return g;
}
export const male = (fn) => { const m = new Maler(); fn(m); return m.geometrie(); };
export function ton(farbe, faktor) { return new THREE.Color(farbe).multiplyScalar(faktor); }
export function misch(a, b, t) { return new THREE.Color(a).lerp(new THREE.Color(b), t); }
