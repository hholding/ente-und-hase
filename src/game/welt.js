// Baut die ganze Welt aus content/level1.json: Boden, Plattformen, Flächen, Deko, Licht.
// Alles Statische landet in EINER Geometrie (ein Draw Call), Deko als InstancedMesh pro Art.
// Das Datenformat steht in docs/datenformat.md.
import * as THREE from 'three';
import { part, merge, toene } from '../engine/geo.js';
import { addBox, addCylinder, groundHeightAt } from '../engine/collision.js';
import { baueBauten, stilPlattform, weicherBaum, weicherBusch } from './bauten.js';

export const zahl = (v, standard) => (typeof v === 'number' && isFinite(v) ? v : standard);

const KACHEL = 4; // Kantenlänge des Karomusters auf dem Boden (Meter)

// Formen der Deko. kollision: Radius und Höhe eines runden Hindernisses (bei groesse 1).
const DEKO = {
  baum: {
    bau: weicherBaum, // runde Krone, siehe bauten.js
    kollision: { radius: 0.35, hoehe: 4.2 },
  },
  busch: {
    bau: weicherBusch,
  },
  stein: {
    bau: () => merge([
      part(new THREE.DodecahedronGeometry(0.6, 0), '#9a9a94', { pos: [0, 0.3, 0], scale: [1.2, 0.7, 1] }),
    ]),
    kollision: { radius: 0.55, hoehe: 0.62 },
  },
  blume: {
    bau: () => merge([
      part(new THREE.CylinderGeometry(0.03, 0.03, 0.4, 4), '#5f9e4c', { pos: [0, 0.2, 0] }),
      part(new THREE.IcosahedronGeometry(0.13, 0), '#f4a7b9', { pos: [0, 0.45, 0], scale: [1, 0.6, 1] }),
      part(new THREE.IcosahedronGeometry(0.06, 0), '#f2c14e', { pos: [0, 0.52, 0] }),
    ]),
  },
};

