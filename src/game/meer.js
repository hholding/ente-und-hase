// Offenes, graues Meer mit echtem Seegang (Level Nordlicht): lange Wellen im Vertex-Shader, dazu Brecher, die einzeln
// vom Horizont an den Strand rollen und dort auflaufen. Jede siebte ist deutlich größer. Deckend (nicht durchsichtig),
// ein Draw Call: Das spart am Fernseher Pixel. hoehe(x, z) rechnet dieselben Wellen für schwimmende Dinge und Figuren.
import * as THREE from 'three';
import { glattStufe } from './gelaende.js';

// Länge (m), Richtung (x, z), Tempo der Phase, Höhe bei Brise und bei Sturm (m)
export const WELLEN = [
  { l: 17, x: 0.25, z: 0.97, w: 1.45, a: 0.11, b: 0.62 },
  { l: 11, x: -0.36, z: 0.93, w: 1.85, a: 0.08, b: 0.36 },
  { l: 6.5, x: 0.6, z: 0.8, w: 2.4, a: 0.045, b: 0.17 },
  { l: 3.7, x: -0.12, z: 0.99, w: 3.0, a: 0.025, b: 0.07 },
];
export const VON = -74, UFER = -2.5, LAUF = 9.5; // Brecher starten bei z = VON und sind nach LAUF Sekunden am Ufer
const f = (n) => n.toFixed(4);

