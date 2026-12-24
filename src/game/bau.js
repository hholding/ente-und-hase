// Bauhelfer für Figuren und bewegte Dinge aus weichen, runden Formen (Kopie der Idee aus laptop/src/engine/bau.js).
// Eine Figur besteht aus Gelenken (THREE.Group). Jedes Gelenk sammelt mit "new Bau(gelenk).teil(...)" seine
// Formen, vollende(wurzel) macht daraus EIN Mesh mit Knochen (SkinnedMesh): Jede Figur kostet genau einen
// Draw Call, egal wie viele Teile und Gelenke sie hat. Die Farbe steckt in den Ecken der Formen.
import * as THREE from 'three';

const _m = new THREE.Matrix4(), _p = new THREE.Vector3(), _q = new THREE.Quaternion(), _s = new THREE.Vector3(), _e = new THREE.Euler(), _c = new THREE.Color();

// Feinheit der Rundungen: 1 am Fernseher, mehr am Laptop (setzeFeinheit, vor dem Bauen aufrufen)
let fein = 1;
export function setzeFeinheit(f) { fein = f; }
// Stufe "hoch" (src/hoch/index.js): merkt sich zu jedem Teil, woraus es besteht. Am Fernseher bleibt kunst leer.
export let kunst = null;
export function setzeKunst(k) { kunst = k; }
// Einzelne Figuren etwas gröber runden, damit jede am Fernseher unter 5.000 Dreiecken bleibt
export function mitFeinheit(f, bau) { const vorher = fein; fein *= f; try { return bau(); } finally { fein = vorher; } }
export const seg = (n, min = 6) => Math.max(min, Math.round(n * fein * 0.62));

export const kugel = (r, n = 24) => new THREE.SphereGeometry(r, seg(n), Math.max(5, Math.round(seg(n) * 0.68)));
export const kapsel = (r, laenge, n = 16) => new THREE.CapsuleGeometry(r, laenge, 3, seg(n, 5));
export const zylinder = (r1, r2, h, n = 20) => new THREE.CylinderGeometry(r1, r2, h, seg(n, 6));
export const kegel = (r, h, n = 14) => new THREE.ConeGeometry(r, h, seg(n, 5));
export const ring = (r, dicke, n = 28) => new THREE.TorusGeometry(r, dicke, fein > 1.2 ? 8 : 6, seg(n, 8));
export const kasten = (b, h, t) => new THREE.BoxGeometry(b, h, t);
export function rundKasten(b, h, t, r = 0.03) {
  r = Math.min(r, b / 2 - 0.001, h / 2 - 0.001, t / 2 - 0.001);
  const f = new THREE.Shape(), x = b / 2 - r, y = h / 2 - r;
  f.moveTo(-x, -y); f.lineTo(x, -y); f.lineTo(x, y); f.lineTo(-x, y); f.closePath();
  const g = new THREE.ExtrudeGeometry(f, { depth: t - 2 * r, bevelEnabled: true, bevelThickness: r, bevelSize: r, bevelSegments: fein > 1.2 ? 3 : 1, curveSegments: 2 });
  g.translate(0, 0, -(t - 2 * r) / 2);
  return g;
}
export function platte(form, dicke, kante = 0.01) {
  const g = new THREE.ExtrudeGeometry(form, { depth: Math.max(0.001, dicke - 2 * kante), bevelEnabled: true, bevelThickness: kante, bevelSize: kante, bevelSegments: 1, curveSegments: 5 });
  g.translate(0, 0, -(dicke - 2 * kante) / 2);
  return g;
}

// Farben. Die Namen sagen, was gemeint ist; im Bild sind alle dasselbe Toon-Material.
// rolle: 'fell' | 'kopf' | 'akzent': Diese Teile färbt ein Skin um (faerbe).
export const fell = (farbe, rolle) => ({ farbe, rolle, stoff: 'fell' });
export const stoff = (farbe) => ({ farbe }), glatt = (farbe, rolle) => ({ farbe, rolle, stoff: 'haut' });
export const glanz = (farbe) => ({ farbe, stoff: 'glanz' }), metall = (farbe) => ({ farbe, stoff: 'metall' }), leuchtend = (farbe) => ({ farbe, stoff: 'licht' });
export const mitRolle = (art, rolle) => ({ farbe: art.farbe, rolle, stoff: art.stoff });

