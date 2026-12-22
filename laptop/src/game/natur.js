// Was in der Luft unterwegs ist (nur im neuen Look): Schneeflocken im Nordosten, fallende Blätter unter den Bäumen,
// Schmetterlinge über den Blumen, Pollen im Sonnenlicht, Gischt am Wasserfall.
import * as THREE from 'three';
import { zufall } from './hof.js';

// Schwebende Punkte, deren Bahn die Grafikkarte rechnet. weg: GLSL, das "p" (Ort) und "a" (Deckkraft) aus zeit und saat setzt.
function schwebe({ orte, groesse, farbe, deck, weg, addiert = false, renderer }) {
  const n = orte.length / 3, geo = new THREE.BufferGeometry(), saat = new Float32Array(n * 2);
  for (let i = 0; i < n * 2; i++) saat[i] = Math.random();
  geo.setAttribute('position', new THREE.Float32BufferAttribute(orte, 3));
  geo.setAttribute('saat', new THREE.BufferAttribute(saat, 2));
  const mat = new THREE.ShaderMaterial({
    transparent: true, depthWrite: false, blending: addiert ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { zeit: { value: 0 }, hoehe: { value: 1080 }, farbe: { value: new THREE.Color(farbe) }, deck: { value: deck } },
    vertexShader: `attribute vec2 saat; uniform float zeit, hoehe; varying float vA;
      void main() {
        vec3 p = position; float a = 1.0, gr = ${groesse.toFixed(3)} * (0.6 + saat.y * 0.8);
        ${weg}
        vA = a;
        vec4 v = viewMatrix * vec4(p, 1.0);
        gl_Position = projectionMatrix * v;
        gl_PointSize = clamp(gr * projectionMatrix[1][1] * hoehe * 0.5 / max(0.3, -v.z), 1.0, 160.0);
        vA *= smoothstep(0.4, 1.6, -v.z);
      }`,
    fragmentShader: `uniform vec3 farbe; uniform float deck; varying float vA;
      void main() {
        float a = smoothstep(1.0, 0.2, length(gl_PointCoord * 2.0 - 1.0)) * vA * deck;
        if (a < 0.004) discard;
        gl_FragColor = vec4(farbe, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const punkte = new THREE.Points(geo, mat);
  punkte.frustumCulled = false;
  punkte.renderOrder = 3;
  return { punkte, update(zeit) { mat.uniforms.zeit.value = zeit; mat.uniforms.hoehe.value = renderer.domElement.height; } };
}

export function createNatur({ scene, renderer, gelaende, level, wasserfall, baeume, blumen }) {
  const rnd = zufall(91), h = gelaende.hoehe, teile = [];
  const dazu = (o) => { const s = schwebe(Object.assign({ renderer }, o)); teile.push(s); scene.add(s.punkte); return s.punkte; };

  // Schneeflocken: dicht über den Schneehügeln, am Wiesenrand nur noch einzelne
  const flocken = [];
  while (flocken.length < 1900 * 3) {
    const x = 2 + rnd() * 58, z = -60 + rnd() * 62;
    if (x - z < 34 + rnd() * 16) continue;
    flocken.push(x, h(x, z), z);
  }
  dazu({
    orte: flocken, groesse: 0.13, farbe: '#ffffff', deck: 0.95,
    weg: `float t = fract(saat.x + zeit * (0.05 + saat.y * 0.04));
        p.y += (1.0 - t) * 15.0;
        p.x += sin(zeit * 0.7 + saat.x * 40.0) * 0.8 - t * 2.5; p.z += cos(zeit * 0.5 + saat.y * 30.0) * 0.7 + t * 2.0;
        a = smoothstep(0.0, 0.08, t) * smoothstep(1.0, 0.94, t);`,
  });

  // Pollen: kleine goldene Lichter in der Nachmittagssonne
  const pollen = [];
  while (pollen.length < 260 * 3) {
    const x = (rnd() * 2 - 1) * level.groesse, z = (rnd() * 2 - 1) * level.groesse;
    if (x - z > 32) continue;
    pollen.push(x, Math.max(h(x, z), gelaende.wasserY) + 0.4 + rnd() * 2.6, z);
  }
  const pollenPunkte = dazu({
    orte: pollen, groesse: 0.05, farbe: '#ffe9a0', deck: 0.75, addiert: true,
    weg: `p += vec3(sin(zeit * 0.31 + saat.x * 50.0), sin(zeit * 0.47 + saat.y * 60.0) * 0.5, cos(zeit * 0.27 + saat.x * 70.0)) * 1.3;
        a = 0.35 + 0.65 * pow(0.5 + 0.5 * sin(zeit * 1.3 + saat.y * 80.0), 3.0);`,
  });

  // Gischt am Fuß des Wasserfalls
  if (wasserfall) {
    const w = wasserfall, orte = [];
    for (let i = 0; i < 70; i++) orte.push(w.x + rnd() * 1.1, w.y, w.z + (rnd() - 0.5) * w.breite * 1.05);
    dazu({
      orte, groesse: 0.95, farbe: '#ffffff', deck: 0.34,
      weg: `float t = fract(saat.x + zeit * (0.35 + saat.y * 0.3));
        p.y += t * 1.5; p.x += t * 1.3; gr *= 0.5 + t * 1.1; a = smoothstep(0.0, 0.15, t) * (1.0 - t);`,
    });
  }

  // --- Fallende Blätter ---
  const BLAETTER = 80, ab = baeume.filter((b) => b.x - b.z < 34);
  const blattGeo = new THREE.BufferGeometry();
  blattGeo.setAttribute('position', new THREE.Float32BufferAttribute([0, 0, -0.11, 0.06, 0.018, 0, 0, 0, 0.11, -0.06, 0.018, 0], 3));
  blattGeo.setAttribute('normal', new THREE.Float32BufferAttribute([0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1, 0], 3));
  blattGeo.setIndex([0, 1, 2, 0, 2, 3]);
  const blaetter = new THREE.InstancedMesh(blattGeo, new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), ab.length ? BLAETTER : 0);
  blaetter.frustumCulled = false;
  const c = new THREE.Color(), HERBST = ['#e8b23a', '#d98a34', '#a8c24a', '#c9d15a', '#e0703a'];
  const falle = (b, irgendwo) => {
    const t = ab[Math.floor(rnd() * ab.length)], w = rnd() * 6.283, d = Math.sqrt(rnd()) * 1.9 * t.g;
    b.x = t.x + Math.cos(w) * d; b.z = t.z + Math.sin(w) * d; b.y = t.y + (2.2 + rnd() * 1.4) * t.g;
    if (irgendwo) b.y = t.y + rnd() * 3 * t.g;
    b.liegt = 0; b.p = rnd() * 6.283; b.s = 0.8 + rnd() * 0.7; b.v = 0.5 + rnd() * 0.45; b.warte = irgendwo ? 0 : rnd() * 5;
  };
  const liste = [];
  for (let i = 0; i < blaetter.count; i++) { const b = {}; falle(b, true); liste.push(b); blaetter.setColorAt(i, c.set(HERBST[i % 5])); }
  scene.add(blaetter);

  // --- Schmetterlinge: zwei Flügel je Tier, die auf und zu klappen ---
  const FALTER = 18, fluegelForm = new THREE.Shape();
  fluegelForm.moveTo(0, 0.02); fluegelForm.bezierCurveTo(0.05, 0.15, 0.17, 0.17, 0.17, 0.07); fluegelForm.bezierCurveTo(0.17, 0, 0.1, -0.01, 0.1, -0.01);
  fluegelForm.bezierCurveTo(0.15, -0.05, 0.12, -0.14, 0.06, -0.11); fluegelForm.bezierCurveTo(0.03, -0.09, 0, -0.04, 0, -0.02);
  const fluegelGeo = new THREE.ShapeGeometry(fluegelForm, 6).rotateX(-Math.PI / 2);
  const fluegel = new THREE.InstancedMesh(fluegelGeo, new THREE.MeshStandardMaterial({ roughness: 0.7, side: THREE.DoubleSide }), FALTER * 2);
  const koerper = new THREE.InstancedMesh(new THREE.CapsuleGeometry(0.012, 0.13, 3, 6).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#4a3526', roughness: 0.8 }), FALTER);
  fluegel.frustumCulled = koerper.frustumCulled = false;
  const ziele = blumen.length ? blumen : [{ x: 0, z: 18 }];
  const ziel = () => { const b = ziele[Math.floor(rnd() * ziele.length)]; return { x: b.x, y: h(b.x, b.z) + 0.55 + rnd() * 0.9, z: b.z }; };
  const falter = [];
  for (let i = 0; i < FALTER; i++) {
    const o = ziel();
    falter.push({ x: o.x, y: o.y, z: o.z, vx: 0, vy: 0, vz: 0, ziel: ziel(), blick: rnd() * 6, p: rnd() * 6, s: 0.85 + rnd() * 0.4, rast: 0 });
    c.set(['#ffffff', '#ffb347', '#8fc7ff', '#ffe066', '#ff9ac1', '#c9a0ff'][i % 6]);
    fluegel.setColorAt(i * 2, c); fluegel.setColorAt(i * 2 + 1, c);
  }
  scene.add(fluegel, koerper);

  const m = new THREE.Matrix4(), k = new THREE.Matrix4(), q = new THREE.Quaternion(), e = new THREE.Euler(), p = new THREE.Vector3(), s = new THREE.Vector3();
  return {
    nacht(an) { fluegel.visible = koerper.visible = pollenPunkte.visible = blaetter.visible = !an; },
    update(dt, zeit) {
      for (const t of teile) t.update(zeit);
      liste.forEach((b, i) => {
        let gr = b.s;
        if (b.warte > 0) { b.warte -= dt; gr = 0; }
        else if (b.liegt > 0) {
          b.liegt += dt;
          gr *= Math.max(0, Math.min(1, 5 - b.liegt));
          if (b.liegt > 5) falle(b);
        } else {
          b.y -= b.v * dt;
          b.x += (0.35 + Math.sin(zeit * 1.7 + b.p) * 0.7) * dt; b.z += (0.2 + Math.cos(zeit * 1.4 + b.p * 2) * 0.6) * dt;
          const boden = Math.max(h(b.x, b.z), gelaende.wasserY) + 0.03;
          if (b.y <= boden) { b.y = boden; b.liegt = 0.01; }
        }
        const wackel = b.liegt ? 0 : 1;
        m.compose(p.set(b.x, b.y, b.z), q.setFromEuler(e.set(Math.sin(zeit * 2.1 + b.p) * 0.8 * wackel, b.p + zeit * 0.9 * wackel, Math.cos(zeit * 1.8 + b.p) * 0.7 * wackel)), s.setScalar(Math.max(0.0001, gr)));
        blaetter.setMatrixAt(i, m);
      });
      blaetter.instanceMatrix.needsUpdate = true;

      falter.forEach((f, i) => {
        const dx = f.ziel.x - f.x, dy = f.ziel.y - f.y, dz = f.ziel.z - f.z, d = Math.hypot(dx, dy, dz) || 1;
        if (d < 0.5) { f.rast += dt; if (f.rast > 1.5) { f.rast = 0; do f.ziel = ziel(); while (Math.hypot(f.ziel.x - f.x, f.ziel.z - f.z) > 14 && rnd() > 0.1); } }
        const zug = Math.min(1, d) * 1.5;
        f.vx += ((dx / d) * zug + Math.sin(zeit * 2.3 + f.p) * 0.9 - f.vx) * dt * 2;
        f.vz += ((dz / d) * zug + Math.cos(zeit * 1.9 + f.p * 3) * 0.9 - f.vz) * dt * 2;
        f.vy += ((dy / d) * zug + Math.sin(zeit * 5.1 + f.p) * 1.1 - f.vy) * dt * 3;
        f.x += f.vx * dt; f.y = Math.max(Math.max(h(f.x, f.z), gelaende.wasserY) + 0.3, f.y + f.vy * dt); f.z += f.vz * dt;
        f.blick += Math.atan2(Math.sin(Math.atan2(f.vx, f.vz) - f.blick), Math.cos(Math.atan2(f.vx, f.vz) - f.blick)) * Math.min(1, dt * 4);
        const klapp = 0.25 + Math.abs(Math.sin(zeit * (11 + i % 4) + f.p)) * 1.05;
        m.compose(p.set(f.x, f.y, f.z), q.setFromEuler(e.set(-0.25, f.blick, 0, 'YXZ')), s.setScalar(f.s)); e.order = 'XYZ';
        koerper.setMatrixAt(i, m);
        fluegel.setMatrixAt(i * 2, k.makeRotationZ(klapp).premultiply(m));
        fluegel.setMatrixAt(i * 2 + 1, k.makeScale(-1, 1, 1).premultiply(new THREE.Matrix4().makeRotationZ(-klapp)).premultiply(m));
      });
      fluegel.instanceMatrix.needsUpdate = koerper.instanceMatrix.needsUpdate = true;
    },
  };
}
