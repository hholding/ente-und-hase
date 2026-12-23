// Spuren: eine Karte (48 x 48 m) rund um die Figuren, in die jeder Schritt gestempelt wird. rg = Richtung, b = Tiefe.
// Gras richtet sich nach ein paar Sekunden wieder auf, in Schnee und Sand bleiben die Fußstapfen lange stehen.
// Die Karte wandert mit: Jeder Punkt der Welt hat darin seinen festen Platz (Rest beim Teilen durch 48 m), nichts muss kopiert werden.
import * as THREE from 'three';
import { G } from './gemeinsam.js';

const WEIT = 48, N = 768, STEMPEL = 10;
export function createSpuren(renderer) {
  const o = { type: THREE.UnsignedByteType, depthBuffer: false, wrapS: THREE.RepeatWrapping, wrapT: THREE.RepeatWrapping, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter }; let a = new THREE.WebGLRenderTarget(N, N, o), b = new THREE.WebGLRenderTarget(N, N, o);
  const stempel = Array.from({ length: STEMPEL }, () => new THREE.Vector4(0, 0, 0, 0)), richtung = Array.from({ length: STEMPEL }, () => new THREE.Vector2());
  const mat = new THREE.ShaderMaterial({ depthTest: false, depthWrite: false, uniforms: { alt: { value: null }, mitte: { value: new THREE.Vector2() }, vorher: { value: new THREE.Vector2(1e6, 1e6) }, weg: { value: 0 }, stempel: { value: stempel }, richtung: { value: richtung }, zahl: { value: 0 }, wulst: { value: 0 } },
    vertexShader: 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }',
    fragmentShader: `uniform sampler2D alt; uniform vec2 mitte, vorher; uniform float weg, wulst; uniform vec4 stempel[${STEMPEL}]; uniform vec2 richtung[${STEMPEL}]; uniform int zahl; varying vec2 vUv;
      void main() { vec2 w = (vUv + floor(mitte - vUv + 0.5)) * ${WEIT.toFixed(1)}; vec4 s = texture2D(alt, vUv); vec2 d0 = abs(w / ${WEIT.toFixed(1)} - vorher); if (max(d0.x, d0.y) > 0.495) s = vec4(0.5, 0.5, 0.0, 1.0); // hier war die Karte noch nie
        s.b = max(0.0, s.b - weg); if (s.b <= 0.004) s.rg = vec2(0.5);
        for (int i = 0; i < ${STEMPEL}; i++) { if (i >= zahl) break; vec2 q = w - stempel[i].xy; float l = length(q), k = (1.0 - smoothstep(stempel[i].z * 0.55, stempel[i].z, l)) * stempel[i].w; if (k > s.b) { vec2 r = normalize(richtung[i] * 0.7 + q / max(l, 0.02) * 0.6 + 1e-4); s.rg = mix(s.rg, r * 0.5 + 0.5, min(1.0, k * 1.4)); s.b = k; } }
        gl_FragColor = vec4(s.rgb, 1.0); }` });
  const dreieck = new THREE.BufferGeometry(); dreieck.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3)); const mesh = new THREE.Mesh(dreieck, mat), sz = new THREE.Scene(), kam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1); mesh.frustumCulled = false; sz.add(mesh);
  const letzte = new Map(); let rest = 0, liste = [];
  const dazu = (x, z, r, tief, dx, dz) => { if (liste.length < STEMPEL) liste.push([x, z, r, tief, dx, dz]); };
  return {
    neu() { letzte.clear(); mat.uniforms.vorher.value.set(1e6, 1e6); },
    // art: 'gras' | 'sand' | 'schnee'. punkte: { x, y, z, vx, vz, bodenY }
    bild(dt, punkte, art, bodenBei) {
      if (!punkte.length) { G.hSpurOrt.value.w = 0; return; } liste = []; let mx = 0, mz = 0; for (const p of punkte) { mx += p.x / punkte.length; mz += p.z / punkte.length; } if (punkte.length > 1 && Math.hypot(punkte[0].x - punkte[1].x, punkte[0].z - punkte[1].z) > 34) { mx = punkte[0].x; mz = punkte[0].z; }
      for (const p of punkte) { const y = p.boden !== undefined ? p.boden : bodenBei ? bodenBei(p.x, p.z) : p.y; if (Math.abs(p.y - y) > 0.25) continue; const v = Math.hypot(p.vx || 0, p.vz || 0), dx = v > 0.1 ? p.vx / v : 0, dz = v > 0.1 ? p.vz / v : 0; let l = letzte.get(p); if (!l) letzte.set(p, l = { x: p.x, z: p.z, s: 1 });
        if (art === 'gras') { if (v > 0.2) dazu(p.x, p.z, 0.46, 0.8, dx, dz); continue; } if (art === 'schnee' && v > 0.2) dazu(p.x, p.z, 0.36, 0.36, dx, dz);
        const w = Math.hypot(p.x - l.x, p.z - l.z); if (w > 3) { l.x = p.x; l.z = p.z; } else if (w > 0.4) { l.x = p.x; l.z = p.z; l.s = -l.s; dazu(p.x + dz * 0.13 * l.s, p.z - dx * 0.13 * l.s, 0.17, 1, dx, dz); } }
      rest += dt * (art === 'gras' ? 0.32 : art === 'sand' ? 0.03 : 0.018); let weg = 0; if (rest >= 1 / 255) { weg = Math.floor(rest * 255) / 255; rest -= weg; }
      const u = mat.uniforms; u.alt.value = a.texture; u.mitte.value.set(mx / WEIT, mz / WEIT); u.weg.value = weg; u.zahl.value = liste.length; liste.forEach((s, i) => { stempel[i].set(s[0], s[1], s[2], s[3]); richtung[i].set(s[4], s[5]); });
      const z = renderer.getRenderTarget(), sch = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; renderer.setRenderTarget(b); renderer.render(sz, kam); renderer.setRenderTarget(z); renderer.shadowMap.autoUpdate = sch; u.vorher.value.copy(u.mitte.value); [a, b] = [b, a]; G.hSpur.value = a.texture; G.hSpurOrt.value.set(mx, mz, 1 / WEIT, 1);
    },
  };
}
