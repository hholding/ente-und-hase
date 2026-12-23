// Die Nordsee von Nordlicht in "hoch": dieselben Wellen wie in src/game/meer.js (Boje, Figuren und Küken schwimmen darauf), aber mit
// durchscheinenden Kämmen, Schaumkronen, Schaumteppich hinter den Brechern, Gischt im Wind und dem Himmel samt Polarlicht im Wasser.
// Dazu ein dünnes Netz auf dem Strand: nasser Sand, der spiegelt, und Schaumreste dort, wo die letzten Wellen standen.
import * as THREE from 'three';
import { KOPF } from './gemeinsam.js';
import { WELLEN, VON, UFER } from '../game/meer.js';

const f = (n) => n.toFixed(4), ZAHL = 4; // so viele Schaumränder bleiben am Strand liegen
// Der Himmel in Richtung d, weicher als auf der Himmelskugel (nordwetter.js): Verlauf, Wolken, Polarlicht
const HIMMEL = `
  uniform vec3 himO, himU, himH, himD; uniform float himZug, himZeit, himDecke, himLicht;
  vec3 vorhang(float az, float y, float y0, float s, float t) { float k = y0 + sin(az * 1.6 + t * 0.11 + s) * 0.07 + sin(az * 3.7 - t * 0.17 + s * 2.0) * 0.035, v = (y - k) / 0.42, strahl = 0.6 + 0.4 * sin(az * 19.0 + sin(az * 6.0 + t * 0.35 + s) * 2.4 + t * 0.45), b = smoothstep(-0.05, 0.1, v) * exp(-max(v, 0.0) * 2.4) * strahl * 1.5;
    return mix(vec3(0.12, 0.95, 0.48), mix(vec3(0.1, 0.62, 0.8), vec3(0.62, 0.22, 0.8), smoothstep(0.35, 0.9, v)), smoothstep(0.05, 0.45, v)) * b * (0.65 + 0.35 * sin(az * 1.1 + t * 0.23 + s)); }
  vec3 himmelVon(vec3 d) { float y = max(d.y, 0.0); vec3 c = mix(himU, himO, pow(clamp(y * 1.25, 0.0, 1.0), 0.6)); vec2 w = d.xz / (y + 0.16) * 0.9 + vec2(himZug * 0.6, himZug); float n = textureLod(hRauschA, vec3(w * 0.22, 0.3), 1.0).r;
    c = mix(c, mix(himD, himH, clamp(n * 1.5 - 0.3, 0.0, 1.0)), smoothstep(0.9 - himDecke, 1.4 - himDecke, n) * 0.8 * smoothstep(0.0, 0.25, d.y));
    if (himLicht > 0.01) { float az = d.x / max(0.3, -d.z + 0.2), da = smoothstep(-0.25, 0.4, -d.z) * himLicht; c += (vorhang(az, d.y, 0.15, 0.0, himZeit) * 0.95 + vorhang(az * 1.3 + 0.8, d.y, 0.3, 2.6, himZeit * 0.8) * 0.6) * da; } return c; }
  float korn(vec2 p) { return fract(52.98 * fract(dot(p, vec2(0.0671, 0.00584)))); }`;
// Schaum: Dichte 0 bis 1 löst sich von geschlossen über ein Netz aus Blasen bis zu einzelnen Fäden auf
const SCHAUM = `
  float schaumbild(vec2 p, float dichte, vec2 zug, float t) { vec2 a = texture(hRauschB, vec3(p * 0.27 + zug, t)).rg, b = texture(hRauschB, vec3(p * 0.88 + zug * 1.7, t * 1.6 + 0.4)).rg; float c = texture(hRauschA, vec3(p * 0.09, t * 0.7)).r;
    float m = (1.0 - smoothstep(0.0, 0.34, a.g)) * 0.46 + (1.0 - smoothstep(0.0, 0.42, b.g)) * 0.32 + c * 0.42; return smoothstep(1.06 - dichte, 1.36 - dichte, m) * smoothstep(0.0, 0.12, dichte); }`;
