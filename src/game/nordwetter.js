// Himmel, Regen und Strandhafer für das Level Nordlicht. Alles hängt an wenigen Werten: sturm, nacht und licht (je 0 bis 1).
import * as THREE from 'three';
import { zufall } from './gelaende.js';

// Himmel: ziehende Wolken, Sterne und Polarlicht in einem Shader auf der Himmelskugel (keine zweite durchsichtige Schicht)
export function himmelMaterial(hoch) {
  return new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false, defines: hoch ? { FEIN: 1 } : {},
    uniforms: { oben: { value: new THREE.Color() }, unten: { value: new THREE.Color() }, hell: { value: new THREE.Color() }, dunkel: { value: new THREE.Color() }, zug: { value: 0 }, zeit: { value: 0 }, decke: { value: 0.6 }, licht: { value: 0 }, sterne: { value: 0 } },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 oben, unten, hell, dunkel; uniform float zug, zeit, decke, licht, sterne; varying vec3 vP;
      float zuf(vec2 p) { vec3 q = fract(vec3(p.xyx) * 0.1031); q += dot(q, q.yzx + 33.33); return fract((q.x + q.y) * q.z); }
      float rau(vec2 p) { vec2 i = floor(p), f = fract(p); f = f * f * (3.0 - 2.0 * f); return mix(mix(zuf(i), zuf(i + vec2(1.0, 0.0)), f.x), mix(zuf(i + vec2(0.0, 1.0)), zuf(i + 1.0), f.x), f.y); }
      // Ein Vorhang aus Licht: Unterkante bei y0, nach oben weich auslaufend, mit feinen Strahlen
      vec3 vorhang(float az, float y, float y0, float s, float t) {
        float k = y0 + sin(az * 1.6 + t * 0.11 + s) * 0.07 + sin(az * 3.7 - t * 0.17 + s * 2.0) * 0.035, v = (y - k) / 0.42;
        float strahl = 0.62 + 0.38 * sin(az * 19.0 + sin(az * 6.0 + t * 0.35 + s) * 2.4 + t * 0.45), b = smoothstep(0.0, 0.09, v) * exp(-max(v, 0.0) * 3.4) * strahl;${hoch ? `
          strahl = 0.6 + 0.24 * sin(az * 19.0 + sin(az * 6.0 + t * 0.35 + s) * 2.4 + t * 0.45) + 0.34 * pow(0.5 + 0.5 * sin(az * 57.0 + sin(az * 13.0 - t * 0.5 + s) * 3.0 + t * 0.8), 2.0) * exp(-max(v, 0.0) * 1.2); b = (smoothstep(-0.02, 0.07, v) * exp(-max(v, 0.0) * (1.9 + 1.3 * strahl)) * strahl + smoothstep(-0.02, 0.05, v) * smoothstep(0.22, 0.04, v) * 0.5) * 1.35;
          return mix(vec3(0.16, 1.0, 0.5), mix(vec3(0.08, 0.6, 0.72), vec3(0.72, 0.24, 0.86), smoothstep(0.25, 0.75, v)), smoothstep(0.08, 0.5, v)) * b * (0.68 + 0.32 * sin(az * 1.1 + t * 0.23 + s));` : ''}
        return mix(vec3(0.12, 0.95, 0.48), mix(vec3(0.1, 0.62, 0.8), vec3(0.62, 0.22, 0.8), smoothstep(0.35, 0.9, v)), smoothstep(0.05, 0.45, v)) * b * (0.65 + 0.35 * sin(az * 1.1 + t * 0.23 + s));
      }
      void main() {
        vec3 d = normalize(vP); float y = max(d.y, 0.0); vec3 c = mix(unten, oben, pow(clamp(y * 1.25, 0.0, 1.0), 0.6));
        if (sterne > 0.01) { vec2 q = d.xz / (y + 0.55) * 46.0, i = floor(q); float z = zuf(i), a = length(fract(q) - 0.5 - (vec2(zuf(i + 7.0), zuf(i + 13.0)) - 0.5) * 0.6); c += vec3(0.85, 0.92, 1.0) * step(0.86, z) * smoothstep(0.11, 0.02, a) * (0.55 + 0.45 * sin(zeit * 1.7 + z * 60.0)) * sterne * smoothstep(0.03, 0.25, y); }
        if (licht > 0.01) { float az = d.x / max(0.3, -d.z + 0.2), da = smoothstep(-0.25, 0.4, -d.z) * licht; c += (vorhang(az, d.y, 0.15, 0.0, zeit) * 0.95 + vorhang(az * 1.3 + 0.8, d.y, 0.3, 2.6, zeit * 0.8) * 0.6) * da; }
        vec2 w = d.xz / (y + 0.16) * 0.9 + vec2(zug * 0.6, zug); float n = rau(w) * 0.62 + rau(w * 2.3 + 4.0) * 0.38;
        #ifdef FEIN
          n = n * 0.82 + rau(w * 5.1 + 9.0) * 0.18;
        #endif
        float a = smoothstep(1.0 - decke, 1.32 - decke, n) * smoothstep(-0.02, 0.1, d.y), tiefe = rau(w * 1.4 + vec2(3.0, 0.4));
        ${hoch ? `{ float klar = 1.0 - smoothstep(0.62, 0.95, decke); n += ((rau(w * 11.0 + 2.0 + (rau(w * 3.1) - 0.5) * 2.4) - 0.5) * 0.15 + (rau(w * 23.0 + 5.0) - 0.5) * 0.08) * max(klar, 0.72); /* auch Sturmwolken haben zerrissene Ränder */ a = mix(a, smoothstep(1.02 - decke, 1.17 - decke, n) * smoothstep(-0.02, 0.1, d.y), klar); /* bei Brise Haufenwolken mit klarem Rand */ vec2 q = w + vec2(-0.16, -0.24); float m = (rau(q) * 0.62 + rau(q * 2.3 + 4.0) * 0.38) * 0.82 + rau(q * 5.1 + 9.0) * 0.18, l = clamp((n - m) * 3.2, -1.0, 1.0); vec3 wo = mix(dunkel, hell, clamp(n * 1.2 - 0.3 + (tiefe - 0.5) * 0.4 + l * 0.42, 0.0, 1.0)); wo += (hell - dunkel) * 0.35 * smoothstep(0.35, 0.05, a) * a * 4.0; c = mix(c, wo, a * 0.94 * smoothstep(-0.02, 0.16, d.y)); } /* Licht von links oben: helle Kanten, dunkle Bäuche */` : 'c = mix(c, mix(dunkel, hell, clamp(n * 1.5 - 0.45 + (tiefe - 0.5) * 0.5, 0.0, 1.0)), a * 0.9 * smoothstep(-0.02, 0.22, d.y));'}
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  });
}

