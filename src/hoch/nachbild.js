// Nachbild für "hoch" und "ultra" (Aufbau aus laptop/src/engine/nachbild.js übernommen und erweitert):
// 1. Die Welt in ein Bild mit hohem Farbumfang (R11G11B10, 4-fach geglättet) mit Tiefe
// 2. Umgebungsverdunkelung (GTAO, halbe Auflösung): Horizontwinkel in zwei Ebenen, danach über 4 x 4 Punkte gemittelt
// 3. Lichtstrahlen (Viertel): Schritte vom Auge in die Welt, bei jedem fragt die Schattenkarte, ob dort Sonne ist
// 4. Leuchten (Bloom): halbe Auflösung und fünf Stufen kleiner, wieder zusammengezählt
// 5. Fertig: alles zusammen, Ferne etwas weicher, Tonwerte (Neutral), Farbstimmung der Welt, Bildrand
// Beim geteilten Bild hat jede Hälfte ihre eigenen Zwischenbilder.
import * as THREE from 'three';
import { G } from './gemeinsam.js';

const VERTEX = 'varying vec2 vUv; void main() { vUv = position.xy * 0.5 + 0.5; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const RAUSCH = 'float korn(vec2 p) { return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }';
const LINSE = 'uniform float nah, fern; float weite(float t) { return nah * fern / (fern - t * (fern - nah)); }';