export class Bau {
  constructor(gelenk) { this.g = gelenk; if (!gelenk.userData.teile) gelenk.userData.teile = []; }
  teil(geo, art, { pos = [0, 0, 0], rot = [0, 0, 0], scale = [1, 1, 1] } = {}) {
    const sk = typeof scale === 'number' ? [scale, scale, scale] : scale;
    _m.compose(_p.fromArray(pos), _q.setFromEuler(_e.set(rot[0], rot[1], rot[2])), _s.fromArray(sk));
    const g = geo.index ? geo.toNonIndexed() : geo;
    if (g !== geo) geo.dispose();
    let ort = kunst ? kunst.figur(geo, g, art, sk) : null;
    g.applyMatrix4(_m);
    if (kunst) ort = kunst.figurDanach(g, ort);
    this.g.userData.teile.push({ g, farbe: art.farbe, rolle: art.rolle || null, ort });
    return this;
  }
  fertig() { return this.g; }
}

export function gelenk(eltern, x = 0, y = 0, z = 0) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  eltern.add(g);
  return g;
}

export let figurenMaterial = new THREE.MeshToonMaterial({ vertexColors: true });
export function setzeFigurenMaterial(m) { figurenMaterial = m; }

// Weich statt an/aus: nichts im Spiel blitzt, blinkt oder springt öfter als 3 Mal pro Sekunde (AGENTS.md)
export const puls = (t, hz = 1.5) => 0.5 - 0.5 * Math.cos(t * Math.PI * 2 * Math.min(2, hz)); // 0 bis 1 und zurück
const _von = new THREE.Color(), _bis = new THREE.Color();
export const mische = (von, bis, q) => _von.set(von).lerp(_bis.set(bis), q); // nur zum sofortigen Weitergeben
// Nach einem Treffer: einmal kurz aufhellen, danach sanft ausklingen. t: Sekunden seit dem Treffer
export const trefferlicht = (t) => (t < 0 ? 0 : t < 0.1 ? t / 0.1 : Math.max(0, 1 - (t - 0.1) / 0.7) ** 2);
// Eine Figur (ein Netz mit Knochen, dazu ihr Fell) heller machen. Dafür bekommt sie beim ersten Mal eigene Stoffe, die gleichen Shader bleiben
export function helleFigurAuf(wurzel, q) {
  let l = wurzel.userData.hellstoffe; if (!l) { if (q <= 0) return; l = wurzel.userData.hellstoffe = []; const m = wurzel.userData.mesh; if (m) for (const n of [m, ...m.parent.children.filter((x) => x.userData.fell)]) { const a = n.material; if (!a.emissive) continue; const b = a.clone(); b.onBeforeCompile = a.onBeforeCompile; b.customProgramCacheKey = a.customProgramCacheKey; b.defines = a.defines && { ...a.defines }; b.userData = a.userData; b.emissive.set('#fff0d0'); n.material = b; l.push(b); } }
  for (const m of l) m.emissiveIntensity = q;
}

