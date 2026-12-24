// Himmel: einmal je Level in einen Würfel gemalt (Verlauf, dicke Haufenwolken, mit Licht durchgerechnet), daraus entsteht
// auch das Umgebungslicht (PMREM). Im Spiel kostet er damit nur einen Blick in den Würfel. Die Sonne kommt obendrauf.
import * as THREE from 'three';
import { G } from './gemeinsam.js';

const RICHTUNG = 'varying vec3 vD; void main() { vD = (modelMatrix * vec4(position, 0.0)).xyz; vec4 p = projectionMatrix * viewMatrix * vec4(vD + cameraPosition, 1.0); gl_Position = p.xyww; }';
const MALEN = `varying vec3 vD; uniform vec3 oben, unten, boden, sonne, glanz, wolke, schatten; uniform float bedeckung, kante; uniform int art; uniform highp sampler3D hRauschA, hRauschB; uniform float hZeit;
  float dichte(vec3 p, float fein) { // immer mit fester Stufe lesen: In Verzweigungen ist sie sonst offen, und auf Intel-Chips fehlten die Wolken
    float h = (p.y - 1.0) / 0.62; if (h < 0.0 || h > 1.0) return 0.0;
    float a = textureLod(hRauschA, vec3(p.x * 0.085, 0.21, p.z * 0.085), 0.0).r * 0.72 + textureLod(hRauschA, vec3(p.x * 0.27, 0.63, p.z * 0.27), 0.0).r * 0.28;
    float d = smoothstep(bedeckung, bedeckung + kante, a), kuppe = d * (0.35 + 0.65 * smoothstep(bedeckung, bedeckung + 0.3, a)); if (d <= 0.0) return 0.0;
    float q = smoothstep(0.0, 0.05, h) * (1.0 - smoothstep(kuppe * 0.55, kuppe, h)) * d; if (q <= 0.0) return 0.0;
    float b = 1.0 - textureLod(hRauschB, p * vec3(0.5, 0.62, 0.5), 0.0).r; if (fein > 0.5) b = b * 0.68 + (1.0 - textureLod(hRauschB, p * vec3(1.45, 1.6, 1.45) + 0.3, 0.0).r) * 0.32;
    return clamp(q * 1.5 - (1.0 - b) * 1.15 * (1.0 - q * 0.45), 0.0, 1.0);
  }
  vec4 wolken(vec3 d) {
    if (d.y < 0.015) return vec4(0.0); float t0 = 1.0 / (d.y + 0.035), t1 = 1.62 / (d.y + 0.035); t1 = min(t1, t0 + 5.0); if (t0 > 26.0) return vec4(0.0);
    float ds = (t1 - t0) / float(SCHRITTE), t = t0 + ds * fract(52.98 * fract(dot(gl_FragCoord.xy, vec2(0.0671, 0.00584)))), T = 1.0; vec3 c = vec3(0.0); float w = max(0.0, dot(d, sonne)), rand = pow(w, 6.0);
    for (int i = 0; i < SCHRITTE; i++) { vec3 p = d * t; p.y = (d.y + 0.035) * t; float e = dichte(p, 1.0); if (e > 0.01) {
        float s = 0.0; for (int j = 1; j < 5; j++) s += dichte(p + sonne * float(j) * 0.085, 0.0); float l = exp(-s * 0.85), h = clamp((p.y - 1.0) / 0.5, 0.0, 1.0);
        vec3 k = mix(schatten, wolke * 1.16, l * (0.35 + 0.65 * h)) + glanz * rand * l * 0.5; float a = 1.0 - exp(-e * ds * 9.0); c += T * a * k; T *= 1.0 - a; if (T < 0.02) break; } t += ds; }
    float fern = (1.0 - smoothstep(9.0, 26.0, t0)); return vec4(c, (1.0 - T)) * fern;
  }
  void main() { vec3 d = normalize(vD), c;
    if (art == 1) { float t = pow(clamp(d.y * 0.5 + 0.5, 0.0, 1.0), 1.6); c = mix(unten * 0.6, oben * 1.1, t); float k = textureLod(hRauschB, vec3(d.xz / max(0.12, d.y) * 0.35, 0.2), 0.0).g; c += vec3(0.35, 0.62, 0.7) * smoothstep(0.25, 0.95, d.y) * (0.35 + 0.65 * smoothstep(0.14, 0.0, k)); }
    else if (art == 2) { c = mix(boden, unten, smoothstep(-0.5, 0.6, d.y)); c += glanz * 1.6 * smoothstep(0.93, 0.98, max(dot(d, normalize(vec3(0.7, 0.35, 0.6))), dot(d, normalize(vec3(-0.7, 0.35, 0.5))))); }
    else { float y = clamp(d.y, 0.0, 1.0), t = 1.0 - pow(1.0 - y, 5.6); c = mix(unten, oben, t); float s = max(0.0, dot(d, sonne)); c += glanz * (pow(s, 7.0) * 0.16 + pow(s, 40.0) * 0.2); vec4 w = wolken(d); w.rgb = mix(w.rgb, unten * w.a, (1.0 - smoothstep(0.03, 0.24, d.y)) * 0.6); c = c * (1.0 - w.a) + w.rgb; c = mix(c, boden, smoothstep(0.0, -0.12, d.y)); }
    gl_FragColor = vec4(c, 1.0); }`;

