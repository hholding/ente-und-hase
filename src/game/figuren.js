// Ente und Hase aus einfachen Formen. Jede Figur: ein zusammengefasster Körper (ein Draw Call)
// plus zwei bewegliche Teile (Flügel oder Ohren). Vorne ist +z, der Ursprung liegt bei den Füßen.
import * as THREE from 'three';
import { merge, toene } from '../engine/geo.js';
import { teil as part, kugel } from './bauten.js'; // runde Formen weich schattiert
// Achtung: accessoires.js importiert auch diese Datei. Darum ANKER_EINFACH nur in Funktionen benutzen.
import { ANKER_EINFACH } from './accessoires.js';

const material = new THREE.MeshToonMaterial({ vertexColors: true });
const AUGE = '#2b2b2b';
const GLANZ = '#ffffff', WANGE = '#f7a8a0';
// kleine Kugel mit wenigen Flächen für Glanzpunkte und Wangen
const punkt = (r) => new THREE.SphereGeometry(r, 6, 4);
const ico = kugel;

function rahmen() {
  const wurzel = new THREE.Group(); // Position und Blickrichtung
  const pose = new THREE.Group();   // Wippen, Neigen, Stauchen
  wurzel.add(pose);
  return { wurzel, pose };
}

// Farben einer Figur: { farbe, akzentfarbe, kopffarbe (freiwillig) }. Ein Skin aus content/aussehen.json
// tauscht nur diese Farben, die Formen bleiben gleich.
const STANDARD = {
  ente: { farbe: '#f2c14e', akzentfarbe: '#e8833a' },
  hase: { farbe: '#f3ead8', akzentfarbe: '#f4a7b9' },
};
function farbenVon(art, f = {}) {
  const farbe = f.farbe || STANDARD[art].farbe;
  return { farbe, akzent: f.akzentfarbe || STANDARD[art].akzentfarbe, kopf: f.kopffarbe || farbe };
}

