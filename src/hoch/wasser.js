// Wasser für "hoch": gleiche Flächen wie src/game/wasser.js, aber mit Himmelsspiegelung, zwei Wellenschichten, Tiefe,
// Schaum am Ufer und Ringen um alles, was darin steht. Wasserfälle bekommen Schlieren und Gischt am Fuß.
import * as THREE from 'three';
import { baueWasser as flach, baueFaelle as fallForm } from '../game/wasser.js';
import { KOPF, FIGUREN } from './gemeinsam.js';

const WELLEN = `
  vec3 welle(vec2 p, float fern) { vec4 a = texture(hRauschA, vec3(p * 0.05 + hZeit * vec2(0.011, 0.007), hZeit * 0.018)), b = texture(hRauschA, vec3(p.yx * 0.13 - hZeit * vec2(0.016, 0.012), 0.4 + hZeit * 0.03)), c = texture(hRauschA, vec3(p * 0.42 + hZeit * vec2(-0.03, 0.024), 0.7 + hZeit * 0.05));
    vec2 g = (a.ga - 0.5) * 0.9 + (b.ag - 0.5) * 0.75 + (c.ga - 0.5) * 0.45 * (1.0 - smoothstep(12.0, 50.0, fern)); return vec3(g, a.r * 0.5 + b.r * 0.3 + c.r * 0.2); }
  vec2 ringe(vec3 p, out float schaumR) { vec2 g = vec2(0.0); schaumR = 0.0; for (int i = 0; i < ${FIGUREN}; i++) { vec2 w = p.xz - hFigur[i].xz; float d = length(w), da = smoothstep(2.0, 0.2, abs(p.y - hFigur[i].y - 0.3)) * smoothstep(3.4, 0.3, d); if (da > 0.0) { g += w / max(d, 0.05) * cos(d * 9.0 - hZeit * 7.0) * da * 0.32; schaumR = max(schaumR, smoothstep(0.24, 0.0, abs(d - hFigur[i].w * 1.15 - 0.05 * sin(hZeit * 3.0))) * da); } } return g; }`;

