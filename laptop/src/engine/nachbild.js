// Post-Processing: Bloom für alles, was wirklich leuchtet, und leichte Tiefenunschärfe in der Ferne.
// Die Welt wird erst in ein Bild mit hohem Farbumfang gezeichnet (4-fache Kantenglättung). Heller als SCHWELLE
// sind darin nur leuchtende Dinge: goldene Eier, Laternen, die Sonnenblume, das Glitzern im Wasser, Funken.
// Danach kommt alles in einem Durchlauf auf den Bildschirm: Unschärfe, Bloom, Farbabstimmung.
// Sparsam für eingebaute Grafikchips: 32 statt 64 Bit je Bildpunkt (R11G11B10), und das Bloom rechnet auf einem
// halb so großen Bild. So wird das große, geglättete Bild nur einmal geschrieben und einmal gelesen.
import * as THREE from 'three';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { FullScreenQuad } from 'three/addons/postprocessing/Pass.js';

const SCHWELLE = 2.3, STAERKE = 0.5, RADIUS = 0.5;
const VERTEX = 'varying vec2 vUv; void main() { vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }';
const ENTFERNUNG = 'float weite(float t) { return nah * fern / (fern - t * (fern - nah)); }';

export function createNachbild(renderer) {
  // Das ganze Bild und die zwei Hälften des geteilten Bildes. Jede Hälfte hat ihr eigenes Zwischenbild: In einem
  // gemeinsamen würde die Kantenglättung des ganzen Bildes zweimal verrechnet, das kostet mehr als eine Hälfte selbst.
  const bilder = [0, 1, 2].map(() => {
    const b = new THREE.WebGLRenderTarget(4, 4, { type: THREE.HalfFloatType, format: THREE.RGBFormat, internalFormat: 'R11F_G11F_B10F', samples: 4, stencilBuffer: false });
    b.depthTexture = new THREE.DepthTexture(4, 4, THREE.UnsignedIntType);
    return b;
  });
  const bild = bilder[0];
  const flach = { type: THREE.HalfFloatType, depthBuffer: false };
  const halb = new THREE.WebGLRenderTarget(4, 4, flach);                         // Eingang für das Bloom
  const klein = [0, 1].map(() => new THREE.WebGLRenderTarget(4, 4, flach));      // weiches Bild der Ferne
  const bloom = new UnrealBloomPass(new THREE.Vector2(4, 4), STAERKE, RADIUS, SCHWELLE);
  bloom.highPassUniforms.smoothWidth.value = 0.8;
  // Warmes zählt mehr als Weißes: Sonst leuchten eher Schnee und Wolken als Eier und Laternen.
  bloom.materialHighPassFilter.fragmentShader = bloom.materialHighPassFilter.fragmentShader.replace('luminance( texel.xyz )', 'luminance( texel.xyz ) + 0.9 * max( 0.0, texel.r - texel.b )');
  const linsen = { nah: { value: 0.1 }, fern: { value: 600 } };
  const material = (uniforms, fragmentShader) => new THREE.ShaderMaterial({ uniforms, vertexShader: VERTEX, fragmentShader, depthTest: false, depthWrite: false });

  const halbiere = material({ bild: { value: bild.texture } }, 'uniform sampler2D bild; varying vec2 vUv; void main() { gl_FragColor = vec4(min(texture2D(bild, vUv).rgb, vec3(12.0)), 1.0); }');
  // Ferne: ein Viertel der Auflösung. Alpha merkt sich, wie viel davon wirklich fern ist, damit sich nahe Dinge
  // nicht als Schein in den Himmel verwischen.
  const teil = { value: new THREE.Vector2(0, 1) }; // Anfang und Breite des Teils im ganzen Bild
  const sammle = material({ bild: { value: halb.texture }, tiefe: { value: bild.depthTexture }, teil, ...linsen }, `uniform sampler2D bild, tiefe; uniform float nah, fern; varying vec2 vUv; ${ENTFERNUNG}
    uniform vec2 teil; // das Zwischenbild halb zeigt beide Hälften, die Tiefe nur eine
    void main() {
      float a = smoothstep(34.0, 60.0, weite(texture2D(tiefe, vUv).r)) + 0.0005;
      gl_FragColor = vec4(min(texture2D(bild, vec2(teil.x + vUv.x * teil.y, vUv.y)).rgb, vec3(2.0)) * a, a);
    }`);
  const wische = material({ bild: { value: klein[0].texture }, schritt: { value: new THREE.Vector2() } }, `uniform sampler2D bild; uniform vec2 schritt; varying vec2 vUv;
    vec4 hol(float x, float y) { return texture2D(bild, vUv + vec2(x, y) * schritt); }
    void main() {
      vec4 c = hol(0.0, 0.0) * 0.2;
      c += (hol(1.2, 0.5) + hol(-1.2, -0.5) + hol(0.5, -1.2) + hol(-0.5, 1.2)) * 0.13;
      c += (hol(2.2, -1.6) + hol(-2.2, 1.6) + hol(1.6, 2.2) + hol(-1.6, -2.2)) * 0.07;
      gl_FragColor = c;
    }`);
  const fertig = material({ bild: { value: bild.texture }, ferne: { value: klein[1].texture }, tiefe: { value: bild.depthTexture }, schein: { value: bloom.renderTargetsHorizontal[0].texture }, teil, ...linsen }, `uniform sampler2D bild, ferne, tiefe, schein; uniform vec2 teil; uniform float nah, fern; varying vec2 vUv; ${ENTFERNUNG}
    void main() {
      vec3 c = texture2D(bild, vUv).rgb;
      vec2 ganz = vec2(teil.x + vUv.x * teil.y, vUv.y);
      float unscharf = smoothstep(40.0, 100.0, weite(texture2D(tiefe, vUv).r)) * 0.8;
      if (unscharf > 0.0) { vec4 f = texture2D(ferne, ganz); c = mix(c, f.rgb / max(f.a, 0.0005), unscharf * smoothstep(0.02, 0.3, f.a)); }
      c += texture2D(schein, ganz).rgb;
      gl_FragColor = vec4(c, 1.0);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
    }`);
  const flaeche = new FullScreenQuad(halbiere);
  let breite = 4, hoehe = 4;
  function male(mat, ziel) { flaeche.material = mat; renderer.setRenderTarget(ziel); flaeche.render(renderer); }
  // Einen Teil (linke oder rechte Hälfte) in das passende Stück eines Zwischenbildes malen
  function maleTeil(mat, ziel, t) {
    const b = ziel.width, x = Math.round((t.x * b) / breite);
    ziel.viewport.set(x, 0, Math.round(((t.x + t.breite) * b) / breite) - x, ziel.height);
    male(mat, ziel);
    ziel.viewport.set(0, 0, b, ziel.height);
  }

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
    zeichne(scene, teile, vorBild = null) {
      const auto = renderer.shadowMap.autoUpdate, putzen = renderer.autoClear, erstes = teile.length > 1 ? 1 : 0;
      for (let i = 0; i < teile.length; i++) {
        const t = teile[i];
        const b = bilder[erstes + i];
        if (b.width !== t.breite || b.height !== hoehe) b.setSize(t.breite, hoehe);
        renderer.shadowMap.autoUpdate = auto && i === 0; // die Schatten der linken Hälfte gelten auch rechts
        renderer.setRenderTarget(b);
        if (vorBild) vorBild(t.kamera);
        renderer.render(scene, t.kamera);
      }
      renderer.shadowMap.autoUpdate = auto;
      linsen.nah.value = teile[0].kamera.near;
      linsen.fern.value = teile[0].kamera.far;
      renderer.autoClear = false; // jeder Durchlauf füllt seine Fläche ganz
      const stelle = (i) => {
        const b = bilder[erstes + i];
        teil.value.set(teile[i].x / breite, teile[i].breite / breite);
        halbiere.uniforms.bild.value = fertig.uniforms.bild.value = b.texture;
        sammle.uniforms.tiefe.value = fertig.uniforms.tiefe.value = b.depthTexture;
      };
      for (let i = 0; i < teile.length; i++) { stelle(i); maleTeil(halbiere, halb, teile[i]); maleTeil(sammle, klein[0], teile[i]); }
      male(wische, klein[1]);
      bloom.render(renderer, null, halb, 0, false);
      const p = renderer.getPixelRatio();
      for (let i = 0; i < teile.length; i++) {
        stelle(i);
        renderer.setViewport(teile[i].x / p, 0, teile[i].breite / p, hoehe / p);
        male(fertig, null);
      }
      renderer.setViewport(0, 0, breite / p, hoehe / p);
      renderer.autoClear = putzen;
    },
  };
}