export function createNachbild(renderer, { ultra = false } = {}) {
  const kamera = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), szene = new THREE.Scene(), dreieck = new THREE.BufferGeometry();
  dreieck.setAttribute('position', new THREE.BufferAttribute(new Float32Array([-1, -1, 0, 3, -1, 0, -1, 3, 0]), 3));
  const flaeche = new THREE.Mesh(dreieck); flaeche.frustumCulled = false; szene.add(flaeche); szene.matrixWorldAutoUpdate = false;
  const material = (uniforms, fragmentShader, defines) => new THREE.ShaderMaterial({ uniforms, defines: defines || {}, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false });
  function male(mat, ziel) { flaeche.material = mat; renderer.setRenderTarget(ziel); renderer.render(szene, kamera); }
  const L = { nah: { value: 0.1 }, fern: { value: 600 } }, u = (v) => ({ value: v });
  const einstellung = { ao: 1, strahlen: 0, schein: 0.5, schwelle: 1.35, unschaerfe: 0.7, unscharfAb: 60, belichtung: 1, saettigung: 1.06, kontrast: 1.05, tief: new THREE.Color('#ffffff'), hell: new THREE.Color('#ffffff'), rand: 0.16, strahlenfarbe: new THREE.Color('#fff2cf'), strahlenweit: 45, strahlenmuster: 0, spiegel: 0, dichte: 1 }; // dichte: Anteil der vollen Kantenlänge, mit dem die Welt gezeichnet wird (fertig rechnet scharf hoch, Anzeigen bleiben voll)

  const ao = material({ tiefe: u(null), P: u(new THREE.Vector4()), punkt: u(new THREE.Vector2()), radius: u(1.15), teile: u(4), ...L }, `uniform int teile; uniform sampler2D tiefe; uniform vec4 P; uniform vec2 punkt; uniform float radius; varying vec2 vUv; ${LINSE} ${RAUSCH}
    vec3 ort(vec2 uv) { float z = weite(texture2D(tiefe, uv).r); return vec3((uv * 2.0 - 1.0) * P.xy * z, -z); }
    void main() {
      vec3 p = ort(vUv); if (-p.z > 95.0) { gl_FragColor = vec4(1.0, -p.z, 0.0, 1.0); return; }
      vec3 r = ort(vUv + vec2(punkt.x, 0.0)) - p, l = p - ort(vUv - vec2(punkt.x, 0.0)), o = ort(vUv + vec2(0.0, punkt.y)) - p, t = p - ort(vUv - vec2(0.0, punkt.y));
      vec3 n = normalize(cross(abs(r.z) < abs(l.z) ? r : l, abs(o.z) < abs(t.z) ? o : t)), v = normalize(-p);
      vec2 q = floor(gl_FragCoord.xy); float dreh = fract(dot(mod(q, 4.0), vec2(0.25, 0.0625))) , schub = fract(dot(mod(q.yx, 4.0), vec2(0.0625, 0.25)) + 0.03);
      float weit = min(0.13, radius / (-p.z * P.y * 2.0)), summe = 0.0; vec2 seiten = vec2(P.y / P.x, 1.0);
      for (int i = 0; i < EBENEN; i++) {
        float w = (float(i) + dreh) * 3.14159265 / float(EBENEN); vec2 d = vec2(cos(w), sin(w));
        vec3 eb = normalize(cross(vec3(d, 0.0), v)), ta = cross(v, eb), pn = n - eb * dot(n, eb); float ln = length(pn), g = (dot(pn, ta) < 0.0 ? -1.0 : 1.0) * acos(clamp(dot(pn, v) / max(ln, 0.001), -1.0, 1.0));
        vec2 h; for (int s = 0; s < 2; s++) { float vz = s == 0 ? -1.0 : 1.0, tief0 = cos(g + vz * 1.5707963), c = tief0;
          for (int j = 0; j < teile; j++) { float k = (float(j) + schub) / float(teile); k = k * k + 0.03; vec3 e = ort(vUv + d * seiten * vz * k * weit) - p; float le = length(e); c = max(c, mix(tief0, dot(e, v) / max(le, 0.001), clamp(1.25 - le * le / (radius * radius) * 1.25, 0.0, 1.0))); }
          h[s] = vz * acos(clamp(c, -1.0, 1.0)); }
        h.x = g + max(h.x - g, -1.5707963); h.y = g + min(h.y - g, 1.5707963);
        summe += ln * 0.25 * ((-cos(2.0 * h.x - g) + cos(g) + 2.0 * h.x * sin(g)) + (-cos(2.0 * h.y - g) + cos(g) + 2.0 * h.y * sin(g)));
      }
      gl_FragColor = vec4(mix(clamp(summe / float(EBENEN), 0.0, 1.0), 1.0, smoothstep(60.0, 95.0, -p.z)), -p.z, 0.0, 1.0);
    }`, { EBENEN: ultra ? 3 : 2 });
  const glatt = material({ bild: u(null), punkt: u(new THREE.Vector2()) }, `uniform sampler2D bild; uniform vec2 punkt; varying vec2 vUv;
    void main() { vec2 m = texture2D(bild, vUv).rg; float s = 0.0, g = 0.0; for (int y = -2; y < 2; y++) for (int x = -2; x < 2; x++) { vec2 q = texture2D(bild, vUv + (vec2(float(x), float(y)) + 0.5) * punkt).rg; float w = max(0.001, 1.0 - abs(q.g - m.g) / (0.06 * m.g + 0.05)); s += q.r * w; g += w; } gl_FragColor = vec4(s / g, m.g, 0.0, 1.0); }`);

  const strahlen = material({ tiefe: u(null), P: u(new THREE.Vector4()), innen: u(new THREE.Matrix4()), auge: u(new THREE.Vector3()), karte0: u(null), karte1: u(null), m0: u(new THREE.Matrix4()), m1: u(new THREE.Matrix4()), weit: u(45), muster: u(0), teile: u(16), hSonne: G.hSonne, hRauschA: G.hRauschA, hZeit: G.hZeit, ...L }, `#include <packing>
    uniform int teile; uniform sampler2D tiefe, karte0, karte1; uniform vec4 P; uniform mat4 innen, m0, m1; uniform vec3 auge, hSonne; uniform float weit, muster, hZeit; uniform highp sampler3D hRauschA; varying vec2 vUv; ${LINSE} ${RAUSCH}
    float sonne(vec3 p) { vec3 a = (m0 * vec4(p, 1.0)).xyz; vec3 q = abs(a - 0.5); if (max(q.x, max(q.y, q.z)) < 0.49) return step(a.z, unpackRGBAToDepth(texture2D(karte0, a.xy))); vec3 b = (m1 * vec4(p, 1.0)).xyz; q = abs(b - 0.5); if (max(q.x, max(q.y, q.z)) < 0.49) return step(b.z, unpackRGBAToDepth(texture2D(karte1, b.xy))); return 1.0; }
    void main() { float z = weite(texture2D(tiefe, vUv).r); vec3 r = (innen * vec4((vUv * 2.0 - 1.0) * P.xy, -1.0, 0.0)).xyz; float n = min(z, weit), s = 0.0, k = korn(gl_FragCoord.xy);
      for (int i = 0; i < teile; i++) { float t = (float(i) + k) / float(teile); vec3 p = auge + r * t * n; float mu = 1.0; if (muster > 0.0) { vec2 q = (p.xz - hSonne.xz / max(0.25, hSonne.y) * p.y) * 0.05; float a = texture(hRauschA, vec3(q, hZeit * 0.012)).r * 0.6 + texture(hRauschA, vec3(q * 2.7, 0.5 + hZeit * 0.02)).r * 0.4; mu = mix(1.0, smoothstep(0.46, 0.62, a) * 2.2, muster); } s += sonne(p) * mu * (0.55 + 0.9 * texture(hRauschA, p * 0.035 + vec3(hZeit * 0.01, hZeit * -0.006, 0.0)).r); }
      float w = dot(normalize(r), hSonne); gl_FragColor = vec4(s / float(teile) * n / weit * (0.35 + 0.65 * pow(0.5 + 0.5 * w, 3.0) * 1.6), z, 0.0, 1.0); }`);

  // Leuchten: Warmes zählt mehr als Weißes, sonst glühen eher Schnee und Wolken als Eier und Laternen
  const halbiere = material({ bild: u(null), punkt: u(new THREE.Vector2()), schwelle: u(1.3) }, `uniform sampler2D bild; uniform vec2 punkt; uniform float schwelle; varying vec2 vUv;
    vec3 hol(vec2 o) { return min(texture2D(bild, vUv + o * punkt).rgb, vec3(14.0)); }
    vec3 nur(vec3 c) { float h = max(c.r, max(c.g, c.b)) + 0.5 * max(0.0, max(c.r, c.g) - c.b); return c * smoothstep(schwelle, schwelle * 2.2, h); }
    void main() { gl_FragColor = vec4((nur(hol(vec2(-0.5))) + nur(hol(vec2(0.5, -0.5))) + nur(hol(vec2(-0.5, 0.5))) + nur(hol(vec2(0.5)))) * 0.25, 1.0); }`);
  const runter = material({ bild: u(null), punkt: u(new THREE.Vector2()) }, 'uniform sampler2D bild; uniform vec2 punkt; varying vec2 vUv; void main() { vec4 c = texture2D(bild, vUv) * 4.0; c += texture2D(bild, vUv - punkt) + texture2D(bild, vUv + punkt) + texture2D(bild, vUv + vec2(punkt.x, -punkt.y)) + texture2D(bild, vUv - vec2(punkt.x, -punkt.y)); gl_FragColor = c * 0.125; }');
  const hoch = material({ bild: u(null), punkt: u(new THREE.Vector2()), kraft: u(1) }, `uniform sampler2D bild; uniform vec2 punkt; uniform float kraft; varying vec2 vUv; void main() { vec4 c = texture2D(bild, vUv + vec2(-punkt.x * 2.0, 0.0)) + texture2D(bild, vUv + vec2(punkt.x * 2.0, 0.0)) + texture2D(bild, vUv + vec2(0.0, punkt.y * 2.0)) + texture2D(bild, vUv + vec2(0.0, -punkt.y * 2.0));
    c += 2.0 * (texture2D(bild, vUv + punkt) + texture2D(bild, vUv - punkt) + texture2D(bild, vUv + vec2(punkt.x, -punkt.y)) + texture2D(bild, vUv + vec2(-punkt.x, punkt.y))); gl_FragColor = c / 12.0 * kraft; }`);
  hoch.blending = THREE.CustomBlending; hoch.blendSrc = THREE.OneFactor; hoch.blendDst = THREE.OneFactor; hoch.blendEquation = THREE.AddEquation; hoch.transparent = true;

  // Ferne etwas weicher. Alpha merkt sich, wie viel davon wirklich fern ist, damit nahe Kanten nicht in den Himmel ziehen
  const sammle = material({ bild: u(null), tiefe: u(null), ab: u(60), ...L }, `uniform sampler2D bild, tiefe; uniform float ab; varying vec2 vUv; ${LINSE} void main() { float a = smoothstep(ab * 0.75, ab * 1.2, weite(texture2D(tiefe, vUv).r)) + 0.0005; gl_FragColor = vec4(min(texture2D(bild, vUv).rgb, vec3(2.0)) * a, a); }`);
  const wische = material({ bild: u(null), punkt: u(new THREE.Vector2()) }, `uniform sampler2D bild; uniform vec2 punkt; varying vec2 vUv; vec4 hol(float x, float y) { return texture2D(bild, vUv + vec2(x, y) * punkt); }
    void main() { vec4 c = hol(0.0, 0.0) * 0.2; c += (hol(1.2, 0.5) + hol(-1.2, -0.5) + hol(0.5, -1.2) + hol(-0.5, 1.2)) * 0.13; c += (hol(2.2, -1.6) + hol(-2.2, 1.6) + hol(1.6, 2.2) + hol(-1.6, -2.2)) * 0.07; gl_FragColor = c; }`);

  // Das Bild für die Spiegelungen im nächsten Bild: Farbe und Entfernung
  const merke = material({ bild: u(null), tiefe: u(null), ...L }, `uniform sampler2D bild, tiefe; varying vec2 vUv; ${LINSE} void main() { gl_FragColor = vec4(min(texture2D(bild, vUv).rgb, vec3(6.0)), weite(texture2D(tiefe, vUv).r)); }`);

  const E = einstellung;
  const fertig = material({ bild: u(null), tiefe: u(null), dunkel: u(null), licht: u(null), schein: u(null), ferne: u(null), punkt2: u(new THREE.Vector2()), punkt4: u(new THREE.Vector2()), mass: u(new THREE.Vector3()), A: u(new THREE.Vector4()), B: u(new THREE.Vector4()), C: u(new THREE.Vector4()), tief: u(E.tief), hell: u(E.hell), strahl: u(E.strahlenfarbe), ...L }, `
    uniform sampler2D bild, tiefe, dunkel, licht, schein, ferne; uniform vec2 punkt2, punkt4; uniform vec3 mass; uniform vec4 A, B, C; uniform vec3 tief, hell, strahl; varying vec2 vUv; ${LINSE} ${RAUSCH}
    // Aus dem kleinen Bild nur Nachbarn nehmen, die gleich weit weg sind: Kanten bleiben scharf
    float fein(sampler2D t, vec2 punkt, float z) { vec2 p = vUv / punkt - 0.5, i = floor(p), f = p - i; float s = 0.0, g = 0.0; for (int y = 0; y < 2; y++) for (int x = 0; x < 2; x++) { vec2 o = vec2(float(x), float(y)), q = texture2D(t, (i + o + 0.5) * punkt).rg; float w = (x == 0 ? 1.0 - f.x : f.x) * (y == 0 ? 1.0 - f.y : f.y) + 0.02; w *= max(0.0005, 1.0 - abs(q.g - z) / (0.05 * z + 0.06)); s += q.r * w; g += w; } return s / g; }
    // Weniger Bildpunkte gezeichnet als gezeigt: mit einem scharfen Filter (Catmull-Rom, 5 Griffe) hochrechnen, sonst würden Kanten weich
    vec3 scharf(vec2 uv) { vec2 p = uv * mass.xy, m = floor(p - 0.5) + 0.5, f = p - m, a = f * (-0.5 + f * (1.0 - 0.5 * f)), b = 1.0 + f * f * (-2.5 + 1.5 * f), d = f * (0.5 + f * (2.0 - 1.5 * f)), e = f * f * (-0.5 + 0.5 * f), g = b + d; vec2 v = 1.0 / mass.xy, t0 = (m - 1.0) * v, t1 = (m + d / g) * v, t2 = (m + 2.0) * v;
      vec4 s = vec4(texture2D(bild, vec2(t1.x, t0.y)).rgb, 1.0) * (g.x * a.y) + vec4(texture2D(bild, vec2(t0.x, t1.y)).rgb, 1.0) * (a.x * g.y) + vec4(texture2D(bild, t1).rgb, 1.0) * (g.x * g.y) + vec4(texture2D(bild, vec2(t2.x, t1.y)).rgb, 1.0) * (e.x * g.y) + vec4(texture2D(bild, vec2(t1.x, t2.y)).rgb, 1.0) * (g.x * e.y); return max(s.rgb / s.a, vec3(0.0)); }
    void main() {
      vec3 c = mass.z > 0.5 ? scharf(vUv) : texture2D(bild, vUv).rgb; float z = weite(texture2D(tiefe, vUv).r);
      float a = fein(dunkel, punkt2, z); a = mix(1.0, a, A.x); float h = dot(c, vec3(0.3, 0.55, 0.15));
      c *= mix(vec3(a), pow(vec3(a), vec3(0.72, 0.85, 0.8)), 0.6) * (1.0 - smoothstep(1.2, 3.0, h)) + smoothstep(1.2, 3.0, h);
      if (B.x > 0.0) { vec4 f = texture2D(ferne, vUv); c = mix(c, f.rgb / max(f.a, 0.0005), smoothstep(B.y, B.y * 2.2, z) * B.x * smoothstep(0.02, 0.3, f.a)); }
      if (A.y > 0.0) c += strahl * fein(licht, punkt4, z) * A.y;
      c += texture2D(schein, vUv).rgb * A.z; c *= A.w;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      c = gl_FragColor.rgb; float l = dot(c, vec3(0.2126, 0.7152, 0.0722)); c = max(vec3(0.0), mix(vec3(l), c, C.x)); { float gr = max(0.0, c.g - max(c.r, c.b)); c += vec3(0.2, -0.13, 0.05) * gr; } // Sättigung, grelles Grün wird wärmer
      c *= mix(tief, hell, smoothstep(0.0, 0.6, l)); vec3 q = pow(c, vec3(1.0 / 2.2)); q = mix(q, q * q * (3.0 - 2.0 * q), C.y); // Schatten und Lichter tönen, sanfte S-Kurve
      vec2 r = vUv - 0.5; q *= 1.0 - C.z * smoothstep(0.12, 0.62, dot(r, r) * 1.25);
      gl_FragColor = vec4(pow(q, vec3(2.2)), 1.0);
      #include <colorspace_fragment>
      gl_FragColor.rgb += (korn(gl_FragCoord.xy) - 0.5) / 255.0;
    }`);

  const HDR = { type: THREE.HalfFloatType, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F', depthBuffer: false }, RG = { type: THREE.HalfFloatType, format: THREE.RGFormat, depthBuffer: false }, STUFEN = 5;
  function neuerBlick(halb) { // im geteilten Bild zweifache statt vierfache Kantenglättung: Das spart dort rund ein Zehntel der Zeit
    const b = new THREE.WebGLRenderTarget(4, 4, { ...HDR, depthBuffer: true, samples: halb && !ultra ? 2 : 4, stencilBuffer: false }); b.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    const z = (o, f = THREE.LinearFilter) => new THREE.WebGLRenderTarget(4, 4, { ...o, minFilter: f, magFilter: f }), N = THREE.NearestFilter;
    return { b, halb, letzt: null, pv: new THREE.Matrix4(), ao: [z(RG, N), z(RG, N)], licht: [z(RG, N), z(RG, N)], stufen: Array.from({ length: STUFEN + 1 }, () => z(HDR)), ferne: [z({ type: THREE.HalfFloatType, depthBuffer: false }), z({ type: THREE.HalfFloatType, depthBuffer: false })], w: 0, h: 0,
      groesse(w, h) { if (w === this.w && h === this.h) return; this.w = w; this.h = h; const s = (t, k) => t.setSize(Math.max(1, Math.ceil(w / k)), Math.max(1, Math.ceil(h / k))); b.setSize(w, h); this.ao.forEach((t) => s(t, 2)); this.licht.forEach((t) => s(t, 4)); this.ferne.forEach((t) => s(t, 4)); this.stufen.forEach((t, i) => s(t, 2 << i)); if (this.letzt) { this.letzt.dispose(); this.letzt = null; } },
      weg() { for (const t of [b, ...this.ao, ...this.licht, ...this.stufen, ...this.ferne]) t.dispose(); if (this.letzt) this.letzt.dispose(); } };
  }
  const blicke = [null, null, null], blick = (i) => blicke[i] || (blicke[i] = neuerBlick(i > 0)), voll = new THREE.Vector2();
  const punkt = (m, t, k = 1) => m.uniforms.punkt.value.set(k / t.width, k / t.height);

  function rechne(v, kam, licht) {
    ao.uniforms.teile.value = ultra ? 6 : v.halb ? 3 : 4; strahlen.uniforms.teile.value = ultra ? 28 : v.halb ? 10 : 16; // im geteilten Bild gröbere Schritte
    L.nah.value = kam.near; L.fern.value = kam.far; const p = kam.projectionMatrix.elements, x = 1 / p[0], y = 1 / p[5], T = v.b.depthTexture;
    ao.uniforms.tiefe.value = T; ao.uniforms.P.value.set(x, y, 0, 0); punkt(ao, v.b, 1); if (E.ao > 0) { male(ao, v.ao[0]); glatt.uniforms.bild.value = v.ao[0].texture; punkt(glatt, v.ao[0]); male(glatt, v.ao[1]); }
    const S = strahlen.uniforms, mit = E.strahlen > 0 && licht && licht[0].shadow.map && licht[1].shadow.map;
    if (mit) { S.tiefe.value = T; S.P.value.set(x, y, 0, 0); S.innen.value.copy(kam.matrixWorld); S.auge.value.setFromMatrixPosition(kam.matrixWorld); S.karte0.value = licht[0].shadow.map.texture; S.karte1.value = licht[1].shadow.map.texture; S.m0.value.copy(licht[0].shadow.matrix); S.m1.value.copy(licht[1].shadow.matrix); S.weit.value = E.strahlenweit; S.muster.value = E.strahlenmuster; male(strahlen, v.licht[0]); glatt.uniforms.bild.value = v.licht[0].texture; punkt(glatt, v.licht[0]); male(glatt, v.licht[1]); }
    halbiere.uniforms.bild.value = v.b.texture; halbiere.uniforms.schwelle.value = E.schwelle; punkt(halbiere, v.b); male(halbiere, v.stufen[0]);
    for (let i = 1; i <= STUFEN; i++) { runter.uniforms.bild.value = v.stufen[i - 1].texture; punkt(runter, v.stufen[i - 1]); male(runter, v.stufen[i]); }
    const auto = renderer.autoClear; renderer.autoClear = false; for (let i = STUFEN; i > 0; i--) { hoch.uniforms.bild.value = v.stufen[i].texture; punkt(hoch, v.stufen[i], 0.5); hoch.uniforms.kraft.value = 0.85; male(hoch, v.stufen[i - 1]); } renderer.autoClear = auto;
    if (E.unschaerfe > 0) { sammle.uniforms.bild.value = v.b.texture; sammle.uniforms.tiefe.value = T; sammle.uniforms.ab.value = E.unscharfAb; male(sammle, v.ferne[0]); wische.uniforms.bild.value = v.ferne[0].texture; punkt(wische, v.ferne[0]); male(wische, v.ferne[1]); }
    const F = fertig.uniforms; F.bild.value = v.b.texture; F.tiefe.value = T; F.dunkel.value = v.ao[1].texture; F.licht.value = v.licht[1].texture; F.schein.value = v.stufen[0].texture; F.ferne.value = v.ferne[1].texture; F.punkt2.value.set(1 / v.ao[1].width, 1 / v.ao[1].height); F.punkt4.value.set(1 / v.licht[1].width, 1 / v.licht[1].height);
    F.mass.value.set(v.b.width, v.b.height, v.voll ? 0 : 1); F.A.value.set(E.ao, mit ? E.strahlen : 0, E.schein * 0.2, E.belichtung); F.B.value.set(E.unschaerfe, E.unscharfAb, 0, 0); F.C.value.set(E.saettigung, E.kontrast - 1, E.rand, 0);
  }
  return {
    einstellung,
    vorab(scene, camera) { const war = renderer.getRenderTarget(); renderer.setRenderTarget(blick(0).b); renderer.compile(scene, camera); renderer.setRenderTarget(war); }, // Ziel wie beim Zeichnen, sonst entstünden andere Programme
    // haelften: zwei Kameras oder null. vorKamera(kamera, nr): vor jedem Durchlauf. licht: [nahe Sonne, ferne Sonne]
    zeichne(scene, camera, haelften, vorKamera, licht) {
      renderer.getDrawingBufferSize(voll); const B = voll.x, H = voll.y, pr = renderer.getPixelRatio(), n = haelften ? 2 : 1;
      for (let i = 0; i < n; i++) {
        const kam = haelften ? haelften[i] : camera, x0 = i ? B >> 1 : 0, w = haelften ? (i ? B - x0 : B >> 1) : B, v = blick(haelften ? 1 + i : 0), q = ultra ? 1 : E.dichte, vw = Math.round(w * q), vh = Math.round(H * q); v.groesse(vw, vh); v.voll = q >= 1;
        if (vorKamera) vorKamera(kam, i, !!haelften); G.hBildmass.value.set(vw, vh); G.hBildAn.value = E.spiegel > 0 && v.letzt ? (haelften && !ultra ? 2 : 1) : 0; if (v.letzt) { G.hBild.value = v.letzt.texture; G.hBildPV.value.copy(v.pv); } renderer.setRenderTarget(v.b); renderer.render(scene, kam);
        const auto = renderer.shadowMap.autoUpdate; renderer.shadowMap.autoUpdate = false; rechne(v, kam, licht);
        if (E.spiegel > 0) { if (!v.letzt) v.letzt = new THREE.WebGLRenderTarget(Math.ceil(w / 2), Math.ceil(H / 2), { type: THREE.HalfFloatType, depthBuffer: false }); merke.uniforms.bild.value = v.b.texture; merke.uniforms.tiefe.value = v.b.depthTexture; male(merke, v.letzt); v.pv.multiplyMatrices(kam.projectionMatrix, kam.matrixWorldInverse); }
        renderer.setRenderTarget(null); renderer.setViewport(x0 / pr, 0, w / pr, H / pr); const cl = renderer.autoClear; renderer.autoClear = false; male(fertig, null); renderer.autoClear = cl; renderer.shadowMap.autoUpdate = auto;
      }
      renderer.setViewport(0, 0, B / pr, H / pr);
    },
    raeume() { if (blicke[1]) { blicke[1].weg(); blicke[2].weg(); blicke[1] = blicke[2] = null; } },
  };
}
