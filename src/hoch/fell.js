// Fell und Gefieder: Über jede Figur legen sich dünne Schalen mit feinen Haaren, außen immer weniger. Die Schalen sind ein
// zweites Netz mit denselben Knochen, gezeichnet in einem Rutsch (die Grafikkarte zählt die Schalen selbst).
// Nur Teile aus "fell" bekommen Haare, Kleidung und Augen bleiben glatt. Weit weg werden es weniger Schalen, dann keine.
import * as THREE from 'three';
import { umbau, setze } from './gemeinsam.js';
import { ART } from './stoffe.js';

const laenge = { value: 0.03 };
let stoff = null;
function material() {
  if (stoff) return stoff; const m = stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, alphaToCoverage: true });
  umbau(m, 'fell', (sh) => {
    sh.uniforms.uLang = laenge; let v = 'attribute vec4 ort; varying vec3 vOrt, vWelt; varying float vK; uniform float uLang;\nattribute float schalen;\n' + sh.vertexShader;
    // Haare stehen von der Haut ab, hängen etwas und legen sich in den Wind
    v = setze(v, '#include <begin_vertex>', `#include <begin_vertex>
      float k = (float(gl_InstanceID) + 1.0) / max(1.0, schalen); vK = k; vOrt = ort.xyz; { float w = texture(hRauschA, ort.xyz * 1.6).r; vec3 kamm = (texture(hRauschA, ort.xyz * 0.9 + 0.3).gba - 0.5) * 1.5; transformed += (normal + kamm * k) * uLang * k * (0.6 + 0.8 * w); transformed.y -= uLang * 0.55 * k * k; }`);
    v = setze(v, '#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWelt = worldPosition.xyz;'); sh.vertexShader = v;
    let f = 'varying vec3 vOrt, vWelt; varying float vK;\n' + setze(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      { vec4 z = texture(hRauschB, vOrt * 17.0), g = texture(hRauschA, vOrt * 2.2); float fein = clamp(length(fwidth(vOrt)) * 17.0 * 8.0, 0.0, 1.0); float dick = mix(0.62, 0.16, vK * vK), haar = clamp((dick - z.r) * mix(9.0, 3.0, fein) + 0.5, 0.0, 1.0); if (haar < 0.04) discard; diffuseColor.a = haar; diffuseColor.rgb *= mix(0.86, 1.07, vK) * (0.93 + 0.14 * g.r); }`);
    f = setze(f, '#include <common>', '#include <common>\n#define HOCH_ORT vWelt');
    f = setze(f, '#include <opaque_fragment>', `{ float nv = saturate(dot(normal, geometryViewDir)), rand = pow(1.0 - nv, 2.2); vec3 l = directionalLights[0].direction; float durch = pow(saturate(dot(-l, geometryViewDir) * 0.5 + 0.5), 3.0); outgoingLight += (material.diffuseColor * 0.8 + 0.1) * (hemisphereLights[0].skyColor * 0.5 + hSonnenfarbe * (0.12 + 0.5 * durch) * (0.3 + 0.7 * gSchatten)) * RECIPROCAL_PI * rand * vK * 1.25; }\n#include <opaque_fragment>`); sh.fragmentShader = f;
  });
  m.userData.bleibt = true; return m;
}
// Zu einem fertigen Figurennetz die Schalen bauen. Gibt null zurück, wenn nichts an der Figur Fell hat.
export function baueFell(mesh, { schalen = 14 } = {}) {
  const g = mesh.geometry, o = g.attributes.ort; if (!o) return null; const idx = []; const I = g.index, n0 = I ? I.count : o.count, ecke = (i) => (I ? I.getX(i) : i); for (let i = 0; i < n0; i += 3) if (Math.round(o.getW(ecke(i))) - 1 === ART.fell) idx.push(ecke(i), ecke(i + 1), ecke(i + 2)); if (idx.length < 90) return null;
  const f = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'color', 'ort', 'skinIndex', 'skinWeight']) if (g.attributes[n]) f.setAttribute(n, g.attributes[n]); f.setIndex(idx); const z = new THREE.InstancedBufferAttribute(new Float32Array(32).fill(schalen), 1); f.setAttribute('schalen', z); f.instanceCount = schalen; f.boundingSphere = g.boundingSphere;
  const n = new THREE.SkinnedMesh(f, material()); n.bind(mesh.skeleton, mesh.bindMatrix); n.boundingSphere = mesh.boundingSphere; n.castShadow = false; n.receiveShadow = true; n.name = 'fell'; n.userData.fell = schalen; n.userData.geteilt = true; return n;
}
const _p = new THREE.Vector3();
// Je Kamera: nah alle Schalen, ab 9 m weniger, ab 24 m keine
export function stelleFell(netze, kamera, ultra) {
  for (const n of netze) { _p.setFromMatrixPosition(n.matrixWorld); const d = _p.distanceTo(kamera.position) / (ultra ? 1.6 : 1), max = n.userData.fell, s = d > 24 ? 0 : d < 7 ? max : Math.max(4, Math.round(max * (1 - (d - 7) / 22))); n.visible = s > 0; if (n.geometry.instanceCount !== s) { n.geometry.instanceCount = s; const a = n.geometry.attributes.schalen; a.array.fill(s); a.needsUpdate = true; } }
}
