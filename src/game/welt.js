// Baut ein Level aus seiner Datei (content/*.json): Himmel, Licht, Gelände, Wasser, Blöcke, Bauten, Deko, Gras.
// Jedes Level hat seine eigene Szene. Alles Unbewegte steckt in wenigen Draw Calls. Datenformat: docs/datenformat.md.
// Bewegte Dinge, Gegner und Eier kommen danach dazu (level.js), zum Schluss ruft level.js welt.schliesse().
import * as THREE from 'three';
import { addBox, addCylinder, groundHeightAt, baueSuche } from '../engine/collision.js';
import { baueGelaende, zufall } from './gelaende.js';
import { THEMEN } from './themen.js';
import { STILE } from './stile.js';
import { DEKO } from './deko.js';
import { BAUTEN } from './bauten/index.js';
import { Maler, fuege, ton } from './maler.js';
import { baueWasser, baueFaelle } from './wasser.js';
import { createStapel } from './stapel.js';
import { createPartikel, createWetter } from './partikel.js';
import { figurenMaterial, kunst } from './bau.js';

export const zahl = (v, standard) => (typeof v === 'number' && isFinite(v) ? v : standard);
const FLAGGEN = ['luftig', 'einweg', 'glatt', 'belag', 'kletter', 'bandX', 'bandZ', 'unsicher'];

// Schnee, der vom Hof her wegtaut: Alles, was weiter als "radius" von (x, z) weg ist, ist weiß (nur im Hub).
export function mitSchnee(material, u) {
  material.onBeforeCompile = (sh) => {
    sh.uniforms.uTau = u.tau;
    sh.vertexShader = 'uniform vec4 uTau;\n' + sh.vertexShader.replace('#include <begin_vertex>', `#include <begin_vertex>
      {
        vec4 sP = vec4(position, 1.0); vec3 sN = normal;
        #ifdef USE_INSTANCING
          sP = instanceMatrix * sP; sN = mat3(instanceMatrix) * sN;
        #endif
        sP = modelMatrix * sP;
        float sD = distance(sP.xz, uTau.xy) + sin(sP.x * 0.31) * 3.0 + sin(sP.z * 0.27 + sP.x * 0.13) * 3.0;
        float s = smoothstep(uTau.z - 2.5, uTau.z + 2.5, sD) * smoothstep(0.15, 0.55, normalize(sN).y) * uTau.w;
        vColor.rgb = mix(vColor.rgb, vec3(0.86, 0.93, 1.0), s);
        #ifdef MIT_WEG
          sSchnee = s;
        #endif
      }`);
  };
  material.customProgramCacheKey = () => 'schnee';
  return material;
}
// Gelände: Wege mit weicher, leicht ausgefranster Kante und Felswände, beides unabhängig vom Raster gemalt.
// Wände bestehen je nach Welt aus runden Mauersteinen ("mauer") oder aus Gesteinsschichten ("schicht").
function mitBoden(material, g, lichtnetz) {
  const vorher = material.onBeforeCompile;
  material.defines = { MIT_WEG: 1 };
  if (g.felsArt === 'mauer') material.defines.MAUER = 1;
  if (g.felsSchnee) material.defines.FELSSCHNEE = 1; // Schnee auf den Absätzen der Felswände, nach oben immer mehr
  if (lichtnetz) material.defines.LICHTNETZ = 1;
  const F = g.felsFarben;
  material.onBeforeCompile = (sh) => {
    vorher(sh);
    Object.assign(sh.uniforms, { uWeg: { value: new THREE.Color(g.wegFarbe) }, uF1: { value: new THREE.Color(F[0]) }, uF2: { value: new THREE.Color(F[1]) }, uF3: { value: new THREE.Color(F[2] || F[0]) }, uFelsAb: { value: g.felsAb }, uNass: { value: g.wasserY === undefined ? -999 : g.wasserY } });
    if (lichtnetz) sh.uniforms.uZeit = lichtnetz;
    sh.vertexShader = 'attribute float weg; attribute float fels; varying float vWeg, vFels; varying vec3 vWo, vWn; float sSchnee = 0.0;\n' + sh.vertexShader.replace('#include <project_vertex>', 'vWeg = weg + sSchnee * 6.0; vFels = fels; vWo = position; vWn = normal;\n#include <project_vertex>');
    sh.fragmentShader = 'uniform vec3 uWeg, uF1, uF2, uF3; uniform float uFelsAb, uNass;\n#ifdef LICHTNETZ\nuniform float uZeit;\n#endif\nvarying float vWeg, vFels; varying vec3 vWo, vWn;\nfloat zuf(float k) { return fract(sin(k * 12.9898) * 43758.5); }\n' + sh.fragmentShader.replace('#include <color_fragment>', `#include <color_fragment>
      if (vWeg < 1.0) { float r = sin(vWo.x * 2.3 + sin(vWo.z * 1.7)) * 0.12 + sin(vWo.z * 3.1 + vWo.x * 0.9) * 0.1;
        float k = floor(vWo.x * 0.9 + sin(vWo.z * 0.8)) + floor(vWo.z * 1.1 + sin(vWo.x * 0.7)) * 7.0;
        diffuseColor.rgb = mix(diffuseColor.rgb, uWeg * 0.86, smoothstep(0.34, 0.26, vWeg + r));
        diffuseColor.rgb = mix(diffuseColor.rgb, uWeg * (0.95 + zuf(k) * 0.09), smoothstep(0.12, 0.04, vWeg + r)); }
      if (vFels > uFelsAb - 0.35) {
        float u = abs(vWn.x) > abs(vWn.z) ? vWo.z : vWo.x;
        float rand = vFels + sin(u * 2.1 + vWo.y * 1.9) * 0.08 + sin(u * 4.7 - vWo.y * 2.6 + 1.0) * 0.06;
        float y = vWo.y + sin(u * 0.7) * 0.16;
        #ifdef MAUER
          float reihe = floor(y / 0.95), v = fract(y / 0.95), b = 1.25 + zuf(reihe + 3.0) * 0.7, q = u / b + zuf(reihe) * 7.0;
          float nr = floor(q) + reihe * 17.0, e = fract(q);
          vec2 m = vec2(min(e, 1.0 - e) * b, min(v, 1.0 - v) * 0.95);
          float fuge = smoothstep(0.02, 0.1, min(m.x, m.y) - 0.07 * smoothstep(0.24, 0.0, max(m.x, m.y)));
          float z = zuf(nr);
          vec3 stein = mix(mix(uF1, uF2, step(0.55, z)), uF3, step(0.8, z)) * (0.93 + zuf(nr + 5.0) * 0.12) * (0.9 + 0.16 * v);
          stein = mix(uF2 * 0.62, stein, fuge);
        #else
          float s = y * 0.85 + sin(u * 0.33) * 0.5 + sin(u * 1.3) * 0.12, lage = floor(s);
          float z = zuf(lage);
          vec3 stein = mix(mix(uF1, uF2, step(0.4, z)), uF3, step(0.75, z)) * (0.92 + 0.14 * fract(s));
          stein *= 1.0 - 0.14 * step(0.965, fract(u * 0.31 + zuf(lage + 2.0)));
          #ifdef FELSSCHNEE
            float sa = fract(s) + sin(u * 0.9 + lage * 2.0) * 0.16 + sin(u * 2.7 + lage) * 0.07, grenze = 0.74 - clamp((vWo.y - 9.0) / 26.0, 0.0, 0.62);
            stein = mix(stein, vec3(0.9, 0.94, 1.0), smoothstep(grenze, grenze + 0.05, sa));
          #endif
        #endif
        float k = smoothstep(uFelsAb - 0.04, uFelsAb + 0.04, rand) * smoothstep(uNass - 0.2, uNass + 0.2, vWo.y);
        diffuseColor.rgb = mix(diffuseColor.rgb, stein, k);
        diffuseColor.rgb *= 1.0 - 0.2 * smoothstep(uFelsAb - 0.16, uFelsAb - 0.02, rand) * (1.0 - k);
      }
      #ifdef LICHTNETZ
      { vec2 p = vWo.xz * 0.42 + vWo.y * 0.13; float a = sin(p.x * 2.1 + uZeit * 0.7 + sin(p.y * 1.7 + uZeit * 0.5) * 1.7), b = sin(p.y * 2.3 - uZeit * 0.6 + sin(p.x * 1.5 - uZeit * 0.45) * 1.8);
        float n = 1.0 - abs(a * b); n *= n; n *= n; diffuseColor.rgb *= 0.95 + n * n * 0.42 * smoothstep(0.0, 0.7, vWn.y); }
      #endif`);
  };
  const s = material.customProgramCacheKey(); material.customProgramCacheKey = () => 'boden' + (lichtnetz ? 'L' : '') + (g.felsSchnee ? 'S' : '') + g.felsArt + (s.length < 20 ? s : '');
  return material;
}

