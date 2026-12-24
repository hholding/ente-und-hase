// Einstieg für die Grafikstufen "hoch" und "ultra" (nur Laptop). main.js lädt diese Datei erst, wenn die Stufe an ist:
// Am Fernseher wird aus src/hoch/ nichts geladen und nichts gerechnet.
//   createSchoen({ renderer, ultra })   einmal beim Start, vor den Figuren
//   schoen.welt(level, thema, scene)    je Level, von src/game/welt.js an wenigen Stellen gerufen (dort heißt es S)
import * as THREE from 'three';
import { G, richteEin, FIGUREN, umbau, setze } from './gemeinsam.js';
import { portalStoff } from './portal.js';
import * as gemuese from './gemuese.js';
import { PFLANZEN } from './pflanzen.js';
import { fels, felsturm } from './felsen.js';
import { schweisse } from './schweissen.js';
import { bestelle, stufeFuer, fassung, feine, eckenzahl, vergiss, wartend, eingetroffen } from './stufen.js';
import { ART, artAus, ortVorher, ortNachher, allstoff, STOFF_U } from './stoffe.js';
import { createNachbild } from './nachbild.js';
import { baueHimmel } from './himmel.js';
import { baueBoden } from './boden.js';
import { baueGras, baueMaske } from './gras.js';
import { laubMaterial, laubTiefe, zweige } from './laub.js';
import { baueWasser, baueFaelle } from './wasser.js';
import { baueFerne, baueVorland } from './fern.js';
import { stimmungFuer } from './stimmungen.js';
import { baueFell, stelleFell } from './fell.js';
import { createSchwung } from './schwung.js';
import { createSpuren } from './spuren.js';
import { baueKleinkram } from './kleinkram.js';
import { baueWiese } from './wiese.js';
import { baueSimse } from './simse.js';
import { zufall } from '../game/gelaende.js';
import { blockStil } from './bloecke.js';
import { baueSchwarm } from './schwarm.js';
import { baueHaufen } from './haufen.js';
import { baueInnen } from './innen.js';
import { baueNordmeer } from './nordmeer.js';
import { baueFernschatten } from './fernschatten.js';
import { scheibenStoff, zimmerStoff, flammenStoff, baueLichter } from './nordlicht.js';
import { LAMPE, OFEN } from '../game/nordkate.js';
import { KULISSE, FERNBAU } from './kulisse.js';
import { FELD } from '../game/bauten/feld.js';
import { setzeKunst, setzeFigurenMaterial } from '../game/bau.js';
import { Maler } from '../game/maler.js';

const ZIER = { ...FELD, ...FERNBAU, ...KULISSE }; // Bauten, die eine Stimmung als reine Kulisse dazustellt (zier: [{ art, x, z, gr, dreh }])
// Zum Vergleichen und Messen: ?alt=schatten,formen schaltet einzelne Neuerungen wieder ab
const ALT = new Set((new URLSearchParams(globalThis.location ? location.search : '').get('alt') || '').split(','));
const NAH = 12, NAH2 = 8.5, FERN = 62; // halbe Kantenlänge der zwei Schattenflächen (Meter), NAH2: die nahe im geteilten Bild (wird dort zweimal je Bild gezeichnet)
const WURZELN = new Set(['waldriese', 'urwaldriese']), DUENN = new Set(['eisfall', 'lianen', 'sandburg', 'baumscheibe', 'strandtuch', 'bohlenweg', 'fischernetz', 'duenenzaun', 'wimpelkette', 'banner', 'skier', 'schlitten']); const KRONEN = new Set(['baum', 'apfelbaum', 'herbstbaum', 'waldbaum', 'waldriese', 'mangobaum', 'urwaldriese', 'hibiskus', 'busch', 'beerenbusch']), TANNEN = new Set(['tanne', 'schneetanne']);
// Bäume am Steilhang, wo niemand hinkommt: nur Bild, ohne Kollision. { ab, bis (Neigung), hoehe: [von, bis], abstand, gr: [von, bis], ART: Zahl }
function hangwald(g, plan, art) {
  const r = zufall(art.length * 37 + 5), aus = []; let n = plan[art]; for (let v = n * 80; v > 0 && n > 0; v--) {
    const x = g.x0 + 2 + r() * (g.x1 - g.x0 - 4), z = g.z0 + 2 + r() * (g.z1 - g.z0 - 4), y = g.hoehe(x, z), s = g.neigung(x, z).steil; if (!Number.isFinite(y) || s < plan.ab || s > plan.bis || y < plan.hoehe[0] || y > plan.hoehe[1]) continue;
    if (plan.orte.some(([a, b]) => Math.hypot(a - x, b - z) < plan.abstand)) continue; plan.orte.push([x, z]); n--; const gr = plan.gr[0] + r() * (plan.gr[1] - plan.gr[0]); aus.push([x, y - gr * 0.34 * s, z, gr, r() * 6.28]); }
  return aus;
}
// Büsche und Steine hangabwärts vor dem Stamm: [Form, x, z, Größe, Farbe] für die Wiese
function fussbewuchs(g, x, z, gr, ziel) {
  const q = g.neigung(x, z), l = q.steil || 1, nx = -q.x / l, nz = -q.z / l, r = zufall(Math.round(x * 97 + z * 31) >>> 0), gruen = ['#6a9c4e', '#78a854', '#5f9148'];
  for (const [vor, seit, form, k] of [[0.42, 0.1, 'busch', 0.95], [0.2, 0.62, r() < 0.5 ? 'busch' : 'findling', 0.72], [0.3, -0.58, r() < 0.4 ? 'busch' : 'findling', 0.8]]) { const a = vor * gr + 0.1, b = (seit + (r() - 0.5) * 0.24) * gr; ziel.push([form, x + nx * a - nz * b, z + nz * a + nx * b, Math.max(1.25, gr * k * (0.85 + r() * 0.3)), form === 'busch' ? gruen[Math.floor(r() * 3)] : '#a39c92']); }
}
const WEICH = new Set(['sonnenblume', 'weizen', 'schilf', 'margerite', 'mohn', 'glockenblume', 'farn', 'grossblatt', 'helikonie', 'bananenstaude', 'kelp', 'anemone', 'faecher', 'tomatenbusch']), PALMEN = new Set(['palme', 'bambus']);
const BAUKRONEN = new Set(['stadtbaum', 'stadtblock', 'eiche', 'altbaum', 'werkstattbaum', 'stumpfhaus', 'moosast', 'lianenast', 'riesenmango', 'stufentempel', 'tempelbogen', 'becken', 'frostomatturm', 'ferninsel']);
const ERSETZT = new Set(['margerite', 'mohn', 'glockenblume']); // dafür wächst die feinere Wiese (wiese.js)
const UMFELD = { wiese: 'fels', sand: 'fels', schnee: 'fels', fels: 'fels', stein: 'fels', tempel: 'fels', erde: 'erde', ziegel: 'ziegel', heu: 'stroh', blech: 'blech', neon: 'neon' };