export function baueMeer(gelaende, { hoch = false, fein = 1, breite = 40, bis = 9, weit = 190, wasserY = 0 } = {}) {
  // Gitter: am Ufer fein, zum Horizont immer gröber und breiter
  const nx = (hoch ? 132 : 72) * fein, zeilen = [];
  for (let z = bis, s = (hoch ? 0.55 : 0.95) / fein; z > -weit; z -= s) { zeilen.push([z, s]); if (z < -6) s *= fein > 1 ? 1.02 : hoch ? 1.035 : 1.06; }
  zeilen.push([-weit, 12]);
  const pos = [], tief = [], grob = [], idx = [];
  for (const [z, s] of zeilen) {
    const b = breite + Math.max(0, -z) * 1.05, aussen = Math.max(b * 1.15, 135), xx = (i) => { const u = i / nx * 2 - 1, a = Math.abs(u); return Math.sign(u) * (a < 0.86 ? a / 0.86 * b : b + (a - 0.86) / 0.14 * (aussen - b)); }; // an den Seiten weite Felder bis hinter die Dünen
    for (let i = 0; i <= nx; i++) {
      const x = xx(i), h = gelaende.hoehe(x, z);
      pos.push(x, wasserY, z); grob.push(Math.max(s, Math.abs(xx(Math.min(nx, i + 1)) - xx(Math.max(0, i - 1))) / 2));
      tief.push(h === -Infinity ? (z < -4 ? 6 : -3) : Math.max(-3, Math.min(6, wasserY - h)));
    }
  }
  for (let j = 0; j < zeilen.length - 1; j++) for (let i = 0; i < nx; i++) {
    const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1;
    if (Math.max(tief[a], tief[b], tief[c], tief[d]) < -0.9) continue; // so hoch kommt keine Welle
    idx.push(a, b, c, b, d, c);
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('tief', new THREE.Float32BufferAttribute(tief, 1)); g.setAttribute('grob', new THREE.Float32BufferAttribute(grob, 1)); g.setIndex(idx);

  const U = {
    zeit: { value: 0 }, sturm: { value: 0 }, hub: { value: new THREE.Vector4() }, kamm: { value: new THREE.Vector4(VON, 0, VON, 0) }, schwall: { value: 0 },
    dunkel: { value: new THREE.Color() }, flach: { value: new THREE.Color() }, himmel: { value: new THREE.Color() }, schaum: { value: new THREE.Color() }, schein: { value: new THREE.Color() },
  };
  const mat = new THREE.ShaderMaterial({
    fog: true, uniforms: Object.assign(THREE.UniformsUtils.clone(THREE.UniformsLib.fog), U),
    vertexShader: `uniform float zeit, schwall; uniform vec4 hub, kamm; attribute float tief, grob; varying float vT, vB, vH; varying vec3 vP, vN;
      #include <fog_pars_vertex>
      void main() {
        vec3 p = position; float s = smoothstep(0.0, 2.4, tief), h = 0.0, a, ph; vec2 g = vec2(0.0), v = vec2(0.0);
        ${WELLEN.map((w, i) => `ph = dot(p.xz, vec2(${f(w.x)}, ${f(w.z)})) * ${f(Math.PI * 2 / w.l)} - zeit * ${f(w.w)}; a = hub[${i}] * s * clamp((${f(w.l)} / grob - 2.2) * 0.7, 0.0, 1.0); h += a * sin(ph); g += vec2(${f(w.x)}, ${f(w.z)}) * a * ${f(Math.PI * 2 / w.l)} * cos(ph); v += vec2(${f(w.x)}, ${f(w.z)}) * a * 0.8 * cos(ph);`).join('\n        ')}
        float b = 0.0, nah = smoothstep(-0.15, 0.9, tief);
        for (int i = 0; i < 2; i++) { float zr = (i == 0 ? kamm.x : kamm.z) + sin(p.x * 0.055 + float(i) * 2.0) * 2.2, d = p.z - zr, q = d > 0.0 ? d / 1.5 : d / 3.6, r = (i == 0 ? kamm.y : kamm.w) * exp(-q * q) * nah * (0.6 + 0.4 * sin(p.x * 0.11 + zr * 0.05)); h += r; g.y -= r * 2.0 * q / (d > 0.0 ? 1.5 : 3.6); b += r * smoothstep(3.6, 0.6, tief) * (d > -1.2 ? 1.0 : 0.45); }
        p.y += h + schwall * (1.0 - 0.85 * smoothstep(0.0, 3.0, tief)); p.xz += v;
        vT = tief + p.y - position.y; vB = b; vH = h; vP = p; vN = normalize(vec3(-g.x, 1.0, -g.y));
        vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `uniform float zeit, sturm; uniform vec3 dunkel, flach, himmel, schaum, schein; varying float vT, vB, vH; varying vec3 vP, vN;
      #include <fog_pars_fragment>
      void main() {
        vec3 S = cameraPosition - vP; float weit = length(S); S /= weit; vec2 p = vP.xz; float fein = 1.0 - smoothstep(18.0, 60.0, weit);
        float r1 = sin(p.x * 1.7 + zeit * 1.1 + sin(p.y * 1.3 - zeit * 0.7) * 1.8), r2 = sin(p.y * 2.6 - zeit * 1.9 + sin(p.x * 1.1 + zeit * 0.4) * 1.5);
        vec3 n = normalize(vN + vec3(r1 * 0.07, 0.0, r2 * 0.09) * fein * (0.6 + sturm * 0.7));
        float blick = 1.0 - max(0.0, dot(n, S)); blick *= blick;
        vec3 c = mix(dunkel, flach, clamp(exp(-max(vT, 0.0) * 0.9) * 0.75 + vH * 0.22 + n.z * 0.32, 0.0, 1.0));
        c = mix(c, himmel, blick * blick * 0.62 + 0.04); c += schein * blick * (0.6 + 0.4 * r1 * r2 * fein);
        float muster = r1 * r2 * 0.5 + sin(p.x * 4.1 + r2 * 1.4) * sin(p.y * 3.7 + r1 * 1.6 - zeit * 0.5) * 0.5;
        float kronen = smoothstep(0.42, 1.0, vH + muster * 0.24) * sturm * 0.75;
        float brecher = smoothstep(0.1, 0.42, vB + muster * 0.12) * (0.66 + 0.34 * smoothstep(-0.35, 0.45, muster + r2 * 0.35 - max(0.0, vB - 0.5) * 0.4));
        float saum = 1.0 - smoothstep(0.03, 0.2 + sturm * 0.12, vT + muster * 0.05);
        float netz = smoothstep(0.35, 0.8, muster) * smoothstep(1.7, 0.2, vT) * 0.5;
        float streifen = smoothstep(0.8, 1.0, sin(p.x * 0.9 - p.y * 0.35 + sin(p.y * 0.16 + zeit * 0.1) * 3.0)) * smoothstep(0.1, 0.9, sin(p.y * 0.55 + p.x * 0.31 + sin(p.x * 0.6) * 1.7 - zeit * 0.2) + muster * 0.5) * sturm * 0.16 * fein;
        c = mix(c, schaum, clamp(max(max(brecher, saum), max(kronen, netz)) + streifen, 0.0, 0.94));
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
        #include <fog_fragment>
      }`,
  });
  const mesh = new THREE.Mesh(g, mat); mesh.name = 'meer'; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;

  // ---------- Brecher: kommen einzeln an, jeder siebte ist groß ----------
  const kaemme = [{ t: -1, a: 0 }, { t: -1, a: 0 }]; // t: Sekunden unterwegs
  let naechste = 1.5, nr = 0, zeit = 0, auf = null; // auf: Auflaufen am Strand { t, h, gross }
  const O = {
    mesh, farben: U, sturm: 0, schwall: 0, gross: 0, an: [], // an: Wellen, die in diesem Schritt am Ufer ankommen [{ staerke, gross }]
    get nummer() { return nr; },
    // Ein Logikschritt: Wellen laufen, neue Brecher starten, der Schwall steigt und fällt
    step(dt) {
      const s = O.sturm; zeit += dt; O.an.length = 0; naechste -= dt;
      if (naechste <= 0) {
        const k = kaemme.find((q) => q.t < 0); if (k) { nr++; k.t = 0; k.gross = nr % 7 === 0; k.a = (0.24 + s * 0.62) * (k.gross ? 1.75 : 0.8 + ((nr * 37) % 10) * 0.035); naechste = k.gross ? 7.4 : 6.6 - s * 1.5; } else naechste = 0.4;
      }
      for (const k of kaemme) if (k.t >= 0) { k.t += dt; if (!k.da && k.t >= LAUF) { k.da = true; const h = (0.09 + s * 0.13) * (k.gross ? 2.5 : 1); auf = { t: 0, h, gross: k.gross, von: O.schwall }; O.an.push({ staerke: s, gross: !!k.gross }); } if (k.t >= LAUF + 0.9) { k.t = -1; k.da = false; } }
      const ruhe = Math.sin(zeit * 0.55) * 0.018 - 0.02;
      if (auf) { auf.t += dt; const h = auf.t < 1.5 ? glattStufe(0, 1.5, auf.t) : 1 - glattStufe(1.5, auf.gross ? 6.2 : 4.6, auf.t); O.schwall = Math.max(ruhe, 0) + auf.von * Math.max(0, 1 - auf.t / 1.5) + auf.h * h; O.gross = auf.gross ? h : 0; if (auf.t > 6.3) auf = null; } else O.schwall += (ruhe - O.schwall) * Math.min(1, dt * 2);
      WELLEN.forEach((w, i) => U.hub.value.setComponent(i, w.a + (w.b - w.a) * s));
    },
    // Wasserhöhe an dieser Stelle (ohne das Vor und Zurück der Wellen, das sieht niemand)
    hoehe(x, z) {
      const b = gelaende.hoehe(x, z), t = b === -Infinity ? 6 : wasserY - b, s = glattStufe(0, 2.4, t); let h = 0;
      if (s > 0) WELLEN.forEach((w, i) => { h += U.hub.value.getComponent(i) * s * Math.sin((x * w.x + z * w.z) * Math.PI * 2 / w.l - zeit * w.w); });
      for (let i = 0; i < 2; i++) { const k = kaemme[i]; if (k.t < 0) continue; const zr = O.kammZ(k) + Math.sin(x * 0.055 + i * 2) * 2.2, d = z - zr, q = d > 0 ? d / 1.5 : d / 3.6; h += O.kammH(k) * Math.exp(-q * q) * glattStufe(-0.15, 0.9, t) * (0.6 + 0.4 * Math.sin(x * 0.11 + zr * 0.05)); }
      return wasserY + h + O.schwall * (1 - 0.85 * glattStufe(0, 3, t));
    },
    kammZ: (k) => VON + (UFER - VON) * Math.min(1.12, k.t / LAUF), kammH: (k) => k.a * glattStufe(0, 1.2, k.t) * (1 - glattStufe(LAUF - 0.1, LAUF + 0.9, k.t)), kaemme,
    bild() {
      U.zeit.value = zeit; U.sturm.value = O.sturm; U.schwall.value = O.schwall;
      const [a, b] = kaemme; U.kamm.value.set(a.t < 0 ? VON : O.kammZ(a), a.t < 0 ? 0 : O.kammH(a), b.t < 0 ? VON : O.kammZ(b), b.t < 0 ? 0 : O.kammH(b));
    },
  };
  return O;
}