export function baueWelt(level, scene) {
  const solids = [];
  const teile = [];
  const material = new THREE.MeshLambertMaterial({ vertexColors: true });

  // --- Himmel und Licht ---
  const himmel = new THREE.Color(level.himmel || '#9ad0e8');
  scene.background = himmel;
  scene.fog = new THREE.Fog(himmel, 45, 130);
  scene.add(new THREE.HemisphereLight(0xfff4d6, 0x6f7f63, 1.15));
  const sonne = new THREE.DirectionalLight(0xffffff, 1.3);
  sonne.position.set(6, 12, 4);
  scene.add(sonne);

  // Verlaufshimmel: große Kugel um die Kamera, unten "himmel", oben "himmelOben".
  // Wird nach der Welt gezeichnet, damit nur die wirklich sichtbaren Himmelspixel Arbeit machen.
  const zenit = level.himmelOben ? new THREE.Color(level.himmelOben) : himmel.clone().offsetHSL(0, 0.18, -0.2);
  const kugel = new THREE.SphereGeometry(150, 16, 8).toNonIndexed();
  {
    const p = kugel.attributes.position, farben = new Float32Array(p.count * 3), c = new THREE.Color();
    for (let i = 0; i < p.count; i++) {
      const t = Math.pow(Math.max(0, Math.min(1, p.getY(i) / 150)), 0.7);
      c.copy(himmel).lerp(zenit, t);
      farben[i * 3] = c.r; farben[i * 3 + 1] = c.g; farben[i * 3 + 2] = c.b;
    }
    kugel.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    kugel.deleteAttribute('uv');
    kugel.deleteAttribute('normal');
  }
  const himmelKugel = new THREE.Mesh(kugel, new THREE.MeshBasicMaterial({ vertexColors: true, side: THREE.BackSide, fog: false, depthWrite: false }));
  himmelKugel.name = 'himmel';
  himmelKugel.renderOrder = 5;
  himmelKugel.frustumCulled = false;
  scene.add(himmelKugel);

  // --- Boden ---
  const boden = level.boden || {};
  const bw = zahl(boden.breite, 60), bt = zahl(boden.tiefe, 60);
  const bodenfarbe = boden.farbe || '#8fbf6a';
  teile.push(part(new THREE.BoxGeometry(bw, 2, bt), toene(bodenfarbe, 0.7), { pos: [0, -1.02, 0] }));
  const nx = Math.max(1, Math.round(bw / KACHEL)), nz = Math.max(1, Math.round(bt / KACHEL));
  const oben = part(new THREE.PlaneGeometry(bw, bt, nx, nz), bodenfarbe, { rot: [-Math.PI / 2, 0, 0] });
  if (boden.karo) {
    const p = oben.attributes.position.array, c = oben.attributes.color.array;
    for (let i = 0; i < p.length; i += 9) { // je Dreieck
      const cx = (p[i] + p[i + 3] + p[i + 6]) / 3, cz = (p[i + 2] + p[i + 5] + p[i + 8]) / 3;
      const feld = Math.floor((cx + bw / 2) / (bw / nx)) + Math.floor((cz + bt / 2) / (bt / nz));
      if (feld & 1) for (let k = 0; k < 9; k++) c[i + k] *= 0.9;
    }
  }
  teile.push(oben);
  addBox(solids, 0, 0, bw, bt, 0, -2);

  // --- Plattformen ---
  for (const p of level.plattformen || []) {
    const x = zahl(p.x, 0), z = zahl(p.z, 0);
    const top = zahl(p.hoehe, 1);
    const dicke = Math.max(0.1, zahl(p.dicke, top > 0 ? top : 0.5)); // ohne "dicke" bis zum Boden
    const farbe = p.farbe || '#a8adb5';
    if (p.form === 'rund') {
      const r = zahl(p.radius, 2);
      if (!p.versteckt) teile.push(part(new THREE.CylinderGeometry(r, r, dicke, 14), farbe, { pos: [x, top - dicke / 2, z] }));
      addCylinder(solids, x, z, r, top, top - dicke);
    } else {
      const b = zahl(p.breite, 4), t = zahl(p.tiefe, 4);
      // "versteckt": nur Kollision, das Aussehen kommt aus "bauten". "stil": heu oder holz (bauten.js)
      const stilTeile = p.stil ? stilPlattform(p.stil, x, z, b, t, top, dicke) : null;
      if (!p.versteckt) teile.push(...(stilTeile || [part(new THREE.BoxGeometry(b, dicke, t), farbe, { pos: [x, top - dicke / 2, z] })]));
      addBox(solids, x, z, b, t, top, top - dicke);
    }
  }

  // Höhe der Oberfläche an einer Stelle. Dinge ohne eigenes "y" stehen automatisch darauf.
  const begehbar = solids.slice();
  function hoeheBei(x, z, y) {
    if (typeof y === 'number') return y;
    const h = groundHeightAt(begehbar, x, z);
    return h === -Infinity ? 0 : h;
  }

  // --- Flächen (nur Farbe, keine Kollision): Wege, Wasser, Beete ---
  let lage = 0;
  for (const f of level.flaechen || []) {
    const x = zahl(f.x, 0), z = zahl(f.z, 0);
    const y = hoeheBei(x, z, f.y) + 0.02 + (lage++ % 5) * 0.004;
    const geo = f.form === 'rund'
      ? new THREE.CircleGeometry(zahl(f.radius, 2), 16)
      : new THREE.PlaneGeometry(zahl(f.breite, 2), zahl(f.tiefe, 2));
    teile.push(part(geo, f.farbe || '#c9b48a', { pos: [x, y, z], rot: [-Math.PI / 2, 0, 0] }));
  }

  // --- Bauten: Scheune, Mühle, Brücke, Steg, Insel, Zäune (bauten.js) ---
  const bautenBild = baueBauten(level, teile, solids, scene);

  const welt = new THREE.Mesh(merge(teile), material);
  welt.name = 'welt';
  scene.add(welt);

  // --- Deko ---
  const jeArt = {};
  for (const d of level.deko || []) {
    if (!DEKO[d.art]) { console.warn('Unbekannte Deko-Art in level1.json:', d.art); continue; }
    (jeArt[d.art] = jeArt[d.art] || []).push(d);
  }
  const m = new THREE.Matrix4(), q = new THREE.Quaternion(), pos = new THREE.Vector3(), sk = new THREE.Vector3();
  const hoch = new THREE.Vector3(0, 1, 0);
  for (const art in jeArt) {
    const liste = jeArt[art];
    const mesh = new THREE.InstancedMesh(DEKO[art].bau(), material, liste.length);
    mesh.name = 'deko-' + art;
    liste.forEach((d, i) => {
      const x = zahl(d.x, 0), z = zahl(d.z, 0), g = zahl(d.groesse, 1);
      const y = hoeheBei(x, z, d.y);
      // Drehung aus der Position abgeleitet: sieht zufällig aus, ist aber bei jedem Start gleich
      const winkel = zahl(d.drehung, (x * 12.9898 + z * 78.233) % 6.283) ;
      m.compose(pos.set(x, y, z), q.setFromAxisAngle(hoch, winkel), sk.set(g, g, g));
      mesh.setMatrixAt(i, m);
      const k = DEKO[art].kollision;
      // "luftig": Die Kamera rückt wegen eines Baumstamms oder Steins nicht heran (collision.js, strahl)
      if (k) addCylinder(solids, x, z, k.radius * g, y + k.hoehe * g, y).luftig = true;
    });
    mesh.instanceMatrix.needsUpdate = true;
    scene.add(mesh);
  }

  // --- Gras: viele kleine Büschel auf der Wiese, ein InstancedMesh, wippt im Vertex-Shader ---
  const grasZeit = { value: 0 };
  const grasAnzahl = Math.max(0, Math.min(4000, Math.round(zahl(boden.gras, 1200))));
  if (grasAnzahl > 0) {
    const dunkel = new THREE.Color(boden.grasfarbe || bodenfarbe).multiplyScalar(0.86);
    const hell = new THREE.Color(boden.grasfarbe || bodenfarbe).multiplyScalar(1.14);
    // Ein Büschel = drei Halme, jeder Halm ein Dreieck (Vorder- und Rückseite). Unten dunkel, Spitze hell.
    const halme = 3, ecken = new Float32Array(halme * 18), farben = new Float32Array(halme * 18), normalen = new Float32Array(halme * 18);
    for (let h = 0; h < halme; h++) {
      const w = (h / halme) * Math.PI + 0.4, bx = Math.cos(w) * 0.06, bz = Math.sin(w) * 0.06;
      const ox = (h - 1) * 0.08, hoehe = 0.2 + h * 0.05;
      const A = [ox - bx, 0, -bz], B = [ox + bx, 0, bz], C = [ox + bz * 0.8, hoehe, bx * 0.8];
      const d = [dunkel.r, dunkel.g, dunkel.b], l = [hell.r, hell.g, hell.b];
      ecken.set([...A, ...B, ...C, ...B, ...A, ...C], h * 18);
      farben.set([...d, ...d, ...l, ...d, ...d, ...l], h * 18);
      for (let i = 0; i < 6; i++) normalen.set([0, 1, 0], h * 18 + i * 3); // Normale nach oben: Gras ist so hell wie die Wiese
    }
    const grasGeo = new THREE.BufferGeometry();
    grasGeo.setAttribute('position', new THREE.BufferAttribute(ecken, 3));
    grasGeo.setAttribute('color', new THREE.BufferAttribute(farben, 3));
    grasGeo.setAttribute('normal', new THREE.BufferAttribute(normalen, 3));
    const grasMat = new THREE.MeshLambertMaterial({ vertexColors: true });
    grasMat.onBeforeCompile = (shader) => {
      shader.uniforms.uZeit = grasZeit;
      shader.vertexShader = 'uniform float uZeit;\n' + shader.vertexShader.replace('#include <begin_vertex>', [
        '#include <begin_vertex>',
        '#ifdef USE_INSTANCING',
        '  float grasPhase = instanceMatrix[3].x * 0.6 + instanceMatrix[3].z * 0.8;',
        '  float grasWind = sin(uZeit * 1.7 + grasPhase) * 0.35 * position.y;',
        '  transformed.x += grasWind;',
        '  transformed.z += grasWind * 0.5;',
        '#endif',
      ].join('\n'));
    };
    // Verteilung mit festem Zufall: bei jedem Start gleich. Nicht auf Plattformen und Flächen.
    let saat = 12345;
    const zufall = () => { saat = (saat * 1664525 + 1013904223) >>> 0; return saat / 4294967296; };
    const aufFlaeche = (x, z) => (level.flaechen || []).some((f) => (f.form === 'rund'
      ? Math.hypot(x - zahl(f.x, 0), z - zahl(f.z, 0)) < zahl(f.radius, 2) + 0.15
      : Math.abs(x - zahl(f.x, 0)) < zahl(f.breite, 2) / 2 + 0.15 && Math.abs(z - zahl(f.z, 0)) < zahl(f.tiefe, 2) / 2 + 0.15));
    const gras = new THREE.InstancedMesh(grasGeo, grasMat, grasAnzahl);
    gras.name = 'gras';
    let n = 0;
    for (let versuch = 0; versuch < grasAnzahl * 3 && n < grasAnzahl; versuch++) {
      const x = (zufall() - 0.5) * (bw - 0.6), z = (zufall() - 0.5) * (bt - 0.6);
      const g = 0.7 + zufall() * 0.7, winkel = zufall() * 6.283;
      if (groundHeightAt(begehbar, x, z) > 0.001 || aufFlaeche(x, z)) continue;
      m.compose(pos.set(x, 0, z), q.setFromAxisAngle(hoch, winkel), sk.set(g, g, g));
      gras.setMatrixAt(n++, m);
    }
    gras.count = n;
    gras.instanceMatrix.needsUpdate = true;
    scene.add(gras);
  }

  // --- Startpunkte und Käfige ---
  const start = {};
  const standard = { ente: { x: -1.5, z: 0 }, hase: { x: 1.5, z: 0 } };
  for (const art of ['ente', 'hase']) {
    const s = (level.start && level.start[art]) || standard[art];
    const x = zahl(s.x, standard[art].x), z = zahl(s.z, 0);
    start[art] = { x, y: hoeheBei(x, z, s.y), z };
  }
  const kaefige = (level.kaefige || []).map((k, i) => {
    const x = zahl(k.x, 0), z = zahl(k.z, 0);
    return { nr: i, x, y: hoeheBei(x, z, k.y), z, freund: k.freund };
  });

  return {
    // fallHoehe: Wer tiefer fällt, taucht am letzten sicheren Platz wieder auf. Liegt unter der Tauchtiefe
    // der Ente (schwimmen.js). Nichtschwimmer platschen im Wasser schon vorher (spieler.js).
    solids, start, kaefige, material, fallHoehe: -4,
    // Einmal pro Bild: Gras wippen lassen, Himmel bei der Kamera halten
    bild(zeit, kameraPosition) {
      grasZeit.value = zeit;
      bautenBild(zeit);
      himmelKugel.position.copy(kameraPosition);
    },
  };
}
