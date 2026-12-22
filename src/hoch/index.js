// Einstieg für die Grafikstufen "hoch" und "ultra" (nur Laptop). main.js lädt diese Datei erst, wenn die Stufe an ist:
// Am Fernseher wird aus src/hoch/ nichts geladen und nichts gerechnet.
//   createSchoen({ renderer, ultra })   einmal beim Start, vor den Figuren
//   schoen.welt(level, thema, scene)    je Level, von src/game/welt.js an wenigen Stellen gerufen (dort heißt es S)
import * as THREE from 'three';
import { G, richteEin, FIGUREN } from './gemeinsam.js';
import { portalStoff } from './portal.js';
import { ART, artAus, ortVorher, ortNachher, allstoff, STOFF_U } from './stoffe.js';
import { createNachbild } from './nachbild.js';
import { baueHimmel } from './himmel.js';
import { baueBoden } from './boden.js';
import { baueGras, baueMaske } from './gras.js';
import { laubMaterial, laubTiefe, zweige } from './laub.js';
import { baueWasser, baueFaelle } from './wasser.js';
import { baueFerne } from './fern.js';
import { stimmungFuer } from './stimmungen.js';
import { baueFell, stelleFell } from './fell.js';
import { createSchwung } from './schwung.js';
import { createSpuren } from './spuren.js';
import { baueKleinkram } from './kleinkram.js';
import { baueWiese } from './wiese.js';
import { baueSchwarm } from './schwarm.js';
import { setzeKunst, setzeFigurenMaterial } from '../game/bau.js';

const NAH = 12, FERN = 62; // halbe Kantenlänge der zwei Schattenflächen (Meter)
const KRONEN = new Set(['baum', 'apfelbaum', 'herbstbaum', 'waldbaum', 'waldriese', 'mangobaum', 'urwaldriese', 'hibiskus', 'busch', 'beerenbusch']), TANNEN = new Set(['tanne', 'schneetanne']);
const WEICH = new Set(['sonnenblume', 'weizen', 'schilf', 'margerite', 'mohn', 'glockenblume', 'farn', 'grossblatt', 'helikonie', 'bananenstaude', 'kelp', 'anemone', 'faecher', 'tomatenbusch']), PALMEN = new Set(['palme', 'bambus']);
const UMFELD = { wiese: 'fels', sand: 'fels', schnee: 'fels', fels: 'fels', stein: 'fels', tempel: 'fels', erde: 'erde', ziegel: 'ziegel', heu: 'stroh', blech: 'blech', neon: 'neon' };