// Körper (eine Geometrie) und das bewegliche Teil (Flügel oder Ohr, zweimal benutzt) in den Farben f.
const GEOMETRIEN = {
  ente(f) {
    const { farbe, akzent, kopf } = farbenVon('ente', f);
    return {
      koerper: merge([
        part(ico(0.34), farbe, { pos: [0, 0.4, -0.04], scale: [1, 0.85, 1.25] }),
        part(ico(0.24), kopf, { pos: [0, 0.8, 0.2] }),
        part(new THREE.ConeGeometry(0.11, 0.24, 5), akzent, { pos: [0, 0.76, 0.48], rot: [Math.PI / 2, 0, 0], scale: [1.2, 1, 0.6] }),
        part(ico(0.052, 0), AUGE, { pos: [0.12, 0.87, 0.38] }),
        part(ico(0.052, 0), AUGE, { pos: [-0.12, 0.87, 0.38] }),
        // Augenglanz, Wangen und Federtolle (Michelle, 13.12.): wenige Dreiecke, bleibt ein Draw Call
        part(punkt(0.017), GLANZ, { pos: [0.135, 0.895, 0.425] }),
        part(punkt(0.017), GLANZ, { pos: [-0.105, 0.895, 0.425] }),
        part(punkt(0.06), WANGE, { pos: [0.17, 0.79, 0.34], scale: [0.45, 0.6, 0.9] }),
        part(punkt(0.06), WANGE, { pos: [-0.17, 0.79, 0.34], scale: [0.45, 0.6, 0.9] }),
        part(new THREE.ConeGeometry(0.05, 0.2, 5), toene(kopf, 0.9), { pos: [0, 1.09, 0.17], rot: [-0.45, 0, 0] }),
        part(new THREE.ConeGeometry(0.04, 0.15, 5), toene(kopf, 0.9), { pos: [0.045, 1.06, 0.14], rot: [-0.45, 0, -0.5] }),
        part(new THREE.ConeGeometry(0.04, 0.15, 5), toene(kopf, 0.9), { pos: [-0.045, 1.06, 0.14], rot: [-0.45, 0, 0.5] }),
        part(new THREE.BoxGeometry(0.16, 0.06, 0.26), akzent, { pos: [0.14, 0.03, 0.08] }),
        part(new THREE.BoxGeometry(0.16, 0.06, 0.26), akzent, { pos: [-0.14, 0.03, 0.08] }),
        part(new THREE.ConeGeometry(0.12, 0.26, 4), farbe, { pos: [0, 0.52, -0.46], rot: [-0.9, 0, 0] }),
      ]),
      teil: part(ico(0.22, 0), toene(farbe, 0.88), { pos: [0, -0.17, 0], scale: [0.3, 0.9, 1.1] }),
    };
  },
  hase(f) {
    const { farbe, akzent, kopf } = farbenVon('hase', f);
    return {
      koerper: merge([
        part(ico(0.3), farbe, { pos: [0, 0.4, 0], scale: [1, 1.15, 0.95] }),
        part(ico(0.25), kopf, { pos: [0, 0.88, 0.08] }),
        part(ico(0.05, 0), akzent, { pos: [0, 0.86, 0.33] }),
        part(ico(0.05, 0), AUGE, { pos: [0.11, 0.95, 0.27] }),
        part(ico(0.05, 0), AUGE, { pos: [-0.11, 0.95, 0.27] }),
        // Augenglanz, Wangen, Zähnchen und Fellbüschel (Michelle, 13.12.)
        part(punkt(0.016), GLANZ, { pos: [0.125, 0.975, 0.313] }),
        part(punkt(0.016), GLANZ, { pos: [-0.095, 0.975, 0.313] }),
        part(punkt(0.05), WANGE, { pos: [0.17, 0.85, 0.24], scale: [0.5, 0.65, 0.9] }),
        part(punkt(0.05), WANGE, { pos: [-0.17, 0.85, 0.24], scale: [0.5, 0.65, 0.9] }),
        part(new THREE.BoxGeometry(0.035, 0.045, 0.02), '#ffffff', { pos: [0.019, 0.79, 0.315] }),
        part(new THREE.BoxGeometry(0.035, 0.045, 0.02), '#ffffff', { pos: [-0.019, 0.79, 0.315] }),
        part(new THREE.ConeGeometry(0.045, 0.12, 5), toene(kopf, 0.95), { pos: [0, 1.15, 0.15], rot: [0.3, 0, 0] }),
        part(new THREE.ConeGeometry(0.035, 0.1, 5), toene(kopf, 0.95), { pos: [0.04, 1.13, 0.17], rot: [0.3, 0, -0.5] }),
        part(new THREE.ConeGeometry(0.035, 0.1, 5), toene(kopf, 0.95), { pos: [-0.04, 1.13, 0.17], rot: [0.3, 0, 0.5] }),
        part(new THREE.BoxGeometry(0.15, 0.08, 0.3), farbe, { pos: [0.14, 0.04, 0.1] }),
        part(new THREE.BoxGeometry(0.15, 0.08, 0.3), farbe, { pos: [-0.14, 0.04, 0.1] }),
        part(ico(0.11, 0), '#ffffff', { pos: [0, 0.34, -0.31] }),
      ]),
      teil: merge([
        part(new THREE.CylinderGeometry(0.055, 0.075, 0.52, 6), kopf, { pos: [0, 0.26, 0] }),
        part(new THREE.BoxGeometry(0.07, 0.36, 0.02), akzent, { pos: [0, 0.27, 0.068] }),
      ]),
    };
  },
};

// Ankerpunkte für Accessoires: leere Punkte an Kopf, Hals und Rücken, die mit der Figur wippen.
// Die Maße stehen als ANKER_EINFACH in accessoires.js (von Michelle in der Vorschau gemessen).
function baueAnker(art, pose) {
  const anker = {};
  for (const sitz of Object.keys(ANKER_EINFACH[art])) {
    const ort = new THREE.Group();
    ort.name = 'anker_' + sitz;
    ort.position.fromArray(ANKER_EINFACH[art][sitz]);
    pose.add(ort);
    anker[sitz] = ort;
  }
  return anker;
}