// Sammelt alle Formen unter wurzel ein. Gibt { knochen, geo, rollen } zurück oder null.
function sammle(wurzel) {
  wurzel.updateMatrixWorld(true);
  const inv = new THREE.Matrix4().copy(wurzel.matrixWorld).invert();
  const knochen = [], teile = [];
  (function lauf(o) {
    if (o !== wurzel && o.userData.vollendet) return; // eine fertige Figur in der Figur (Fuchs in der Maschine)
    if (o.userData.teile) {
      const k = knochen.push(o) - 1;
      _m.multiplyMatrices(inv, o.matrixWorld);
      for (const t of o.userData.teile) { t.g.applyMatrix4(_m); t.k = k; teile.push(t); }
      delete o.userData.teile;
    }
    for (const c of o.children) lauf(c);
  })(wurzel);
  if (!teile.length) return null;
  let n = 0;
  for (const t of teile) n += t.g.attributes.position.count;
  const pos = new Float32Array(n * 3), nor = new Float32Array(n * 3), col = new Float32Array(n * 3), idx = new Uint8Array(n * 4), wgt = new Float32Array(n * 4);
  const rollen = [], ort = kunst ? new Float32Array(n * 4) : null;
  let o = 0;
  for (const t of teile) {
    const m = t.g.attributes.position.count;
    pos.set(t.g.attributes.position.array, o * 3); nor.set(t.g.attributes.normal.array, o * 3);
    _c.set(t.farbe);
    for (let i = 0; i < m; i++) { col[(o + i) * 3] = _c.r; col[(o + i) * 3 + 1] = _c.g; col[(o + i) * 3 + 2] = _c.b; idx[(o + i) * 4] = t.k; wgt[(o + i) * 4] = 1; }
    if (t.rolle) rollen.push({ rolle: t.rolle, von: o, zahl: m });
    if (ort) ort.set(t.ort, o * 4);
    o += m;
    t.g.dispose();
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  geo.setAttribute('normal', new THREE.BufferAttribute(nor, 3));
  geo.setAttribute('color', new THREE.BufferAttribute(col, 3));
  if (ort) geo.setAttribute('ort', new THREE.BufferAttribute(ort, 4));
  geo.setAttribute('skinIndex', new THREE.BufferAttribute(idx, 4));
  geo.setAttribute('skinWeight', new THREE.BufferAttribute(wgt, 4));
  geo.computeBoundingSphere();
  return { knochen, geo, rollen };
}

// Macht aus den gesammelten Formen ein Mesh. Danach bewegen sich die Teile mit ihren Gelenken.
export function vollende(wurzel, { material = figurenMaterial, schatten = true } = {}) {
  const s = sammle(wurzel);
  wurzel.userData.vollendet = true;
  if (!s) return wurzel;
  const mesh = new THREE.SkinnedMesh(s.geo, material);
  wurzel.add(mesh);
  wurzel.updateMatrixWorld(true);
  mesh.bind(new THREE.Skeleton(s.knochen));
  mesh.boundingSphere = s.geo.boundingSphere.clone();
  mesh.boundingSphere.radius *= 1.35; // Arme und Ohren dürfen sich strecken, ohne dass die Figur verschwindet
  mesh.castShadow = schatten; mesh.receiveShadow = false;
  mesh.userData.rollen = s.rollen;
  wurzel.userData.mesh = mesh;
  if (kunst) kunst.fertig(mesh, wurzel); // Stufe "hoch": Fell darüber
  return wurzel;
}

// Starres Ding ohne bewegte Gelenke: ein normales Mesh (billiger als mit Knochen, Geometrie teilbar)
export function vollendeStarr(wurzel, { material = figurenMaterial, schatten = true } = {}) {
  const s = sammle(wurzel);
  s.geo.deleteAttribute('skinIndex'); s.geo.deleteAttribute('skinWeight');
  const mesh = new THREE.Mesh(s.geo, material);
  mesh.castShadow = schatten; mesh.receiveShadow = true;
  return mesh;
}
// Kurzform: Geometrie aus einer Bau-Funktion, zum Teilen zwischen vielen Meshes
export function formAus(fn) { const g = new THREE.Group(); fn(new Bau(g)); return vollendeStarr(g).geometry; }

// Teile mit einer Rolle umfärben (Skins)
export function faerbe(wurzel, farben) {
  const mesh = wurzel.userData.mesh;
  if (!mesh) return;
  const a = mesh.geometry.attributes.color;
  for (const r of mesh.userData.rollen) {
    const f = farben[r.rolle];
    if (!f) continue;
    _c.set(f);
    for (let i = r.von; i < r.von + r.zahl; i++) a.setXYZ(i, _c.r, _c.g, _c.b);
  }
  a.needsUpdate = true;
}

// Freundliches Knopfauge: dunkel, hochoval, mit zwei Glanzpunkten, kein Weiß außen herum (Michelles Regel).
export function baueAuge(kopf, mitte, stelle, { groesse = 0.075, farbe = '#3b2416' } = {}) {
  const auge = gelenk(kopf, stelle[0], stelle[1], stelle[2]);
  const r = new THREE.Vector3(stelle[0] - mitte[0], stelle[1] - mitte[1], stelle[2] - mitte[2]).normalize();
  r.x *= 0.6; r.y *= 0.4; r.z += 0.3;
  auge.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), r.normalize());
  const g = groesse, q = kunst ? 2.2 : 1;
  new Bau(auge)
    .teil(kugel(g, 16 * q), glanz(farbe), { scale: [0.8, 1.12, 0.38] })
    .teil(kugel(g * 0.62, 12 * q), glanz('#120b08'), { pos: [0, -g * 0.05, g * 0.15], scale: [0.8, 1.12, 0.38] })
    .teil(kugel(g * 0.27, 9 * q), stoff('#ffffff'), { pos: [g * 0.2, g * 0.42, g * 0.34], scale: [1, 1.1, 0.4] })
    .teil(kugel(g * 0.13, 8 * q), stoff('#ffffff'), { pos: [-g * 0.2, -g * 0.32, g * 0.38], scale: [1, 1, 0.4] });
  return auge;
}

