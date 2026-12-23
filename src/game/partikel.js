// Kleine Teilchen: Staub, Sterne, Spritzer, Funken (createPartikel) und Wetter um die Kamera (createWetter).
// Alle Teilchen eines Systems sind EIN Draw Call.
import * as THREE from 'three';
import { kunst } from './bau.js';

const ARTEN = { // zahl, farben, tempo (m/s), hoch (m/s), schwere, leben (s), groesse (m), breite (Streuung am Anfang)
  staub: { zahl: 7, farben: ['#fff6e0', '#eadfc4'], tempo: 1.8, hoch: 0.9, schwere: -0.6, leben: 0.45, groesse: 0.16, breite: 0.2 },
  bums: { zahl: 16, farben: ['#fff6e0', '#e8d9b0', '#ffffff'], tempo: 5, hoch: 1.6, schwere: 1, leben: 0.55, groesse: 0.22, breite: 0.3, flach: true },
  stern: { zahl: 9, farben: ['#ffe26a', '#fff6c4', '#ffb347'], tempo: 4, hoch: 4, schwere: 8, leben: 0.6, groesse: 0.15, breite: 0.1 },
  gold: { zahl: 26, farben: ['#ffd84f', '#fff2ae', '#ffb52e'], tempo: 3.4, hoch: 5.5, schwere: 7, leben: 1.1, groesse: 0.16, breite: 0.3 },
  glitzer: { zahl: 3, farben: ['#fff6c4', '#ffe26a'], tempo: 0.4, hoch: 0.9, schwere: 0, leben: 0.8, groesse: 0.09, breite: 0.45 },
  spritzer: { zahl: 14, farben: ['#eefaff', '#a9e4f4', '#ffffff'], tempo: 2.6, hoch: 4.6, schwere: 12, leben: 0.6, groesse: 0.14, breite: 0.3 },
  federn: { zahl: 6, farben: ['#fff3b8', '#ffffff'], tempo: 1.4, hoch: 0.6, schwere: 1.2, leben: 0.7, groesse: 0.12, breite: 0.35 },
  blatt: { zahl: 10, farben: ['#6fae4a', '#8ad05f', '#4f9a3c'], tempo: 2.2, hoch: 2.4, schwere: 4, leben: 0.9, groesse: 0.2, breite: 0.6 },
  schale: { zahl: 10, farben: ['#fffbe8', '#9fd6a0', '#ffffff'], tempo: 3.6, hoch: 3, schwere: 12, leben: 0.5, groesse: 0.13, breite: 0.1 },
  holz: { zahl: 14, farben: ['#c08a52', '#a0703f', '#e0b076'], tempo: 4, hoch: 4.5, schwere: 13, leben: 0.7, groesse: 0.24, breite: 0.4 },
  eis: { zahl: 14, farben: ['#dff6ff', '#a8e0f8', '#ffffff'], tempo: 4, hoch: 4, schwere: 12, leben: 0.7, groesse: 0.2, breite: 0.4 },
  erde: { zahl: 10, farben: ['#8b6040', '#a5774d', '#6b472d'], tempo: 2.6, hoch: 4, schwere: 12, leben: 0.6, groesse: 0.18, breite: 0.3 },
  rauch: { zahl: 8, farben: ['#d8d8dc', '#b8b8c0', '#f0f0f2'], tempo: 1.0, hoch: 1.6, schwere: -1, leben: 0.9, groesse: 0.36, breite: 0.3 },
  feuer: { zahl: 12, farben: ['#ffd24a', '#ff9a3a', '#ff6a3a'], tempo: 4, hoch: 3, schwere: 2, leben: 0.45, groesse: 0.3, breite: 0.2 },
  funken: { zahl: 8, farben: ['#fff2a8', '#8fe8ff'], tempo: 4, hoch: 3, schwere: 9, leben: 0.4, groesse: 0.09, breite: 0.1 },
  schnee: { zahl: 12, farben: ['#ffffff', '#e6f3ff'], tempo: 3.4, hoch: 3, schwere: 9, leben: 0.6, groesse: 0.2, breite: 0.3 },
  blase: { zahl: 4, farben: ['#e8fbff', '#c4f0ff'], tempo: 0.5, hoch: 1.8, schwere: -1.5, leben: 0.9, groesse: 0.11, breite: 0.2 },
  herz: { zahl: 6, farben: ['#ff6b81', '#ffb3c0'], tempo: 1.6, hoch: 2.6, schwere: 2, leben: 0.7, groesse: 0.13, breite: 0.2 },
  sprint: { zahl: 2, farben: ['#ffffff', '#fff3d0'], tempo: 0.5, hoch: 0.7, schwere: -0.4, leben: 0.35, groesse: 0.17, breite: 0.2 },
};

