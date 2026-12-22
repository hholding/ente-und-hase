// Post-Processing: Bloom für alles, was wirklich leuchtet, und leichte Tiefenunschärfe in der Ferne.
// Die Welt wird erst in ein Bild mit hohem Farbumfang gezeichnet (4-fache Kantenglättung). Heller als SCHWELLE
// sind darin nur leuchtende Dinge: goldene Eier, Laternen, die Sonnenblume, das Glitzern im Wasser, Funken.
// Danach kommt alles in einem Durchlauf auf den Bildschirm: Unschärfe, Bloom, Farbabstimmung.
// Sparsam für eingebaute Grafikchips: 32 statt 64 Bit je Bildpunkt (R11G11B10), und das Bloom rechnet auf einem
// halb so großen Bild. So wird das große, geglättete Bild nur einmal geschrieben und einmal gelesen.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const SCHWELLE = 1.7, STAERKE = 0.5, RADIUS = 0.5;
const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const ENTFERNUNG = 'float weite(float t) { return nah * fern / (fern - t * (fern - nah)); }';

export function createNachbild(renderer) {
  const bild = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F', samples: 4, stencilBuffer: false });
  bild.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
  const flach = { type: THREE.HalfFloatType, depthBuffer: false };
  const halb = new THREE.WebGLRenderTarget(4, 4, flach);                         // Eingang für das Bloom
  const klein = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, flach));      // weiches Bild der Ferne
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), STAERKE, RADIUS, SCHWELLE);
  bloom.highPassUniforms.smoothWidth.value = 0.6;
  const linsen = { nah: { value: 0.1 }, fern: { value: 600 } };
  const material = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false });

  const halbiere = material({ bild: { value: bild.texture } }, 'uniform sampler2D bild; varying vec2 vUv; void main() { gl_FragColor = vec4(min(texture2D(bild, vUv).rgb, vec3(12.0)), 1.0); }');
  // Ferne: ein Viertel der Auflösung. Alpha merkt sich, wie viel davon wirklich fern ist, damit sich nahe Dinge
  // nicht als Schein in den Himmel verwischen.
  const sammle = material({ bild: { value: halb.texture }, tiefe: { value: bild.depthTexture }, ...linsen }, `uniform sampler2D bild, tiefe; uniform float nah, fern; varying vec2 vUv; ${ENTFERNUNG}
    void main() {
      float a = smoothstep(34.0, 60.0, weite(texture2D(tiefe, vUv).r)) + 0.0005;
      gl_FragColor = vec4(min(texture2D(bild, vUv).rgb, vec3(2.0)) * a, a);
    }`);
  const wische = material({ bild: { value: klein[0].texture }, schritt: { value: new THREE.Vector2() } }, `uniform sampler2D bild; uniform vec2 schritt; varying vec2 vUv;
    vec4 hol(float x, float y) { return texture2D(bild, vUv + vec2(x, y) * schritt); }
    void main() {
      vec4 c = hol(0.0, 0.0) * 0.2;
      c += (hol(1.2, 0.5) + hol(-1.2, -0.5) + hol(0.5, -1.2) + hol(-0.5, 1.2)) * 0.13;
      c += (hol(2.2, -1.6) + hol(-2.2, 1.6) + hol(1.6, 2.2) + hol(-1.6, -2.2)) * 0.07;
      gl_FragColor = c;
    }`);
  const fertig = material({ bild: { value: bild.texture }, ferne: { value: klein[1].texture }, tiefe: { value: bild.depthTexture }, schein: { value: bloom.renderTargetsHorizontal[0].texture }, ...linsen }, `uniform sampler2D bild, ferne, tiefe, schein; uniform float nah, fern; varying vec2 vUv; ${ENTFERNUNG}
    void main() {
      vec3 c = texture2D(bild, vUv).rgb;
      float unscharf = smoothstep(40.0, 100.0, weite(texture2D(tiefe, vUv).r)) * 0.8;
      if (unscharf > 0.0) { vec4 f = texture2D(ferne, vUv); c = mix(c, f.rgb / max(f.a, 0.0005), unscharf * smoothstep(0.02, 0.3, f.a)); }
      c += texture2D(schein, vUv).rgb;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);
  const flaeche = new FullScreenQuad(halbiere);
  let breite = 4, hoehe = 4;
  function male(mat, ziel) { flaeche.material = mat; renderer.setRenderTarget(ziel); flaeche.render(renderer); }

  return {
    bloom, bild,
    setzeGroesse(b, h) {
      breite = Math.max(8, b); hoehe = Math.max(8, h);
      const hb = Math.ceil(breite / 2), hh = Math.ceil(hoehe / 2);
      bild.setSize(breite, hoehe);
      halb.setSize(hb, hh);
      bloom.setSize(hb, hh);
      for (const k of klein) k.setSize(Math.ceil(breite / 4), Math.ceil(hoehe / 4));
      wische.uniforms.schritt.value.set(4 / breite, 4 / hoehe);
    },
    // teile: [{ kamera, x, breite }] in Bildpunkten, beim ungeteilten Bild nur einer
    zeichne(scene, teile) {
      const auto = renderer.shadowMap.autoUpdate;
      for (let i = 0; i < teile.length; i++) {
        const t = teile[i];
        bild.viewport.set(t.x, 0, t.breite, hoehe);
        bild.scissor.set(t.x, 0, t.breite, hoehe);
        bild.scissorTest = teile.length > 1;
        renderer.shadowMap.autoUpdate = auto && i === 0; // die Schatten der linken Hälfte gelten auch rechts
        renderer.setRenderTarget(bild);
        renderer.render(scene, t.kamera);
      }
      renderer.shadowMap.autoUpdate = auto;
      bild.viewport.set(0, 0, breite, hoehe);
      bild.scissorTest = false;
      linsen.nah.value = teile[0].kamera.near;
      linsen.fern.value = teile[0].kamera.far;
      male(halbiere, halb);
      male(sammle, klein[0]);
      male(wische, klein[1]);
      bloom.render(renderer, null, halb, 0, false);
      male(fertig, null);
    },
  };
}
