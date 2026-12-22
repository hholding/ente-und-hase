// Bewuchs: Gras auf der ganzen Wiese, Felder (Weizen, Lavendel) und Blumen, alles im Wind.
// Das Gras fragt die Bodentextur nach ihrer Farbe: Es wächst nur, wo der Boden grün ist, und passt sich ihm an.
// So bleiben Wege, Sand, Beet und Schnee von selbst frei.
import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';
import { STIL } from '../engine/stil.js';
import { windMaterial } from '../engine/wind.js';
import { zufall } from './hof.js';

// Ein Büschel aus schmalen Halmen. Ecken tragen Farbe (unten dunkel, oben hell), Normalen zeigen nach oben: So
// bekommt das Gras dasselbe Licht wie der Boden und wirkt weich.
function bueschel({ halme, hoehe, breite, streu, unten, oben, aehre = null, saat = 1 }) {
  const rnd = zufall(saat), pos = [], farbe = [], idx = [];
  const u = new THREE.Color(...unten), o = new THREE.Color(...oben), a = aehre ? new THREE.Color(...aehre) : null;
  for (let i = 0; i < halme; i++) {
    const w = (i / halme) * 6.283 + rnd(), d = streu * (0.3 + rnd() * 0.7), x = Math.cos(w) * d, z = Math.sin(w) * d;
    const h = hoehe * (0.65 + rnd() * 0.5), b = breite * (0.8 + rnd() * 0.4), neig = 0.3 * h * (0.4 + rnd());
    const q = rnd() * 6.283, bx = Math.cos(q) * b, bz = Math.sin(q) * b, nx = Math.cos(w) * neig, nz = Math.sin(w) * neig, n = pos.length / 3;
    const reihe = (t, br, c) => { for (const s of [-1, 1]) { pos.push(x + nx * t * t + s * bx * br, h * t, z + nz * t * t + s * bz * br); farbe.push(c.r, c.g, c.b); } };
    reihe(0, 1, u);
    if (a) { // Stiel, dann eine dicke Ähre (Weizen) oder Blütenrispe (Lavendel)
      reihe(0.62, 0.6, o); reihe(0.74, 3.0, a); reihe(0.9, 2.4, a);
      pos.push(x + nx, h * 1.04, z + nz); farbe.push(a.r, a.g, a.b);
      for (let k = 0; k < 3; k++) idx.push(n + k * 2, n + k * 2 + 1, n + k * 2 + 3, n + k * 2, n + k * 2 + 3, n + k * 2 + 2);
      idx.push(n + 6, n + 7, n + 8);
    } else {
      reihe(0.55, 0.72, u.clone().lerp(o, 0.55));
      pos.push(x + nx, h, z + nz); farbe.push(o.r, o.g, o.b);
      idx.push(n, n + 1, n + 3, n, n + 3, n + 2, n + 2, n + 3, n + 4);
    }
  }
  const g = new THREE.BufferGeometry(), normal = new Float32Array(pos.length);
  for (let i = 1; i < normal.length; i += 3) normal[i] = 1;
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('normal', new THREE.BufferAttribute(normal, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(farbe, 3));
  g.setIndex(idx);
  return g;
}

const halmMaterial = () => windMaterial(new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, side: THREE.DoubleSide }), { ausweichen: true, weich: true });