export function createPartikel(scene, max = 160) {
  const geo = kunst ? new THREE.IcosahedronGeometry(0.42, 1) : new THREE.OctahedronGeometry(0.5, 0);
  const mesh = new THREE.InstancedMesh(geo, kunst ? kunst.puff() : new THREE.MeshBasicMaterial({ color: '#ffffff' }), max);
  mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(max * 3), 3);
  mesh.frustumCulled = false; mesh.count = 0; mesh.name = 'partikel';
  scene.add(mesh);
  const P = Array.from({ length: max }, () => ({ an: false, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, g: 0, t: 0, leben: 1, gr: 1, dreh: 0, c: new THREE.Color() }));
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  let naechster = 0;
  const farben = new Map();
  const farbe = (f) => { if (!farben.has(f)) farben.set(f, new THREE.Color(f)); return farben.get(f); };
  return {
    // art: siehe oben. opt: { zahl, farbe, faktor (größer oder kleiner) }
    puff(art, x, y, z, opt) {
      const a = ARTEN[art];
      if (!a) return;
      const n = (opt && opt.zahl) || a.zahl, f = (opt && opt.faktor) || 1;
      for (let i = 0; i < n; i++) {
        const t = P[naechster]; naechster = (naechster + 1) % max;
        const w = Math.random() * 6.283, v = a.tempo * f * (a.flach ? 0.8 + Math.random() * 0.3 : 0.3 + Math.random() * 0.8);
        t.an = true; t.t = 0; t.leben = a.leben * (0.7 + Math.random() * 0.6);
        t.x = x + Math.sin(w) * a.breite * f * Math.random(); t.z = z + Math.cos(w) * a.breite * f * Math.random(); t.y = y + Math.random() * a.breite * f * 0.6;
        t.vx = Math.sin(w) * v; t.vz = Math.cos(w) * v; t.vy = a.hoch * f * (0.4 + Math.random() * 0.8); t.g = a.schwere;
        t.gr = a.groesse * f * (0.6 + Math.random() * 0.8); t.dreh = Math.random() * 6;
        t.c.copy(farbe(opt && opt.farbe ? opt.farbe : a.farben[i % a.farben.length]));
      }
    },
    render(dt) {
      let n = 0;
      for (const t of P) {
        if (!t.an) continue;
        t.t += dt;
        if (t.t >= t.leben) { t.an = false; continue; }
        t.vy -= t.g * dt; t.x += t.vx * dt; t.y += t.vy * dt; t.z += t.vz * dt;
        const bremse = 1 - Math.min(1, dt * 1.8); t.vx *= bremse; t.vz *= bremse;
        const k = t.t / t.leben, g = t.gr * (k < 0.15 ? k / 0.15 : 1 - (k - 0.15) / 0.85);
        m.compose(p.set(t.x, t.y, t.z), q.setFromEuler(e.set(t.dreh + t.t * 4, t.dreh * 2 + t.t * 3, 0)), s.set(g, g, g));
        mesh.setMatrixAt(n, m); mesh.setColorAt(n, t.c); n++;
      }
      mesh.count = n;
      if (n) { mesh.instanceMatrix.needsUpdate = true; mesh.instanceColor.needsUpdate = true; }
      mesh.visible = n > 0;
    },
  };
}

