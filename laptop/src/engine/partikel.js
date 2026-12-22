// Kleine Teilchen für den Moment: Staub, Wassertropfen, Funken, Sterne. Ein fester Vorrat, ein Draw Call.
// Weiche Punkte, die sich zur Kamera drehen. "glanz" 0 = deckend (Staub, Tropfen), 1 = leuchtend (addiert, mit Bloom).
import * as THREE from 'three';
import { STIL } from './stil.js';

const VORRAT = 520;

export function createPartikel(scene, renderer) {
  const ort = new Float32Array(VORRAT * 3), farbe = new Float32Array(VORRAT * 4), art = new Float32Array(VORRAT * 3); // Größe, Glanz, Form
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(ort, 3).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('farbe', new THREE.BufferAttribute(farbe, 4).setUsage(THREE.DynamicDrawUsage));
  geo.setAttribute('art', new THREE.BufferAttribute(art, 3).setUsage(THREE.DynamicDrawUsage));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
    uniforms: { hoehe: { value: 1080 } },
    vertexShader: `attribute vec4 farbe; attribute vec3 art; uniform float hoehe; varying vec4 vFarbe; varying vec2 vArt;
      void main() {
        vFarbe = farbe; vArt = art.yz;
        vec4 p = viewMatrix * vec4(position, 1.0);
        gl_Position = projectionMatrix * p;
        gl_PointSize = min(220.0, art.x * projectionMatrix[1][1] * hoehe * 0.5 / max(0.3, -p.z));
      }`,
    fragmentShader: `varying vec4 vFarbe; varying vec2 vArt;
      void main() {
        vec2 p = gl_PointCoord * 2.0 - 1.0; float d = length(p);
        float rund = smoothstep(1.0, 0.25, d);
        float fest = smoothstep(1.0, 0.8, d);
        float stern = max(0.0, 1.0 - (abs(p.x) + abs(p.y) + 5.0 * abs(p.x * p.y)));
        float a = (vArt.y < 0.5 ? rund : vArt.y < 1.5 ? fest : stern) * vFarbe.a;
        if (a < 0.004) discard;
        gl_FragColor = vec4(vFarbe.rgb, 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * a, a * (1.0 - vArt.x));
      }`,
  });
  const punkte = new THREE.Points(geo, mat);
  punkte.frustumCulled = false;
  punkte.renderOrder = 6;
  punkte.name = 'partikel';
  scene.add(punkte);

  const liste = [];
  const c = new THREE.Color();
  const z = (a, b) => a + Math.random() * (b - a);
  function neu(p) {
    if (liste.length >= VORRAT) liste.shift();
    c.set(p.farbe);
    const hell = p.glanz ? (STIL.nachbild ? 2.4 : 1) : 1;
    liste.push(Object.assign({ vx: 0, vy: 0, vz: 0, fall: 0, bremse: 0, wachse: 0, t: 0, dauer: 0.6, gr: 0.2, deck: 1, glanz: 0, form: 0, boden: -99 }, p, { r: c.r * hell, g: c.g * hell, b: c.b * hell }));
  }

  return {
    // Staubwölkchen am Boden. kraft 0 bis 1
    staub(x, y, zz, anzahl = 8, kraft = 0.6, farbe = '#efe3c4') {
      for (let i = 0; i < anzahl; i++) {
        const w = z(0, 6.28), v = z(0.5, 1.6) * (0.5 + kraft);
        neu({ x: x + Math.cos(w) * 0.2, y: y + 0.08, z: zz + Math.sin(w) * 0.2, vx: Math.cos(w) * v, vy: z(0.2, 0.8) * kraft + 0.15, vz: Math.sin(w) * v, bremse: 4, wachse: 0.5 * (0.6 + kraft), gr: z(0.16, 0.3) * (0.6 + kraft * 0.7), dauer: z(0.4, 0.75), deck: 0.5, farbe });
      }
    },
    // Wassertropfen, die im Bogen fliegen. Verschwinden an der Wasserfläche.
    spritzer(x, y, zz, anzahl = 18, kraft = 1) {
      for (let i = 0; i < anzahl; i++) {
        const w = z(0, 6.28), v = z(0.5, 2.1) * kraft;
        neu({ x: x + Math.cos(w) * 0.25, y: y + 0.05, z: zz + Math.sin(w) * 0.25, vx: Math.cos(w) * v, vy: z(1.8, 4.6) * kraft, vz: Math.sin(w) * v, fall: 11, gr: z(0.06, 0.15), dauer: 1.1, deck: 0.9, form: 1, boden: y, farbe: i % 3 ? '#eafaff' : '#a6dff2' });
      }
      for (let i = 0; i < anzahl / 3; i++) { const w = z(0, 6.28); neu({ x, y: y + 0.1, z: zz, vx: Math.cos(w) * kraft, vy: z(0.4, 1.2) * kraft, vz: Math.sin(w) * kraft, bremse: 3, wachse: 0.9, gr: 0.35, dauer: 0.55, deck: 0.35, farbe: '#ffffff' }); }
    },
    // Leuchtende Sterne, die auseinanderstieben (Käfig auf, Herz, Treffer)
    funken(x, y, zz, anzahl = 18, farbe = '#ffd866', kraft = 1) {
      for (let i = 0; i < anzahl; i++) {
        const w = z(0, 6.28), h = z(-0.3, 1), v = z(1.2, 3.4) * kraft;
        neu({ x, y, z: zz, vx: Math.cos(w) * v, vy: h * v + 1.2, vz: Math.sin(w) * v, fall: 3.5, bremse: 1.6, gr: z(0.14, 0.34), dauer: z(0.5, 1.1), glanz: 1, form: 2, farbe: i % 4 ? farbe : '#fff6d8' });
      }
    },
    // Ein paar Federn oder Blätter, die herabschaukeln
    federn(x, y, zz, anzahl = 3, farbe = '#ffe27a') {
      for (let i = 0; i < anzahl; i++) neu({ x: x + z(-0.3, 0.3), y: y + z(0.2, 0.5), z: zz + z(-0.3, 0.3), vx: z(-0.7, 0.7), vy: z(0.2, 0.9), vz: z(-0.7, 0.7), fall: 1.6, bremse: 1.8, gr: z(0.09, 0.14), dauer: z(0.7, 1.2), form: 1, deck: 0.95, farbe });
    },
    leere() { liste.length = 0; },
    update(dt) {
      for (let i = liste.length - 1; i >= 0; i--) {
        const p = liste[i];
        p.t += dt;
        p.vy -= p.fall * dt;
        const b = Math.exp(-p.bremse * dt);
        p.vx *= b; p.vz *= b; if (p.bremse > 2) p.vy *= b;
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
        p.gr += p.wachse * dt;
        if (p.t >= p.dauer || p.y < p.boden) liste.splice(i, 1);
      }
      for (let i = 0; i < liste.length; i++) {
        const p = liste[i], k = p.t / p.dauer;
        ort[i * 3] = p.x; ort[i * 3 + 1] = p.y; ort[i * 3 + 2] = p.z;
        farbe[i * 4] = p.r; farbe[i * 4 + 1] = p.g; farbe[i * 4 + 2] = p.b;
        farbe[i * 4 + 3] = p.deck * Math.min(1, k * 12) * (1 - k * k);
        art[i * 3] = p.gr; art[i * 3 + 1] = p.glanz; art[i * 3 + 2] = p.form;
      }
      geo.setDrawRange(0, liste.length);
      punkte.visible = liste.length > 0;
      if (punkte.visible) for (const n of ['position', 'farbe', 'art']) geo.attributes[n].needsUpdate = true;
      mat.uniforms.hoehe.value = renderer.domElement.height;
    },
    get anzahl() { return liste.length; },
  };
}