// Sammelt Exemplare in Feldern (Kacheln) und macht je Kachel ein InstancedMesh.
class Kacheln {
  constructor(groesse) { this.g = groesse; this.map = new Map(); }
  dazu(x, y, z, drehung, breit, hoch, farbe, wind) {
    const key = Math.floor(x / this.g) + ',' + Math.floor(z / this.g);
    if (!this.map.has(key)) this.map.set(key, []);
    this.map.get(key).push([x, y, z, drehung, breit, hoch, farbe.r, farbe.g, farbe.b, wind]);
  }
  fertig(scene, geos, mats, { schatten = false } = {}) {
    const m = new THREE.Matrix4(), q = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), e = new THREE.Euler(), alle = [];
    const mische = zufall(9);
    for (const liste of this.map.values()) {
      for (let i = liste.length - 1; i > 0; i--) { const j = Math.floor(mische() * (i + 1)), t = liste[i]; liste[i] = liste[j]; liste[j] = t; } // gemischt, damit vorBild() gleichmäßig ausdünnt
      const zahl = liste.length, matrizen = new Float32Array(zahl * 16), farben = new Float32Array(zahl * 3), wind = new Float32Array(zahl * 4);
      liste.forEach((l, i) => {
        m.compose(p.set(l[0], l[1], l[2]), q.setFromEuler(e.set(0, l[3], 0)), s.set(l[4], l[5], l[4])).toArray(matrizen, i * 16);
        farben.set([l[6], l[7], l[8]], i * 3); wind.set([l[9], l[0], l[2], l[1]], i * 4);
      });
      const matrix = new THREE.InstancedBufferAttribute(matrizen, 16), windAttr = new THREE.InstancedBufferAttribute(wind, 4);
      geos.forEach((geo, i) => {
        const g = geo.clone();
        g.setAttribute('wind', windAttr);
        const mesh = new THREE.InstancedMesh(g, mats[i], 0);
        mesh.count = zahl; mesh.instanceMatrix = matrix;
        if (i === 0) mesh.instanceColor = new THREE.InstancedBufferAttribute(farben, 3);
        mesh.receiveShadow = true; mesh.castShadow = schatten;
        mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 0.6;
        mesh.userData.alle = zahl;
        mesh.name = 'bewuchs';
        scene.add(mesh);
        alle.push(mesh);
      });
    }
    return alle;
  }
}