// Wetter: Punkte in einem Kasten um die Kamera, bewegt werden sie allein im Shader.
const WETTER = {
  schnee: { zahl: 420, farbe: '#ffffff', gr: 5, fall: 1.6, quer: 0.9, wirbel: 0.8 },
  pollen: { zahl: 90, farbe: '#fff6c8', gr: 3.4, fall: -0.12, quer: 0.4, wirbel: 1.0 },
  blaetter: { zahl: 70, farbe: '#b9d65a', farbe2: '#e8b04a', gr: 5.5, fall: 0.8, quer: 0.9, wirbel: 1.6 },
  blasen: { zahl: 130, farbe: '#d6f6ff', gr: 5, fall: -1.0, quer: 0.1, wirbel: 0.5 },
  gluehwuermchen: { zahl: 80, farbe: '#fff29a', farbe2: '#c8ff9a', gr: 5, fall: 0, quer: 0.1, wirbel: 1.6, blink: 1 },
  neon: { zahl: 130, farbe: '#ff8ae0', farbe2: '#7ff4ff', gr: 3.6, fall: 0.5, quer: 0.3, wirbel: 0.5, blink: 0.6 },
};
export function createWetter(scene, art, faktor = 1) {
  const w = WETTER[art];
  if (!w) return null;
  const n = Math.round(w.zahl * faktor), pos = new Float32Array(n * 3), col = new Float32Array(n * 3);
  const a = new THREE.Color(w.farbe), b = new THREE.Color(w.farbe2 || w.farbe);
  for (let i = 0; i < n; i++) { pos[i * 3] = Math.random() * 40; pos[i * 3 + 1] = Math.random() * 20; pos[i * 3 + 2] = Math.random() * 40; (i % 2 ? a : b).toArray(col, i * 3); }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3)); geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false,
    uniforms: { zeit: { value: 0 }, gr: { value: faktor > 1 ? w.gr * 0.72 : w.gr }, hoehe: { value: 540 }, w: { value: new THREE.Vector4(w.fall, w.quer, w.wirbel, w.blink || 0) } },
    vertexShader: `uniform float zeit, gr, hoehe; uniform vec4 w; attribute vec3 color; varying vec4 vC;
      void main() {
        vec3 p = position;
        p.y -= zeit * w.x * (0.7 + fract(position.x * 7.3) * 0.6);
        p.x += zeit * w.y + sin(zeit * 0.9 + position.z * 3.0) * w.z;
        p.z += sin(zeit * 0.7 + position.x * 2.0) * w.z;
        vec3 m = vec3(40.0, 20.0, 40.0);
        p = mod(p - cameraPosition + m * 0.5, m) - m * 0.5 + cameraPosition;
        vec4 v = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * v;
        gl_PointSize = gr * hoehe * 0.022 / max(1.0, -v.z);
        float a = smoothstep(0.6, 3.0, -v.z) * smoothstep(22.0, 14.0, -v.z);
        if (w.w > 0.0) a *= 1.0 - w.w + w.w * (sin(zeit * 2.3 + position.x * 9.0) * 0.5 + 0.5);
        vC = vec4(color, a);
      }`,
    fragmentShader: faktor > 1 ? `varying vec4 vC; void main() { float d = length(gl_PointCoord - 0.5) * 2.0; if (d > 1.0) discard; float a = 1.0 - d; gl_FragColor = vec4(vC.rgb, vC.a * a * a * (3.0 - 2.0 * a) * 0.85);\n#include <colorspace_fragment>\n }` : `varying vec4 vC; void main() { vec2 d = gl_PointCoord - 0.5; if (dot(d, d) > 0.25) discard; gl_FragColor = vC;\n#include <colorspace_fragment>\n }`,
  });
  const punkte = new THREE.Points(geo, mat);
  punkte.frustumCulled = false; punkte.renderOrder = 6; punkte.name = 'wetter';
  scene.add(punkte);
  return { punkte, render(zeit, hoehe) { mat.uniforms.zeit.value = zeit; mat.uniforms.hoehe.value = hoehe; } };
}
