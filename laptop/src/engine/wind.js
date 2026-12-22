// Wind für alles, was wächst: Gras, Blumen, Schilf, Laub, Getreide. Die Bewegung rechnet die Grafikkarte.
// Jede Ecke (oder jedes Exemplar bei InstancedMesh) trägt ein Attribut "wind" = (Stärke, Anker x, Anker z, Bodenhöhe):
// Je höher die Ecke über dem Boden liegt, desto weiter biegt sie sich. Der Anker sorgt dafür, dass sich ein Baum als Ganzes wiegt.
// Böen laufen als breite Wellen über den Hof, für alles dieselben, damit Gras und Bäume zusammenpassen.
import * as THREE from 'three';

export const WIND = {
  zeit: { value: 0 },
  staerke: { value: 1 },
  figuren: { value: [new THREE.Vector3(0, -99, 0), new THREE.Vector3(0, -99, 0)] }, // Emmi und Hugo: Gras weicht ihnen aus, Laub vor ihnen wird durchsichtig
};

const KOPF = `
attribute vec4 wind;
uniform float windZeit; uniform float windStaerke; uniform vec3 windFiguren[2];
vec2 windBei(vec2 p) {
  float boe = 0.5 + 0.5 * sin(dot(p, vec2(0.13, 0.08)) - windZeit * 0.85);
  boe = 0.25 + boe * boe * 0.9 + 0.22 * sin(dot(p, vec2(-0.29, 0.21)) - windZeit * 1.6);
  float wippen = 0.3 * sin(windZeit * 2.3 + p.x * 0.9 + p.y * 1.3);
  return vec2(0.86, 0.5) * (boe + wippen) * windStaerke;
}`;

const uniforms = { windZeit: WIND.zeit, windStaerke: WIND.staerke, windFiguren: WIND.figuren };

// opt.ausweichen: Gras und Blumen biegen sich vor den Füßen der Figuren weg.
// opt.flattern:   einzelne Blätter zittern zusätzlich.
// opt.weich:      Rückseiten bekommen dasselbe Licht wie Vorderseiten (Halme und Blätter sind nur Flächen).
// opt.durchsicht: Was die Sicht auf eine Figur verdeckt oder direkt vor der Kamera hängt, blendet aus.
export function windMaterial(mat, opt = {}) {
  mat.userData.wind = true;
  if (opt.durchsicht) mat.alphaToCoverage = true;
  mat.onBeforeCompile = (s) => {
    Object.assign(s.uniforms, uniforms);
    const bewegung = `
#ifdef USE_INSTANCING
  transformed = (instanceMatrix * vec4(transformed, 1.0)).xyz;
#endif
  {
    float h = max(0.0, transformed.y - wind.w);
    vec2 w = windBei(wind.yz) * wind.x * h;
    transformed.xz += w;
    transformed.y -= dot(w, w) * 0.4 / max(h, 0.05);
    ${opt.flattern ? 'transformed += vec3(0.6, 0.8, 0.5) * sin(windZeit * 5.0 + dot(transformed, vec3(3.1, 4.3, 2.7))) * 0.018 * step(0.0001, wind.x);' : ''}
    ${opt.ausweichen ? `for (int i = 0; i < 2; i++) {
      vec2 weg = transformed.xz - windFiguren[i].xz;
      float d = length(weg), nah = (1.0 - smoothstep(0.15, 0.85, d)) * step(abs(transformed.y - windFiguren[i].y), 0.7);
      transformed.xz += weg / max(d, 0.05) * nah * h * 1.1;
      transformed.y -= nah * h * 0.55;
    }` : ''}
  }`;
    s.vertexShader = KOPF + (opt.durchsicht ? '\nvarying vec3 vOrt;' : '') + '\n' + s.vertexShader
      .replace('#include <begin_vertex>', '#include <begin_vertex>' + bewegung + (opt.durchsicht ? '\nvOrt = (modelMatrix * vec4(transformed, 1.0)).xyz;' : ''))
      .replace('#include <project_vertex>', 'vec4 mvPosition = modelViewMatrix * vec4(transformed, 1.0);\ngl_Position = projectionMatrix * mvPosition;')
      .replace('#include <worldpos_vertex>', 'vec4 worldPosition = modelMatrix * vec4(transformed, 1.0);');
    if (opt.weich) s.fragmentShader = s.fragmentShader.replace('#include <normal_fragment_begin>', 'float faceDirection = 1.0;\nvec3 normal = normalize(vNormal);\nvec3 nonPerturbedNormal = normal;');
    if (opt.durchsicht) {
      s.fragmentShader = 'varying vec3 vOrt; uniform vec3 windFiguren[2];\n' + s.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
  {
    vec3 zurEcke = vOrt - cameraPosition;
    float sicht = smoothstep(1.2, 3.2, length(zurEcke));
    for (int i = 0; i < 2; i++) {
      vec3 zurFigur = windFiguren[i] + vec3(0.0, 0.7, 0.0) - cameraPosition;
      float weit = length(zurFigur); vec3 r = zurFigur / weit;
      float t = dot(zurEcke, r);
      if (t > weit - 0.6 || weit > 30.0) continue;
      sicht = min(sicht, max(0.12, smoothstep(0.7, 1.5, length(zurEcke - r * t))));
    }
    if (sicht < 0.02) discard;
    diffuseColor.a *= sicht;
  }`);
    }
  };
  mat.customProgramCacheKey = () => 'wind' + (opt.ausweichen ? 'a' : '') + (opt.flattern ? 'f' : '') + (opt.weich ? 'w' : '') + (opt.durchsicht ? 'd' : '');
  return mat;
}

// Damit sich der Schatten mitbewegt: Tiefenmaterial mit demselben Wind.
let tiefe = null;
export function windTiefe() {
  if (!tiefe) tiefe = windMaterial(new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking }));
  return tiefe;
}