// Runder Fake-Schatten unter Figuren (am Fernseher statt echter Schatten)
const schattenGeo = new THREE.CircleGeometry(0.45, 18); schattenGeo.rotateX(-Math.PI / 2);
const schattenMat = new THREE.MeshBasicMaterial({ color: '#1d2a18', transparent: true, opacity: 0.3, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2 });
// Landezeichen der Spielfiguren: am Boden ein weicher Schatten, in der Luft ein deutlicher Fleck mit hellem Rand genau dort, wo man landet.
// Über einem Abgrund bleibt nur ein gestrichelter Ring (leer = 1): Hier ist kein Boden. luft: 0 am Boden, 1 hoch genug in der Luft.
const landeGeo = new THREE.CircleGeometry(0.62, 26); landeGeo.rotateX(-Math.PI / 2);
const landeMat = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, uniforms: { weich: { value: 0.45 } },
  vertexShader: 'varying vec2 vP, vW; void main() { vP = position.xz / 0.62; vW = instanceColor.xy; gl_Position = projectionMatrix * modelViewMatrix * instanceMatrix * vec4(position, 1.0); }',
  fragmentShader: `varying vec2 vP, vW; uniform float weich; void main() { float luft = vW.x, leer = vW.y, r = length(vP), kern = mix((1.0 - smoothstep(0.15, 0.95, r)) * weich, (1.0 - smoothstep(0.56, 0.74, r)) * 0.6, luft) * (1.0 - 0.8 * leer);
    float rand = smoothstep(0.7, 0.78, r) * (1.0 - smoothstep(0.9, 0.99, r)) * luft; rand *= mix(0.9, 0.8 * smoothstep(-0.15, 0.15, sin(atan(vP.y, vP.x) * 8.0)), leer);
    float a = max(kern, rand); gl_FragColor = vec4(mix(vec3(0.05, 0.07, 0.05), vec3(1.0, 0.96, 0.82), rand / max(a, 0.001)), a); }` });
landeMat.userData.ohneSchatten = true;
// Alle Landezeichen einer Welt sind ein Teil im Stapel, also ein Draw Call. Luft und leer reisen als Tönung mit (rot und grün)
export function baueLandezeichen() { const k = new THREE.Object3D(); k.renderOrder = 1; k.userData.tint = new THREE.Color(0, 0, 0); k.userData.immer = true; return k; }
export function zeigeLandezeichen(stapel, k) { stapel.form('landezeichen', () => landeGeo.clone(), landeMat); stapel.nimm('landezeichen', k); }
export function baueSchatten(r = 1) { const m = new THREE.Mesh(kunst ? kunst.scheibe[0] : schattenGeo, kunst ? kunst.scheibe[1] : schattenMat); m.renderOrder = 1; m.userData.r = r; m.scale.setScalar(r); return m; }