// boden: { hoehe(x, z), farbe(x, z) -> THREE.Color (linear), frei(x, z) }. weit: bis zu dieser Entfernung von der Mitte.
export function createBewuchs({ scene, boden, groesse, weit, felder = [], blumen = [], saat = 31 }) {
  const rnd = zufall(saat), c = new THREE.Color(), gras = new Kacheln(11);
  const dicht = STIL.low ? 5 : 13; // Büschel je m² auf dem Hof
  const setze = (x, z, gr) => {
    if (!boden.frei(x, z)) return;
    c.copy(boden.farbe(x, z));
    if (c.g < c.r * 1.25 || c.g < c.b * 1.9) return; // kein Gras auf Weg, Sand, Erde, Schnee
    const fleck = 0.8 + 0.35 * Math.sin(x * 0.7 + 1.1) * Math.sin(z * 0.6 + 0.4) + rnd() * 0.35;
    gras.dazu(x, boden.hoehe(x, z) - 0.015, z, rnd() * 6.283, gr * (0.9 + rnd() * 0.5), gr * fleck, c, 0.75);
  };
  for (let i = 0, n = (2 * groesse) ** 2 * dicht; i < n; i++) setze((rnd() * 2 - 1) * groesse, (rnd() * 2 - 1) * groesse, 1);
  for (let i = 0, n = STIL.low ? 4000 : 15000; i < n; i++) { // draußen auf den Hügeln: weniger, dafür größere Büschel
    const w = rnd() * 6.283, d = groesse + Math.pow(rnd(), 1.4) * (weit - groesse) * 1.15, x = Math.cos(w) * d, z = Math.sin(w) * d;
    if (Math.max(Math.abs(x), Math.abs(z)) > groesse) setze(x, z, 1.5);
  }
  const grasGeo = bueschel({ halme: 6, hoehe: 0.25, breite: 0.022, streu: 0.12, unten: [0.72, 0.78, 0.62], oben: [1.5, 1.38, 1.15], saat: 3 });
  const halm = halmMaterial();
  const grasMeshes = gras.fertig(scene, [grasGeo], [halm]);

  // --- Felder ---
  const SORTEN = {
    weizen: { reihe: 0.34, hoehe: 0.72, geo: bueschel({ halme: 7, hoehe: 0.72, breite: 0.014, streu: 0.12, unten: [0.5, 0.36, 0.1], oben: [0.86, 0.6, 0.16], aehre: [1.1, 0.74, 0.2], saat: 5 }), wind: 0.42 },
    lavendel: { reihe: 0.5, hoehe: 0.6, geo: bueschel({ halme: 11, hoehe: 0.6, breite: 0.013, streu: 0.2, unten: [0.12, 0.3, 0.09], oben: [0.2, 0.4, 0.16], aehre: [0.42, 0.24, 0.78], saat: 6 }), wind: 0.4 },
  };
  const feldMeshes = [];
  for (const f of felder) {
    const sorte = SORTEN[f.art];
    if (!sorte) continue;
    const kacheln = new Kacheln(9), schritt = f.art === 'weizen' ? 0.3 : 0.36;
    for (let zz = -f.tiefe / 2 + 0.35; zz < f.tiefe / 2 - 0.2; zz += sorte.reihe * (f.art === 'weizen' ? 1 : 1.9)) for (let xx = -f.breite / 2 + 0.35; xx < f.breite / 2 - 0.2; xx += schritt) {
      const x = f.x + xx + (rnd() - 0.5) * 0.14, z = f.z + zz + (rnd() - 0.5) * 0.12;
      if (!boden.frei(x, z)) continue;
      const g = 0.85 + rnd() * 0.35;
      kacheln.dazu(x, boden.hoehe(x, z) - 0.02, z, rnd() * 6.283, 1, g, c.setScalar(0.88 + rnd() * 0.24), sorte.wind);
    }
    feldMeshes.push(...kacheln.fertig(scene, [sorte.geo], [halm]));
  }

  // --- Blumen: Blüte (Farbe je Blume) und Stiel mit gelber Mitte ---
  const blueten = [];
  for (let i = 0; i < 7; i++) {
    const g = new THREE.CircleGeometry(0.042, 6); // ein Blütenblatt, leicht nach oben gebogen
    g.scale(0.72, 1.25, 1); g.translate(0, 0.055, 0); g.rotateX(-Math.PI / 2 + 0.28); g.rotateY((i / 7) * 6.283); g.translate(0, 0.27, 0);
    blueten.push(g);
  }
  const bluete = mergeGeometries(blueten);
  const faerbe = (g, r, gr, b) => { const f = new Float32Array(g.attributes.position.count * 3); for (let i = 0; i < f.length; i += 3) { f[i] = r; f[i + 1] = gr; f[i + 2] = b; } g.setAttribute('color', new THREE.BufferAttribute(f, 3)); return g; };
  const stiel = new THREE.CylinderGeometry(0.008, 0.011, 0.27, 4, 1, true).translate(0, 0.135, 0);
  const mitte = new THREE.SphereGeometry(0.03, 7, 5).scale(1, 0.6, 1).translate(0, 0.28, 0);
  const blatt = [1, -1].map((s) => new THREE.CircleGeometry(0.05, 5).scale(0.5, 1.4, 1).rotateX(-0.9).rotateY(s * 1.4).translate(s * 0.045, 0.08, 0));
  const gruen = mergeGeometries([faerbe(stiel, 0.1, 0.32, 0.05), faerbe(mitte, 0.95, 0.55, 0.04), ...blatt.map((g) => faerbe(g, 0.13, 0.4, 0.07))]);
  bluete.attributes.normal.array.forEach((_, i, a) => { a[i] = i % 3 === 1 ? 1 : 0; });
  const blumenKacheln = new Kacheln(16);
  for (const b of blumen) {
    c.set(b.farbe);
    blumenKacheln.dazu(b.x, boden.hoehe(b.x, b.z), b.z, rnd() * 6.283, b.g, b.g * (0.85 + rnd() * 0.3), c, 0.7);
  }
  const weichMat = (farbig) => windMaterial(new THREE.MeshStandardMaterial({ vertexColors: farbig, roughness: 0.75, side: THREE.DoubleSide }), { ausweichen: true, weich: true });
  const blumenMeshes = blumen.length ? blumenKacheln.fertig(scene, [bluete, gruen], [weichMat(false), weichMat(true)], { schatten: false }) : [];

  const alle = [[grasMeshes, 16, 52], [feldMeshes, 26, 80], [blumenMeshes, 22, 60]], v = new THREE.Vector3();
  return {
    // Weit weg reicht weniger: Je Kachel nur so viele Exemplare zeichnen, wie die Entfernung verlangt.
    vorBild(kameras) {
      for (const [meshes, nah, fern] of alle) for (const m of meshes) {
        let d = Infinity;
        for (const k of kameras) d = Math.min(d, v.copy(m.boundingSphere.center).distanceTo(k.position) - m.boundingSphere.radius);
        m.count = Math.ceil(m.userData.alle * Math.max(0.3, Math.min(1, 1 - (0.7 * (d - nah)) / (fern - nah))));
      }
    },
  };
}
