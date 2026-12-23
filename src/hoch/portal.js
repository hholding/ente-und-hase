// Portal in eine andere Welt: ein leuchtender Wirbel aus Milch und Honig. Klebt die Kamera davor (hinter dem Start), löst er sich auf.
import * as THREE from 'three';
import { umbau, setze } from './gemeinsam.js';

export function portalStoff(einseitig) {
  const m = new THREE.MeshBasicMaterial({ side: einseitig ? THREE.FrontSide : THREE.DoubleSide, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -4, polygonOffsetUnits: -40 });
  return umbau(m, 'portal', (sh) => {
    sh.vertexShader = setze('varying vec2 vQ; varying vec3 vPo;\n' + sh.vertexShader, '#include <project_vertex>', 'vQ = position.xy;\n#include <project_vertex>\n#ifdef USE_INSTANCING\n vPo = (modelMatrix * instanceMatrix * vec4(position, 1.0)).xyz;\n#else\n vPo = (modelMatrix * vec4(position, 1.0)).xyz;\n#endif');
    sh.fragmentShader = setze('varying vec2 vQ; varying vec3 vPo;\n' + sh.fragmentShader, '#include <color_fragment>', `
      { float r = length(vQ), w = atan(vQ.y, vQ.x) + (1.0 - r) * 5.5; vec2 q = vec2(cos(w), sin(w)) * r; float a = texture(hRauschA, vec3(q * 0.55, hZeit * 0.05)).r, b = texture(hRauschA, vec3(q * 1.3 + 0.3, 0.5 - hZeit * 0.08)).r, arm = 0.5 + 0.5 * sin(w * 3.0 + a * 7.0);
        vec3 c = mix(vec3(1.0, 0.56, 0.16), vec3(1.0, 0.42, 0.74), smoothstep(0.35, 0.7, a)); c = mix(c, vec3(1.0, 0.93, 0.62), smoothstep(0.35, 0.95, arm * 0.6 + b * 0.5)); c *= 0.75 + 1.1 * smoothstep(0.75, 0.0, r) + 1.6 * smoothstep(0.1, 0.0, abs(r - 0.93 - (b - 0.5) * 0.08));
        diffuseColor.rgb = c; diffuseColor.a = smoothstep(1.0, 0.93, r) * (0.82 + 0.18 * arm) * smoothstep(1.6, 4.2, distance(vPo, cameraPosition)); if (diffuseColor.a < 0.01) discard; }`);
  });
}