export function baueEnte(cfg = {}) {
  const { wurzel, pose } = rahmen();
  const geo = GEOMETRIEN.ente(cfg);
  const koerper = new THREE.Mesh(geo.koerper, material);
  pose.add(koerper);

  // Flügel: Drehpunkt an der Schulter, damit sie beim Flattern nach außen schwingen
  const links = new THREE.Mesh(geo.teil, material);
  const rechts = new THREE.Mesh(geo.teil, material);
  links.position.set(0.33, 0.57, -0.04);
  rechts.position.set(-0.33, 0.57, -0.04);
  pose.add(links, rechts);

  return { wurzel, pose, art: 'ente', koerper, fluegel: [links, rechts], kopfHoehe: 1.15, anker: baueAnker('ente', pose), accessoire: null };
}

export function baueHase(cfg = {}) {
  const { wurzel, pose } = rahmen();
  const geo = GEOMETRIEN.hase(cfg);
  const koerper = new THREE.Mesh(geo.koerper, material);
  pose.add(koerper);

  // Ohren: Drehpunkt unten am Kopf, damit sie beim Laufen nach hinten wehen
  const links = new THREE.Mesh(geo.teil, material);
  const rechts = new THREE.Mesh(geo.teil, material);
  links.position.set(0.1, 1.05, 0.04);
  rechts.position.set(-0.1, 1.05, 0.04);
  pose.add(links, rechts);

  return { wurzel, pose, art: 'hase', koerper, ohren: [links, rechts], kopfHoehe: 1.7, anker: baueAnker('hase', pose), accessoire: null };
}

// Skin: färbt eine Figur aus baueEnte/baueHase um. Es bleibt bei denselben Meshes (kein Draw Call mehr).
// Hat die Figur ein eigenes .glb-Modell (modelle.js), stecken die Farben im Modell und es ändert sich nichts.
export function faerbeFigur(modell, farben) {
  const teile = modell.fluegel || modell.ohren;
  if (!modell.koerper || !teile || !GEOMETRIEN[modell.art]) return;
  const geo = GEOMETRIEN[modell.art](farben);
  modell.koerper.geometry.dispose();
  modell.koerper.geometry = geo.koerper;
  teile[0].geometry.dispose(); // beide Seiten teilen sich eine Geometrie
  teile[0].geometry = geo.teil;
  teile[1].geometry = geo.teil;
}

// Accessoire: hängt ein Mesh aus baueAccessoire() (accessoires.js) an den Ankerpunkt "kopf", "hals" oder
// "ruecken" der Figur, oder nimmt es mit null wieder ab. Höchstens eins pro Figur, also höchstens ein
// Draw Call mehr. Die Geometrie gehört accessoires.js (wird dort geteilt) und bleibt bestehen.
export function setzeAccessoire(modell, mesh, sitz) {
  if (modell.accessoire) {
    modell.accessoire.removeFromParent();
    modell.accessoire = null;
  }
  const punkt = mesh && modell.anker && modell.anker[sitz];
  if (punkt) {
    punkt.add(mesh);
    modell.accessoire = mesh;
  }
}

// Runder Fake-Schatten statt Echtzeit-Schatten.
const schattenGeo = new THREE.CircleGeometry(0.45, 14).rotateX(-Math.PI / 2);
const schattenMat = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28, depthWrite: false });
export function baueSchatten() {
  const s = new THREE.Mesh(schattenGeo, schattenMat);
  s.renderOrder = 1;
  return s;
}