const _pv = new THREE.Matrix4(), _fr = new THREE.Frustum();
// schoen: Grafikstufe "hoch" (src/hoch/index.js). S ist ihre Hälfte dieser Welt, am Fernseher gibt es sie nicht.
export function baueWelt(level, { hoch = false, schoen = null } = {}) {
  const thema = Object.assign({}, THEMEN[level.thema || 'hof'], level.stimmung);
  const scene = new THREE.Scene();
  scene.matrixWorldAutoUpdate = false; // level.js rechnet die Lagen einmal pro Bild, nicht einmal je Bildhälfte
  const solids = [];
  const jedesBild = [], jeKamera = []; // jeKamera: Funktionen (kamera), kurz bevor ihr Bild gezeichnet wird
  const windZeit = { value: 0 };
  const tau = { value: new THREE.Vector4(0, 0, 9999, 0) };
  const mitTau = !!level.tau;
  const S = schoen ? schoen.welt(level, thema, scene) : null;
  const material = S ? S.material : new THREE.MeshLambertMaterial({ vertexColors: true });
  const dingMaterial = mitTau && !S ? new THREE.MeshLambertMaterial({ vertexColors: true }) : material;
  if (mitTau && !S) { mitSchnee(material, { tau }); mitSchnee(dingMaterial, { tau }); }

  // ---------- Himmel und Licht ----------
  const unten = new THREE.Color(thema.himmel.unten), oben = new THREE.Color(thema.himmel.oben);
  scene.background = unten;
  if (!S) scene.fog = new THREE.Fog(thema.nebel[0], thema.nebel[1], thema.nebel[2]);
  const L = thema.licht;
  const halb = new THREE.HemisphereLight(L.himmel, L.boden, L.rund * 1.15);
  const sonne = S ? S.sonne : new THREE.DirectionalLight(L.sonne, L.staerke * 1.25);
  const richtung = new THREE.Vector3(...L.richtung).normalize();
  sonne.position.copy(richtung).multiplyScalar(40);
  if (!S) scene.add(halb, sonne, sonne.target);
  if (hoch && !S) {
    sonne.castShadow = thema.schatten !== false;
    sonne.shadow.mapSize.set(2048, 2048);
    const c = sonne.shadow.camera; c.left = c.bottom = -26; c.right = c.top = 26; c.near = 1; c.far = 110;
    sonne.shadow.bias = -0.0006; sonne.shadow.normalBias = 0.05; sonne.shadow.intensity = 0.62;
  }

  const himmel = new THREE.Mesh(new THREE.SphereGeometry(190, 20, 12), new THREE.ShaderMaterial({
    side: THREE.BackSide, depthWrite: false, fog: false,
    uniforms: { oben: { value: oben }, unten: { value: unten }, sonne: { value: richtung }, glanz: { value: new THREE.Color(L.sonne) }, sterne: { value: thema.sterne ? 1 : 0 } },
    vertexShader: 'varying vec3 vP; void main() { vP = position; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
    fragmentShader: `uniform vec3 oben, unten, sonne, glanz; varying vec3 vP;
      void main() { vec3 d = normalize(vP); float t = pow(clamp(d.y * 1.2 + 0.03, 0.0, 1.0), 0.5);
        vec3 c = mix(unten, oben, t); float s = max(0.0, dot(d, sonne)); c += glanz * (pow(s, 90.0) * 0.55 + pow(s, 9.0) * 0.09);
        gl_FragColor = vec4(c, 1.0);
        #include <colorspace_fragment>
      }`,
  }));
  himmel.name = 'himmel'; himmel.renderOrder = -10; himmel.frustumCulled = false;
  if (!S) scene.add(himmel);
  let wolken = null;
  if (thema.wolken && level.wolken !== 0 && !S) {
    const m = new Maler(), z = zufall(77);
    for (let i = 0; i < 11; i++) {
      const w = z() * 6.283, r = 95 + z() * 60, y = 30 + z() * 30, g = 4 + z() * 6;
      for (let k = 0; k < 5; k++) m.kugel(g * (0.6 + z() * 0.5), thema.wolken, [Math.sin(w) * r + (k - 2) * g * 0.8, y + z() * g * 0.4, Math.cos(w) * r + (z() - 0.5) * g], [1.2, 0.5, 1], ton(thema.wolken, 0.86));
    }
    wolken = new THREE.Mesh(m.geometrie(), new THREE.MeshBasicMaterial({ vertexColors: true, fog: false, transparent: true, opacity: 0.92, depthWrite: false }));
    wolken.name = 'wolken'; wolken.renderOrder = -9; wolken.frustumCulled = false;
    scene.add(wolken);
  }

  // ---------- Gelände ----------
  let gelaende = null, gelaendeMesh = null;
  if (level.gelaende) {
    gelaende = baueGelaende(S && S.S.weg ? { ...level.gelaende, farben: [...(level.gelaende.farben || []), ...S.S.weg] } : level.gelaende, thema);
    solids.gelaende = gelaende;
    const bodenMaterial = S ? S.boden(gelaende) : new THREE.MeshLambertMaterial({ vertexColors: true });
    if (mitTau && !S) mitSchnee(bodenMaterial, { tau });
    if (!S) mitBoden(bodenMaterial, gelaende, level.unterwasser ? windZeit : null);
    gelaendeMesh = new THREE.Mesh(gelaende.geometrie, bodenMaterial);
    gelaendeMesh.name = 'gelaende'; gelaendeMesh.receiveShadow = hoch; gelaendeMesh.castShadow = false;
    scene.add(gelaendeMesh);
  }
  if (gelaende && level.zaunRand !== false) { // unsichtbarer Rand, damit niemand vom Ende der Welt fällt
    const g = gelaende, w = g.x1 - g.x0, t = g.z1 - g.z0, r = 2.5;
    for (const [x, z, b, d] of [[g.x0 + r, g.z0 + t / 2, 0.6, t], [g.x1 - r, g.z0 + t / 2, 0.6, t], [g.x0 + w / 2, g.z0 + r, w, 0.6], [g.x0 + w / 2, g.z1 - r, w, 0.6]]) Object.assign(addBox(solids, x, z, b, d, 90, -60), { luftig: true, glatt: true });
  }
  const pal = Object.assign({ wiese: ['#7ab353', '#86bf5b', '#6fa84c'], fels: ['#a58a66', '#94795a', '#b59b76'] }, thema.boden, level.gelaende && level.gelaende.palette);

  const stapel = createStapel(scene, { schatten: hoch });
  const statisch = [];   // Geometrien der festen Welt
  const maler = new Maler(!hoch);

  // ---------- Blöcke ----------
  const gelaendeHoehe = (x, z) => { const h = gelaende ? gelaende.hoehe(x, z) : -Infinity; return h === -Infinity ? 0 : h; };
  let blockNr = 0;
  function block(p, wo) {
    const x = zahl(p.x, 0), z = zahl(p.z, 0), h = p.auf !== undefined ? gelaendeHoehe(x, z) + p.auf : zahl(p.h, 1);
    const rund = typeof p.r === 'number';
    let d = p.d;
    if (d === undefined) d = Math.max(0.4, gelaende ? h - gelaendeHoehe(x, z) + 0.8 : h + 1); // bis zum Boden
    const s = { b: zahl(p.b, 2), t: zahl(p.t, zahl(p.b, 2)), r: p.r, d, rund, farbe: p.farbe, pal, z: zufall(blockNr++ * 7919 + 13), schwebt: !!p.schwebt || p.d !== undefined };
    if (p.stil !== 'unsichtbar') {
      const schoen = kunst ? kunst.block(p.stil || 'wiese') : null, st = schoen || STILE[p.stil || 'wiese'];
      if (!st) { console.warn('Unbekannter Stil:', p.stil); return null; }
      if (S) S.umfeldFuer(p.stil || 'wiese');
      const v = blockNr; (wo || maler).ab(x + (v % 5 - 2) * 0.0037, h - 0.003 - (v % 4) * 0.003, z + (v * 3 % 7 - 3) * 0.0051); st(wo || maler, s); (wo || maler).ab(); // ein paar Millimeter versetzt: Stoßen Blöcke in derselben Ebene aneinander oder an den Boden, flackert sonst beides
      if (S) { S.umfeldBau(); if (!wo && ((p.stil || 'wiese') === 'wiese' || (schoen && schoen.gras))) S.blockGras({ x, y: h, z, b: s.b, t: s.t, r: rund ? p.r : 0, farbe: s.farbe || pal.kante || pal.wiese[1] }); }
    }
    if (p.fest === false) return null;
    const o = rund ? addCylinder(solids, x, z, p.r, h, h - d) : addBox(solids, x, z, s.b, s.t, h, h - d);
    for (const f of FLAGGEN) if (p[f] !== undefined) o[f] = p[f];
    if (p.stil === 'eis' && p.belag === undefined) o.belag = 'eis';
    if (p.stil === 'sonnenblume' || p.stil === 'pilz' || p.stil === 'blatt' || p.stil === 'koralle') { // nur die Scheibe oben ist fest, der Stiel ist dünn
      if (d > 1.2) { o.bottom = h - 0.5; const st = addCylinder(solids, x, z, 0.3, h - 0.5, h - d); st.luftig = true; st.glatt = true; }
    }
    return o;
  }
  for (const p of level.bloecke || []) {
    const n = p.reihe ? p.reihe.n : 1, R = p.reihe || {};
    for (let i = 0; i < n; i++) block(n === 1 ? p : { ...p, x: p.x + (R.dx || 0) * i, z: p.z + (R.dz || 0) * i, h: p.h === undefined ? undefined : p.h + (R.dh || 0) * i });
  }
  // Treppen: von [x, h, z] nach [x, h, z], entlang einer Achse. Jede Stufe ist höchstens 0,28 m hoch.
  for (const t of level.treppen || []) {
    const [ax, ah, az] = t.von, [bx, bh, bz] = t.nach, laengs = Math.abs(bx - ax) > Math.abs(bz - az);
    const n = Math.max(2, Math.ceil(Math.abs(bh - ah) / 0.28)), l = laengs ? Math.abs(bx - ax) : Math.abs(bz - az), breite = t.breite || 2.4;
    for (let i = 0; i < n; i++) {
      const k = (i + 0.5) / n, h = ah + (bh - ah) * (i + 1) / n;
      block({ x: ax + (bx - ax) * k, z: az + (bz - az) * k, b: laengs ? l / n + 0.02 : breite, t: laengs ? breite : l / n + 0.02, h, d: t.d === undefined ? 0.5 : t.d, stil: t.stil || 'stein', farbe: t.farbe });
    }
  }
  // Brücken: Bretter von A nach B entlang einer Achse, mit Durchhang (Hängebrücke) oder Bogen, dazu Seile oder Geländer
  for (const b of level.bruecken || []) {
    const [ax, ah, az] = b.von, [bx, bh, bz] = b.nach, laengs = Math.abs(bx - ax) > Math.abs(bz - az), l = laengs ? Math.abs(bx - ax) : Math.abs(bz - az);
    const n = Math.max(3, Math.round(l / 0.5)), breite = b.breite || 2, hang = b.durchhang === undefined ? 0 : b.durchhang, farbe = b.farbe || '#c89459';
    const an = (k) => [ax + (bx - ax) * k, ah + (bh - ah) * k - hang * 4 * k * (1 - k), az + (bz - az) * k];
    for (let i = 0; i < n; i++) {
      const [x, h, z] = an((i + 0.5) / n), g = l / n;
      if (b.stein) maler.kasten(laengs ? g : breite, 0.5, laengs ? breite : g, ton('#c3bcae', 0.94 + (i % 3) * 0.05), [x, h - 0.25, z], undefined, 0.8);
      else maler.kasten(laengs ? g - 0.06 : breite, 0.1, laengs ? breite : g - 0.06, ton(farbe, i % 2 ? 1 : 0.88), [x, h - 0.05, z]);
      const o = addBox(solids, x, z, laengs ? g + 0.02 : breite, laengs ? breite : g + 0.02, h, h - (b.stein ? 0.5 : 0.18)); o.luftig = true;
      if (b.unsicher) o.unsicher = true;
    }
    const seiteX = laengs ? 0 : 1, seiteZ = laengs ? 1 : 0;
    for (const s of [-1, 1]) {
      const ox = seiteX * s * (breite / 2 - 0.06), oz = seiteZ * s * (breite / 2 - 0.06), m = Math.max(2, Math.round(l / (hang > 0 ? 1.1 : 1.6)));
      if (b.stein) { for (let i = 0; i < n; i++) { const [x, h, z] = an((i + 0.5) / n); maler.kasten(laengs ? l / n + 0.02 : 0.3, 0.5, laengs ? 0.3 : l / n + 0.02, '#d2cbbd', [x + ox * 0.96, h + 0.25, z + oz * 0.96]); } }
      else for (let i = 0; i <= m; i++) {
        const [x, h, z] = an(i / m), ende = i === 0 || i === m;
        maler.rund(ende ? 0.07 : 0.045, ende ? 0.09 : 0.045, ende ? 1.4 : 0.8, ende ? '#76502f' : '#b98d58', [x + ox, h + (ende ? 0.45 : 0.4), z + oz]);
        if (i < m) { const [x2, h2, z2] = an((i + 1) / m); maler.balken([x + ox, h + 0.8, z + oz], [x2 + ox, h2 + 0.8, z2 + oz], hang > 0 ? 0.07 : 0.1, hang > 0 ? '#d9b984' : '#a0703f', undefined, hang > 0); }
      }
      if (b.gelaender !== false) for (let i = 0; i < n; i++) { const [x, h, z] = an((i + 0.5) / n); const o = addBox(solids, x + ox, z + oz, laengs ? l / n + 0.02 : 0.1, laengs ? 0.1 : l / n + 0.02, h + 0.75, h); o.luftig = true; o.glatt = true; }
    }
  }

  function hoeheBei(x, z, y) {
    if (typeof y === 'number') return y;
    const h = groundHeightAt(solids, x, z);
    return h === -Infinity ? 0 : h;
  }

  // ---------- Bauten ----------
  const faelle = (level.faelle || []).slice();
  for (const d of level.bauten || []) {
    const f = BAUTEN[d.art];
    if (!f) { console.warn('Unbekannter Bau:', d.art); continue; }
    const x = zahl(d.x, 0), z = zahl(d.z, 0), y = d.y === undefined ? gelaendeHoehe(x, z) : d.y, w = (d.dreh || 0) * Math.PI / 180, g = d.gr || 1;
    const c = Math.round(Math.cos(w)), s = Math.round(Math.sin(w));
    maler.ab(x, y, z, w, g); if (S) S.vorBau(d.art, maler);
    const ort = (dx, dz) => [x + (dx * Math.cos(w) + dz * Math.sin(w)) * g, z + (-dx * Math.sin(w) + dz * Math.cos(w)) * g];
    f(maler, d, {
      stapel, scene, jedesBild, faelle, sicht: S ? () => S.sicht(x, y, z, w, g) : null, holzzaun: level.thema !== 'hof', zuf: zufall(Math.floor(x * 31 + z * 17)), pal, hoch, x, y, z, w, ort, hoehe: gelaendeHoehe,
      // Kollision im Maß des Baus: (dx, dz) Mitte, b breit, t tief, von "unten" bis "oben"
      box(dx, dz, b, t, ob, un, mehr) { const [px, pz] = ort(dx, dz), quer = Math.abs(s) > Math.abs(c); return Object.assign(addBox(solids, px, pz, (quer ? t : b) * g, (quer ? b : t) * g, y + ob * g, y + un * g), mehr); },
      saeule(dx, dz, r, ob, un, mehr) { const [px, pz] = ort(dx, dz); return Object.assign(addCylinder(solids, px, pz, r * g, y + ob * g, y + un * g), mehr); },
    });
    maler.ab(); if (S) S.nachBau();
  }

  // ---------- Deko ----------
  const jeArt = new Map();
  const dekoHin = (art, x, y, z, g, w) => { if (!jeArt.has(art)) jeArt.set(art, []); jeArt.get(art).push(S ? S.dekoOrt(art, x, y, z, g, w) : [x, y, z, g, w]); const k = DEKO[art].kollision; if (k) { const o = addCylinder(solids, x, z, k.r * g, y + k.h * g, y - 0.2); o.luftig = true; o.glatt = true; } };
  for (const d of level.deko || []) {
    if (!DEKO[d.art]) { console.warn('Unbekannte Deko:', d.art); continue; }
    const orte = d.orte || [[d.x, d.z, d.gr, d.y]]; // orte: [[x, z, größe, y], ...]
    orte.forEach(([x, z, g, y], i) => dekoHin(d.art, x, hoeheBei(x, z, y), z, g || d.gr || 1, d.dreh !== undefined ? d.dreh * Math.PI / 180 : (x * 12.9898 + z * 78.233 + i) % 6.283));
  }
  const KLEIN = new Set(['margerite', 'mohn', 'glockenblume', 'tulpe', 'seestern', 'muschel', 'salat', 'moehre', 'weizen']), start0 = level.start || {}, sb = zahl(start0.blick, 180) * Math.PI / 180;
  const kamX = start0.x === undefined ? null : start0.x - Math.sin(sb) * 6.5, kamZ = start0.x === undefined ? null : start0.z - Math.cos(sb) * 6.5;
  // Sichtschneise: keine hohen Bäume auf der Kameraseite (Süden) von Eiern und wichtigen Dingen
  const WICHTIG = new Set(['echoglocke', 'drehlampe', 'tor', 'portal', 'laterne', 'hebel', 'kiste', 'platte', 'figur', 'tafel', 'korb', 'opabuddel', 'schalter', 'buddel']);
  const schneisen = [...(level.eier || []), ...(level.dinge || []).filter((d) => WICHTIG.has(d.typ))].filter((d) => typeof d.x === 'number' && typeof d.z === 'number');
  const imBild = (a, x, z, g) => { const c = DEKO[a].kollision; return c && c.h * g > 0.6 && schneisen.some((e) => z > e.z + 0.4 && z < e.z + (c.h * g > 2 ? 8.5 : 3.6) && Math.abs(x - e.x) < 1.6 + g * (/tanne/.test(a) ? 1.1 : 0.6)); };
  // Streuen: { art, n, x, z, b, t (oder r), gr: [von, bis], saat, abstand, steil, frei (Abstand zu Wegen), hoehe: [von, bis] }
  for (const d of level.streu || []) {
    const arten = Array.isArray(d.art) ? d.art : [d.art], z0 = zufall((d.saat || 1) * 7907 + 3), orte = [];
    const gr = d.gr || [0.8, 1.2], ab = d.abstand || 1.2;
    let n = Math.round(d.n * (d.fein ? (hoch ? 1 : 0.5) : 1));
    for (let v = 0; v < d.n * 14 && n > 0; v++) {
      let x, z;
      if (d.r) { const w = z0() * 6.283, r = Math.sqrt(z0()) * d.r; x = (d.x || 0) + Math.sin(w) * r; z = (d.z || 0) + Math.cos(w) * r; if (d.innen && r < d.innen) continue; }
      else { x = (d.x || 0) + (z0() - 0.5) * d.b; z = (d.z || 0) + (z0() - 0.5) * d.t; if (d.innen && Math.hypot(x - (d.x || 0), z - (d.z || 0)) < d.innen) continue; }
      const g = gr[0] + z0() * (gr[1] - gr[0]), a = arten[Math.floor(z0() * arten.length)], w = z0() * 6.283;
      if (!DEKO[a]) { console.warn('Unbekannte Deko:', a); break; }
      const h = gelaende ? gelaende.hoehe(x, z) : 0;
      if (h === -Infinity || (d.hoehe && (h < d.hoehe[0] || h > d.hoehe[1]))) continue;
      if (gelaende && (d.nass ? gelaende.neigung(x, z).steil > 0.9 : !gelaende.istFrei(x, z, d.frei === undefined ? 0.8 : d.frei) || gelaende.neigung(x, z).steil > (d.steil || 0.6))) continue;
      if (groundHeightAt(solids, x, z) > h + 0.05) continue;
      if (kamX !== null && !KLEIN.has(a) && Math.hypot(x - kamX, z - kamZ) < 5.5) continue; // Platz für die Kamera hinter dem Start
      if (orte.some((o) => Math.hypot(o[0] - x, o[1] - z) < ab)) continue;
      orte.push([x, z]); n--;
      if (imBild(a, x, z, g)) continue;
      dekoHin(a, x, h - 0.03, z, g, w);
    }
  }
  const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _p = new THREE.Vector3(), _s = new THREE.Vector3(), HOCH = new THREE.Vector3(0, 1, 0);
  let blickPunkte = [], duckZeit = 0; // für die Bäume, die sich ducken
  const sparen = []; // Fernseher: je Kamera nur die Deko zeichnen, die im Bild und vor dem Nebel liegt
  for (const [art, liste] of jeArt) {
    const m = new Maler(!hoch); if (S) S.vorDeko(art); (S && S.pflanzen[art] || DEKO[art].bau)(m);
    if (S) { S.deko(art, m, liste, ([x, y, z, g, w]) => _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(HOCH, w), _s.set(g, g, g))); continue; }
    const mesh = new THREE.InstancedMesh(m.geometrie(), material, liste.length);
    mesh.name = 'deko-' + art; mesh.castShadow = hoch; mesh.receiveShadow = false;
    liste.forEach(([x, y, z, g, w], i) => mesh.setMatrixAt(i, _m.compose(_p.set(x, y, z), _q.setFromAxisAngle(HOCH, w), _s.set(g, g, g))));
    mesh.geometry.computeBoundingBox(); const bb = mesh.geometry.boundingBox, hoehe = bb.max.y, breit = Math.min(bb.max.x, bb.max.z), ducken = hoehe > 0.9 && breit > 0.6, form = /tanne/.test(art) ? 'kegel' : hoehe > 3.2 ? 'krone' : 'busch'; // Bäume und große Blätter, die eine Figur verdecken, ducken sich weg
    if (!hoch || ducken) { mesh.frustumCulled = false; mesh.geometry.computeBoundingSphere(); const bs = mesh.geometry.boundingSphere; sparen.push({ mesh, n: liste.length, alle: mesh.instanceMatrix.array.slice(), r: liste.map((o) => (bs.radius + bs.center.length()) * o[3]), ducken: ducken ? { hoehe, breit, form, g: liste.map((o) => o[3]), je: new Map() } : null }); mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage); }
    scene.add(mesh);
  }

  // ---------- Gras ----------
  const grasZahl = thema.gras && gelaende && level.gras !== 0 ? Math.round(zahl(level.gras, 1600) * (hoch ? 4 : 1)) : 0;
  if (grasZahl && !S) {
    const dunkel = ton(thema.gras, 0.84), hell = ton(thema.gras, 1.16), halme = 4;
    const ecken = [], farben = [], normalen = [];
    for (let h = 0; h < halme; h++) {
      const w = (h / halme) * Math.PI + 0.4, bx = Math.cos(w) * 0.055, bz = Math.sin(w) * 0.055, ox = (h - 1.5) * 0.09, oz = ((h * 7) % 3 - 1) * 0.07, ho = 0.24 + (h % 3) * 0.07;
      const A = [ox - bx, 0, oz - bz], B = [ox + bx, 0, oz + bz], C = [ox + bz * 1.3, ho, oz + bx * 1.3];
      ecken.push(...A, ...B, ...C, ...B, ...A, ...C);
      for (const k of [dunkel, dunkel, hell, dunkel, dunkel, hell]) { farben.push(k.r, k.g, k.b); normalen.push(0, 1, 0); }
    }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(ecken, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(farben, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(normalen, 3));
    const mat = new THREE.MeshLambertMaterial({ vertexColors: true });
    const vorher = mitTau ? mitSchnee(mat, { tau }).onBeforeCompile : null;
    mat.onBeforeCompile = (sh) => {
      if (vorher) vorher(sh);
      sh.uniforms.uZeit = windZeit;
      sh.vertexShader = 'uniform float uZeit;\n' + sh.vertexShader.replace('#include <project_vertex>', `
        { float ph = instanceMatrix[3].x * 0.35 + instanceMatrix[3].z * 0.5; float wi = (sin(uZeit * 1.6 + ph) + sin(uZeit * 2.7 + ph * 1.7) * 0.4) * 0.3 * position.y; transformed.x += wi; transformed.z += wi * 0.5; }
        #include <project_vertex>`);
    };
    mat.customProgramCacheKey = () => 'gras' + (mitTau ? 's' : '');
    // In Kacheln, damit nur gezeichnet wird, was vor der Kamera liegt
    const z0 = zufall(12345), kacheln = new Map(), KA = hoch ? 26 : 40, bw = gelaende.x1 - gelaende.x0, bt = gelaende.z1 - gelaende.z0;
    for (let v = 0, n = 0; v < grasZahl * 4 && n < grasZahl; v++) {
      const x = gelaende.x0 + z0() * bw, z = gelaende.z0 + z0() * bt, gr = 0.8 + z0() * 0.8, w = z0() * 6.283;
      if (!gelaende.istFrei(x, z, 0.12)) continue;
      const h = gelaende.hoehe(x, z);
      if (level.grasBis !== undefined && h > level.grasBis) continue;
      if (groundHeightAt(solids, x, z) > h + 0.02) continue;
      const k = Math.floor(x / KA) + ',' + Math.floor(z / KA);
      if (!kacheln.has(k)) kacheln.set(k, []);
      kacheln.get(k).push([x, h, z, gr, w]); n++;
    }
    for (const l of kacheln.values()) {
      const mesh = new THREE.InstancedMesh(g, mat, l.length);
      l.forEach(([x, y, z, gr, w], i) => mesh.setMatrixAt(i, _m.compose(_p.set(x, y - 0.02, z), _q.setFromAxisAngle(HOCH, w), _s.set(gr, gr, gr))));
      mesh.name = 'gras'; mesh.receiveShadow = hoch; mesh.computeBoundingSphere();
      scene.add(mesh);
    }
  }

  // ---------- Wasser ----------
  const zonen = level.wasser || [];
  const wasser = zonen.filter((w) => !w.unsichtbar).length ? (S ? S.wasser : baueWasser)(zonen.filter((w) => !w.unsichtbar), gelaende, Object.assign({}, thema.wasser, level.wasserFarben), { fein: hoch }) : null;
  if (wasser) scene.add(wasser.mesh);

  const partikel = createPartikel(scene, hoch ? 260 : 130);
  const wetter = thema.wetter ? createWetter(scene, thema.wetter, hoch ? 1.6 : 1) : null;

  // ---------- Startpunkte ----------
  const start = {};
  const ST = level.start || {};
  const orteStart = ST.ente ? ST : { ente: { x: (ST.x || 0) - 1, z: ST.z || 0, y: ST.y, blick: ST.blick }, hase: { x: (ST.x || 0) + 1, z: ST.z || 0, y: ST.y, blick: ST.blick } };
  for (const art of ['ente', 'hase']) { const s = orteStart[art]; start[art] = { x: s.x, y: hoeheBei(s.x, s.z, s.y), z: s.z, blick: s.blick === undefined ? undefined : s.blick * Math.PI / 180 }; }

  // Steht ein Baum (Krone breit b, hoch h) zwischen Kamera und einer Figur?
  function verdeckt(c, x, y, z, b, h, form) {
    for (const p of blickPunkte) {
      const dx = p.x - c.x, dz = p.z - c.z, l = Math.hypot(dx, dz); if (l > 24 || l < 1) continue;
      const t = ((x - c.x) * dx + (z - c.z) * dz) / l; if (t < -b || t > l - 0.4) continue; // Abstand auf der Blicklinie
      const quer = Math.abs((x - c.x) * dz - (z - c.z) * dx) / l; if (quer > b + 0.35) continue;
      const hy = c.y + (p.y + 0.8 - c.y) * Math.max(0, t) / l; const e = (hy - y) / h; if (e < -0.1 || e > 1) continue;
      if (quer < 0.35 + (form === 'kegel' ? b * (1 - e * 0.85) : form === 'krone' ? (e > 0.32 ? b * 0.85 : 0.5) : b * 0.8)) return true;
    }
    return false;
  }

  const flaechen = level.belaege || []; // [{ belag: 'eis', x, z, b, t | r }]: Belag auf dem Gelände
  let faelleBild = null;
  const welt = {
    level, thema, scene, S, solids, gelaende, material, dingMaterial, figurenMaterial, stapel, partikel, statisch, maler, start, hoch, sonne, halb: S ? S.halb : halb, himmel, faelle, tau: tau.value, pal, jedesBild, jeKamera, wasser,
    fallHoehe: zahl(level.fallHoehe, gelaende && level.gelaende.abgrund === undefined ? -30 : -12),
    unterwasser: !!level.unterwasser, luft: zahl(level.luft, 8), decke: level.decke,
    hoeheBei, block, gelaendeHoehe,
    wasserAn(x, z) {
      for (let i = 0; i < zonen.length; i++) { const w = zonen[i]; if (!w.zu && x > w.x - w.breite / 2 && x < w.x + w.breite / 2 && z > w.z - w.tiefe / 2 && z < w.z + w.tiefe / 2) return w; }
      return null;
    },
    belagAn(x, z) {
      for (let i = 0; i < flaechen.length; i++) { const f = flaechen[i]; if (f.r ? Math.hypot(x - f.x, z - f.z) < f.r : Math.abs(x - f.x) < f.b / 2 && Math.abs(z - f.z) < f.t / 2) return f.belag; }
      return null;
    },
    // Nach allen Dingen: feste Geometrie zusammenfassen, Suchzellen füllen
    schliesse() {
      const teile = maler.t.concat(statisch);
      const kachel = S ? 20 : 44, felder = new Map(); // in Kacheln, damit nur gezeichnet wird, was vor der Kamera liegt
      for (const g of teile) { g.computeBoundingSphere(); const c = g.boundingSphere, key = (gelaende || S) && c.radius < 24 ? Math.floor((c.center.x + kachel / 2) / kachel) + ',' + Math.floor((c.center.z + kachel / 2) / kachel) : ''; if (!felder.has(key)) felder.set(key, []); felder.get(key).push(g); }
      for (const l of felder.values()) {
        const mesh = new THREE.Mesh(S ? S.schweisse(fuege(l)) : fuege(l), material);
        mesh.name = 'welt'; mesh.castShadow = hoch; mesh.receiveShadow = hoch;
        scene.add(mesh);
      }
      if (S) S.schliesse(gelaendeMesh, grasZahl ? (x, z) => { if (!gelaende.istFrei(x, z, 0.05)) return false; const h = gelaende.hoehe(x, z); return !(level.grasBis !== undefined && h > level.grasBis) && groundHeightAt(solids, x, z) <= h + 0.02; } : null,
        (x, z) => { if (!gelaende) return -Infinity; const h = gelaende.hoehe(x, z), o = groundHeightAt(solids, x, z), w = this.wasserAn(x, z); return o > h + 0.02 || (w && w.y > h - 0.05) ? -Infinity : h; });
      maler.t = []; statisch.length = 0;
      if (faelle.length) { faelleBild = (S ? S.faelle : baueFaelle)(faelle, Object.assign({}, thema.wasser, level.wasserFarben)); scene.add(faelleBild.mesh); }
      baueSuche(solids);
    },
    setzeTau(x, z, radius, an = 1) { tau.value.set(x, z, radius, an); },
    // Einmal je Kamera: der Himmel sitzt immer um die Kamera
    fuerKamera(kamera) { for (const f of jeKamera) f(kamera);
      himmel.position.copy(kamera.position); himmel.updateMatrixWorld(); if (wolken) { wolken.position.set(kamera.position.x, 0, kamera.position.z); wolken.updateMatrixWorld(); }
      kamera.updateMatrixWorld(); _pv.multiplyMatrices(kamera.projectionMatrix, kamera.matrixWorldInverse); _fr.setFromProjectionMatrix(_pv); const P = _fr.planes, c = kamera.position, weit = scene.fog ? scene.fog.far : 400;
      if (!hoch) stapel.fuerKamera(P);
      for (const s of sparen) {
        const a = s.alle, z = s.mesh.instanceMatrix.array, D = s.ducken; let n = 0, lage = null, schritt = 0;
        if (D) { lage = D.je.get(kamera); if (!lage) D.je.set(kamera, lage = { h: new Float32Array(s.n), zeit: duckZeit }); schritt = Math.min(0.1, Math.max(0, duckZeit - lage.zeit)); lage.zeit = duckZeit; }
        for (let i = 0; i < s.n; i++) {
          const o = i * 16, x = a[o + 12], y = a[o + 13], q = a[o + 14], r = s.r[i], dx = x - c.x, dy = y - c.y, dz = q - c.z;
          let k = 1;
          if (D) { const h = lage.h[i] += ((verdeckt(c, x, y, q, D.breit * D.g[i], D.hoehe * D.g[i], D.form) ? 1 : 0) - lage.h[i]) * Math.min(1, schritt * 9); k = 1 - h; if (k < 0.06) continue; }
          if (!hoch) { if (dx * dx + dy * dy + dz * dz > (weit + r) * (weit + r)) continue;
          let da = true; for (let j = 0; j < 4; j++) { const p = P[j]; if (p.normal.x * x + p.normal.y * y + p.normal.z * q + p.constant < -r) { da = false; break; } } if (!da) continue; }
          for (let j = 0; j < 16; j++) z[n * 16 + j] = j < 12 ? a[o + j] * k : a[o + j]; n++;
        }
        s.mesh.count = n; s.mesh.visible = n > 0; s.mesh.instanceMatrix.needsUpdate = true;
      }
    },
    bild(zeit, dt, punkte, hoehePixel) {
      windZeit.value = zeit; blickPunkte = punkte; duckZeit = zeit;
      if (wolken) wolken.rotation.y = zeit * 0.004;
      if (wasser) wasser.render(zeit);
      if (faelleBild) faelleBild.render(zeit);
      if (wetter) wetter.render(zeit, hoehePixel);
      for (const f of jedesBild) f(zeit, dt);
      if (S) S.bild(zeit, dt, punkte, mitTau ? tau.value : null);
      else if (hoch && punkte.length) { // Schatten dort rechnen, wo die Figuren sind
        let x = 0, y = 0, z = 0;
        for (const p of punkte) { x += p.x / punkte.length; y += p.y / punkte.length; z += p.z / punkte.length; }
        const weit = Math.max(26, ...punkte.map((p) => Math.hypot(p.x - x, p.z - z) + 20)), c = sonne.shadow.camera;
        if (Math.abs(c.right - weit) > 3) { c.left = c.bottom = -weit; c.right = c.top = weit; c.updateProjectionMatrix(); }
        const r = weit * 2 / 2048 * 4; x = Math.round(x / r) * r; z = Math.round(z / r) * r; // in ganzen Schritten: Schattenkanten flimmern nicht
        sonne.target.position.set(x, y, z); sonne.position.set(x + richtung.x * 55, y + richtung.y * 55, z + richtung.z * 55);
      }
      partikel.render(dt);
    },
    entsorge() {
      stapel.entsorge(); if (S) S.entsorge();
      scene.traverse((o) => {
        if (o.geometry && !o.userData.geteilt) o.geometry.dispose();
        if (o.isInstancedMesh) o.dispose();
        if (o.isSkinnedMesh) o.skeleton.dispose();
        if (o.material && o.material !== figurenMaterial && !o.material.userData.bleibt && !o.userData.geteilt) o.material.dispose();
      });
      if (sonne.shadow && sonne.shadow.map) sonne.shadow.map.dispose();
      scene.clear();
    },
  };
  return welt;
}
