// Wasserflächen: ein Gitter mit eigener Tiefe je Ecke (hell am Ufer, dunkel in der Mitte), Wellen im Vertex-Shader,
// Schaum am Rand und Glitzern im Fragment-Shader. Eine Fläche = ein Draw Call.
import * as THREE from 'three';

export function baueWasser(zonen, gelaende, farben, { fein = false, nebel } = {}) {
  const pos = [], tief = [], idx = [];
  for (const w of zonen) {
    const raster = Math.max(fein ? 0.9 : 1.5, Math.max(w.breite, w.tiefe) / (fein ? 110 : 60));
    const nx = Math.max(2, Math.round(w.breite / raster)), nz = Math.max(2, Math.round(w.tiefe / raster)), o = pos.length / 3;
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) {
      const x = w.x - w.breite / 2 + i * w.breite / nx, z = w.z - w.tiefe / 2 + j * w.tiefe / nz;
      const h = gelaende ? gelaende.hoehe(x, z) : -Infinity;
      pos.push(x, w.y, z);
      tief.push(h === -Infinity ? 6 : Math.max(-1, Math.min(6, w.y - h)));
    }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const a = o + j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
      if (tief[a] < -0.5 && tief[b] < -0.5 && tief[c] < -0.5 && tief[d] < -0.5) continue; // liegt ganz unter Land
      idx.push(a, c, b, b, c, d);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
  g.setAttribute('tief', new THREE.Float32BufferAttribute(tief, 1));
  g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, fog: true,
    uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, {
      zeit: { value: 0 }, flach: { value: new THREE.Color(farben.flach) }, dunkel: { value: new THREE.Color(farben.tief) }, schaum: { value: new THREE.Color(farben.schaum) },
      eis: { value: 0 },
    }]),
    vertexShader: `uniform float zeit, eis; attribute float tief; varying float vT; varying vec3 vP;
      #include <fog_pars_vertex>
      void main() {
        vec3 p = position; vT = tief; vP = p;
        float w = (1.0 - eis) * smoothstep(0.0, 1.2, tief);
        p.y += (sin(p.x * 0.55 + zeit * 1.3) + sin(p.z * 0.7 - zeit * 1.05 + p.x * 0.2)) * 0.045 * w;
        vec4 mvPosition = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float zeit, eis; uniform vec3 flach, dunkel, schaum; varying float vT; varying vec3 vP;
      #include <fog_pars_fragment>
      void main() {
        float t = smoothstep(0.0, 3.2, vT);
        vec3 c = mix(flach, dunkel, t);
        float a = sin(vP.x * 1.7 + zeit * 0.9 + sin(vP.z * 1.3 + zeit * 0.6) * 1.4);
        float b = sin(vP.z * 1.9 - zeit * 0.8 + sin(vP.x * 1.1 - zeit * 0.5) * 1.5);
        float fern = length(cameraPosition - vP), wolke = 0.5 + 0.5 * sin(vP.x * 0.11 + sin(vP.z * 0.09 + zeit * 0.1) * 2.0 + zeit * 0.12);
        float netz = smoothstep(0.86, 1.0, a * b) * smoothstep(0.35, 0.8, wolke) * (1.0 - smoothstep(26.0, 75.0, fern));
        float ufer = 1.0 - smoothstep(0.0, 0.32 + 0.12 * a, vT);
        float ring = smoothstep(0.06, 0.0, abs(fract(vT * 0.9 + zeit * 0.12 + a * 0.05) - 0.5) - 0.02) * (1.0 - smoothstep(0.4, 1.5, vT));
        float weiss = max(max(netz * 0.55, ufer * 0.85), ring * 0.4) * (1.0 - eis);
        c = mix(c, flach, wolke * 0.16 * smoothstep(1.5, 4.0, vT) * (1.0 - eis)); c = mix(c, schaum, weiss);
        float riss = smoothstep(0.96, 1.0, abs(sin(vP.x * 0.8 + sin(vP.z * 1.7) * 1.2) )) * 0.35;
        c = mix(c, mix(vec3(0.72, 0.88, 0.97), vec3(1.0), riss), eis);
        gl_FragColor = vec4(c, mix(mix(0.62, 0.93, t) + weiss * 0.3, 0.97, eis));
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  void nebel;
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'wasser'; mesh.renderOrder = 2; mesh.frustumCulled = false;
  return { mesh, render(zeit) { mat.uniforms.zeit.value = zeit; }, eis(an) { mat.uniforms.eis.value = an; } };
}

// Wasserfall oder Strahl: senkrechte Bänder, die nach unten laufen. teile: [{ x, z, oben, unten, breite, dreh (Grad), tief }]
export function baueFaelle(teile, farben) {
  const pos = [], uv = [], idx = [];
  for (const f of teile) {
    const w = (f.dreh || 0) * Math.PI / 180, cx = Math.cos(w), sz = -Math.sin(w), nx = Math.sin(w), nz = Math.cos(w), n = 8, o = pos.length / 3, vor = f.vor === undefined ? 0.5 : f.vor;
    for (let j = 0; j <= n; j++) for (const s of [-0.5, 0.5]) {
      const t = j / n, a = Math.min(1, t * 4), weg = vor * (1 - (1 - a) * (1 - a));
      pos.push(f.x + cx * f.breite * s + nx * weg, f.oben + (f.unten - f.oben) * Math.max(0, t - 0.06 * (1 - t)), f.z + sz * f.breite * s + nz * weg);
      uv.push(s * f.breite, t * (f.oben - f.unten));
    }
    for (let j = 0; j < n; j++) { const a = o + j * 2; idx.push(a, a + 2, a + 1, a + 1, a + 2, a + 3); }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setIndex(idx);
  const mat = new THREE.ShaderMaterial({
    transparent: true, side: THREE.DoubleSide, depthWrite: false,
    uniforms: { zeit: { value: 0 }, flach: { value: new THREE.Color(farben.flach) }, schaum: { value: new THREE.Color(farben.schaum) } },
    vertexShader: 'varying vec2 vU; void main() { vU = uv; gl_Position = projectionMatrix * viewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform float zeit; uniform vec3 flach, schaum; varying vec2 vU;
      void main() {
        float s = sin(vU.x * 9.0 + sin(vU.y * 0.8 - zeit * 3.0) * 0.7) * sin(vU.x * 4.3 + 1.7);
        float l = smoothstep(0.1, 0.75, s * 0.6 + sin(vU.y * 2.2 - zeit * 7.0 + vU.x * 3.0) * 0.45);
        gl_FragColor = vec4(mix(flach, schaum, l), 0.72 + l * 0.25);
        #include <colorspace_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, mat);
  mesh.name = 'faelle'; mesh.renderOrder = 3; mesh.frustumCulled = false;
  return { mesh, render(zeit) { mat.uniforms.zeit.value = zeit; } };
}