export function baueHimmel(renderer, S, thema, { ultra = false } = {}) {
  const C = (f) => new THREE.Color(f), H = S.himmel, richtung = new THREE.Vector3(...thema.licht.richtung).normalize(), art = { wolken: 0, wasser: 1, innen: 2 }[H.art] || 0;
  const u = { oben: { value: C(H.oben || thema.himmel.oben) }, unten: { value: C(H.unten || thema.himmel.unten) }, boden: { value: C(thema.licht.boden) }, sonne: { value: richtung }, glanz: { value: C(thema.licht.sonne) }, wolke: { value: C(H.wolke || '#ffffff') }, schatten: { value: C(H.schatten || '#a9bfdc') }, bedeckung: { value: thema.wolken ? H.bedeckung : 1 }, kante: { value: H.kante || 0.17 }, art: { value: art }, hRauschA: G.hRauschA, hRauschB: G.hRauschB, hZeit: G.hZeit };
  const kasten = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ side: THREE.BackSide, depthTest: false, depthWrite: false, uniforms: u, vertexShader: RICHTUNG, fragmentShader: MALEN, defines: { SCHRITTE: ultra ? 64 : 44 } })); kasten.frustumCulled = false;
  const sz = new THREE.Scene(); sz.add(kasten);
  const wuerfel = new THREE.WebGLCubeRenderTarget(art ? 256 : ultra ? 1280 : 896, { type: THREE.HalfFloatType, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter }), kam = new THREE.CubeCamera(0.1, 10, wuerfel);
  const alt = renderer.toneMapping; renderer.toneMapping = THREE.NoToneMapping; kam.update(renderer, sz);
  const pmrem = new THREE.PMREMGenerator(renderer), umgebung = pmrem.fromCubemap(wuerfel.texture); pmrem.dispose(); renderer.toneMapping = alt; kasten.geometry.dispose(); kasten.material.dispose();
  // Kuppel: ein großer Würfel um die Kamera, ganz hinten in der Tiefe
  const dreh = { value: 0 }, mesh = new THREE.Mesh(new THREE.BoxGeometry(2, 2, 2), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { hTiefe: G.hTiefe, bild: { value: wuerfel.texture }, dreh, sonne: u.sonne, glanz: u.glanz, unten: { value: C(thema.nebel[0]) }, art: u.art }, vertexShader: RICHTUNG,
    fragmentShader: `varying vec3 vD; uniform samplerCube bild; uniform vec3 sonne, glanz, unten; uniform vec4 hTiefe; uniform float dreh; uniform int art;
      void main() { vec3 d = normalize(vD); float s = sin(dreh), k = cos(dreh); vec3 r = vec3(d.x * k - d.z * s, max(d.y, 0.004), d.x * s + d.z * k); if (art == 1) r.y = d.y; vec3 c = textureLod(bild, r, 0.0).rgb;
        c = mix(c, mix(unten, hTiefe.rgb, hTiefe.a * smoothstep(0.0, -0.55, d.y)), smoothstep(0.035, -0.02, d.y) * (art == 0 ? 1.0 : 0.0)); if (art == 0) { float w = max(0.0, dot(d, sonne)); float frei = 1.0 - smoothstep(0.75, 1.05, dot(textureLod(bild, r, 0.0).rgb, vec3(0.333))) * 0.7; c += glanz * (smoothstep(0.99925, 0.99965, w) * 9.0 + pow(w, 420.0) * 1.4) * frei; }
        gl_FragColor = vec4(c, 1.0); }` }));
  mesh.name = 'himmel'; mesh.renderOrder = -10; mesh.frustumCulled = false; mesh.matrixAutoUpdate = false;
  return { mesh, wuerfel, umgebung, richtung, bild(zeit) { dreh.value = art ? 0 : zeit * 0.0016 + (H.dreh || 0); }, entsorge() { wuerfel.dispose(); umgebung.dispose(); } };
}