// Weiche runde Scheibe unter Figuren: zeigt beim Springen, wo man landet
function scheibe() {
  const g = new THREE.CircleGeometry(0.6, 24); g.rotateX(-Math.PI / 2); const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, vertexShader: 'varying vec2 vP; void main() { vP = position.xz / 0.6; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }', fragmentShader: 'varying vec2 vP; void main() { float a = 1.0 - smoothstep(0.15, 1.0, length(vP)); gl_FragColor = vec4(vec3(0.02, 0.028, 0.02), a * 0.5); }' }); return [g, m];
}
// Warnzeichen am Boden: satter und ein Stück näher zur Kamera, damit weder Hang noch Schneefleck sie verdeckt
// Staub, Rauch, Dampf und Spritzer: runde Tupfer mit weichem Rand und etwas Schatten unten
function puff() { return umbau(new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, depthWrite: false }), 'puff', (sh) => { sh.vertexShader = 'varying vec3 vPuff;\n' + setze(sh.vertexShader, '#include <fog_vertex>', '#include <fog_vertex>\n mat3 mP = mat3(modelViewMatrix);\n #ifdef USE_INSTANCING\n mP = mP * mat3(instanceMatrix);\n #endif\n vPuff = normalize(mP * position);'); sh.fragmentShader = 'varying vec3 vPuff;\n' + setze(sh.fragmentShader, '#include <color_fragment>', '#include <color_fragment>\n { vec3 n = normalize(vPuff); diffuseColor.a *= smoothstep(0.12, 0.85, n.z) * 0.92; diffuseColor.rgb *= mix(vec3(0.8, 0.86, 0.95), vec3(1.0), smoothstep(-0.7, 0.5, n.y)); }'); }); }
function warnung(m) { m.opacity = Math.min(0.88, Math.max(0.74, m.opacity * 1.5)); m.color.setScalar(1.1); m.userData.hell = 1; return umbau(m, 'warnung', (sh) => { sh.vertexShader = setze(sh.vertexShader, '#include <fog_vertex>', '#include <fog_vertex>\n gl_Position = projectionMatrix * vec4(mvPosition.xyz * (1.0 - 0.8 / max(2.4, length(mvPosition.xyz))), 1.0);'); }); }
// Pfütze: klares Wasser mit hellem Saum und laufenden Ringen, damit man sie als Wasser erkennt
const pfuetze = () => umbau(new THREE.MeshStandardMaterial({ transparent: true, roughness: 0.05, metalness: 0, color: '#4fb6d8' }), 'pfuetze', (sh) => { sh.vertexShader = 'varying vec2 vPf;\n' + setze(sh.vertexShader, '#include <begin_vertex>', '#include <begin_vertex>\n vPf = position.xz;'); sh.fragmentShader = 'varying vec2 vPf;\n' + setze(setze(sh.fragmentShader, '#include <common>', '#include <common>\n float gSaum;'), '#include <color_fragment>', '{ float w = atan(vPf.y, vPf.x), r = length(vPf) / (0.93 + sin(w * 3.0) * 0.05 + sin(w * 5.0 + 1.0) * 0.04); gSaum = smoothstep(0.8, 0.93, r) * smoothstep(1.0, 0.95, r); float ring = pow(0.5 + 0.5 * sin(r * 16.0 - hZeit * 2.6), 8.0) * smoothstep(0.1, 0.5, r) * 0.22; diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.92, 0.98, 1.0), min(1.0, gSaum * 0.9 + ring)); diffuseColor.a = mix(0.52, 0.9, gSaum) * smoothstep(1.0, 0.96, r); if (diffuseColor.a < 0.02) discard; }'); });
// Lichtkegel eines Leuchtfeuers: in der Mitte dicht, zum Rand hin weich, sonst sieht man seine Kante quer durchs Bild
const lichtkegel = () => new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, blending: THREE.AdditiveBlending, vertexShader: 'attribute vec4 color; varying vec4 vF; varying vec3 vN, vV; void main() { vF = color; vec4 p = modelViewMatrix * vec4(position, 1.0); vN = normalMatrix * normal; vV = -p.xyz; gl_Position = projectionMatrix * p; }', fragmentShader: 'varying vec4 vF; varying vec3 vN, vV; void main() { float k = abs(dot(normalize(vN), normalize(vV))); gl_FragColor = vec4(vF.rgb * vF.a * k * k * k * smoothstep(0.6, 6.0, length(vV)) * 1.2, 1.0); }' });
// Eisblock um ein gefrorenes Ei: außen helle, dichte Ränder, in der Mitte klar, damit das Gold leuchtet
function eisblock(kristall) { const m = new THREE.MeshStandardMaterial({ vertexColors: true, transparent: true, depthWrite: false, roughness: 0.08, metalness: 0 }); return umbau(m, 'eisblock' + (kristall ? 'k' : ''), (sh) => { sh.vertexShader = 'varying vec3 vEis, vEisP;\n' + setze(sh.vertexShader, '#include <begin_vertex>', 'vEis = normal; vEisP = position;\n#include <begin_vertex>'); sh.fragmentShader = 'varying vec3 vEis, vEisP;\n' + sh.fragmentShader; sh.fragmentShader = setze(sh.fragmentShader, '#include <opaque_fragment>', '{ vec3 o = abs(normalize(vEis)); float r = pow(1.0 - saturate(dot(normal, geometryViewDir)), 1.7), kante = ' + (kristall ? '0.12' : 'smoothstep(0.015, 0.16, 1.0 - max(o.x, max(o.y, o.z)))') + ', frost = smoothstep(0.52, 0.74, texture(hRauschA, vEisP * 0.55).r + kante * 0.12); outgoingLight = outgoingLight * 0.5 + vec3(0.42, 0.74, 1.0) * (0.12 + r * 0.6) + vec3(0.62, 0.84, 1.0) * max(kante * 0.8, frost * 0.35) + reflectedLight.directSpecular; diffuseColor.a = clamp(0.09 + r * 0.5 + kante * 0.5 + frost * 0.2 + dot(reflectedLight.directSpecular, vec3(0.5)), 0.0, 0.94); }\n#include <opaque_fragment>'); }); }
export function createSchoen({ renderer, ultra = false }) {
  richteEin(); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!renderer.extensions.has('OES_texture_float_linear')) console.warn('Grafikchip ohne weiche Höhenkarten');
  const nachbild = createNachbild(renderer, { ultra }), figuren = allstoff({ name: 'figur', defines: { OHNE_SCHNEE: 1 } }), welt = allstoff({ name: 'welt' }); const deko = allstoff({ name: 'deko', defines: { DURCHSICHT: 1 }, alphaToCoverage: true }); const weich = allstoff({ name: 'dekoweich', defines: { DURCHSICHT: 1, WIEGT: '0.035' }, alphaToCoverage: true }), palme = allstoff({ name: 'dekopalme', defines: { DURCHSICHT: 1, WIEGT: '0.013' }, alphaToCoverage: true }), strasse = allstoff({ name: 'strasse', defines: { NASS: 1 } }), sichtstoff = allstoff({ name: 'sicht', defines: { DURCHSICHT: 1, WEIT: '3.6' }, alphaToCoverage: true }), boss = allstoff({ name: 'boss', defines: { OHNE_SCHNEE: 1, DURCHSICHT: 1, WEIT: '1.15', REST: '0.52' }, alphaToCoverage: true }); const wandstein = allstoff({ name: 'wandstein', defines: { DURCHSICHT: 1, NAHWEG: 1, WEIT: '2.2' }, alphaToCoverage: true }); wandstein.userData.bleibt = true; sichtstoff.userData.bleibt = boss.userData.bleibt = true; weich.userData.bleibt = palme.userData.bleibt = strasse.userData.bleibt = deko.userData.bleibt = figuren.userData.bleibt = welt.userData.bleibt = true;
  // Dieselben Stoffe ohne Durchsicht: Die Grafikkarte verwirft Verdecktes, bevor sie es malt. Durchsichtig wird Deko nur, wo sie die Sicht stört
  const dicht = new Map([[deko, allstoff({ name: 'dekod' })], [weich, allstoff({ name: 'dekoweichd', defines: { WIEGT: '0.035' } })], [palme, allstoff({ name: 'dekopalmed', defines: { WIEGT: '0.013' } })]]); for (const m of dicht.values()) m.userData.bleibt = true;
  // Von vorn nach hinten zeichnen, dann Gelände, Ferne und Himmel: was verdeckt ist, kostet fast nichts
  const auge = new THREE.Vector3(), weite = (o) => { if (o.userData.z !== undefined) return o.userData.z; const e = o.matrixWorld.elements; return Math.hypot(e[12] - auge.x, e[13] - auge.y, e[14] - auge.z); };
  const SPAET = { gelaende: 4000, vorland: 5000, himmel: 9000 }; const stufe = (z) => (z < 4 ? 0 : z < 12 ? 1 : z < 26 ? 2 : z < 60 ? 3 : z < 3000 ? 4 : z); // in Zonen, darin nach Stoff: weniger Umschalten
  renderer.setOpaqueSort((a, b) => { const x = weite(a.object), y = weite(b.object); return a.groupOrder - b.groupOrder || stufe(x) - stufe(y) || a.material.id - b.material.id || x - y || a.id - b.id; });
  function reihe(scene, k) { auge.setFromMatrixPosition(k.matrixWorld); scene.traverse((o) => { if (!o.isMesh || o.userData.haufen) return; if (SPAET[o.name]) { o.userData.z = SPAET[o.name]; return; } if (o.parent && o.parent.name === 'ferne') { o.userData.z = 6000; return; } if (o.isSkinnedMesh || (o.matrixAutoUpdate && !o.isInstancedMesh && o.name !== 'welt')) return; const s = o.boundingSphere || o.geometry.boundingSphere; if (s && s.radius < 60) o.userData.z = Math.max(0, Math.hypot(s.center.x - auge.x, s.center.y - auge.y, s.center.z - auge.z) - s.radius) + (o.name === 'laub' ? 0.5 : 0); else if (o.name.startsWith('gras')) o.userData.z = o.name === 'gras0' ? 3 : o.name === 'gras1' ? 16 : 37; }); }
  setzeFigurenMaterial(figuren);
  const laub = { rund: [laubMaterial('rund'), laubTiefe('rund')], nadel: [laubMaterial('nadel'), laubTiefe('nadel')] };

  // ---------- Woraus besteht ein Teil? (von Bau und Maler gerufen) ----------
  let umfeld = null, sammeln = null, thema = '', blume = false, rasen = null;
  const _p = new THREE.Vector3(), _c = new THREE.Color(), HOLZIG = new Set(['BoxGeometry', 'ExtrudeGeometry']);
  function artFuer(farbe, geo, wunsch) {
    if (wunsch !== undefined && ART[wunsch] !== undefined) return ART[wunsch]; let a = artAus(farbe, umfeld); const h = {}; if (a === ART.holz && geo.type === 'CylinderGeometry' && geo.parameters.height < geo.parameters.radiusTop * 0.55) a = ART.erde; if (a === ART.holz && blume) a = ART.erde; if (a === ART.holz && geo.type === 'SphereGeometry' && geo.parameters.radius > 0.33) a = ART.erde; // runde braune Scheiben sind Blütenmitten, kein Holz
    _c.set(farbe).getHSL(h, THREE.SRGBColorSpace);
    if (thema === 'stadt' && h.s > 0.8 && h.l > 0.5 && ((h.h > 0.46 && h.h < 0.56) || (h.h > 0.83 && h.h < 0.94))) return ART.licht;
    if (a === ART.matt && h.s > 0.5 && (h.h < 0.05 || h.h > 0.93) && h.l < 0.68) a = HOLZIG.has(geo.type) ? ART.holz : ART.haut;
    if (thema === 'garten' && a === ART.stein && umfeld === 'fels' && h.s > 0.2 && h.h < 0.12) a = ART.lehm; // Lehmwände der Hochbeete
    if (geo.type === 'DodecahedronGeometry' && a !== ART.eis && a !== ART.laub) a = ART.stein; return a;
  }
  const spuren = createSpuren(renderer);
  setzeKunst({
    schwung: createSchwung(), portal: portalStoff, fels, felsturm, scheibe: scheibe(),
    schweisse, gemuese, innen: true, block: (stil) => blockStil(thema, stil), eisblock, warnung, puff, pfuetze, lichtkegel, boss, deckend: /^(ye-(schnee)?ball|pe-(rakete|wasser|fass|boje|kanone)|kartoffel|riesenkuerbis|ro-(ball|kapsel|schnee)|af-(mango|platte|korb)|warmesei)$/, // Geschosse und Bretter bleiben immer deckend: Man muss sie sehen
   
    fertig(mesh, wurzel) { schweisse(mesh.geometry, mesh.userData.rollen || []); const f = baueFell(mesh, { schalen: ultra ? 22 : 14 }); if (f) wurzel.add(f); },
    figur(geo, g, art, sk) { const a = art.stoff !== undefined ? ART[art.stoff] : artFuer(art.farbe, geo); return ortVorher(g, a, sk) || a; },
    figurDanach(g, o) { return typeof o === 'number' ? ortNachher(g, o) : o; },
    vorher(m, geo, g, farbe, opt, sk) { const laubig = opt.art === 'krone', a = laubig ? ART.laub : artFuer(farbe, geo, opt.art); if (laubig) bauMaler = m; let krone = null; if (sammeln || laubig) { const P = geo.parameters || {}; if ((laubig || sammeln === 'kugel') && geo.type === 'SphereGeometry' && P.radius * Math.max(sk[0], sk[2]) > 0.4 && sk[1] > 0.41 && P.thetaLength > 3 && a !== ART.holz) krone = { art: 'kugel', r: P.radius * Math.max(sk[0], sk[2]), h: P.radius * sk[1] }; if (sammeln === 'kegel' && geo.type === 'ConeGeometry' && P.radius > 0.3) krone = { art: 'kegel', r: P.radius, h: P.height, schnee: _c.set(farbe).getHSL({}).l > 0.8 }; }
      const P = geo.parameters || {}, flach = rasen && a === ART.laub && !krone ? (geo.type === 'BoxGeometry' && P.height < 0.12 ? 'kasten' : geo.type === 'CylinderGeometry' && P.height < 0.36 && P.radiusTop > 1 && sk[0] === sk[2] ? 'scheibe' : null) : null;
      return { flach, o: ortVorher(g, krone ? ART.laub : a, sk, m.f), a: krone ? ART.laub : a, krone }; },
    nachher(m, g, e, farbe) {
      g.setAttribute('ort', new THREE.BufferAttribute(e.o || ortNachher(g, e.a), 4)); const k = e.krone; if (!k) { if (rasen && e.flach) { g.computeBoundingBox(); const b = g.boundingBox; if (b.max.x - b.min.x > 1.5 && b.max.z - b.min.z > 1.5) rasen.push({ x: (b.min.x + b.max.x) / 2, y: b.max.y, z: (b.min.z + b.max.z) / 2, b: b.max.x - b.min.x, t: b.max.z - b.min.z, r: e.flach === 'scheibe' ? (b.max.x - b.min.x) / 2 : 0, farbe }); g.boundingBox = null; } return; } if (m.f !== 1) { k.r *= m.f; k.h *= m.f; } g.computeBoundingBox(); g.boundingBox.getCenter(_p); k.x = _p.x; k.y = _p.y; k.z = _p.z; k.farbe = new THREE.Color(farbe); (m.kronen = m.kronen || []).push(k);
      const p = g.attributes.position.array, c = g.attributes.color.array; for (let i = 0; i < p.length; i += 3) { for (let j = 0; j < 3; j++) { const q = j ? (j === 1 ? k.y : k.z) : k.x; p[i + j] = q + (p[i + j] - q) * 0.86; } c[i] *= 0.74; c[i + 1] *= 0.8; c[i + 2] *= 0.7; } // Innenkugel: kleiner und dunkler, davor sitzen die Zweige
    },
    fuege(teile, n) { const o = new Float32Array(n * 4); let i = 0; for (const t of teile) { const a = t.attributes.ort, z = t.attributes.position.count; if (a) o.set(a.array, i * 4); else for (let j = 0; j < z; j++) o[(i + j) * 4 + 3] = 1; i += z; } return new THREE.BufferAttribute(o, 4); },
  });

  const arbeit = { nah: 0, fern: 0, scheibe: 0, bewegt: 0, sammeln: 0, get formen() { return eingetroffen(); } }; let jetzt = null, bauMaler = null; const vorab = new WeakSet(); // die Welt, die gerade gezeichnet wird
  // Schattenkarten einzeln zeichnen: Dazwischen tauscht die Welt aus, was Schatten wirft (schattenBild)
  { const karte = renderer.shadowMap, male = karte.render; karte.render = function (lichter, scene, camera) { if (!jetzt || !lichter.length || jetzt.scene !== scene) { male.call(karte, lichter, scene, camera); return; } for (const l of lichter) { if (!l.shadow.needsUpdate && !l.shadow.autoUpdate) continue; const i = jetzt.licht.indexOf(l), nur = () => male.call(karte, [l], scene, camera); if (i < 0) nur(); else jetzt.schattenBild(i, nur, (was) => male.call(karte, [l], was, camera)); } }; }
  const schoen = {
    nachbild, figuren, ultra, ART, offen: wartend, arbeit, // arbeit: Zähler für den Flugschreiber (?flug=1)
    zeichne(scene, camera, haelften, vorKamera) {
      // Beim ersten Bild einer Welt alle Stoffe übersetzen lassen, auch die gerade unsichtbaren (verdeckende Deko). Sonst stünde das Bild später mitten im Spiel über eine Sekunde
      if (jetzt && jetzt.scene === scene && !vorab.has(scene)) { vorab.add(scene); nachbild.vorab(scene, camera); }
      nachbild.zeichne(scene, camera, haelften, (k, i, geteilt) => { k.updateMatrixWorld(); if (jetzt) jetzt.vorKamera(k, i, geteilt); if (vorKamera) vorKamera(k); }, jetzt && jetzt.licht); if (!haelften) nachbild.raeume(); },
    welt(level, th, scene) {
      // Zimmerwände sind nur innen da: Dort werfen die Vorderseiten Schatten, die Sonne kommt durch die Wand
      const S = stimmungFuer(level), C = (f) => new THREE.Color(f); if (S.nebel) th = { ...th, nebel: [S.nebel, ...th.nebel.slice(1)] }; if (S.richtung) th = { ...th, licht: { ...th.licht, richtung: S.richtung } }; if (S.licht) th = { ...th, licht: { ...th.licht, ...S.licht } }; const innen = S.himmel.art === 'innen'; for (const m of [welt, strasse, ...dicht.values()]) m.shadowSide = THREE.FrontSide; // mit den Rückseiten bliebe am Fuß von Steinen ein heller Saum
      let raum = null, see = null, kate = null, lichter = null; const laternen = [], hoefe = [], fuesse = []; const L = th.licht; thema = level.thema || 'hof'; umfeld = null; sammeln = null;
      const himmel = baueHimmel(renderer, S, th, { ultra }), richtung = himmel.richtung; scene.add(himmel.mesh); scene.environment = himmel.umgebung.texture; scene.environmentIntensity = S.umgebung;
      scene.fog = new THREE.Fog(th.nebel[0], th.nebel[1], th.nebel[2] * S.sicht);
      const halb = new THREE.HemisphereLight(L.himmel, L.boden, L.rund * S.rund), schattig = th.schatten !== false || S.himmel.art === 'innen';
      const licht = [0, 1].map((i) => { const s = new THREE.DirectionalLight(L.sonne, i ? 0 : L.staerke * S.sonne), k = s.shadow.camera, w = i ? FERN : NAH; s.castShadow = schattig; s.shadow.mapSize.setScalar(i ? 2048 : ultra ? 4096 : 2048); k.left = k.bottom = -w; k.right = k.top = w; k.near = 1; k.far = i ? 260 : 130; s.shadow.bias = i ? -0.0006 : -0.0004; s.shadow.normalBias = i ? 0.09 : 0.022; s.shadow.autoUpdate = false; s.shadow.needsUpdate = true; s.shadow.intensity = 1; scene.add(s, s.target); return s; }); scene.add(halb);
      const E = nachbild.einstellung, N = S.nachbild, werte = { ao: 1, strahlen: 0.05, schein: 0.5, schwelle: 1.45, unschaerfe: 0.55, unscharfAb: 70, belichtung: 1.06, saettigung: 1.08, kontrast: 1.04, rand: 0.1, strahlenweit: 45, strahlenmuster: 0, spiegel: S.nass || (level.wasser || []).some((w) => !w.unsichtbar) ? 1 : 0, ...N }; delete werte.tief; delete werte.hell; delete werte.strahlenfarbe;
      if (S.fern.length) { const f = baueFerne(S, th.nebel[0]); scene.add(f); }
      let gel = null, boden = null, bodenbild = null, gelBild = null, gras = null, maske = null, wasser = null, faelle = null, zeit = 0, bildNr = 0; const haufen = [], baeume = []; const spiel = [], blockflaechen = [], kronennetze = [], bereich = new THREE.Vector4(0, 0, 0, 0), punkte = [], sonnenfarbe = new THREE.Color(L.sonne).multiplyScalar(L.staerke * S.sonne), eigene = [];
      let nass = -999; for (const w of level.wasser || []) if (!w.unsichtbar) nass = Math.max(nass, w.y); const getaucht = !!level.unterwasser || S.himmel.art === 'wasser'; if (getaucht || level.thema === 'stadt') nass = -999; /* in der Stadt steht Wasser hoch oben auf Dächern: Darunter ist nichts nass */
      const rechts = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), richtung).normalize(), auf = new THREE.Vector3().crossVectors(richtung, rechts);
      // Ferner Schatten: Im geteilten Bild hat jede Hälfte ihre eigene Karte, sonst müssten beide jedes Bild neu gezeichnet werden
      const ablage = [0, 1].map(() => ({ map: null, matrix: new THREE.Matrix4(), ort: '', nr: -99 })); let halb2 = 0, nahW = NAH;
      function naheFlaeche(w) { if (w === nahW) return; nahW = w; const k = licht[0].shadow.camera; k.left = k.bottom = -w; k.right = k.top = w; k.updateProjectionMatrix(); }
      function haelfte(i) { if (i === halb2) return; const s = licht[1].shadow, a = ablage[halb2], b = ablage[i]; a.map = s.map; a.matrix.copy(s.matrix); s.map = b.map; s.matrix.copy(b.matrix); halb2 = i; }
      function richte(i, x, y, z) { // Schattenfläche in ganzen Bildpunkten verschieben: Kanten flimmern nicht
        const s = licht[i], w = i ? FERN : nahW, r = w * 2 / s.shadow.mapSize.x; _p.set(x, y, z); const st = i ? r * 48 : r, a = Math.round(_p.dot(rechts) / st) * st, b = Math.round(_p.dot(auf) / st) * st, c = _p.dot(richtung); _p.set(0, 0, 0).addScaledVector(rechts, a).addScaledVector(auf, b).addScaledVector(richtung, c);
        s.target.position.copy(_p); s.position.copy(_p).addScaledVector(richtung, i ? 130 : 65); s.target.updateMatrixWorld(); s.updateMatrixWorld(); if (i) { const k = a + '|' + b, l = ablage[halb2]; if (k === l.ort && bildNr - l.nr < 20) return; l.ort = k; l.nr = bildNr; } s.shadow.needsUpdate = true;
      }
      const fern = ALT.has('schatten') ? null : baueFernschatten({ renderer, scene, licht: licht[1], weite: FERN, rechts, auf, richtung, haufen, zaehler: arbeit, dazwischen: (_, los) => { const zurueck = groeber(1); los(); for (const [m, g] of zurueck) m.geometry = g; } });
      const spurArt = S.boden === 'schnee' || S.boden === 'sand' ? S.boden : 'gras'; let klein = null, wiese = null, schwarm = null, felle = []; bauMaler = null;
      function streue(offen) { // lose Blätter und Kleinkram: in Häufchen, nie auf Eiern, Türen oder Figuren
        const g = gel, wichtig = []; for (const v of Object.values(level)) if (Array.isArray(v)) for (const o of v) if (o && typeof o.x === 'number' && typeof o.z === 'number') wichtig.push(o); const haufen = [];
        const arena = level.boss ? [level.boss.x || 0, level.boss.z || 0, 13] : null, punkt = (r, rand, x, z) => { if (arena && rand > 0.1 && Math.hypot(x - arena[0], z - arena[1]) < arena[2]) return null; const h = offen(x, z); if (h === -Infinity) return null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (Math.abs(offen(x + a * Math.max(rand, 0.15), z + b * Math.max(rand, 0.15)) - h) > 0.3) return null; if (rand > 0.1) for (const o of wichtig) if (Math.hypot(o.x - x, o.z - z) < 1.5) return null; return { x, y: h, z }; };
        klein = baueKleinkram(thema, { arena: !!level.boss, scene, material: welt, ultra, hoehe: offen, orte(r, rand) { for (let i = 0; i < 12; i++) { let x, z; if (haufen.length > 14 && r() < 0.75) { const h = haufen[Math.floor(r() * haufen.length)], w = r() * 6.28, l = Math.sqrt(r()) * 2.2; x = h.x + Math.sin(w) * l; z = h.z + Math.cos(w) * l; } else { x = g.x0 + r() * (g.x1 - g.x0); z = g.z0 + r() * (g.z1 - g.z0); } const p = punkt(r, rand, x, z); if (p) { if (haufen.length < 60) haufen.push(p); return p; } } return null; } });
      }
      // Je weiter weg, desto gröber die Form (stufen.js). Bauten stehen fest, Figuren und Dinge bewegen sich
      let formen = []; const FREMD = /^(ferne|himmel|wasser|vorland|laub|gras|wiese|fell|schwarm|partikel|wetter|gelaende)/, _k = new THREE.Vector3();
      // Leuchtendes und Warnzeichen (MeshBasicMaterial) sind für den Fernseher auf 0 bis 1 gemischt. Neben hellem Sonnenlicht wirken sie matt, deshalb hier heller
      function helle(o) { const m = o.material; if (m.isMeshBasicMaterial && !m.userData.hell) { m.userData.hell = 1; m.color.multiplyScalar(o.name === 'suchlicht' ? 3.4 : m.transparent ? 1.35 : 1.55); if (o.name === 'suchlicht') { m.opacity = 0.92; o.position.y = 0.4; o.matrixAutoUpdate = true; } } }
      function sammleFormen() { arbeit.sammeln++; formen = []; scene.traverse((o) => { if (o.isMesh) helle(o); if (!o.isMesh || o.userData.haufen || FREMD.test(o.name) || (o.parent && o.parent.name === 'ferne') || o.geometry.isInstancedBufferGeometry) return; const g = feine(o.geometry); if (eckenzahl(g) < 900) return; if (!g.userData.stufen) { if (!g.boundingBox) g.computeBoundingBox(); if (!g.boundingSphere) g.computeBoundingSphere(); bestelle(g, { bereiche: o.userData.rollen }); alleFormen.add(g); } if (g.userData.stufen.length > 1) formen.push(o); }); }
      const alleFormen = new Set();
      function stelleFormen(c, grob) { for (const o of formen) { const g = feine(o.geometry); let d; if (o.name === 'welt') { const b = g.boundingBox; d = b.distanceToPoint(c); } else if (o.isInstancedMesh) { const s = g.boundingSphere, a = o.instanceMatrix.array; d = 1e6; for (let i = 0; i < o.count; i++) { const k = i * 16, q = Math.hypot(a[k + 12] - c.x, a[k + 13] - c.y, a[k + 14] - c.z) - (s.radius + s.center.length()) * Math.hypot(a[k], a[k + 1], a[k + 2]); if (q < d) d = q; } d = Math.max(0, d); } else { const s = o.boundingSphere || g.boundingSphere, e = o.matrixWorld.elements; _k.copy(s.center).applyMatrix4(o.matrixWorld); d = Math.max(0, _k.distanceTo(c) - s.radius * Math.hypot(e[0], e[1], e[2])); } o.geometry = fassung(g, stufeFuer(d, o.name === 'welt' ? grob : grob * 0.4)); } // auf Figuren schaut man genauer als auf Bauten
 }
      // Für die Schattenkarte i kurz gröbere Formen einsetzen. Liefert, was danach zurückzutauschen ist
      function groeber(i) { const zurueck = []; for (const o of formen) { zurueck.push([o, o.geometry]); o.geometry = fassung(feine(o.geometry), ultra ? 1 + i : i ? 4 : nahW === NAH ? 2 : 3); } if (!ultra) for (const m of kronennetze) { zurueck.push([m, m.geometry]); m.geometry = m.userData.stufen[1]; } return zurueck; }
      // Steht dieses Stück Deko zwischen Kamera und Figur oder direkt vor der Kamera?
      function stoert(o, b, c) {
        const g = o.g, X = o.e[12], Y = o.e[13], Z = o.e[14], r = Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z) * g + 1.8, u = Y + b.min.y * g, h1 = Y + b.max.y * g, dx = X - c.x, dz = Z - c.z; if (dx * dx + dz * dz < (r + 1.3) * (r + 1.3) && c.y > u - 3 && c.y < h1 + 3) return true;
        for (let i = 0; i < 2 && i < punkte.length; i++) { const p = punkte[i], fx = p.x - c.x, fz = p.z - c.z, l = fx * fx + fz * fz, t = l > 0.01 ? Math.max(0, Math.min(1, (dx * fx + dz * fz) / l)) : 0; if (l > 900) continue; const ex = dx - fx * t, ez = dz - fz * t, h = c.y + (p.y + 0.7 - c.y) * t; if (ex * ex + ez * ez < r * r && h > u - 1.8 && h < h1 + 1.8) return true; }
        return false;
      }
      // Kronen an Bauten: in Feldern von 20 m, jede Krone nur dort, wo sie steht
      function baueBaukronen(alle) { const felder = new Map(); for (const k of alle) { const q = Math.floor(k.x / 20) + ',' + Math.floor(k.z / 20); if (!felder.has(q)) felder.set(q, []); felder.get(q).push(k); } for (const l of felder.values()) { const L1 = zweige(l, { dicht: ultra ? 1.7 : 1.3, wind: 0.01 }), L2 = zweige(l, { dicht: 0.75, gross: 1.32, wind: 0.01 }); eigene.push(L1, L2); const b = new THREE.Mesh(L1, laub.rund[0]); b.customDepthMaterial = laub.rund[1]; b.name = 'laub'; b.castShadow = b.receiveShadow = true; for (const g of [L1, L2]) g.computeBoundingSphere(); b.boundingSphere = L1.boundingSphere; b.userData.stufen = [L1, L2]; b.matrixAutoUpdate = false; scene.add(b); kronennetze.push(b); } }
      spuren.neu();
      const sichtTeile = []; const W = jetzt = {
        S, scene, licht, himmel, werte, schweisse, pflanzen: PFLANZEN, material: S.nass ? strasse : welt, sonne: licht[0], halb, umfeldFuer(stil) { umfeld = UMFELD[stil] || null; }, umfeldBau() { umfeld = null; },
        boden(g, tau) { if (!S.gras.farbe) S.gras.farbe = th.gras || undefined; gel = g; boden = baueBoden(g, S, { unterwasser: getaucht }); bereich.set(g.x0, g.z0, 1 / (g.x1 - g.x0), 1 / (g.z1 - g.z0)); void tau; return boden.material; },
        sicht(x, y, z, w, f) { const m = new Maler().ab(x, y, z, w, f); sichtTeile.push(m); return m; }, // Teile, die sich auflösen, wenn sie die Figuren verdecken
        blockGras(f) { if (S.gras.farbe && thema === 'stadt') f = { ...f, farbe: S.gras.farbe }; if (S.boden === 'gras' || thema === 'pirat' || thema === 'stadt') blockflaechen.push(f); },
        vorBau(art, m) { sammeln = BAUKRONEN.has(art) ? 'kugel' : null; rasen = blockflaechen; bauMaler = m; }, nachBau() { sammeln = null; rasen = null; },
        vorDeko(art) { blume = art === 'sonnenblume'; sammeln = KRONEN.has(art) ? 'kugel' : TANNEN.has(art) ? 'kegel' : null; umfeld = null; },
        // Nur fürs Auge: Felsen am Hang stecken tief genug, damit unten nichts übersteht, Sonnenblumen schauen zu dem, der ins Level kommt
        dekoOrt(art, x, y, z, g, w) {
          if (art === 'sonnenblume') { const b = ((level.start || {}).blick === undefined ? 180 : level.start.blick) * Math.PI / 180; if (-(Math.sin(w) * Math.sin(b) + Math.cos(w) * Math.cos(b)) < -0.15) w += Math.PI; }
          else if ((art === 'brocken' || art === 'stein') && gel && Math.abs(gel.hoehe(x, z) - y) < 0.12) { const n = gel.neigung(x, z), s = n.steil || 0; y -= g * (0.1 + (art === 'stein' ? 0.45 : 0.85) * Math.min(1.1, s)); if (s > 1) { const q = g * Math.min(1, s - 1) * 0.8 / s; x += n.x * q; z += n.z * q; } }
          else if (gel && (art === 'waldriese' || art === 'urwaldriese' || art === 'waldbaum')) { let t = y; for (let i = 0; i < 8; i++) { const h = gel.hoehe(x + Math.sin(i * 0.785) * g * 1.3, z + Math.cos(i * 0.785) * g * 1.3); if (Number.isFinite(h)) t = Math.min(t, h); } y -= Math.min(g * 1.1, (y - t) * 0.8); } // Bäume an der Kante: Die Wurzeln reichen bis in den Boden
          return [x, y, z, g, w];
        },
        // Deko einer Art. Bäume bekommen Laub. Was davon wann gezeichnet wird, steht in haufen.js
        deko(art, m, liste, matrix) {
          sammeln = null; blume = false; if (ERSETZT.has(art)) return; if (gel && S.hangwald && S.hangwald[art]) { const neu = hangwald(gel, S.hangwald, art); liste = liste.concat(neu); for (const [x, y, z, gr] of neu) fussbewuchs(gel, x, z, gr, fuesse); } /* Büsche und Steine am Stamm: Der Baum steht fest im Hang */ if (S.laternen) { if (art === 'holzlaterne') for (const o of liste) { _p.set(0.55, 1.95, 0).applyMatrix4(matrix(o)); laternen.push({ lampe: 1, x: _p.x, y: _p.y, z: _p.z, r: S.laternen.r, gr: S.laternen.hof, k: S.laternen.k, kh: S.laternen.kh, farbe: S.laternen.farbe }); } else if (S.laternen.pilze && art === 'leuchtpilz') for (const o of liste) { const e = matrix(o).elements, g = Math.hypot(e[0], e[1], e[2]); hoefe.push({ x: e[12], y: e[13] + 0.7 * g, z: e[14], r: 1, gr: 1.5 * g, k: S.laternen.pilze, farbe: '#4fe0d0' }); } } const kronen = m.kronen, geo = m.geometrie(); schweisse(geo); let blaetter = null;
          if (kronen) { const [material, tiefe] = laub[TANNEN.has(art) ? 'nadel' : 'rund'], stufen = [zweige(kronen, { dicht: ultra ? 1.8 : 1.4, wind: 0.014 }), zweige(kronen, { dicht: 0.8, gross: 1.32, wind: 0.014 })]; eigene.push(...stufen); blaetter = { material, tiefe, stufen }; }
          if (KRONEN.has(art) || TANNEN.has(art)) for (const o of liste) { const e = matrix(o).elements; baeume.push([e[12], e[14], -0.3]); } const durch = WEICH.has(art) ? weich : PALMEN.has(art) ? palme : deko; const M = liste.map((o) => matrix(o).clone()), kante = gel && WURZELN.has(art) ? M.filter((q) => { const e = q.elements, g = Math.hypot(e[0], e[1], e[2]); for (let i = 0; i < 12; i++) { const h = gel.hoehe(e[12] + Math.sin(i * 0.524) * g * 1.7, e[14] + Math.cos(i * 0.524) * g * 1.7); if (h < e[13] - 0.9 * g) return true; } return false; }) : [], baue = (matrizen, geo) => { if (matrizen.length) haufen.push(baueHaufen({ scene, art, geo, matrizen, durch, dicht: dicht.get(durch), laub: blaetter, ultra, stoert, eigene })); }; const schlank = kante.length ? geo.clone() : null; baue(M.filter((q) => !kante.includes(q)), geo); if (schlank) { const p = schlank.attributes.position; for (let i = 0; i < p.count; i++) { const y = p.getY(i); if (y > 2.8) continue; const r = Math.hypot(p.getX(i), p.getZ(i)), f = (r > 0.9 ? (0.9 + (r - 0.9) * 0.08) / r : 1) * (y < 0 ? Math.max(0.25, 1 + y * 0.5) : 1); p.setXYZ(i, p.getX(i) * f, y, p.getZ(i) * f); } baue(kante, schlank); } /* an der Felskante ragen keine Wurzeln in die Luft */
        },
        wasser(zonen, g, farben) { farben = { ...farben, ...S.wasserfarben }; if (S.wasserbild) zonen = zonen.map((q, i) => ({ ...q, ...S.wasserbild[i] })); wasser = baueWasser(zonen, g, farben, { umgebung: himmel.wuerfel.texture, rund: level.boss && level.boss.becken ? [level.boss.x || 0, level.boss.z || 0, level.boss.becken + 0.05] : null }); return wasser; },
        faelle(teile, farben) { if (S.fallAuf || S.fallWeg) { const [vx, vz, vb] = S.fallWeg || [0, 0, 0]; teile = teile.map((f) => ({ ...f, x: f.x + vx, z: f.z + vz, breite: f.breite + vb, oben: f.oben + (S.fallAuf || 0) })); } faelle = baueFaelle(teile, farben, gel, S.fallWeit); if (gel) { // Steine fassen den Anfang ein. Kommt das Wasser mitten aus der Wand, liegen auch darüber welche: eine Quelle
          umfeld = 'fels'; const m = new Maler(), F = gel.felsFarben; let n = 0; for (const f of teile) { const w = (f.dreh || 0) * Math.PI / 180, h = gel.hoehe(f.x - Math.sin(w) * 1.6, f.z - Math.cos(w) * 1.6), b = f.breite; if (h < f.oben - 0.7) continue; n++; m.ab(f.x, f.oben, f.z, w, 1); for (const s of [-1, 1]) { m.brocken(0.62, F[0], [s * (b / 2 + 0.16), -0.2, 0.1], [1, 0.9, 1], [0.2, s, 0.1]); m.brocken(0.42, F[1], [s * (b / 2 + 0.28), -0.85, 0.2], [1, 1.1, 0.9], [0.4, s * 2, 0]); } if (h > f.oben + 0.5) for (let i = 0; i < 4; i++) m.brocken(0.5 + (i % 2) * 0.16, F[i % 2], [(i / 3 - 0.5) * b * 0.84, 0.32 + (i % 2) * 0.1, 0.12], [1.25, 0.8, 1], [0.2 * i, i, 0.1]); m.ab(); }
          umfeld = null; if (n) { const q = new THREE.Mesh(schweisse(m.geometrie()), welt); q.name = 'quellsteine'; q.castShadow = q.receiveShadow = true; q.matrixAutoUpdate = false; scene.add(q); eigene.push(q.geometry); } } return faelle; },
        // Nach allem Festen: Karten für Gras und Rücklicht. frei(x, z): wächst hier etwas?
        schliesse(mesh, frei, offen) {
          for (const m of sichtTeile) { const n = new THREE.Mesh(schweisse(m.geometrie()), sichtstoff); n.name = 'sicht'; n.receiveShadow = true; /* kein Schatten: Er bliebe liegen, wenn sich das Teil auflöst */ n.matrixAutoUpdate = false; scene.add(n); eigene.push(n.geometry); }
          umfeld = null; if (innen) raum = baueInnen({ level, scene, material: welt, richtung, schweisse }); if (!innen) { const g = gel; let b = g ? [g.x0, g.z0, g.x1, g.z1] : null; if (!b) { const k = new THREE.Box3().setFromObject(scene); b = [Math.max(-90, k.min.x), Math.max(-90, k.min.z), Math.min(90, k.max.x), Math.min(90, k.max.z)]; } schwarm = baueSchwarm(thema, { scene, bereich: b, boden: (x, z) => (g ? g.hoehe(x, z) : 0), ultra }); }
          if (bauMaler && bauMaler.kronen) baueBaukronen(bauMaler.kronen); if (!gel) { if (blockflaechen.length) { gras = baueGras(null, S, null, { ultra }); gras.aufBloecken(blockflaechen); scene.add(gras.mesh); wiese = baueWiese(S, { gelaende: null, ultra, scene, bloecke: blockflaechen }); } return; } let vorland = null; if (S.vorland !== 0 && S.himmel.art === 'wolken') scene.add(vorland = baueVorland(S, th.nebel[0], gel, S.vorland || S.gras.farbe || th.gras || '#8fb85a')); streue(offen); if (S.zier) { const breit = new Maler(), nichts = () => ({}), wo = (x, z) => { const h = gel.hoehe(x, z); return Number.isFinite(h) ? h : vorland ? vorland.userData.hoehe(x, z) : 0; }, k = new Proxy({ zuf: () => 0.5, hoehe: wo }, { get: (o, n) => o[n] || nichts }); const fest = new Maler(); for (const d of S.zier) { const m = DUENN.has(d.art) ? fest : breit; m.ab(d.x || 0, (d.y ?? wo(d.x || 0, d.z || 0)) - 0.1 + (d.auf || 0), d.z || 0, (d.dreh || 0) * Math.PI / 180, d.gr || 1); ZIER[d.art](m, d, k); } for (const [m, stoff] of [[breit, wandstein], [fest, welt]]) { if (!m.t.length) continue; m.ab(); const q = new THREE.Mesh(schweisse(m.geometrie()), stoff); q.name = 'zier'; q.castShadow = q.receiveShadow = true; q.matrixAutoUpdate = false; scene.add(q); eigene.push(q.geometry); } } let steine = null; if (S.simse) { umfeld = 'fels'; steine = baueSimse(S.simse, { gelaende: gel, level, baeume, scene, material: wandstein, schweisse, eigene }).steine; umfeld = null; }
          const g = gel, w = Math.round((g.x1 - g.x0) / (level.gelaende.raster || 1)) + 1, h = g.hoehen.length / w, d = new Float32Array(w * h * 4); for (let i = 0; i < w * h; i++) { d[i * 4] = g.hoehen[i]; d[i * 4 + 3] = 1; }
          gelBild = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); gelBild.minFilter = gelBild.magFilter = THREE.LinearFilter; gelBild.needsUpdate = true; bodenbild = boden.backe(renderer, mesh);
           if (S.gras.grund === 'gruen') { const p = mesh.geometry.attributes.position, c = mesh.geometry.attributes.color, wg = mesh.geometry.attributes.weg, q = new Float32Array(w * h).fill(0), ras = level.gelaende.raster || 1; for (let i = 0; i < p.count; i++) { const k = Math.round((p.getZ(i) - g.z0) / ras) * w + Math.round((p.getX(i) - g.x0) / ras); q[k] = c.getY(i) > c.getX(i) * 1.06 && c.getY(i) > c.getZ(i) * 1.3 && wg.getX(i) > 0.3 ? 1 : 0; } frei = (x, z) => { const a = (x - g.x0) / ras, b = (z - g.z0) / ras, i = Math.min(w - 2, Math.floor(a)), j = Math.min(h - 2, Math.floor(b)), u = a - i, v = b - j; return (q[j * w + i] * (1 - u) + q[j * w + i + 1] * u) * (1 - v) + (q[(j + 1) * w + i] * (1 - u) + q[(j + 1) * w + i + 1] * u) * v > 0.5 && offen(x, z) !== -Infinity; }; }
         wiese = baueWiese(S, { gelaende: gel, frei: frei || ((x, z) => gel.istFrei(x, z, 0.05) && offen(x, z) !== -Infinity), offen, ultra, scene, bloecke: blockflaechen, steine, fuesse, wasserY: (x, z) => { for (const q of level.wasser || []) if (!q.unsichtbar && Math.abs(x - q.x) < q.breite / 2 && Math.abs(z - q.z) < q.tiefe / 2) return q.y; return null; } });
          if (frei) { maske = baueMaske(g, frei); gras = baueGras(g, S, maske, { ultra }); gras.aufBloecken(blockflaechen); scene.add(gras.mesh); } else if (blockflaechen.length) { maske = baueMaske(g, () => false, 4); gras = baueGras(g, S, maske, { ultra }); gras.aufBloecken(blockflaechen); scene.add(gras.mesh); }
        },
        dazu(fn) { spiel.push(fn); },
        // Nordlicht: Himmel, Dunst und Licht kommen dort vom Wetter (dinge_nordsee.js). s: Sturm, n: Nacht, q: drinnen (je 0 bis 1)
        eigenerHimmel(kugel) { himmel.mesh.visible = false; scene.add(kugel); },
        // Das große Meer und die Lichter von Kate und Laternen. bild(dt, O, P): O ist das Wetter-Ding (sturm, nacht, licht, regnet), P die Farben des Augenblicks
        nordsee(meer, himmelU, hoehe) {
          see = baueNordmeer(meer, himmelU, hoehe, { scene, ultra }); const lat = []; for (const d of level.deko || []) if (d.art === 'holzlaterne') for (const [x, z] of d.orte) lat.push({ x, y: hoehe(x, z) + 2.1, z, r: 9, gr: 1.6, k: 1.5 });
          return { bild(dt, O, P) {
            if (!lichter && kate) { const K = kate, l = (x, y, z, r, gr, k, farbe, hof, kh) => ({ x: K.x + x, y: K.y + y, z: K.z + z, r, gr, k, farbe, hof: hof && [K.x + hof[0], K.y + hof[1], K.z + hof[2]], kh }); lichter = baueLichter(scene, [l(-1.6, 1.7, 4.8, 13, 1.5, 2.7, undefined, [-1.6, 1.7, 3.7], 1), l(-5.4, 1.7, -0.7, 11, 1.5, 2.4, undefined, [-4.6, 1.7, -0.7], 1), l(2.5, 1.5, 5.0, 13, 1.7, 3.0, undefined, [2.45, 1.4, 3.5], 1), l(-0.7, 2.4, 1.6, 6.5, 0.01, 2.0, '#ffd09a'), ...lat, l(5.2, 1.7, 0.9, 8, 1.4, 1, undefined, [4.6, 1.7, 0.9]), l(-4.5, 4.35, 0, 1, 1, 0.8), l(4.5, 4.35, 0, 1, 1, 0.8), l(-0.7, 1.7, -3.9, 1, 2.3, 0.9), { x: 27, y: 14.4, z: -74, r: 1, gr: 8, k: 1.5, farbe: '#ffc26a' }, { x: 27, y: 14.45, z: -74, r: 1, gr: 1.7, k: 7, farbe: '#ffd890' }]); } /* zuletzt das Leuchtfeuer der Insel */
            see.bild(dt, O.regnet); { const ruhig = (1 - O.sturm) * (1 - O.nacht); himmelU.oben.value.lerp(_c.set('#6d91a3'), 0.62 * ruhig); himmelU.hell.value.lerp(_c.set('#fbf6ea'), 0.7 * ruhig); himmelU.dunkel.value.lerp(_c.set('#9aabb6'), 0.5 * ruhig); himmelU.decke.value -= 0.1 * ruhig; himmelU.licht.value *= 1.12; } { const m = O.regen.mesh.material; if (!m.userData.fein) { m.userData.fein = 1; m.vertexShader = m.vertexShader.replace('0.006 + 0.0011', '0.0028 + 0.0008'); m.needsUpdate = true; } O.regen.U.staerke.value *= 0.8; } const dunkel = 0.25 + 0.9 * O.sturm * (1 - O.nacht) + 1.25 * O.nacht; if (lichter) lichter.bild(dunkel); if (kate) { const u = kate.innen.material.uniforms; u.flacker.value = 0.82 + (kate.innen.material.color.r - 0.94) * 4; u.draussen.value.copy(P.unten).multiplyScalar(0.75 * (1 - O.nacht)); if (O.licht > 0) { _c.setRGB(0.08, 0.55, 0.34).multiplyScalar(O.licht * 0.8); u.draussen.value.add(_c); } }
          } };
        },
        flamme: flammenStoff,
        kate(K) { K.scheibe.material = scheibenStoff(K.scheibe.material, K.breite, K.hoehe); K.innen.material.dispose(); K.innen.material = zimmerStoff(LAMPE, OFEN); K.innen.material.color = new THREE.Color(); kate = K; },
        wetter(s, n, q) { if (n > 0) { halb.color.lerp(_c.set('#4fe0a0'), 0.55 * n * (1 - q)); licht[0].color.lerp(_c.set('#7fe8c0'), 0.6 * n * (1 - q)); } halb.intensity *= S.rund * (1 + 1.0 * n); licht[0].intensity *= S.sonne; scene.environmentIntensity = S.umgebung * (1 - 0.42 * s) * (1 - 0.2 * n) * (1 - 0.4 * q); },
        bild(t, dt, pkt, tau) {
          zeit = t; bildNr++; G.hZeit.value = t; G.hWind.value.z = S.wind; G.hSonne.value.copy(richtung); G.hSonnenfarbe.value.copy(licht[0].color).multiplyScalar(licht[0].intensity); G.hRueck.value = gel ? S.rueck : 0; if (bodenbild) { G.hBodenbild.value = bodenbild.texture; G.hGelaende.value = gelBild; } G.hBereich.value.copy(bereich); G.hWolken.value.set(S.wolkenschatten, 0.011, 0.5, 0); G.hDunst.value.fromArray(S.dunst); G.hNass.value = S.nassBis === undefined ? nass : S.nassBis; G.hFleck.value = S.flecken; if (tau) G.hTau.value.copy(tau); else G.hTau.value.w = 0;
          STOFF_U.uGlut.value = S.glut; STOFF_U.uGold.value = S.gold; STOFF_U.uFernklar.value = S.fernklar || 1; STOFF_U.uLaubton.value.setRGB(...S.laubton); G.hKlar.value.fromArray(S.klar); if (S.tiefe) { const c = _c.set(S.tiefe); G.hTiefe.value.set(c.r, c.g, c.b, 1); } else G.hTiefe.value.w = 0; G.hInnen.value = raum ? raum.hell : kate || laternen.length ? 1 : 0; if (raum) G.hNass.value = -999; STOFF_U.uMoos.value = S.moos; STOFF_U.uNetz.value = getaucht ? 1 : 0; STOFF_U.uMoosfarbe.value.set(S.moosfarbe); Object.assign(E, werte); E.tief.set(N.tief || '#ffffff'); E.hell.set(N.hell || '#ffffff'); E.strahlenfarbe.set(N.strahlenfarbe || L.sonne);
          punkte.length = 0; for (const p of pkt) punkte.push(p); const F = G.hFigur.value; for (let i = 0; i < FIGUREN; i++) { const p = punkte[i]; if (p) F[i].set(p.x, p.y, p.z, p.r || 0.42); else F[i].set(0, -999, 0, 0.4); }
          if (W.koerper && punkte.length) { const p = punkte[0]; let n = punkte.length; for (const g of W.koerper) { if (n >= FIGUREN) break; if (!g.an || Math.abs(g.x - p.x) > 16 || Math.abs(g.z - p.z) > 16) continue; F[n++].set(g.x, g.y, g.z, 0.5); } }
          if (laternen.length) { if (!lichter) lichter = baueLichter(scene, laternen.concat(hoefe), 7.5); lichter.bild(1, punkte[0]); } himmel.bild(t); for (const f of spiel) f(t, dt); if (klein) klein.bild(t, dt, punkte); if (schwarm) schwarm.bild(t, dt, punkte); if (gel) spuren.bild(dt, punkte, spurArt); else G.hSpurOrt.value.w = 0; if (bildNr % 30 === 1) { sammleFormen(); felle = []; scene.traverse((o) => { if (o.userData.fell) felle.push(o); }); }
        },
        // Vor jedem Durchlauf (beim geteilten Bild je Hälfte): Schatten um die Figur dieser Hälfte, Gras und Laub für diese Kamera
        vorKamera(k, i, geteilt) {
          naheFlaeche(geteilt && !ultra ? NAH2 : NAH);
          const c = k.position; k.getWorldDirection(_p); const bx = _p.x, by = _p.y, bz = _p.z; let best = null, d0 = 1e9; for (const p of punkte) { const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, l = Math.hypot(dx, dy, dz), vorn = (dx * bx + dy * by + dz * bz) / Math.max(l, 0.01); const w = l * (vorn > 0.5 ? 1 : 3); if (w < d0) { d0 = w; best = p; } }
          if (best && d0 < 26) { let x = best.x, y = best.y, z = best.z; if (punkte.length > 1) { const o = punkte[0] === best ? punkte[1] : punkte[0]; if (Math.hypot(o.x - x, o.z - z) < 10) { x = (x + o.x) / 2; y = (y + o.y) / 2; z = (z + o.z) / 2; } } richte(0, x + bx * 2.5, y, z + bz * 2.5); } else richte(0, c.x + bx * 9, c.y + by * 9, c.z + bz * 9);
          haelfte(i); if (fern) { const q = Math.hypot(bx, bz) || 1; fern.wunsch(i, c.x + bx / q * 38, best ? best.y : c.y - 4, c.z + bz / q * 38); } else if ((bildNr + i) % 2 === 0 || bildNr < 4 || !licht[1].shadow.map) { const y = best ? best.y : c.y - 4, q = Math.hypot(bx, bz) || 1; richte(1, c.x + bx / q * 38, y, c.z + bz / q * 38); }
          reihe(scene, k); for (const h of haufen) h.fuerKamera(k, geteilt, i);
          stelleFormen(c, ultra ? 0.5 : geteilt ? 3.4 : 1.8); stelleFell(felle, k, ultra, geteilt); if (wiese) wiese.fuerKamera(k, geteilt ? 26 : 46); if (gras) gras.fuerKamera(k, geteilt ? 1.75 : 1); for (const m of kronennetze) { const b = m.boundingSphere, d = Math.hypot(b.center.x - c.x, b.center.y - c.y, b.center.z - c.z) - b.radius; m.geometry = m.userData.stufen[d < (ultra ? 34 : geteilt ? 8 : 16) ? 0 : 1]; }
        },
        // Rund um jede Schattenkarte: nur werfen lassen, was in sie fällt. In der fernen Karte reichen gröbere Formen
        schattenBild(i, male, einzeln) {
          if (i && fern) { fern.bild(halb2, bildNr, einzeln); return; } if (i) arbeit.fern++; else arbeit.nah++;
          for (const h of haufen) h.fuerSchatten(i, licht[i].target.position, i ? FERN : nahW, rechts, auf, halb2); const zurueck = groeber(i);
          male(); for (const [m, g] of zurueck) m.geometry = g; for (const h of haufen) h.nachSchatten(i);
        },
        entsorge() { if (jetzt === W) jetzt = null; if (fern) fern.entsorge(); if (see) see.entsorge(); if (lichter) lichter.entsorge(); for (const h of haufen) h.entsorge(); for (const o of formen) o.geometry = feine(o.geometry); for (const g of alleFormen) vergiss(g); himmel.entsorge(); if (bodenbild) bodenbild.dispose(); if (gelBild) gelBild.dispose(); if (maske) maske.dispose(); if (gras) gras.entsorge(); { const m = ablage[1 - halb2].map; if (m) m.dispose(); } if (wiese) wiese.entsorge(); for (const g of eigene) g.dispose(); for (const s of licht) if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } if (G.hBodenbild.value === (bodenbild && bodenbild.texture)) { G.hRueck.value = 0; } },
      };
      void C; void zeit; void sonnenfarbe; void faelle; return W;
    },
  };
  return schoen;
}
