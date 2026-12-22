// Liebe im Detail (nur im neuen Look): Wasserfall mit Felsen, Fässer, Blumenkübel, Rosenbogen, Dachschindeln,
// Wetterhahn, Kiesel am Ufer. Orte stehen in content/level1.json unter "wasserfall" und "deko".
// Alles Feste landet im selben Bau wie der Hof, kostet also keine zusätzlichen Draw Calls.
import * as THREE from 'three';
import { kugel, zylinder, ring, rundKasten, kapsel, stoff, metall } from '../engine/bau.js';
import { addCylinder } from '../engine/collision.js';

const PI = Math.PI;
const HOLZ = '#a9743f', HOLZ_DUNKEL = '#7d532f', HOLZ_HELL = '#cfa46a';
const FELS = ['#a39d92', '#b3ada1', '#928c83', '#aaa59b'];

// Felsbrocken: eine Kugel mit Beulen, weich schattiert
export function felsen(r, saat = 1, seg = 14) {
  const g = new THREE.SphereGeometry(r, seg, Math.round(seg * 0.7)), p = g.attributes.position, v = new THREE.Vector3();
  for (let i = 0; i < p.count; i++) {
    v.fromBufferAttribute(p, i).divideScalar(r);
    const b = 1 + 0.13 * Math.sin(v.x * 3.1 + saat) * Math.cos(v.y * 2.7 + saat * 1.7) + 0.09 * Math.sin(v.z * 5.3 + saat * 2.3 + v.x * 2.0) + 0.05 * Math.sin(v.y * 8.0 + saat + v.z * 4);
    p.setXYZ(i, v.x * r * b, v.y * r * b, v.z * r * b);
  }
  g.computeVertexNormals();
  // Naht der Kugel glätten: erste und letzte Spalte bekommen dieselbe Normale
  const n = g.attributes.normal, spalten = seg + 1;
  for (let j = 0; j * spalten < p.count; j++) {
    const a = j * spalten, b = a + seg;
    v.set(n.getX(a) + n.getX(b), n.getY(a) + n.getY(b), n.getZ(a) + n.getZ(b)).normalize();
    n.setXYZ(a, v.x, v.y, v.z); n.setXYZ(b, v.x, v.y, v.z);
  }
  return g;
}