// Draußen vor der Badezone: lange Dünung, und die Brecher türmen sich höher auf. Dort schwimmt niemand, am Ufer bleibt alles wie in meer.js
const DRAUSSEN = 'float wd = smoothstep(-13.0, -25.0, q0.y) * (1.0 - 0.7 * himLicht), gruppe = 0.62 + 0.38 * sin(q0.x * 0.021 + zeit * 0.07) * sin(q0.y * 0.034 + zeit * 0.05);', DUENUNG = [{ l: 31, x: 0.16, z: 0.987, w: 1.02, a: 0.92, b: 0.78 }, { l: 21, x: -0.22, z: 0.975, w: 1.3, a: 0.42, b: 0.36 }];
const KAMMFORM = 'float zr = (i == 0 ? kamm.x : kamm.z) + sin(q0.x * 0.055 + float(i) * 2.0) * 2.2, d = q0.y - zr, weiter = sturm * smoothstep(-10.5, -16.5, q0.y), vb = d > 0.0 ? 1.5 + 1.25 * weiter : 3.6, q = d / vb, am = (i == 0 ? kamm.y : kamm.w) * nah * (0.6 + 0.4 * sin(q0.x * 0.11 + zr * 0.05)) * (1.0 + 1.45 * weiter), r = am * exp(-q * q);';

