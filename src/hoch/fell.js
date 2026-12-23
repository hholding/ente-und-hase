// Fell und Gefieder: Über jede Figur legen sich dünne Schalen mit feinen Haaren, außen immer weniger. Die Schalen sind ein
// zweites Netz mit denselben Knochen, gezeichnet in einem Rutsch (die Grafikkarte zählt die Schalen selbst).
// Nur Teile aus "fell" bekommen Haare, Kleidung und Augen bleiben glatt. Weit weg werden es weniger Schalen, dann keine.
import * as THREE from 'three';
import { bestelle, stufeFuer } from './stufen.js';
import { umbau, setze } from './gemeinsam.js';
import { ART } from './stoffe.js';

const laenge = { value: 0.03 };
let stoff = null;
function material() {
  if (stoff) return stoff; const m = stoff = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.95, metalness: 0, transparent: true, depthWrite: false });
  umbau(m, 'fell', (sh) => {
    sh.uniforms.uLang = laenge; let v = 'attribute vec4 ort; varying vec3 vOrt, vWelt; varying float vK, vKurz; uniform float uLang;\nattribute float schalen, kurz;\n' + sh.vertexShader;
    // Haare stehen von der Haut ab, hängen etwas und legen sich in den Wind
    v = setze(v, '#include <begin_vertex>', `#include <begin_vertex>
      float k = (float(gl_InstanceID) + 1.0) / max(1.0, schalen); vK = k; vOrt = ort.xyz; { float w = texture(hRauschA, ort.xyz * 1.6).r; vec3 kamm = (texture(hRauschA, ort.xyz * 0.9 + 0.3).gba - 0.5) * 1.5; float lang = uLang * kurz; transformed += (normal + kamm * k) * lang * k * (0.6 + 0.8 * w); transformed.y -= lang * 0.55 * k * k; } vKurz = kurz;`);
    v = setze(v, '#include <worldpos_vertex>', '#include <worldpos_vertex>\n vWelt = worldPosition.xyz;'); sh.vertexShader = v;
    let f = 'varying vec3 vOrt, vWelt; varying float vK, vKurz;\n' + setze(sh.fragmentShader, '#include <color_fragment>', `#include <color_fragment>
      if (vKurz < 0.03) discard; { vec4 z = texture(hRauschB, vOrt * 17.0), g = texture(hRauschA, vOrt * 2.2); float fein = clamp(length(fwidth(vOrt)) * 17.0 * 8.0, 0.0, 1.0); float dick = mix(0.62, 0.16, vK * vK), haar = clamp((dick - z.r) * mix(9.0, 3.0, fein) + 0.5, 0.0, 1.0) * smoothstep(0.03, 0.4, vKurz); if (haar < 0.04) discard; diffuseColor.a = haar; diffuseColor.rgb = min(vec3(1.0), diffuseColor.rgb * 1.14 + 0.035); diffuseColor.rgb *= mix(0.96, 1.1, vK) * (0.93 + 0.14 * g.r); }`);
    f = setze(f, '#include <common>', '#include <common>\n#define HOCH_ORT vWelt\n#define OHNE_SCHNEE');
    f = setze(f, '#include <opaque_fragment>', `{ float nv = saturate(dot(normal, geometryViewDir)), rand = pow(1.0 - nv, 2.2); vec3 l = directionalLights[0].direction; float durch = pow(saturate(dot(-l, geometryViewDir) * 0.5 + 0.5), 3.0); outgoingLight += (material.diffuseColor * 0.8 + 0.1) * (hemisphereLights[0].skyColor * 0.5 + hSonnenfarbe * (0.12 + 0.5 * durch) * (0.3 + 0.7 * gSchatten)) * RECIPROCAL_PI * rand * vK * 1.25; outgoingLight = eigenfarbe(outgoingLight, diffuseColor.rgb); }\n#include <opaque_fragment>`); sh.fragmentShader = f;
  });
  m.userData.bleibt = true; return m;
}
// Zu einem fertigen Figurennetz die Schalen bauen. Gibt null zurück, wenn nichts an der Figur Fell hat.
export function baueFell(mesh, { schalen = 14 } = {}) {
  const g = mesh.geometry, o = g.attributes.ort; if (!o) return null; const idx = []; const I = g.index, n0 = I ? I.count : o.count, ecke = (i) => (I ? I.getX(i) : i); for (let i = 0; i < n0; i += 3) if (Math.round(o.getW(ecke(i))) - 1 === ART.fell) idx.push(ecke(i), ecke(i + 1), ecke(i + 2)); if (idx.length < 90) return null;
  const f = new THREE.InstancedBufferGeometry(); for (const n of ['position', 'normal', 'color', 'ort', 'skinIndex', 'skinWeight']) if (g.attributes[n]) f.setAttribute(n, g.attributes[n]); f.setAttribute('kurz', haarlaenge(g, ART.fell)); f.setIndex(idx); const z = new THREE.InstancedBufferAttribute(new Float32Array(32).fill(schalen), 1); f.setAttribute('schalen', z); f.instanceCount = schalen; f.boundingSphere = g.boundingSphere;
  const n = new THREE.SkinnedMesh(f, material()); { const b = new THREE.BufferGeometry(); for (const k of ['position', 'normal', 'color', 'ort']) b.setAttribute(k, g.attributes[k]); b.setIndex(f.index); bestelle(b, { verstreut: true, wennFertig: (l) => { n.userData.stufen = l.map((h) => h.index); } }); } n.bind(mesh.skeleton, mesh.bindMatrix); n.boundingSphere = mesh.boundingSphere; n.castShadow = false; n.receiveShadow = true; n.name = 'fell'; n.renderOrder = 4; n.userData.fell = schalen; n.userData.geteilt = true; return n;
}
// Wie lang die Haare an jeder Ecke sind: neben Augen, Schnabel und Kleidung kurz, damit nichts darüber wächst
function haarlaenge(g, fell) {
  const p = g.attributes.position, o = g.attributes.ort, n = p.count, lang = new Float32Array(n), Z = 0.09, glatt = new Map(), fach = (x, y, z) => (x + 512) * 1048576 + (y + 512) * 1024 + z + 512, schon = new Set();
  for (let i = 0; i < n; i++) { if (Math.round(o.getW(i)) - 1 === fell) continue; const x = p.getX(i), y = p.getY(i), z = p.getZ(i), q = Math.round(x * 60) + ',' + Math.round(y * 60) + ',' + Math.round(z * 60); if (schon.has(q)) continue; schon.add(q); const k = fach(Math.floor(x / Z), Math.floor(y / Z), Math.floor(z / Z)); if (!glatt.has(k)) glatt.set(k, []); glatt.get(k).push(x, y, z); }
  for (let i = 0; i < n; i++) { if (Math.round(o.getW(i)) - 1 !== fell) continue; const x = p.getX(i), y = p.getY(i), z = p.getZ(i), a = Math.floor(x / Z), b = Math.floor(y / Z), c = Math.floor(z / Z); let d = Z * Z; for (let u = -1; u < 2; u++) for (let v = -1; v < 2; v++) for (let w = -1; w < 2; w++) { const l = glatt.get(fach(a + u, b + v, c + w)); if (l) for (let j = 0; j < l.length; j += 3) { const e = (l[j] - x) ** 2 + (l[j + 1] - y) ** 2 + (l[j + 2] - z) ** 2; if (e < d) d = e; } } const t = Math.max(0, Math.min(1, (Math.sqrt(d) - 0.026) / 0.06)); lang[i] = t * t * (3 - 2 * t); }
  return new THREE.BufferAttribute(lang, 1);
}
const _p = new THREE.Vector3();
// Je Kamera: nah alle Schalen, ab 9 m weniger, ab 24 m keine
export function stelleFell(netze, kamera, ultra, geteilt) {
  for (const n of netze) { _p.setFromMatrixPosition(n.matrixWorld); const d = _p.distanceTo(kamera.position) / (ultra ? 1.6 : 1), max = geteilt ? Math.min(10, n.userData.fell) : n.userData.fell, s = d > 24 ? 0 : d < 7 ? max : Math.max(4, Math.round(max * (1 - (d - 7) / 22))); n.visible = s > 0; const S = n.userData.stufen; if (S && s) { const x = S[Math.max(ultra ? 0 : 1, Math.min(3, stufeFuer(d, 1.6)))]; if (n.geometry.index !== x) n.geometry.setIndex(x); } if (n.geometry.instanceCount !== s) { n.geometry.instanceCount = s; const a = n.geometry.attributes.schalen; a.array.fill(s); a.needsUpdate = true; } }
}