// ---------------------------------------------------------------- Wasserfall
// Er stürzt am westlichen Ende des Bachs über eine Felskante. Die Kante selbst formt gelaende.js.
export function baueWasserfall(b, scene, wf, h, wasserY, rnd) {
  const { x, z, hoehe: H, breite: B } = wf;
  // Felswand: links und rechts gestapelte Brocken, hinter dem Wasser dunklere
  for (let s = -1; s <= 1; s += 2) for (let k = 0; k < 6; k++) {
    const dz = B / 2 + 0.75 + k * 1.75, hoch = H * (1 - Math.max(0, k - 2) * 0.17);
    for (let y = 0.2; y < hoch; y += 1.35) {
      const r = 1.05 + rnd() * 0.5;
      b.teil(felsen(r, rnd() * 9), stoff(FELS[Math.floor(rnd() * 4)]), { pos: [x - 0.45 - y * 0.12 + rnd() * 0.4 - k * 0.12, wasserY + y, z + s * (dz + rnd() * 0.3)], rot: [rnd(), rnd() * 6, 0], scale: [1, 0.85, 1.15] });
    }
  }
  for (let y = 0; y < H; y += 1.1) for (let k = -1; k <= 1; k++) b.teil(felsen(1.1, rnd() * 9), stoff('#7f7a72'), { pos: [x - 1.35, wasserY + y - 0.1, z + k * 1.35], scale: [0.8, 0.8, 1.1] });
  for (const [dx, dz, r] of [[1.5, B / 2 + 0.7, 0.75], [1.9, -B / 2 - 0.6, 0.65], [2.9, B / 2 + 0.35, 0.45], [0.9, 0.75, 0.42], [1.1, -0.9, 0.5]]) b.teil(felsen(r, rnd() * 9), stoff(FELS[Math.floor(rnd() * 4)]), { pos: [x + dx, wasserY + 0.05, z + dz], scale: [1.1, 0.8, 1] });

  // Das Wasser: ein gebogenes Band, oben fast waagerecht, dann im Bogen hinunter
  const geo = new THREE.PlaneGeometry(1, 1, 10, 26), p = geo.attributes.position, uv = geo.attributes.uv;
  const oben = wasserY + H + 0.1;
  for (let i = 0; i < p.count; i++) {
    const t = 1 - uv.getY(i), q = p.getX(i) * 2; // t: 0 oben, 1 unten
    const fall = Math.max(0, (t - 0.14) / 0.86);
    p.setXYZ(i, x - 1.7 + Math.min(1, t / 0.14) * 1.35 + Math.sqrt(fall) * 0.95 - q * q * 0.12, oben - fall * fall * (3 - 2 * fall) * (H + 0.18) * 0.25 - Math.pow(fall, 1.35) * (H + 0.18) * 0.75, z + (q * B * (0.42 + fall * 0.1)));
  }
  geo.computeVertexNormals();
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide,
    uniforms: { zeit: { value: 0 }, hell: { value: 1 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float zeit, hell; varying vec2 vUv;
      float hash(vec2 p) { return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
      float rausch(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(hash(i), hash(i + vec2(1, 0)), f.x), mix(hash(i + vec2(0, 1)), hash(i + vec2(1, 1)), f.x), f.y); }
      void main() {
        float t = 1.0 - vUv.y, fall = t * t * 0.5 + t;
        float s = rausch(vec2(vUv.x * 11.0, fall * 3.0 - zeit * 2.1)) * 0.6 + rausch(vec2(vUv.x * 26.0 + 5.0, fall * 6.0 - zeit * 3.4)) * 0.4;
        float gischt = smoothstep(0.8, 1.0, t + (s - 0.5) * 0.25);
        float rand = smoothstep(0.0, 0.14, min(vUv.x, 1.0 - vUv.x) + (s - 0.5) * 0.12);
        vec3 c = mix(vec3(0.17, 0.52, 0.78), vec3(0.93, 0.98, 1.0), smoothstep(0.42, 0.72, s) * 0.85 + 0.1);
        c = mix(c, vec3(1.0), gischt) * hell;
        gl_FragColor = vec4(c, rand * mix(0.94, 0.6, gischt));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const band = new THREE.Mesh(geo, mat);
  band.name = 'wasserfall';
  band.renderOrder = 2;
  scene.add(band);
  return { x: x + 0.6, y: wasserY, z, breite: B, update(zeit) { mat.uniforms.zeit.value = zeit; }, nacht(an) { mat.uniforms.hell.value = an ? 0.2 : 1; } };
}

// ---------------------------------------------------------------- Fässer, Kübel, Rosenbogen
export function baueFass(b, solids, x, z, y, liegt = false) {
  const profil = [[0.001, 0], [0.3, 0], [0.36, 0.22], [0.39, 0.46], [0.36, 0.7], [0.3, 0.92], [0.27, 0.92], [0.26, 0.88], [0.001, 0.88]].map((p) => new THREE.Vector2(p[0], p[1]));
  const lage = liegt ? { pos: [x - 0.46, y + 0.38, z], rot: [0, 0, -PI / 2] } : { pos: [x, y, z] };
  b.teil(new THREE.LatheGeometry(profil, 18), stoff('#a06a38'), lage);
  for (const [h, r] of [[0.16, 0.352], [0.32, 0.383], [0.62, 0.383], [0.78, 0.352]]) b.teil(zylinder(r, r, 0.045, 18), metall('#6b655c'), liegt ? { pos: [x - 0.46 + h, y + 0.38, z], rot: [0, 0, -PI / 2] } : { pos: [x, y + h, z] });
  addCylinder(solids, x, z, 0.4, y + (liegt ? 0.76 : 0.92), y - 1);
}

// Halbes Fass voller Blumen. Die Blumen selbst sammelt "blumen" (siehe bewuchs.js), das Grün macht das Laub.
export function baueKuebel(b, solids, laub, x, z, y, farbe, rnd, nr) {
  b.teil(new THREE.LatheGeometry([[0.001, 0], [0.31, 0], [0.4, 0.42], [0.36, 0.42], [0.34, 0.36], [0.001, 0.36]].map((p) => new THREE.Vector2(p[0], p[1])), 18), stoff('#a8713d'), { pos: [x, y, z] });
  for (const [h, r] of [[0.08, 0.332], [0.32, 0.386]]) b.teil(zylinder(r, r + 0.008, 0.045, 18), metall('#6b655c'), { pos: [x, y + h, z] });
  b.teil(kugel(0.31, 12), stoff('#4f9440'), { pos: [x, y + 0.4, z], scale: [1, 0.55, 1] });
  laub.kugel({ x, y: y + 0.42, z, r: 0.34, sy: 0.6, farbe: '#5fae4e', wind: [0.12, x, z, y + 0.3], dicht: 75, gross: 0.15, gruppe: 'kuebel' + nr });
  for (let i = 0; i < 15; i++) { // Blütenbälle
    const w = i * 2.4, d = 0.3 * Math.sqrt((i + 0.4) / 15), hh = y + 0.62 - d * 0.5;
    blueten(b, x + Math.cos(w) * d, hh, z + Math.sin(w) * d, 0.07 + rnd() * 0.02, i % 4 === 3 ? '#ffffff' : farbe);
  }
  addCylinder(solids, x, z, 0.42, y + 0.5, y - 1);
}
// Kleine Blüte aus fünf runden Blättern mit gelber Mitte
function blueten(b, x, y, z, r, farbe) {
  for (let i = 0; i < 5; i++) b.teil(kugel(r * 0.62, 6), stoff(farbe), { pos: [x + Math.cos(i * 1.257) * r * 0.62, y, z + Math.sin(i * 1.257) * r * 0.62], scale: [1, 0.5, 1] });
  b.teil(kugel(r * 0.38, 6), stoff('#f5bf3a'), { pos: [x, y + r * 0.22, z] });
}

// Rosenbogen über dem Weg: vier Pfosten, Balken, darauf Ranken mit Rosen. weit: lichte Breite in x-Richtung.
export function baueRosenbogen(b, solids, laub, { x, z, weit = 4, tief = 1.8 }, h, rnd) {
  const H = 2.75;
  for (const sx of [1, -1]) {
    const px = x + (sx * weit) / 2;
    for (const sz of [1, -1]) {
      const pz = z + (sz * tief) / 2, y = h(px, pz);
      b.teil(rundKasten(0.2, H + 0.3, 0.2, 0.04), stoff(HOLZ_DUNKEL), { pos: [px, y + H / 2 - 0.15, pz] });
      b.teil(rundKasten(0.62, 0.11, 0.11, 0.03), stoff(HOLZ), { pos: [px - sx * 0.25, y + H - 0.42, pz], rot: [0, 0, sx * 0.8] });
      addCylinder(solids, px, pz, 0.18, y + H, y - 1);
    }
    const y = h(px, z);
    b.teil(rundKasten(0.16, 0.18, tief + 0.7, 0.04), stoff(HOLZ), { pos: [px, y + H, z] });
    for (const hh of [0.7, 1.4, 2.1]) b.teil(rundKasten(0.06, 0.06, tief, 0.02), stoff(HOLZ_HELL), { pos: [px, y + hh, z] });
  }
  const y = h(x, z);
  for (let i = 0; i < 5; i++) b.teil(rundKasten(weit + 1.0, 0.13, 0.11, 0.03), stoff(i % 2 ? HOLZ : '#b27d46'), { pos: [x, y + H + 0.15, z - tief / 2 + (i / 4) * tief] });
  // Ranken: die Pfosten hinauf und oben über die Balken
  const ranke = [];
  for (const sx of [1, -1]) for (const sz of [1, -1]) for (let k = 0; k < 5; k++) ranke.push([x + (sx * weit) / 2 + (rnd() - 0.5) * 0.12, y + 0.35 + k * 0.52, z + (sz * tief) / 2 + (rnd() - 0.5) * 0.15, 0.2 + rnd() * 0.08]);
  for (let i = 0; i < 26; i++) ranke.push([x + (i / 25 - 0.5) * (weit + 0.7), y + H + 0.27 + rnd() * 0.1, z + (rnd() - 0.5) * tief * 1.05, 0.27 + rnd() * 0.13]);
  ranke.forEach(([rx, ry, rz, r], i) => {
    laub.kugel({ x: rx, y: ry, z: rz, r, sy: 0.85, farbe: i % 3 ? '#5da94a' : '#73bd58', wind: [0.02, rx, rz, y], dicht: 60, gross: 0.17, gruppe: 'bogen' });
    b.teil(kugel(r * 0.8, 8), stoff('#4d8f3e'), { pos: [rx, ry, rz], scale: [1, 0.85, 1] });
    for (let k = 0; k < 3; k++) {
      const w = rnd() * 6.28, f = ['#f2789f', '#fbb6cb', '#ffffff', '#e8557f'][Math.floor(rnd() * 4)], gr = 0.065 + rnd() * 0.035;
      const ox = rx + Math.cos(w) * r * 0.95, oy = ry + (rnd() - 0.2) * r * 0.9, oz = rz + Math.sin(w) * r * 0.95;
      b.teil(kugel(gr, 8), stoff(f), { pos: [ox, oy, oz] });
      b.teil(ring(gr * 0.72, gr * 0.34, 9), stoff(f), { pos: [ox, oy + gr * 0.25, oz], rot: [PI / 2, 0, 0] });
    }
  });
}

// ---------------------------------------------------------------- Scheune und Mühle
export function schmueckeScheune(b, s, h, rnd) {
  const { x, z, breite: W, tiefe: D } = s, y = h(x, z), H = 4.0, vorn = z + D / 2;
  // Bretterfugen an Front und Seite
  for (let i = 1; i < 18; i++) {
    const px = x - W / 2 + (i / 18) * W;
    if (Math.abs(px - x) < 1.75) continue;
    b.teil(new THREE.BoxGeometry(0.035, H - 0.1, 0.02), stoff('#a83324'), { pos: [px, y + H / 2 + 0.3, vorn + 0.012] });
  }
  for (const sx of [1, -1]) for (let i = 1; i < 14; i++) b.teil(new THREE.BoxGeometry(0.02, H - 0.1, 0.035), stoff('#a83324'), { pos: [x + sx * (W / 2 + 0.012), y + H / 2 + 0.3, z - D / 2 + (i / 14) * D] });
  for (let i = -6; i <= 6; i++) {
    const px = i * 0.62, hoch = 2.75 * (1 - Math.abs(px) / (W / 2)) - 0.1;
    if (hoch > 0.2) b.teil(new THREE.BoxGeometry(0.035, hoch, 0.02), stoff('#a83324'), { pos: [x + px, y + H + 0.36 + hoch / 2, vorn + 0.49] });
  }
  // Dachschindeln: versetzte Reihen in leicht verschiedenen Brauntönen
  const halb = W / 2 + 0.5, lang = Math.hypot(3.1, halb), schraeg = Math.atan2(3.1, halb), REIHEN = 11, JE = 13, tief = D + 1.0;
  const TON = ['#8a4f35', '#96583b', '#7d472f', '#9c6143', '#87502f'];
  for (const sx of [1, -1]) for (let r = 0; r < REIHEN; r++) {
    const t = (r + 0.45) / REIHEN, cx = x + sx * (halb * (1 - t) + Math.sin(schraeg) * 0.05), cy = y + H + 0.3 + 3.1 * t + Math.cos(schraeg) * 0.06;
    for (let k = 0; k < JE; k++) {
      const b0 = tief / JE, zz = z - tief / 2 + (k + 0.5 + (r % 2 ? 0.25 : -0.25)) * b0;
      b.teil(new THREE.BoxGeometry(lang / REIHEN + 0.07, 0.07, b0 - 0.035), stoff(TON[Math.floor(rnd() * 5)]), { pos: [cx, cy, Math.max(z - tief / 2 + b0 / 2 - 0.1, Math.min(z + tief / 2 - b0 / 2 + 0.1, zz))], rot: [0, 0, -sx * (schraeg + 0.06)] });
    }
  }
  b.teil(rundKasten(0.3, 0.14, tief + 0.1, 0.05), stoff('#6f3f29'), { pos: [x, y + H + 0.3 + 3.18, z] });
  // Rosetten unter den Fenstern: Blumenkästen
  for (const sx of [1, -1]) {
    const kx = x + sx * 3.1, ky = y + 1.72;
    b.teil(rundKasten(1.15, 0.24, 0.28, 0.04), stoff(HOLZ), { pos: [kx, ky, vorn + 0.2] });
    for (let i = 0; i < 7; i++) {
      b.teil(kugel(0.12, 8), stoff(i % 2 ? '#5fae4e' : '#4f9440'), { pos: [kx - 0.48 + i * 0.16, ky + 0.15, vorn + 0.22 + (i % 2) * 0.06] });
      blueten(b, kx - 0.48 + i * 0.16, ky + 0.27 + (i % 2) * 0.03, vorn + 0.26 + (i % 3) * 0.04, 0.065, ['#ff9ac1', '#ffffff', '#ffd84f'][i % 3]);
    }
  }
  // Wetterhahn auf dem First
  const wy = y + H + 3.45, wz = z + 1.2, dunkel = metall('#4d4a4c'), gold = metall('#d9b24a');
  b.teil(zylinder(0.03, 0.04, 1.1, 8), dunkel, { pos: [x, wy + 0.5, wz] });
  b.teil(zylinder(0.022, 0.022, 0.95, 6), dunkel, { pos: [x, wy + 0.72, wz], rot: [0, 0, PI / 2] });
  b.teil(new THREE.ConeGeometry(0.09, 0.2, 8), gold, { pos: [x + 0.55, wy + 0.72, wz], rot: [0, 0, -PI / 2] });
  b.teil(kugel(0.2, 14), gold, { pos: [x, wy + 1.2, wz], scale: [1.3, 0.85, 0.4] });
  b.teil(kugel(0.11, 12), gold, { pos: [x + 0.22, wy + 1.44, wz], scale: [1, 1.1, 0.6] });
  b.teil(new THREE.ConeGeometry(0.04, 0.12, 8), metall('#e08a2c'), { pos: [x + 0.36, wy + 1.44, wz], rot: [0, 0, -PI / 2] });
  for (let i = 0; i < 3; i++) {
    b.teil(kugel(0.045, 8), metall('#c8402f'), { pos: [x + 0.15 + i * 0.065, wy + 1.57, wz], scale: [1, 1.2, 0.6] });
    b.teil(kapsel(0.045, 0.24, 8), gold, { pos: [x - 0.3, wy + 1.33 + i * 0.05, wz], rot: [0, 0, 0.5 + i * 0.35] });
  }
}

export function schmueckeMuehle(b, m, h, rnd) {
  const { x, z } = m, y = h(x, z), TON = ['#8a4f35', '#96583b', '#7d472f', '#9c6143'];
  for (let r = 0; r < 8; r++) { // Dachringe aus einzelnen Schindeln
    const t = r / 8, R = 2.3 * (1 - t), n = Math.max(7, Math.round(R * 11)), hh = 2.5 / 8;
    for (let k = 0; k < n; k++) {
      const w = ((k + (r % 2) * 0.5) / n) * PI * 2, rr = R - 0.1;
      b.teil(new THREE.BoxGeometry((R * PI * 2) / n - 0.03, hh * 1.5, 0.07), stoff(TON[Math.floor(rnd() * 4)]), { pos: [x + Math.sin(w) * rr, y + 7.62 + (r + 0.55) * hh, z + Math.cos(w) * rr], rot: [-0.72, w, 0, 'YXZ'] });
    }
  }
  b.teil(kugel(0.17, 12), metall('#d9b24a'), { pos: [x, y + 10.2, z] });
  for (let i = 0; i < 26; i++) { // einzelne Steine schauen aus dem Putz
    const w = rnd() * PI * 2, hh = 1.2 + rnd() * 5.8, R = 2.75 - ((hh - 1) / 6.6);
    if (Math.abs(Math.atan2(Math.sin(w - 0.5), Math.cos(w - 0.5))) < 0.42) continue; // nicht über Tür und Fenster
    b.teil(rundKasten(0.42 + rnd() * 0.3, 0.24, 0.12, 0.05), stoff(['#dccfae', '#d2c4a2', '#e6dabb'][i % 3]), { pos: [x + Math.sin(w) * R, y + hh, z + Math.cos(w) * R], rot: [0, w, 0] });
  }
  for (let i = 0; i < 20; i++) { // Sockel aus Feldsteinen
    const w = (i / 20) * PI * 2;
    b.teil(felsen(0.42, i, 10), stoff(FELS[i % 4]), { pos: [x + Math.cos(w) * 2.95, y + 0.25 + (i % 2) * 0.42, z + Math.sin(w) * 2.95], scale: [1, 0.75, 1] });
  }
}

// Silo: Mauerwerk aus versetzten Steinen
export function schmueckeSilo(b, s, h, rnd) {
  const x = s.x - s.breite / 2 - 2.4, z = s.z - 1.5, y = h(s.x, s.z);
  for (let r = 0; r < 13; r++) for (let k = 0; k < 14; k++) {
    if (rnd() < 0.42) continue;
    const w = ((k + (r % 2) * 0.5) / 14) * PI * 2, hh = 0.35 + r * 0.5, R = 1.79 - hh * 0.0147;
    b.teil(rundKasten(0.72, 0.42, 0.1, 0.045), stoff(['#c4beb0', '#aea899', '#bab4a6', '#cbc5b6'][Math.floor(rnd() * 4)]), { pos: [x + Math.sin(w) * R, y + hh, z + Math.cos(w) * R], rot: [0, w, 0] });
  }
}

// Kiesel und kleine Steine rund um den Teich, ohne Kollision
export function baueUfersteine(b, level, gelaende, rnd) {
  const T = level.teich, S = level.steg;
  for (let i = 0; i < 190; i++) {
    const w = rnd() * PI * 2, d = 0.98 + rnd() * 0.16;
    // Punkt am gewellten Ufer suchen: von der Mitte nach außen, bis das Maß stimmt
    let r = 0.8; const cx = Math.cos(w), cz = Math.sin(w);
    while (r < 1.4 && gelaende.teichMass(T.x + cx * T.rx * r, T.z + cz * T.rz * r) < d) r += 0.01;
    const x = T.x + cx * T.rx * r, z = T.z + cz * T.rz * r;
    if (Math.abs(x - S.x) < 1.5 && z > 5) continue;
    if (x < -9 && z > 4.5) continue; // Bachmündung bleibt frei
    if ((level.steine || []).some((s) => Math.hypot(s[0] - x, s[1] - z) < s[2] * 1.3)) continue;
    const g = 0.1 + rnd() * rnd() * 0.24;
    b.teil(felsen(g, rnd() * 9, 8), stoff(FELS[Math.floor(rnd() * 4)]), { pos: [x, gelaende.hoehe(x, z) + g * 0.2, z], rot: [0, rnd() * 6, 0], scale: [1.25, 0.72, 1] });
  }
}