export function baueWasser(zonen, gelaende, farben, { umgebung, spiegel = {}, rund = null } = {}) {
  if (rund) zonen = zonen.map((q) => ({ ...q, breite: q.breite + 3, tiefe: q.tiefe + 3 })); const w = flach(zonen, gelaende, farben, { fein: true }), alt = w.mesh.material; alt.dispose(); const C = (f) => new THREE.Color(f);
  const mat = new THREE.ShaderMaterial({ transparent: true, depthWrite: true, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { flach: { value: C(farben.flach) }, tiefF: { value: C(farben.tief) }, schaum: { value: C(farben.schaum) }, eis: { value: 0 }, rund: { value: new THREE.Vector3(...(rund || [0, 0, 0])) } }]),
    vertexShader: `${KOPF} attribute float tief; varying float vT; varying vec3 vP; uniform float eis;
      #include <fog_pars_vertex>
      void main() { vec3 p = position; vT = tief; float w = (1.0 - eis) * smoothstep(0.0, 1.2, tief); p.y += (sin(p.x * 0.55 + hZeit * 1.3) + sin(p.z * 0.7 - hZeit * 1.05 + p.x * 0.2)) * 0.045 * w; vP = p; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `${KOPF} uniform samplerCube himmel; uniform vec3 flach, tiefF, schaum, rund; uniform float eis; varying float vT; varying vec3 vP;
      #include <fog_pars_fragment>
      ${WELLEN}
      void main() { if (rund.z > 0.0 && length(vP.xz - rund.xy) > rund.z + (textureLod(hRauschA, vec3(vP.xz * 0.12, 0.3), 0.0).r - 0.5) * 0.7) discard; // rundes Becken statt eckiger Fläche
        vec3 zu = vP - cameraPosition; float fern = length(zu); vec3 v = zu / fern; vec3 w = welle(vP.xz, fern); float sr; vec2 rg = ringe(vP, sr); float ruhig = mix(1.0, 0.12, eis), stark = mix(0.46, 0.26, smoothstep(20.0, 110.0, fern)) * ruhig;
        vec3 n = normalize(vec3(-(w.x * stark + rg.x * ruhig), 1.0, -(w.y * stark + rg.y * ruhig))); float nv = max(0.02, dot(normalize(n + vec3(0.0, 1.0, 0.0)), -v)), fr = 0.03 + 0.97 * pow(1.0 - nv, 5.0); fr = mix(fr, fr * 0.75, smoothstep(30.0, 120.0, fern));
        vec3 r = reflect(v, n); r.y = abs(r.y) + 0.02; vec3 sp = textureLod(himmel, r, mix(6.0, 4.0, smoothstep(25.0, 120.0, fern))).rgb; /* nah weich, sonst stehen harte Wolkenränder im Teich */ { vec3 r2 = reflect(v, normalize(vec3(n.x * 0.55, n.y, n.z * 0.55))); r2.y = abs(r2.y) + 0.02; vec4 s = spiegelung(vP, r2, fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584))))); sp = mix(sp, s.rgb, s.a * (1.0 - smoothstep(5.0, 22.0, hWeg)) * 0.8); }
        float t = smoothstep(0.0, 3.4, vT + (w.z - 0.5) * 0.7); vec3 c = mix(flach, tiefF, t); c *= 0.42 + 0.3 * hSonnenfarbe * (0.75 + 0.5 * w.z); // das Wasser selbst, von der Sonne durchleuchtet
        { float riff = textureLod(hRauschA, vec3(vP.xz * 0.021, 0.7), 0.0).r + (textureLod(hRauschA, vec3(vP.xz * 0.09, 0.2), 0.0).r - 0.5) * 0.35; c *= mix(vec3(1.0), vec3(0.5, 0.74, 0.86), smoothstep(0.52, 0.66, riff) * t * (1.0 - eis) * 0.75); c = mix(c, c * vec3(1.12, 1.1, 1.0) + flach * 0.05, smoothstep(0.46, 0.34, riff) * t * (1.0 - eis)); } /* dunkle Riffe und helle Sandbänke am Grund */
        c += flach * hSonnenfarbe * 0.12 * smoothstep(0.52, 0.8, w.z) * t; // Kämme scheinen durch
        float bl = pow(max(0.0, dot(r, hSonne)), 260.0) * 5.0 + pow(max(0.0, dot(r, hSonne)), 40.0) * 0.35; vec3 h = normalize(hSonne - v); float fk = texture(hRauschB, vec3(vP.xz * 0.9, hZeit * 0.35)).r; bl += smoothstep(0.13, 0.03, fk) * pow(max(0.0, dot(n, h)), 24.0) * 3.0 * (1.0 - smoothstep(30.0, 90.0, fern)); bl = 0.95 * bl / (0.95 + bl) * mix(0.45, 1.0, smoothstep(0.3, 0.02, fk)); { float steil = smoothstep(0.12, 0.4, -v.y), nah = max(1.0 - smoothstep(18.0, 60.0, fern), steil * (1.0 - smoothstep(60.0, 160.0, fern))), f2 = textureLod(hRauschB, vec3(vP.xz * 2.3 + w.xy * 0.1, hZeit * 0.5), 0.0).r; bl *= mix(1.0, 0.012 + 1.15 * smoothstep(0.26, 0.06, f2), nah); } /* nah an der Kamera viele kleine Lichter statt großer Flecken */
        c = mix(c, sp, clamp(fr, 0.0, 0.92)) + hSonnenfarbe * bl * 0.5 * (1.0 - eis * 0.6);
        // Schaum: am Ufer in zwei Säumen, die auf und ab laufen, aufgelöst durch Zellen
        vec2 z = texture(hRauschB, vec3(vP.xz * 0.34 + w.xy * 0.12, hZeit * 0.05)).rg, z2 = texture(hRauschB, vec3(vP.xz * 0.95, 0.5 + hZeit * 0.08)).rg; float atem = 0.5 + 0.5 * sin(hZeit * 0.9 + w.z * 5.0), netz = smoothstep(0.2, 0.02, z.g) * 0.7 + smoothstep(0.24, 0.04, z2.g) * 0.5;
        float saum = smoothstep(0.34 + 0.16 * atem, 0.03, vT) , welleS = smoothstep(0.13, 0.0, abs(vT - 0.34 - 0.16 * atem)) * 0.7; float sch = clamp(saum * (0.55 + netz) + welleS * netz * 1.3 + sr * (0.35 + netz), 0.0, 1.0); sch = max(sch, smoothstep(0.7, 0.86, w.z) * netz * 0.3 * smoothstep(1.0, 3.0, vT)) * (1.0 - eis);
        c = mix(c, schaum * (0.45 + 0.3 * hSonnenfarbe), sch);
        if (eis > 0.0) { float ri = smoothstep(0.05, 0.0, z.g) * 0.5 + smoothstep(0.03, 0.0, z2.g) * 0.3; vec3 e = mix(vec3(0.5, 0.74, 0.88), vec3(0.95, 0.99, 1.0), clamp(ri + w.z * 0.4, 0.0, 1.0)); e = mix(e, sp, clamp(fr + 0.12, 0.0, 0.8)); c = mix(c, e, eis); }
        float a = mix(mix(0.42, 1.0, smoothstep(0.0, 2.3, vT)), 1.0, clamp(fr, 0.0, 1.0)); a = max(a, sch); a *= smoothstep(-0.02, 0.07, vT); gl_FragColor = vec4(c, mix(a, 0.96, eis));
        #include <fog_fragment>
      }` });
  mat.uniforms.himmel = { value: umgebung }; void spiegel; w.mesh.material = mat; w.mesh.renderOrder = -1; // vor Eis und Schaumwolken, sonst übermalt es sie
  return { mesh: w.mesh, render() { /* die Zeit kommt aus G.hZeit */ }, eis(an) { mat.uniforms.eis.value = an; } };
}
export function baueFaelle(teile, farben, gelaende = null, weit = 3.4) { // weit: so weit darf das Wasser über Stufen im Hang nach vorn laufen
  const C = (x) => new THREE.Color(x), pos = [], uv = [], ganz = [], idx = [], enden = [], n = 26; void fallForm;
  for (const f of teile) { const anfang = [pos.length, uv.length, ganz.length, idx.length]; // wie die einfache Form, aber jede Reihe liegt vor der Wand: Sonst verschwände der Fuß im Fels und das Wasser hinge in der Luft
    const w = (f.dreh || 0) * Math.PI / 180, cx = Math.cos(w), sz = -Math.sin(w), nx = Math.sin(w), nz = Math.cos(w), o = pos.length / 3, sp = [-0.5, -0.3, -0.1, 0.1, 0.3, 0.5]; let y0 = f.oben, w0 = 0; const vor = f.vor === undefined ? 0.5 : f.vor; let weg = 0, halt = null;
    for (let j = 0; j <= n; j++) { const t = j / n, a = Math.min(1, t * 4); let y = f.oben + (f.unten - f.oben) * Math.max(0, t - 0.06 * (1 - t)); weg = Math.max(weg, vor * (1 - (1 - a) * (1 - a)));
      if (gelaende && t > 0.12) for (let v = 0; v < 90; v++) { let frei = true; for (const s of [-0.5, 0, 0.5]) { const h = gelaende.hoehe(f.x + cx * f.breite * s + nx * weg, f.z + sz * f.breite * s + nz * weg); if (h !== -Infinity && h > y - 0.28 && y > f.unten + 0.4) frei = false; } if (frei) break; weg += 0.12; } if (weg > vor + weit && !halt) halt = [y0, w0]; if (halt) { y = halt[0]; weg = halt[1]; } y0 = y; w0 = weg;
      for (const s of sp) { const bauch = weg + Math.min(0.8, f.breite * 0.16) * (1 - 4 * s * s) * Math.min(1, t * 3); pos.push(f.x + cx * f.breite * s + nx * bauch, y - (1 - 4 * (0.25 - s * s)) * 0.12 * (1 - a), f.z + sz * f.breite * s + nz * bauch); uv.push(s * f.breite, f.oben - y + t * 0.01); ganz.push(f.oben - f.unten, f.breite); } }
    for (let j = 0; j < n; j++) for (let i = 0; i < 5; i++) { const a = o + j * 6 + i; idx.push(a, a + 6, a + 1, a + 1, a + 6, a + 7); } enden.push({ ...f, vor: weg, unten: halt ? halt[0] : f.unten }); if (halt) for (let i = o * 2; i < ganz.length; i += 2) ganz[i] = f.oben - halt[0]; if (halt && f.oben - halt[0] < (f.oben - f.unten) * 0.8) { pos.length = anfang[0]; uv.length = anfang[1]; ganz.length = anfang[2]; idx.length = anfang[3]; enden.pop(); } // endet er schon weit oben im Hang, sieht man nur einen Fetzen: weglassen
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.setAttribute('ganz', new THREE.Float32BufferAttribute(ganz, 2)); g.setIndex(idx); g.computeBoundingSphere();
  const f = { mesh: new THREE.Mesh(g, null) }; f.mesh.name = 'faelle'; f.mesh.renderOrder = 2; const hell = C(farben.flach).lerp(C('#4fa9dc'), 0.7);
  f.mesh.material = new THREE.ShaderMaterial({ transparent: true, side: THREE.DoubleSide, depthWrite: true, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { flach: { value: hell }, schaum: { value: C(farben.schaum) } }]),
    vertexShader: `${KOPF} attribute vec2 ganz; varying vec2 vU; varying float vG, vB;
      #include <fog_pars_vertex>
      void main() { vU = uv; vG = ganz.x; vB = ganz.y; vec3 p = position; float s = sin(uv.x * 5.0 + hZeit * 2.0 + uv.y) * 0.05; p.x += s; p.z += s; vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `${KOPF} uniform vec3 flach, schaum; varying vec2 vU; varying float vG, vB;
      #include <fog_pars_fragment>
      void main() { float y = vU.y, lauf = pow(max(y, 0.0), 0.8) * 1.25 - hZeit * 3.1; float a = texture(hRauschA, vec3(vU.x * 0.62, lauf * 0.09, 0.2)).r, b = texture(hRauschA, vec3(vU.x * 1.9, lauf * 0.2, 0.6)).r, c = texture(hRauschB, vec3(vU.x * 0.9, lauf * 0.24, 0.3)).g;
        float s1 = texture(hRauschA, vec3(vU.x * 3.4, lauf * 0.11, 0.35)).r, s2 = texture(hRauschA, vec3(vU.x * 1.1 + 0.3, lauf * 0.05, 0.8)).g; float l = smoothstep(0.44, 0.78, a * 0.34 + b * 0.36 + s1 * 0.34) * 0.86, tal = smoothstep(0.6, 0.34, s2 * 0.6 + s1 * 0.4), unten = smoothstep(1.6, 0.0, vG - y), oben = smoothstep(0.7, 0.0, y); l = clamp(l + unten * (0.5 + b * 0.6) + oben * 0.2 + smoothstep(0.12, 0.0, c) * 0.3, 0.0, 1.0);
        vec3 k = mix(flach * mix(1.0, 0.62, tal) * (0.26 + 0.27 * hSonnenfarbe), mix(schaum, vec3(0.94, 0.99, 1.0), 0.6) * (0.62 + 0.24 * hSonnenfarbe), l); gl_FragColor = vec4(k, (0.66 + l * 0.34) * smoothstep(0.0, 0.3, vB * 0.5 - abs(vU.x) - vB * 0.2 * smoothstep(0.35, 0.75, s1 * 0.6 + b * 0.4)) * smoothstep(-0.05, 0.4, y + (b - 0.5) * 0.5) * smoothstep(0.0, 0.9, vG - y + (b - 0.4) * 0.8));
        if (gl_FragColor.a < 0.3) discard; // schreibt Tiefe, damit der Schatten der Halme dahinter nicht durchscheint
        #include <fog_fragment>
      }` });
  f.mesh.add(gischt(enden, farben)); return { mesh: f.mesh, render() {} };
}
// Gischt am Fuß der Wasserfälle: weiche Wölkchen, die aufsteigen, sich ausbreiten und vergehen
function gischt(teile, farben) {
  const je = 16, ort = [], mass = []; for (const t of teile) for (let i = 0; i < je; i++) { const w = t.breite || 3, d = t.dreh || 0, q = (i + 0.5) / je - 0.5, v = (t.vor === undefined ? 0.6 : t.vor) + 0.35, k = d * Math.PI / 180, x = q * w * 0.86; ort.push(t.x + Math.cos(k) * x + Math.sin(k) * v, t.unten, t.z - Math.sin(k) * x + Math.cos(k) * v, i * 0.618 % 1); mass.push(0.6 + (i % 3) * 0.26, 0.5 + (i * 0.37 % 1) * 0.5, Math.min(1.6, 0.6 + (t.oben - t.unten) * 0.12)); }
  const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ortG', new THREE.InstancedBufferAttribute(new Float32Array(ort), 4)); g.setAttribute('mass', new THREE.InstancedBufferAttribute(new Float32Array(mass), 3)); g.instanceCount = ort.length / 4;
  const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { schaum: { value: new THREE.Color(farben.schaum) } }]),
    vertexShader: `${KOPF} attribute vec4 ortG; attribute vec3 mass; varying vec2 vQ; varying float vA, vH; varying vec3 vP;
      #include <fog_pars_vertex>
      void main() { float t = fract(hZeit * 0.42 * mass.y + ortG.w), r = mass.x * (0.35 + t * 1.15) * mass.z; vec3 p = ortG.xyz + vec3(sin(ortG.w * 40.0) * 0.5 * t, 0.12 + t * (1.0 - t * 0.35) * 1.25 * mass.z, cos(ortG.w * 31.0) * 0.5 * t); p.xz += hWind.xy * t * 0.35; vQ = position.xy; vA = smoothstep(0.0, 0.16, t) * (1.0 - t); vP = p; vec4 mvPosition = viewMatrix * vec4(p, 1.0); mvPosition.xy += position.xy * r; vH = p.y + position.y * r - ortG.y; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `${KOPF} uniform vec3 schaum; varying vec2 vQ; varying float vA, vH; varying vec3 vP;
      #include <fog_pars_fragment>
      void main() { float d = length(vQ), n = texture(hRauschA, vec3(vQ * 0.22 + vP.xz * 0.3, hZeit * 0.12)).r, a = smoothstep(1.0, 0.0, d + (n - 0.5) * 0.7) * smoothstep(1.0, 0.8, d) * smoothstep(0.0, 0.5, vH) * vA * 0.4; if (a < 0.01) discard; gl_FragColor = vec4(schaum * (0.52 + 0.3 * hSonnenfarbe), a);
        #include <fog_fragment>
      }` })); m.frustumCulled = false; m.renderOrder = 3; m.name = 'gischt'; return m;
}