export function createSchoen({ renderer, ultra = false }) {
  richteEin(); renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1; renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  if (!renderer.extensions.has('OES_texture_float_linear')) console.warn('Grafikchip ohne weiche Höhenkarten');
  const nachbild = createNachbild(renderer, { ultra }), figuren = allstoff({ name: 'figur', defines: { OHNE_SCHNEE: 1 } }), welt = allstoff({ name: 'welt' }); const deko = allstoff({ name: 'deko', defines: { DURCHSICHT: 1 }, alphaToCoverage: true }); const weich = allstoff({ name: 'dekoweich', defines: { DURCHSICHT: 1, WIEGT: '0.035' }, alphaToCoverage: true }), palme = allstoff({ name: 'dekopalme', defines: { DURCHSICHT: 1, WIEGT: '0.013' }, alphaToCoverage: true }), strasse = allstoff({ name: 'strasse', defines: { NASS: 1 } }); weich.userData.bleibt = palme.userData.bleibt = strasse.userData.bleibt = deko.userData.bleibt = figuren.userData.bleibt = welt.userData.bleibt = true; setzeFigurenMaterial(figuren);
  const laub = { rund: [laubMaterial('rund'), laubTiefe('rund')], nadel: [laubMaterial('nadel'), laubTiefe('nadel')] };

  // ---------- Woraus besteht ein Teil? (von Bau und Maler gerufen) ----------
  let umfeld = null, sammeln = null, thema = '';
  const _p = new THREE.Vector3(), _c = new THREE.Color(), HOLZIG = new Set(['BoxGeometry', 'ExtrudeGeometry']);
  function artFuer(farbe, geo, wunsch) {
    if (wunsch !== undefined && ART[wunsch] !== undefined) return ART[wunsch]; let a = artAus(farbe, umfeld); const h = {}; _c.set(farbe).getHSL(h, THREE.SRGBColorSpace);
    if (thema === 'stadt' && h.s > 0.8 && h.l > 0.5 && ((h.h > 0.46 && h.h < 0.56) || (h.h > 0.83 && h.h < 0.94))) return ART.licht;
    if (a === ART.matt && h.s > 0.5 && (h.h < 0.05 || h.h > 0.93) && h.l < 0.68) a = HOLZIG.has(geo.type) ? ART.holz : ART.haut;
    if (geo.type === 'DodecahedronGeometry' && a !== ART.eis && a !== ART.laub) a = ART.stein; return a;
  }
  const spuren = createSpuren(renderer);
  setzeKunst({
    schwung: createSchwung(), portal: portalStoff,
    fertig(mesh, wurzel) { const f = baueFell(mesh, { schalen: ultra ? 22 : 14 }); if (f) wurzel.add(f); },
    figur(geo, g, art, sk) { const a = art.stoff !== undefined ? ART[art.stoff] : artFuer(art.farbe, geo); return ortVorher(g, a, sk) || a; },
    figurDanach(g, o) { return typeof o === 'number' ? ortNachher(g, o) : o; },
    vorher(m, geo, g, farbe, opt, sk) { const a = artFuer(farbe, geo, opt.art); let krone = null; if (sammeln) { const P = geo.parameters || {}; if (sammeln === 'kugel' && geo.type === 'SphereGeometry' && P.radius * Math.max(sk[0], sk[2]) > 0.4 && sk[1] > 0.45 && P.thetaLength > 3 && a !== ART.holz) krone = { art: 'kugel', r: P.radius * Math.max(sk[0], sk[2]), h: P.radius * sk[1] }; if (sammeln === 'kegel' && geo.type === 'ConeGeometry' && P.radius > 0.3) krone = { art: 'kegel', r: P.radius, h: P.height, schnee: _c.set(farbe).getHSL({}).l > 0.8 }; }
      return { o: ortVorher(g, krone ? ART.laub : a, sk, m.f), a: krone ? ART.laub : a, krone }; },
    nachher(m, g, e, farbe) {
      g.setAttribute('ort', new THREE.BufferAttribute(e.o || ortNachher(g, e.a), 4)); const k = e.krone; if (!k) return; g.computeBoundingBox(); g.boundingBox.getCenter(_p); k.x = _p.x; k.y = _p.y; k.z = _p.z; k.farbe = new THREE.Color(farbe); (m.kronen = m.kronen || []).push(k);
      const p = g.attributes.position.array, c = g.attributes.color.array; for (let i = 0; i < p.length; i += 3) { for (let j = 0; j < 3; j++) { const q = j ? (j === 1 ? k.y : k.z) : k.x; p[i + j] = q + (p[i + j] - q) * 0.86; } c[i] *= 0.6; c[i + 1] *= 0.66; c[i + 2] *= 0.6; } // Innenkugel: kleiner und dunkler, davor sitzen die Zweige
    },
    fuege(teile, n) { const o = new Float32Array(n * 4); let i = 0; for (const t of teile) { const a = t.attributes.ort, z = t.attributes.position.count; if (a) o.set(a.array, i * 4); else for (let j = 0; j < z; j++) o[(i + j) * 4 + 3] = 1; i += z; } return new THREE.BufferAttribute(o, 4); },
  });

  let jetzt = null; // die Welt, die gerade gezeichnet wird
  const schoen = {
    nachbild, figuren, ultra, ART,
    zeichne(scene, camera, haelften, vorKamera) { nachbild.zeichne(scene, camera, haelften, (k, i) => { k.updateMatrixWorld(); if (jetzt) jetzt.vorKamera(k, i); if (vorKamera) vorKamera(k); }, jetzt && jetzt.licht); if (!haelften) nachbild.raeume(); },
    welt(level, th, scene) {
      const S = stimmungFuer(level), C = (f) => new THREE.Color(f), L = th.licht; thema = level.thema || 'hof'; umfeld = null; sammeln = null;
      const himmel = baueHimmel(renderer, S, th, { ultra }), richtung = himmel.richtung; scene.add(himmel.mesh); scene.environment = himmel.umgebung.texture; scene.environmentIntensity = S.umgebung;
      scene.fog = new THREE.Fog(th.nebel[0], th.nebel[1], th.nebel[2] * S.sicht);
      const halb = new THREE.HemisphereLight(L.himmel, L.boden, L.rund * S.rund), schattig = th.schatten !== false || S.himmel.art === 'innen';
      const licht = [0, 1].map((i) => { const s = new THREE.DirectionalLight(L.sonne, i ? 0 : L.staerke * S.sonne), k = s.shadow.camera, w = i ? FERN : NAH; s.castShadow = schattig; s.shadow.mapSize.setScalar(i ? 2048 : ultra ? 4096 : 2048); k.left = k.bottom = -w; k.right = k.top = w; k.near = 1; k.far = i ? 260 : 130; s.shadow.bias = i ? -0.0006 : -0.0004; s.shadow.normalBias = i ? 0.09 : 0.022; s.shadow.autoUpdate = false; s.shadow.needsUpdate = true; s.shadow.intensity = 1; scene.add(s, s.target); return s; }); scene.add(halb);
      const E = nachbild.einstellung, N = S.nachbild, werte = { ao: 1, strahlen: 0.05, schein: 0.5, schwelle: 1.45, unschaerfe: 0.55, unscharfAb: 70, belichtung: 1, saettigung: 1.06, kontrast: 1.06, rand: 0.16, strahlenweit: 45, strahlenmuster: 0, spiegel: S.nass || (level.wasser || []).some((w) => !w.unsichtbar) ? 1 : 0, ...N }; delete werte.tief; delete werte.hell; delete werte.strahlenfarbe;
      if (S.fern.length) { const f = baueFerne(S, th.nebel[0]); scene.add(f); }
      let gel = null, boden = null, bodenbild = null, gelBild = null, gras = null, maske = null, wasser = null, faelle = null, zeit = 0, bildNr = 0; const spiel = [], blockflaechen = [], kronennetze = [], bereich = new THREE.Vector4(0, 0, 0, 0), punkte = [], sonnenfarbe = new THREE.Color(L.sonne).multiplyScalar(L.staerke * S.sonne), eigene = [];
      let nass = -999; for (const w of level.wasser || []) if (!w.unsichtbar) nass = Math.max(nass, w.y); if (level.unterwasser) nass = -999;
      const rechts = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), richtung).normalize(), auf = new THREE.Vector3().crossVectors(richtung, rechts);
      function richte(i, x, y, z) { // Schattenfläche in ganzen Bildpunkten verschieben: Kanten flimmern nicht
        const s = licht[i], w = i ? FERN : NAH, r = w * 2 / s.shadow.mapSize.x; _p.set(x, y, z); const a = Math.round(_p.dot(rechts) / r) * r, b = Math.round(_p.dot(auf) / r) * r, c = _p.dot(richtung); _p.set(0, 0, 0).addScaledVector(rechts, a).addScaledVector(auf, b).addScaledVector(richtung, c);
        s.target.position.copy(_p); s.position.copy(_p).addScaledVector(richtung, i ? 130 : 65); s.target.updateMatrixWorld(); s.updateMatrixWorld(); s.shadow.needsUpdate = true;
      }
      const spurArt = S.boden === 'schnee' || S.boden === 'sand' ? S.boden : 'gras'; let klein = null, wiese = null, schwarm = null, felle = [];
      function streue(offen) { // lose Blätter und Kleinkram: in Häufchen, nie auf Eiern, Türen oder Figuren
        const g = gel, wichtig = []; for (const v of Object.values(level)) if (Array.isArray(v)) for (const o of v) if (o && typeof o.x === 'number' && typeof o.z === 'number') wichtig.push(o); const haufen = [];
        const punkt = (r, rand, x, z) => { const h = offen(x, z); if (h === -Infinity) return null; for (const [a, b] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) if (Math.abs(offen(x + a * Math.max(rand, 0.15), z + b * Math.max(rand, 0.15)) - h) > 0.3) return null; if (rand > 0.1) for (const o of wichtig) if (Math.hypot(o.x - x, o.z - z) < 1.5) return null; return { x, y: h, z }; };
        klein = baueKleinkram(thema, { scene, material: welt, ultra, hoehe: offen, orte(r, rand) { for (let i = 0; i < 12; i++) { let x, z; if (haufen.length > 14 && r() < 0.75) { const h = haufen[Math.floor(r() * haufen.length)], w = r() * 6.28, l = Math.sqrt(r()) * 2.2; x = h.x + Math.sin(w) * l; z = h.z + Math.cos(w) * l; } else { x = g.x0 + r() * (g.x1 - g.x0); z = g.z0 + r() * (g.z1 - g.z0); } const p = punkt(r, rand, x, z); if (p) { if (haufen.length < 60) haufen.push(p); return p; } } return null; } });
      }
      spuren.neu();
      const W = jetzt = {
        S, licht, himmel, material: S.nass ? strasse : welt, sonne: licht[0], halb, umfeldFuer(stil) { umfeld = UMFELD[stil] || null; }, umfeldBau() { umfeld = null; },
        boden(g, tau) { gel = g; boden = baueBoden(g, S, { unterwasser: !!level.unterwasser }); bereich.set(g.x0, g.z0, 1 / (g.x1 - g.x0), 1 / (g.z1 - g.z0)); void tau; return boden.material; },
        blockGras(f) { if (S.boden === 'gras' || thema === 'pirat' || thema === 'stadt') blockflaechen.push(f); },
        vorDeko(art) { sammeln = KRONEN.has(art) ? 'kugel' : TANNEN.has(art) ? 'kegel' : null; umfeld = null; },
        // Deko einer Art: in Feldern von 30 m, damit Bild und Schatten nur zeichnen, was in der Nähe ist. Bäume bekommen Laub
        deko(art, m, liste, matrix) {
          sammeln = null; const kronen = m.kronen, geo = m.geometrie(), dreiecke = geo.attributes.position.count / 3 * liste.length, felder = new Map(), F = dreiecke > 50000 || kronen ? 30 : 1000; for (const o of liste) { const k = Math.floor(o[0] / F) + ',' + Math.floor(o[2] / F); if (!felder.has(k)) felder.set(k, []); felder.get(k).push(o); }
          const nadel = TANNEN.has(art), L1 = kronen && zweige(kronen, { dicht: ultra ? 1.35 : 1, wind: 0.014 }), L2 = kronen && zweige(kronen, { dicht: 0.42, gross: 1.5, wind: 0.014 }); if (kronen) eigene.push(L1, L2);
          for (const l of felder.values()) {
            const mesh = new THREE.InstancedMesh(geo, WEICH.has(art) ? weich : PALMEN.has(art) ? palme : deko, l.length); l.forEach((o, i) => mesh.setMatrixAt(i, matrix(o))); mesh.name = 'deko-' + art; mesh.castShadow = mesh.receiveShadow = true; mesh.computeBoundingSphere(); scene.add(mesh);
            if (kronen) { const b = new THREE.InstancedMesh(L1, laub[nadel ? 'nadel' : 'rund'][0], l.length); b.instanceMatrix.array.set(mesh.instanceMatrix.array); b.customDepthMaterial = laub[nadel ? 'nadel' : 'rund'][1]; b.name = 'laub'; b.castShadow = b.receiveShadow = true; b.computeBoundingSphere(); b.userData.stufen = [L1, L2]; scene.add(b); kronennetze.push(b); }
          }
        },
        wasser(zonen, g, farben) { wasser = baueWasser(zonen, g, farben, { umgebung: himmel.wuerfel.texture }); return wasser; },
        faelle(teile, farben) { faelle = baueFaelle(teile, farben); return faelle; },
        // Nach allem Festen: Karten für Gras und Rücklicht. frei(x, z): wächst hier etwas?
        schliesse(mesh, frei, offen) {
          umfeld = null; if (S.himmel.art !== 'innen') { const g = gel; let b = g ? [g.x0, g.z0, g.x1, g.z1] : null; if (!b) { const k = new THREE.Box3().setFromObject(scene); b = [Math.max(-90, k.min.x), Math.max(-90, k.min.z), Math.min(90, k.max.x), Math.min(90, k.max.z)]; } schwarm = baueSchwarm(thema, { scene, bereich: b, boden: (x, z) => (g ? g.hoehe(x, z) : 0), ultra }); }
          if (!gel) return; streue(offen); wiese = baueWiese(S, { gelaende: gel, frei: frei || ((x, z) => gel.istFrei(x, z, 0.05) && offen(x, z) !== -Infinity), offen, ultra, scene, bloecke: blockflaechen }); const g = gel, w = Math.round((g.x1 - g.x0) / (level.gelaende.raster || 1)) + 1, h = g.hoehen.length / w, d = new Float32Array(w * h * 4); for (let i = 0; i < w * h; i++) { d[i * 4] = g.hoehen[i]; d[i * 4 + 3] = 1; }
          gelBild = new THREE.DataTexture(d, w, h, THREE.RGBAFormat, THREE.FloatType); gelBild.minFilter = gelBild.magFilter = THREE.LinearFilter; gelBild.needsUpdate = true; bodenbild = boden.backe(renderer, mesh);
          if (frei) { maske = baueMaske(g, frei); gras = baueGras(g, S, maske, { ultra }); gras.aufBloecken(blockflaechen); scene.add(gras.mesh); } else if (blockflaechen.length) { maske = baueMaske(g, () => false, 4); gras = baueGras(g, S, maske, { ultra }); gras.aufBloecken(blockflaechen); scene.add(gras.mesh); }
        },
        dazu(fn) { spiel.push(fn); },
        bild(t, dt, pkt, tau) {
          zeit = t; bildNr++; G.hZeit.value = t; G.hWind.value.z = S.wind; G.hSonne.value.copy(richtung); G.hSonnenfarbe.value.copy(licht[0].color).multiplyScalar(licht[0].intensity); G.hRueck.value = gel ? S.rueck : 0; if (bodenbild) { G.hBodenbild.value = bodenbild.texture; G.hGelaende.value = gelBild; } G.hBereich.value.copy(bereich); G.hWolken.value.set(S.wolkenschatten, 0.011, 0.5, 0); G.hDunst.value.fromArray(S.dunst); G.hNass.value = nass; if (tau) G.hTau.value.copy(tau); else G.hTau.value.w = 0;
          STOFF_U.uGlut.value = S.glut; STOFF_U.uMoos.value = S.moos; STOFF_U.uNetz.value = level.unterwasser ? 1 : 0; STOFF_U.uMoosfarbe.value.set(S.moosfarbe); Object.assign(E, werte); E.tief.set(N.tief || '#ffffff'); E.hell.set(N.hell || '#ffffff'); E.strahlenfarbe.set(N.strahlenfarbe || L.sonne);
          punkte.length = 0; for (const p of pkt) punkte.push(p); const F = G.hFigur.value; for (let i = 0; i < FIGUREN; i++) { const p = punkte[i]; if (p) F[i].set(p.x, p.y, p.z, p.r || 0.42); else F[i].set(0, -999, 0, 0.4); }
          if (W.koerper && punkte.length) { const p = punkte[0]; let n = punkte.length; for (const g of W.koerper) { if (n >= FIGUREN) break; if (!g.an || Math.abs(g.x - p.x) > 16 || Math.abs(g.z - p.z) > 16) continue; F[n++].set(g.x, g.y, g.z, 0.5); } }
          himmel.bild(t); for (const f of spiel) f(t, dt); if (klein) klein.bild(t, dt, punkte); if (schwarm) schwarm.bild(t, dt, punkte); if (gel) spuren.bild(dt, punkte, spurArt); else G.hSpurOrt.value.w = 0; if (bildNr % 30 === 1) { felle = []; scene.traverse((o) => { if (o.userData.fell) felle.push(o); }); }
        },
        // Vor jedem Durchlauf (beim geteilten Bild je Hälfte): Schatten um die Figur dieser Hälfte, Gras und Laub für diese Kamera
        vorKamera(k, i) {
          const c = k.position; k.getWorldDirection(_p); const bx = _p.x, by = _p.y, bz = _p.z; let best = null, d0 = 1e9; for (const p of punkte) { const dx = p.x - c.x, dy = p.y - c.y, dz = p.z - c.z, l = Math.hypot(dx, dy, dz), vorn = (dx * bx + dy * by + dz * bz) / Math.max(l, 0.01); const w = l * (vorn > 0.5 ? 1 : 3); if (w < d0) { d0 = w; best = p; } }
          if (best && d0 < 26) { let x = best.x, y = best.y, z = best.z; if (punkte.length > 1) { const o = punkte[0] === best ? punkte[1] : punkte[0]; if (Math.hypot(o.x - x, o.z - z) < 10) { x = (x + o.x) / 2; y = (y + o.y) / 2; z = (z + o.z) / 2; } } richte(0, x + bx * 2.5, y, z + bz * 2.5); } else richte(0, c.x + bx * 9, c.y + by * 9, c.z + bz * 9);
          if (i || bildNr % 3 === 0 || bildNr < 4) { const y = best ? best.y : c.y - 4, q = Math.hypot(bx, bz) || 1; richte(1, c.x + bx / q * 38, y, c.z + bz / q * 38); }
          stelleFell(felle, k, ultra); if (wiese) wiese.fuerKamera(k); if (gras) gras.fuerKamera(k); for (const m of kronennetze) { const b = m.boundingSphere, d = Math.hypot(b.center.x - c.x, b.center.y - c.y, b.center.z - c.z) - b.radius; m.geometry = m.userData.stufen[d < (ultra ? 34 : 16) ? 0 : 1]; }
        },
        entsorge() { if (jetzt === W) jetzt = null; himmel.entsorge(); if (bodenbild) bodenbild.dispose(); if (gelBild) gelBild.dispose(); if (maske) maske.dispose(); if (gras) gras.entsorge(); if (wiese) wiese.entsorge(); for (const g of eigene) g.dispose(); for (const s of licht) if (s.shadow.map) { s.shadow.map.dispose(); s.shadow.map = null; } if (G.hBodenbild.value === (bodenbild && bodenbild.texture)) { G.hRueck.value = 0; } },
      };
      void C; void zeit; void sonnenfarbe; void faelle; return W;
    },
  };
  return schoen;
}