// Ein Freund aus dem Käfig. Aussehen aus content/figuren.json (farbe, akzentfarbe, ohren, nase, groesse).
// Alles in einer Geometrie: ein Draw Call pro Freund.
export function baueFreund(cfg = {}) {
  const farbe = cfg.farbe || '#b08968', akzent = cfg.akzentfarbe || '#f4a7b9';
  const hell = toene(farbe, 1.18);
  const teile = [
    part(ico(0.3), farbe, { pos: [0, 0.36, 0], scale: [1, 1.05, 0.95] }),
    part(ico(0.25), farbe, { pos: [0, 0.8, 0.06] }),
    part(ico(0.045, 0), AUGE, { pos: [0.11, 0.87, 0.26] }),
    part(ico(0.045, 0), AUGE, { pos: [-0.11, 0.87, 0.26] }),
    part(new THREE.BoxGeometry(0.15, 0.07, 0.26), farbe, { pos: [0.13, 0.035, 0.08] }),
    part(new THREE.BoxGeometry(0.15, 0.07, 0.26), farbe, { pos: [-0.13, 0.035, 0.08] }),
    part(ico(0.09, 0), hell, { pos: [0, 0.32, -0.3] }),
  ];
  for (const seite of [1, -1]) {
    if (cfg.ohren === 'rund') {
      teile.push(part(ico(0.12, 0), farbe, { pos: [seite * 0.21, 1.02, 0.04], scale: [1, 1, 0.5] }));
      teile.push(part(ico(0.065, 0), akzent, { pos: [seite * 0.21, 1.02, 0.08], scale: [1, 1, 0.5] }));
    } else if (cfg.ohren === 'spitz') {
      teile.push(part(new THREE.ConeGeometry(0.1, 0.24, 4), farbe, { pos: [seite * 0.15, 1.08, 0.04], rot: [0, 0, -seite * 0.25] }));
      teile.push(part(new THREE.ConeGeometry(0.05, 0.13, 4), akzent, { pos: [seite * 0.15, 1.06, 0.085], rot: [0, 0, -seite * 0.25] }));
    } else if (cfg.ohren === 'lang') {
      teile.push(part(new THREE.CylinderGeometry(0.05, 0.07, 0.42, 6), farbe, { pos: [seite * 0.12, 1.2, 0.02], rot: [-0.15, 0, -seite * 0.18] }));
      teile.push(part(new THREE.BoxGeometry(0.06, 0.28, 0.02), akzent, { pos: [seite * 0.125, 1.2, 0.085], rot: [-0.15, 0, -seite * 0.18] }));
    }
  }
  if (cfg.nase === 'schnabel') {
    teile.push(part(new THREE.ConeGeometry(0.09, 0.2, 5), akzent, { pos: [0, 0.77, 0.36], rot: [Math.PI / 2, 0, 0], scale: [1.1, 1, 0.65] }));
  } else if (cfg.nase !== 'keine') {
    teile.push(part(ico(0.1, 0), hell, { pos: [0, 0.74, 0.27], scale: [1.1, 0.8, 1] }));
    teile.push(part(ico(0.04, 0), akzent, { pos: [0, 0.78, 0.36] }));
  }
  const { wurzel, pose } = rahmen();
  pose.add(new THREE.Mesh(merge(teile), material));
  const g = typeof cfg.groesse === 'number' && cfg.groesse > 0 ? cfg.groesse : 1;
  wurzel.scale.setScalar(g);
  return { wurzel, pose, groesse: g, kopfHoehe: 1.35 * g };
}

// Ein Käfig als eine Geometrie (alle Käfige zusammen sind ein InstancedMesh).
export const KAEFIG_RADIUS = 0.9;
export const KAEFIG_HOEHE = 1.8;
export function baueKaefigGeometrie() {
  const metall = '#5d6168', gold = '#c9a23f';
  const teile = [
    part(new THREE.CylinderGeometry(KAEFIG_RADIUS, KAEFIG_RADIUS, 0.1, 12), '#7a6a58', { pos: [0, 0.05, 0] }),
    part(new THREE.CylinderGeometry(KAEFIG_RADIUS, KAEFIG_RADIUS, 0.1, 12), metall, { pos: [0, KAEFIG_HOEHE - 0.05, 0] }),
    part(new THREE.ConeGeometry(KAEFIG_RADIUS * 0.95, 0.4, 12), metall, { pos: [0, KAEFIG_HOEHE + 0.2, 0] }),
    part(ico(0.12, 0), gold, { pos: [0, KAEFIG_HOEHE + 0.45, 0] }),
  ];
  const staebe = 10;
  for (let i = 0; i < staebe; i++) {
    const w = (i / staebe) * Math.PI * 2;
    teile.push(part(new THREE.CylinderGeometry(0.035, 0.035, KAEFIG_HOEHE - 0.2, 5), metall, {
      pos: [Math.sin(w) * (KAEFIG_RADIUS - 0.07), KAEFIG_HOEHE / 2, Math.cos(w) * (KAEFIG_RADIUS - 0.07)],
    }));
  }
  return merge(teile);
}

export const figurenMaterial = material;