export function baueNordmeer(meer, himmelU, hoehe, { scene, ultra = false }) {
  const U = meer.farben, eigene = [], H = { himO: himmelU.oben, himU: himmelU.unten, himH: himmelU.hell, himD: himmelU.dunkel, himZug: himmelU.zug, himZeit: himmelU.zeit, himDecke: himmelU.decke, himLicht: himmelU.licht };
  const rest = { value: 0 }, regen = { value: 0 }, nassH = { value: 0 }, filmH = { value: 0 }, raender = { value: Array.from({ length: ZAHL }, () => new THREE.Vector2(-9, 99)) };
  const nebel = () => THREE.UniformsUtils.clone(THREE.UniformsLib.fog);

  // ---------- Das Wasser ----------
  const alt = meer.mesh.material; alt.dispose();
  meer.mesh.material = new THREE.ShaderMaterial({
    transparent: true, depthWrite: true, fog: true, uniforms: Object.assign(nebel(), U, H, { rest, regen }),
    vertexShader: `${KOPF} uniform float zeit, schwall, sturm, himLicht; uniform vec4 hub, kamm; attribute float tief, grob; varying float vT, vT0, vS; varying vec3 vP; varying vec2 vQ;
      #include <fog_pars_vertex>
      void main() {
        vec3 p = position; float s = smoothstep(0.0, 2.4, tief), h = 0.0, a, ph; vec2 v = vec2(0.0), q0 = position.xz;
        ${WELLEN.map((w, i) => `ph = dot(q0, vec2(${f(w.x)}, ${f(w.z)})) * ${f(Math.PI * 2 / w.l)} - zeit * ${f(w.w)}; a = hub[${i}] * s * clamp((${f(w.l)} / grob - 2.2) * 0.7, 0.0, 1.0); h += a * sin(ph); v += vec2(${f(w.x)}, ${f(w.z)}) * a * 0.8 * cos(ph);`).join('\n        ')}
        ${DRAUSSEN} ${DUENUNG.map((w) => `ph = dot(q0, vec2(${f(w.x)}, ${f(w.z)})) * ${f(Math.PI * 2 / w.l)} - zeit * ${f(w.w)}; a = mix(${f(w.a)}, ${f(w.b)}, sturm) * wd * gruppe * clamp((${f(w.l)} / grob - 2.2) * 0.7, 0.0, 1.0); h += a * sin(ph); v += vec2(${f(w.x)}, ${f(w.z)}) * a * 0.8 * cos(ph);`).join(' ')}
        float nah = smoothstep(-0.15, 0.9, tief); for (int i = 0; i < 2; i++) { ${KAMMFORM} h += r; v.y += r * r * 0.55 * smoothstep(-1.5, 0.4, d); } /* der Kamm neigt sich nach vorn */
        p.y += h + schwall * (1.0 - 0.85 * smoothstep(0.0, 3.0, tief)); p.xz += v; vT = tief + p.y - position.y; vT0 = tief; vS = s; vQ = q0; vP = p;
        vec4 mvPosition = viewMatrix * vec4(p, 1.0); gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
      }`,
    fragmentShader: `${KOPF} uniform float zeit, sturm, rest, regen; uniform vec4 hub, kamm; uniform vec3 dunkel, flach, schaum; varying float vT, vT0, vS; varying vec3 vP; varying vec2 vQ;
      #include <fog_pars_fragment>
      ${HIMMEL} ${SCHAUM}
      void main() {
        vec3 zu = vP - cameraPosition; float weit = length(zu); vec3 v = zu / weit; vec2 q0 = vQ, g = vec2(0.0); float a, k, ph, h = 0.0, eng = 0.0, punkt = max(fwidth(vQ.x), fwidth(vQ.y));
        ${WELLEN.map((w, i) => `k = ${f(Math.PI * 2 / w.l)}; ph = dot(q0, vec2(${f(w.x)}, ${f(w.z)})) * k - zeit * ${f(w.w)}; a = hub[${i}] * vS * (1.0 - smoothstep(0.12, 0.45, punkt / ${f(w.l)})); h += a * sin(ph); g += vec2(${f(w.x)}, ${f(w.z)}) * a * k * cos(ph); eng += a * k * 0.8 * sin(ph);`).join('\n        ')}
        ${DRAUSSEN} ${DUENUNG.map((w) => `k = ${f(Math.PI * 2 / w.l)}; ph = dot(q0, vec2(${f(w.x)}, ${f(w.z)})) * k - zeit * ${f(w.w)}; a = mix(${f(w.a)}, ${f(w.b)}, sturm) * wd * gruppe * (1.0 - smoothstep(0.12, 0.45, punkt / ${f(w.l)})); h += a * sin(ph); g += vec2(${f(w.x)}, ${f(w.z)}) * a * k * cos(ph); eng += a * k * 0.8 * sin(ph);`).join(' ')}
        g /= max(0.42, 1.0 - eng); /* spitze Kämme, breite Täler */
        float nah = smoothstep(-0.15, 0.9, vT0), front = 0.0, teppich = 0.0, glas = 0.0;
        for (int i = 0; i < 2; i++) { ${KAMMFORM} h += r; g.y -= r * 2.0 * q / vb; float da = smoothstep(mix(0.04, 0.1, sturm), mix(0.2, 0.34, sturm), am), bricht = max(smoothstep(3.7, 1.3, vT0), smoothstep(0.75, 1.5, am) * 0.5), lippe = smoothstep(0.7, 1.5, am) * smoothstep(-1.2, -0.4, d) * smoothstep(0.75, 0.1, d + (sin(q0.x * 0.9 + zeit * 0.4) + sin(q0.x * 2.3)) * 0.16);
          float tiefer = mix(0.75, 3.0, smoothstep(3.6, 1.7, vT0)); front = max(front, max(lippe * 0.92, da * bricht * smoothstep(-1.1, -0.1, d) * smoothstep(tiefer, tiefer * 0.3, d))); /* draußen überschlägt sich nur die Lippe, darunter bleibt die Wand gläsern */ teppich = max(teppich, da * bricht * smoothstep(0.6, -0.8, d) * exp(min(d, 0.0) / mix(6.5, 2.2, weiter)) * mix(1.0, 0.72, weiter)); glas += r * 1.6 * smoothstep(-1.4, 0.2, d) * (1.0 - 0.6 * smoothstep(1.6, 0.5, vT0)); }
        // Kleine Wellen vom Wind, drei Schichten. In der Ferne verschwinden sie, statt zu flimmern
        vec2 wz = vec2(0.42, 0.62) * zeit; vec4 r1 = texture(hRauschA, vec3((vQ - wz * 1.3) * 0.045, zeit * 0.02)), r2 = texture(hRauschA, vec3((vQ.yx - wz.yx * 1.9) * 0.14, 0.4 + zeit * 0.04)), r3 = texture(hRauschA, vec3((vQ - wz * 2.4) * 0.46, 0.7 + zeit * 0.07));
        vec2 fein = (r1.ga - 0.5) * 0.8 + (r2.ag - 0.5) * (0.7 + sturm * 0.5) + (r3.ga - 0.5) * (0.45 + sturm * 0.45) * (1.0 - smoothstep(14.0, 60.0, weit)); float stark = mix(0.5, 0.3, smoothstep(25.0, 130.0, weit)) * (0.55 + 0.6 * sturm);
        stark += 0.26 * (1.0 - sturm) * (1.0 - himLicht); if (regen > 0.02) { vec2 t = textureLod(hRauschB, vec3(vQ * 1.5, zeit * 1.7), 0.0).ra; fein += (t - 0.4) * smoothstep(0.3, 0.05, t.x) * regen * 1.3 * smoothstep(26.0, 6.0, weit); } /* Tropfen */
        vec3 n = normalize(vec3(-g.x - fein.x * stark, 1.0, -g.y - fein.y * stark)); float nv = max(0.02, dot(normalize(n + vec3(0.0, 0.7, 0.0)), -v)), fr = 0.025 + 0.975 * pow(1.0 - nv, 5.0); fr *= mix(1.0, 0.7, smoothstep(30.0, 140.0, weit));
        fr = max(fr, himLicht * (0.2 + 0.3 * smoothstep(3.0, 26.0, weit))); vec3 r = reflect(v, normalize(vec3(n.x * (1.0 - 0.8 * himLicht), n.y, n.z * (1.0 - 0.55 * himLicht)))); r.y = abs(r.y) + 0.03; r = normalize(r); vec3 sp = himmelVon(r); if (himLicht > 0.01) { vec3 q = normalize(vec3(r.x, r.y * 0.55 + 0.1, r.z)); sp = mix(sp, (himmelVon(q) + himmelVon(normalize(q + vec3(0.0, 0.13, 0.0))) + himmelVon(normalize(q + vec3(0.0, 0.3, 0.0)))) * 0.52, 0.66 * himLicht); float hl = dot(sp, vec3(0.2, 0.6, 0.2)); sp *= mix(1.0, 0.42 + 1.5 * smoothstep(0.1, 0.62, hl), himLicht * 0.85); sp = mix(sp, vec3(0.1, 0.92, 0.52) * hl * 1.25, 0.62 * himLicht); sp += vec3(0.07, 0.03, 0.12) * smoothstep(0.3, 0.8, r1.b) * smoothstep(0.4, 0.1, hl) * himLicht; } /* Polarlicht zieht lange, weiche Bahnen übers Wasser, dazwischen ein Hauch Violett */ if (himLicht > 0.01) { vec2 zt = vec2(27.0, -74.0) - cameraPosition.xz, zv = vP.xz - cameraPosition.xz; float lt = length(zt), quer = dot(zv, vec2(-zt.y, zt.x) / lt), laengs = dot(zv, zt) / lt, br = 0.35 + 0.02 * laengs + abs(n.x) * 2.0; sp += vec3(1.5, 0.74, 0.26) * exp(-quer * quer / (br * br)) * smoothstep(lt, lt - 8.0, laengs) * smoothstep(0.42, 0.6, r2.r * 0.5 + r3.g * 0.3 + r1.g * 0.2) * himLicht * 1.5; } /* warme Bahn unter dem Leuchtturm (Ort: stimmungen.js) */ { vec4 s = spiegelung(vP, r, korn(gl_FragCoord.xy)); s.a *= max(smoothstep(6.0, 3.0, hWeg) * smoothstep(-13.0, -8.0, q0.y), smoothstep(2.4, 3.6, vP.y + r.y * hWeg)) * (1.0 - 0.7 * sturm); /* Wasser spiegelt sich nicht selbst, das gäbe harte Flecken in den Tälern */ sp = mix(sp, s.rgb, s.a); }
        // Farbe des Wassers: in der Tiefe dunkel, über dem Sand hell, in den Kämmen grün durchleuchtet
        float flachT = exp(-max(vT, 0.0) * 0.85); vec3 c = mix(dunkel * (0.8 + 0.45 * r1.r), flach, flachT * 0.8); c = mix(c, flach * vec3(0.62, 0.72, 0.6), flachT * smoothstep(0.45, 0.7, r1.r) * 0.14); /* aufgewirbelter Sand */
        vec3 jade = flach * vec3(0.92, 1.26, 1.1) + himU * vec3(0.09, 0.17, 0.15); float zum = smoothstep(0.02, 0.55, n.z), gegen = 0.45 + 0.55 * max(0.0, -v.z);
        c = mix(c, jade, clamp((glas * 1.15 * mix(1.0, smoothstep(-0.1, 1.1, h) * (0.62 + 0.8 * r2.r), sturm) + max(0.0, h - 0.12) * 0.42 * (0.4 + sturm)) * (0.25 + 0.75 * zum) * gegen, 0.0, 0.86)); c = mix(c, jade * 1.16 + himU * vec3(0.05, 0.12, 0.1), smoothstep(1.3, 2.5, h + (r1.r - 0.5) * 0.6) * zum * 0.5); /* ganz oben ist die Wand am dünnsten */ c *= 0.7 + 0.42 * clamp(h * 0.6 + 0.5, 0.0, 1.4);
        vec3 hv = normalize(hSonne - v); float bl = pow(max(0.0, dot(n, hv)), 70.0) * 0.9; c = mix(c, sp, clamp(fr, 0.0, 0.9)) + hSonnenfarbe * bl * (0.16 + 0.24 * (1.0 - sturm) * (1.0 - himLicht));
        // Schaum
        float wild = r1.r * 0.6 + r2.r * 0.4, krone = smoothstep(0.24, 0.6, eng + (wild - 0.5) * 0.5) * smoothstep(0.16, 0.7, sturm) * vS; krone = max(krone, smoothstep(0.58, 0.76, wild) * smoothstep(-0.05, 0.12, n.z) * 0.74 * (1.0 - sturm) * (1.0 - himLicht) * vS * smoothstep(90.0, 30.0, weit)); /* Brise: ein paar kleine Schaumköpfe */ krone = max(krone, smoothstep(0.42, 0.98, h + (wild - 0.5) * 0.7) * smoothstep(-0.25, 0.1, n.z) * smoothstep(0.1, 0.8, sturm) * vS * 0.96); float fahne = smoothstep(0.5, 0.72, texture(hRauschA, vec3(vQ * vec2(0.035, 0.05) - wz * 0.018, zeit * 0.012)).r) * sturm * vS;
        float saum = 1.0 - smoothstep(0.02, 0.24 + sturm * 0.16, vT + (r2.r - 0.5) * 0.16), ufer = smoothstep(1.7, 0.1, vT) * rest, dichte = max(max(front * (1.05 + 0.3 * r2.r), teppich * 0.84), max(krone * 1.02 * (1.0 - 0.62 * smoothstep(1.1, 2.0, h)), max(max(fahne * 0.44, sturm * 0.62 * smoothstep(0.7, 1.7, h) * smoothstep(0.4, 0.62, r1.g * 0.55 + r2.r * 0.45) * vS /* Schaumadern laufen die Wand hinauf */), max(saum * 0.98, ufer * 0.8))));
        dichte *= 1.0 - smoothstep(0.03, 0.11, punkt) * (1.0 - smoothstep(0.3, 0.6, dichte)); /* dünne Fäden würden in der Ferne zu Pixeln */
        float sch = schaumbild(vQ, clamp(dichte, 0.0, 1.0), vec2(0.0, -zeit * 0.02), zeit * 0.045), kn = texture(hRauschA, vec3(vQ.x * 0.42, vQ.y * 0.7 + zeit * 0.5 * front, zeit * 0.16)).r, licht3 = clamp(0.34 * n.y + mix(0.24, -0.1, front) + 0.72 * smoothstep(0.3, 0.74, kn) + 0.3 * (r3.r - 0.5) + 0.12 * smoothstep(0.5, 2.0, h), 0.0, 1.0); if (weit > 26.0) sch = mix(sch, clamp(dichte * 1.3 - 0.3, 0.0, 1.0) * (0.7 + 0.5 * r2.r), smoothstep(26.0, 62.0, weit));
        c = mix(c, mix(schaum * vec3(0.42, 0.56, 0.62), schaum, licht3), sch * (0.96 - 0.4 * himLicht * smoothstep(0.1, 0.9, r2.g + 0.2))); float al = max(mix(0.46, 1.0, smoothstep(0.0, 0.8, vT)), max(sch, clamp(fr, 0.0, 1.0))) * smoothstep(0.01, 0.11, vT);
        gl_FragColor = vec4(c, al);
        #include <fog_fragment>
      }`,
  });
  meer.mesh.renderOrder = -1;

  // ---------- Der nasse Strand: dunkler, spiegelnder Sand und liegen gebliebener Schaum ----------
  { const pos = [], idx = [], X0 = -64, X1 = 64, Z0 = -9, Z1 = 31, sx = 0.5, sz = 0.25, nx = Math.round((X1 - X0) / sx), nz = Math.round((Z1 - Z0) / sz), hh = [];
    for (let j = 0; j <= nz; j++) for (let i = 0; i <= nx; i++) { const x = X0 + i * sx, z = Z0 + j * sz, h = hoehe(x, z); hh.push(h); pos.push(x, h + 0.022, z); }
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) { const a = j * (nx + 1) + i, b = a + 1, c = a + nx + 1, d = c + 1, lo = Math.min(hh[a], hh[b], hh[c], hh[d]), hi = Math.max(hh[a], hh[b], hh[c], hh[d]); if (hi < -0.3 || lo > 2.3 || hi - lo > 0.6) continue; idx.push(a, c, b, b, c, d); }
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setIndex(idx); g.computeVertexNormals(); eigene.push(g);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      uniforms: Object.assign(nebel(), H, { schaum: U.schaum, schwall: U.schwall, zeit: U.zeit, nassH, filmH, raender, regen }),
      vertexShader: `varying vec3 vP, vNo;
        #include <fog_pars_vertex>
        void main() { vP = position; vNo = normal; vec4 mvPosition = viewMatrix * vec4(position, 1.0); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `${KOPF} uniform vec3 schaum; uniform float schwall, zeit, nassH, filmH, regen; uniform vec2 raender[${ZAHL}]; varying vec3 vP, vNo;
        #include <fog_pars_fragment>
        ${HIMMEL} ${SCHAUM}
        void main() { float h = vP.y - 0.022, r1 = texture(hRauschA, vec3(vP.xz * 0.05, 0.2)).r, r2 = texture(hRauschA, vec3(vP.xz * 0.21, 0.6)).r, hx = h + (r1 - 0.5) * 0.09 + (r2 - 0.5) * 0.035; float feucht = max(regen, himLicht * 0.8); if (hx > nassH + 0.12 && feucht < 0.02) discard;
          float nass = smoothstep(nassH + 0.04, nassH - 0.12, hx), film = smoothstep(filmH + 0.02, filmH - 0.1, hx), offen = smoothstep(2.3, 1.9, h) * feucht; nass = max(nass, offen * 0.85); film = max(film, offen * smoothstep(0.47, 0.6, r1 * 0.75 + r2 * 0.25 + 0.03)); /* Regen: überall nass, in Mulden Pfützen */ vec3 zu = vP - cameraPosition; float weit = length(zu); vec3 v = zu / weit; vec2 w = (texture(hRauschA, vec3(vP.xz * 0.5, 0.1)).ga - 0.5) * mix(0.1, 0.035, film); if (regen > 0.02) { vec2 t = textureLod(hRauschB, vec3(vP.xz * 1.3, zeit * 1.6), 0.0).ra; w += (t - 0.4) * smoothstep(0.26, 0.04, t.x) * regen * 0.35 * smoothstep(22.0, 5.0, weit); }
          vec3 n = normalize(normalize(vNo) + vec3(-w.x, 0.0, -w.y)); float fr = 0.03 + 0.97 * pow(1.0 - max(0.02, dot(n, -v)), 3.4); vec3 r = reflect(v, n); r.y = max(r.y, 0.0) + 0.012; /* der Strand ist geneigt, sonst stehen Spiegelbilder zu hoch */ vec3 sp = himmelVon(r); { vec4 s = spiegelung(vP, r, korn(gl_FragCoord.xy)); sp = mix(sp, s.rgb, s.a * smoothstep(3.4, 0.6, hWeg)); }
          float gl = clamp((fr + himLicht * 0.14) * (mix(0.25, 0.45, regen) + 0.65 * film) * 1.2, 0.0, 0.8) * nass * smoothstep(-0.16, 0.0, h - schwall), d = 0.0; /* unter Wasser spiegelt der Sand nicht */
          for (int i = 0; i < ${ZAHL}; i++) { float da = h + (r1 - 0.5) * 0.05 + (r2 - 0.5) * 0.04 - raender[i].x, al = raender[i].y; if (al > 40.0) continue; float jung = exp(-al / 7.0); d = max(d, max(smoothstep(0.022, 0.0, abs(da + 0.012)) * (0.35 + 0.65 * jung) * smoothstep(40.0, 16.0, al), smoothstep(0.01, -0.02, da) * smoothstep(-0.3, -0.02, da) * jung * 0.8)); }
          float sch = schaumbild(vP.xz * 1.3, clamp(d, 0.0, 1.0), vec2(0.0), 0.3 + zeit * 0.006); vec3 c = sp * gl; float a = 1.0 - (1.0 - nass * 0.4) * (1.0 - gl); { vec3 lm = lampenlicht(vP, normalize(vNo)); c += lm * vec3(0.42, 0.36, 0.27) * (0.16 + 0.3 * gl + 0.1 * film) * (0.75 + 0.5 * r2); } /* warmes Licht aus Fenstern und Laterne liegt auf dem nassen Sand */ vec3 sf = schaum * (0.72 + 0.3 * r2) * 0.95; c = mix(c, sf, sch * 0.92); a = mix(a, 1.0, sch * 0.92);
          gl_FragColor = vec4(c, a) * smoothstep(85.0, 40.0, weit); /* fern übernimmt der Dunst */
        }` }));
    m.name = 'nasser-strand'; m.renderOrder = -2; m.matrixAutoUpdate = false; m.receiveShadow = false; scene.add(m); eigene.push(m.material); }

  // ---------- Gischt: der Sturm reißt sie von den Kämmen ----------
  { const zahl = ultra ? 900 : 620, ort = new Float32Array(zahl * 4), z = (i, a) => (Math.sin(i * a) * 43758.5453 % 1 + 1) % 1; for (let i = 0; i < zahl; i++) ort.set([(i + 0.5) / zahl * 84 - 42, z(i, 12.9), z(i, 78.2), i % 2], i * 4);
    const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute([-1, -1, 0, 1, -1, 0, 1, 1, 0, -1, 1, 0], 3)); g.setIndex([0, 1, 2, 0, 2, 3]); g.setAttribute('ortG', new THREE.InstancedBufferAttribute(ort, 4)); g.instanceCount = zahl; eigene.push(g);
    const m = new THREE.Mesh(g, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, fog: true, uniforms: Object.assign(nebel(), { kamm: U.kamm, sturm: U.sturm, schaum: U.schaum, zeit: U.zeit, himLicht: H.himLicht }),
      vertexShader: `${KOPF} attribute vec4 ortG; uniform vec4 kamm; uniform float sturm, zeit, himLicht; varying vec2 vQ; varying float vA, vZ;
        #include <fog_pars_vertex>
        void main() { float t = fract(hZeit * (0.5 + 0.3 * ortG.y) + ortG.z), x = ortG.x + (ortG.y - 0.5) * 3.0 + floor(cameraPosition.x / 12.0 + 0.5) * 12.0 + t * 2.6 * sturm; /* bleibt beim Ziehen über dem Kamm, der dort gerade steht */ vec2 K = ortG.w < 0.5 ? kamm.xy : kamm.zw; float zr = K.x + sin(x * 0.055 + ortG.w * 2.0) * 2.2, am = K.y * (0.6 + 0.4 * sin(x * 0.11 + zr * 0.05)) * (1.0 + 1.45 * sturm * smoothstep(-10.5, -16.5, zr)), st = smoothstep(0.22, 0.95, am) * smoothstep(0.12, 0.75, sturm), hoehe = 0.0, a, ph; { vec2 q0 = vec2(x, zr); ${DRAUSSEN} ${DUENUNG.map((w) => `ph = dot(q0, vec2(${f(w.x)}, ${f(w.z)})) * ${f(Math.PI * 2 / w.l)} - zeit * ${f(w.w)}; a = mix(${f(w.a)}, ${f(w.b)}, sturm) * wd * gruppe; hoehe += a * sin(ph);`).join(' ')} } /* reitet auf derselben Dünung wie das Wasser */
          vec3 p = vec3(x, hoehe + am * 0.92 + t * (1.1 - t * 0.95) * (0.1 + am * 0.34), zr + 0.1 - t * 1.4 * sturm); float gr = (0.16 + t * 0.4) * (0.42 + 0.55 * min(am, 1.7)) * (0.7 + 0.6 * ortG.y); /* Der Wind reißt Fahnen vom Kamm und zieht sie zur Seite */ vQ = position.xy; vZ = ortG.y * 7.0; vA = st * smoothstep(0.0, 0.12, t) * (1.0 - t) * smoothstep(${f(VON + 4)}, ${f(VON + 22)}, zr) * smoothstep(${f(UFER + 5)}, ${f(UFER - 1)}, zr);
          vec4 mvPosition = viewMatrix * vec4(p, 1.0); mvPosition.xy += (position.xy * vec2(1.7 + t * 0.7, 0.8) + vec2(0.0, -position.x * 0.28 * (1.0 - t))) * gr * step(0.004, vA); gl_Position = projectionMatrix * mvPosition;
          #include <fog_vertex>
        }`,
      fragmentShader: `${KOPF} uniform vec3 schaum; varying vec2 vQ; varying float vA, vZ;
        /* kühl und hell, in Streifen in Windrichtung */
        #include <fog_pars_fragment>
        void main() { float d = length(vQ), n = texture(hRauschA, vec3(vQ * vec2(0.2, 0.62) + vZ, hZeit * 0.14)).r, fl = texture(hRauschB, vec3(vQ * vec2(0.4, 0.8) + vZ, hZeit * 0.3)).r, a = smoothstep(1.0, 0.3, d) * smoothstep(0.3, 0.62, n * 0.7 + texture(hRauschA, vec3(vQ * vec2(0.4, 1.1) - vZ, hZeit * 0.2)).r * 0.45) * vA * (0.72 + 0.54 * smoothstep(0.3, 0.08, fl)); { float tr = texture(hRauschB, vec3(vQ * vec2(0.62, 0.34) + vZ * 1.7, hZeit * 0.22)).r; a = max(a, smoothstep(0.2, 0.1, tr) * smoothstep(1.0, 0.55, d) * vA * 1.3); } /* abgerissene Tropfen */ if (a < 0.012) discard; gl_FragColor = vec4(schaum * vec3(0.93, 1.02, 1.08), min(a * 0.9, 0.72));
          #include <fog_fragment>
        }` }));
    m.name = 'seegischt'; m.frustumCulled = false; m.renderOrder = 3; scene.add(m); eigene.push(m.material); }

  // Schaumränder: Steht das Wasser am höchsten, bleibt dort eine Linie liegen und vergeht langsam
  let hoch = 0, steigt = false, nr = 0;
  return {
    bild(dt, regnet) {
      const s = meer.schwall; regen.value = regnet; rest.value = Math.max(0, rest.value - dt / 7); if (meer.an.length) rest.value = Math.min(1, 0.55 + meer.sturm * 0.45);
      for (const r of raender.value) r.y += dt; if (s > hoch) { hoch = s; steigt = true; } else if (steigt && s < hoch - 0.006) { raender.value[nr++ % ZAHL].set(hoch, 0); steigt = false; } if (!steigt) hoch = s;
      nassH.value = Math.max(s, nassH.value - dt * 0.006); filmH.value = Math.max(s, filmH.value - dt * 0.016);
    },
    entsorge() { for (const e of eigene) e.dispose(); meer.mesh.material.dispose(); },
  };
}