// Regen: schmale Striche um die Kamera, ein Draw Call. haus: bis zu drei Kästen (x, z, halbe Breite, halbe Tiefe), in denen es trocken bleibt
export function baueRegen(hoch) {
  const n = hoch ? 1500 : 560, pos = new Float32Array(n * 12), ecke = new Float32Array(n * 8), idx = [], z = zufall(5);
  for (let i = 0; i < n; i++) { const a = z() * 26, b = z() * 14, c = z() * 26; for (let j = 0; j < 4; j++) { pos.set([a, b, c], i * 12 + j * 3); ecke.set([j & 1 ? 1 : -1, j >> 1], i * 8 + j * 2); } const o = i * 4; idx.push(o, o + 1, o + 2, o + 1, o + 3, o + 2); }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.BufferAttribute(pos, 3)); g.setAttribute('ecke', new THREE.BufferAttribute(ecke, 2)); g.setIndex(idx);
  const U = { zeit: { value: 0 }, wind: { value: 0 }, staerke: { value: 0 }, farbe: { value: new THREE.Color('#dfe9ee') }, haus: { value: [0, 1, 2].map(() => new THREE.Vector4(0, 0, -1, -1)) }, dach: { value: new THREE.Vector3() } };
  const mesh = new THREE.Mesh(g, new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: U,
    vertexShader: `uniform float zeit, wind; uniform vec4 haus[3]; uniform vec3 dach; attribute vec2 ecke; varying float vA;
      void main() {
        vec3 fall = vec3(wind * 0.42, -1.0, wind * 0.62), m = vec3(26.0, 14.0, 26.0); float tempo = 15.0 + fract(position.x * 7.3) * 5.0;
        vec3 p = position + fall * zeit * tempo, mitte = cameraPosition - vec3(viewMatrix[0][2], 0.0, viewMatrix[2][2]) * 9.0; p = mod(p - mitte + m * 0.5, m) - m * 0.5 + mitte;
        float da = 1.0; for (int i = 0; i < 3; i++) { vec2 q = abs(p.xz - haus[i].xy) - haus[i].zw; if (max(q.x, q.y) < 0.0 && p.y < dach[i]) da = 0.0; }
        vec4 v = viewMatrix * vec4(p, 1.0); vec3 r = normalize(mat3(viewMatrix) * fall), q = normalize(cross(r, vec3(0.0, 0.0, 1.0)));
        v.xyz += r * ecke.y * 0.62 * da + q * ecke.x * (0.006 + 0.0011 * -v.z) * da; vA = smoothstep(1.5, 4.0, -v.z) * smoothstep(21.0, 12.0, -v.z) * (0.25 + 0.75 * ecke.y);
        gl_Position = projectionMatrix * v;
      }`,
    fragmentShader: 'uniform vec3 farbe; uniform float staerke; varying float vA; void main() { gl_FragColor = vec4(farbe, vA * staerke * 0.5);\n#include <colorspace_fragment>\n }',
  }));
  mesh.name = 'regen'; mesh.frustumCulled = false; mesh.renderOrder = 6; mesh.visible = false;
  return { mesh, U, setze(menge) { mesh.visible = menge > 0.02; g.setDrawRange(0, Math.round(n * Math.min(1, menge)) * 6); U.staerke.value = 0.5 + menge * 0.5; } };
}

// Strandhafer: Büschel, die sich im Wind biegen. Böen laufen als Wellen durch die Dünen. ein Draw Call
export function baueHafer(orte, farben = ['#8f955c', '#c4bd84'], hoch = false) {
  const p = [], c = [], n = [], a = new THREE.Color(farben[0]), b = new THREE.Color(farben[1]);
  for (let i = 0; i < 7; i++) { const w = i * 2.4, r = 0.05 + (i % 3) * 0.06, h = 0.55 + (i % 4) * 0.13, x = Math.sin(w) * r, z = Math.cos(w) * r, bx = Math.cos(w) * 0.035, bz = -Math.sin(w) * 0.035, sx = Math.sin(w) * 0.2, sz = Math.cos(w) * 0.2; const A = [x - bx, 0, z - bz], B = [x + bx, 0, z + bz], C = [x + sx, h, z + sz]; p.push(...A, ...B, ...C, ...B, ...A, ...C); for (const k of [a, a, b, a, a, b]) { c.push(k.r, k.g, k.b); n.push(0, 1, 0); } }
  if (hoch) { // am Laptop feine, überhängende Halme statt sieben breiter Dreiecke
    p.length = c.length = n.length = 0; a.set('#8c9560'); b.set('#d6cc94');
    for (let i = 0; i < 11; i++) { const w = i * 2.4, r = 0.03 + (i % 4) * 0.035, h = 0.6 + (i * 5 % 7) * 0.07, s = Math.sin(w), k = Math.cos(w), aus = 0.12 + (i * 3 % 5) * 0.06, P = (q, v) => { const x = r + aus * q * q, e = 0.017 * (1 - q * q) * v; return [s * x + k * e, h * (q - 0.16 * q * q * q), k * x - s * e]; }, dazu = (...l) => { for (const [q, v] of l) { p.push(...P(q, v)); const t = Math.min(1, q * 1.15); c.push(a.r + (b.r - a.r) * t, a.g + (b.g - a.g) * t, a.b + (b.b - a.b) * t); n.push(s * 0.25, 0.95, k * 0.25); } };
      dazu([0, -1], [0, 1], [0.55, 1], [0, -1], [0.55, 1], [0.55, -1], [0.55, -1], [0.55, 1], [1, 0]); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(c, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(n, 3));
  const U = { uWeg: { value: 0 }, uWind: { value: 0.2 } }, mat = new THREE.MeshLambertMaterial(hoch ? { vertexColors: true, side: THREE.DoubleSide } : { vertexColors: true });
  mat.onBeforeCompile = (sh) => { Object.assign(sh.uniforms, U); sh.vertexShader = 'uniform float uWeg, uWind;\n' + sh.vertexShader.replace('#include <project_vertex>', `{ vec2 o = instanceMatrix[3].xz; float q = dot(o, vec2(0.5, 0.75)) * 0.32 - uWeg * 1.6, k = position.y * position.y * 1.5, b = uWind * (0.62 + 0.3 * sin(q) + 0.12 * sin(q * 3.1 + o.x)) + sin(uWeg * 5.0 + o.x * 3.0 + o.y) * 0.04; vec3 l = inverse(mat3(instanceMatrix)) * vec3(0.55, 0.0, 0.8); transformed += l * b * k * instanceMatrix[1][1]; transformed.y -= b * b * k * 0.42; }\n#include <project_vertex>`); if (hoch) sh.fragmentShader = sh.fragmentShader.replace('#include <normal_fragment_begin>', '#include <normal_fragment_begin>\nnormal = normalize(vNormal);'); }; // Rückseiten der Halme sind genauso hell
  mat.customProgramCacheKey = () => (hoch ? 'haferH' : 'hafer');
  const mesh = new THREE.InstancedMesh(g, mat, orte.length), m = new THREE.Matrix4(), q = new THREE.Quaternion(), P = new THREE.Vector3(), S = new THREE.Vector3(), Y = new THREE.Vector3(0, 1, 0);
  orte.forEach(([x, y, z, gr, w], i) => mesh.setMatrixAt(i, m.compose(P.set(x, y - 0.03, z), q.setFromAxisAngle(Y, w), S.set(gr, gr, gr)))); mesh.name = 'hafer'; mesh.computeBoundingSphere();
  return { mesh, U };
}
