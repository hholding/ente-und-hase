// Die Arena des Kikeriki-Kaisers: ein Sandplatz auf der Wiese, an drei Seiten eingezäunt, mit vier
// Strohballen-Podesten zum Draufspringen. Daten aus content/boss1.json (Kopie aus der TV-Version).
// Gibt dieselbe Schnittstelle zurück wie welt.js, damit das Spiel nicht unterscheiden muss.
import * as THREE from 'three';
import { Bau, kugel, zylinder, rundKasten, stoff, metall } from '../engine/bau.js';
import { addBox, addCylinder, addGelaende } from '../engine/collision.js';
import { baueBaum, baueZaun, zufall, GRUEN } from './hof.js';
import { createLaub } from './laub.js';
import { createBewuchs } from './bewuchs.js';
import { STIL } from '../engine/stil.js';
import { WIND } from '../engine/wind.js';

const PI = Math.PI;

function bodenBild(level) {
  const N = 1024, FELD = 96, c = document.createElement('canvas');
  c.width = c.height = N;
  const g = c.getContext('2d'), rnd = zufall(5), px = N / FELD;
  g.fillStyle = '#7fbf55'; g.fillRect(0, 0, N, N);
  for (let i = 0; i < 9000; i++) {
    g.fillStyle = ['#8bc95e', '#74b34d', '#93cf66', '#6dab49'][i % 4];
    g.globalAlpha = 0.5;
    g.beginPath(); g.ellipse(rnd() * N, rnd() * N, 2 + rnd() * 5, 1.5 + rnd() * 3, rnd() * 3, 0, PI * 2); g.fill();
  }
  g.globalAlpha = 1;
  for (const f of level.flaechen || []) {
    const x = N / 2 + f.x * px, y = N / 2 + f.z * px, r = (f.radius || 13) * px;
    const v = g.createRadialGradient(x, y, r * 0.86, x, y, r * 1.06);
    v.addColorStop(0, '#e3cd9a'); v.addColorStop(0.55, '#d6bd86'); v.addColorStop(1, 'rgba(214,189,134,0)');
    g.fillStyle = v; g.beginPath(); g.arc(x, y, r * 1.06, 0, PI * 2); g.fill();
    for (let i = 0; i < 1600; i++) {
      const w = rnd() * PI * 2, d = Math.sqrt(rnd()) * r * 0.97;
      g.fillStyle = i % 3 ? '#ecd9ab' : '#c9ae78'; g.globalAlpha = 0.6;
      g.beginPath(); g.arc(x + Math.cos(w) * d, y + Math.sin(w) * d, 1 + rnd() * 2.2, 0, PI * 2); g.fill();
    }
    g.globalAlpha = 1;
    g.strokeStyle = 'rgba(255,255,255,0.75)'; g.lineWidth = 3;
    g.beginPath(); g.arc(x, y, r * 0.5, 0, PI * 2); g.stroke();
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = 8;
  return { textur: t, feld: FELD };
}

export function createArena({ scene, level }) {
  const solids = [];
  addGelaende(solids, () => 0);
  const gelaende = { hoehe: () => 0, wasserTiefe: () => 0, wasserY: -50, update() {} };
  const h = gelaende.hoehe, rnd = zufall(23);

  const { textur, feld } = bodenBild(level);
  const boden = new THREE.Mesh(new THREE.PlaneGeometry(feld, feld), new THREE.MeshStandardMaterial({ map: textur, roughness: 0.95 }));
  boden.rotation.x = -PI / 2;
  boden.receiveShadow = true;
  const weit = new THREE.Mesh(new THREE.CircleGeometry(320, 40), new THREE.MeshStandardMaterial({ color: '#7fbf55', roughness: 1 }));
  weit.rotation.x = -PI / 2;
  weit.position.y = -0.03;
  scene.add(boden, weit);

  const welt = new THREE.Group();
  welt.name = 'arena';
  const b = new Bau(welt), laub = STIL.schick ? createLaub() : null; // Blätter, Gras und Wind nur im neuen Look

  // Zäune und unsichtbare Wände, damit niemand hinausläuft
  for (const z of level.bauten || []) if (z.art === 'zaun') baueZaun(b, solids, [z.x, z.z], [z.bis.x, z.bis.z], h);
  const G = 18.6, D = 4;
  addBox(solids, 0, -G - D / 2, 2 * G + 2 * D, D, 40, -10);
  addBox(solids, 0, G + D / 2, 2 * G + 2 * D, D, 40, -10);
  addBox(solids, -G - D / 2, 0, D, 2 * G + 2 * D, 40, -10);
  addBox(solids, G + D / 2, 0, D, 2 * G + 2 * D, 40, -10);
  // vorne ein Zaun, hinten (hinter dem Kaiser) ein Tor aus zwei Pfosten mit Wimpelkette.
  // Vorne stünde die Kette der Kamera im Bild.
  baueZaun(b, solids, [-18, 18.4], [18, 18.4], h);
  const TOR = -18.2;
  for (const s of [1, -1]) {
    b.teil(rundKasten(0.3, 4.2, 0.3, 0.08), stoff('#7d532f'), { pos: [s * 4.2, 2.1, TOR] });
    b.teil(kugel(0.24, 12), metall('#e3b94f'), { pos: [s * 4.2, 4.35, TOR] });
  }
  for (let i = 0; i < 11; i++) {
    const x = -4 + i * 0.8, y = 3.9 - Math.sin((i / 10) * PI) * 0.55;
    b.teil(new THREE.ConeGeometry(0.22, 0.5, 3), stoff(['#d64541', '#f2c94c', '#4f9be0'][i % 3], 0.6), { pos: [x, y - 0.25, TOR], rot: [PI, 0, 0], scale: [1, 1, 0.15] });
  }
  b.teil(zylinder(0.02, 0.02, 8.4, 5), stoff('#5a3a22'), { pos: [0, 3.82, TOR], rot: [0, 0, PI / 2] });

  // Strohballen-Podeste
  for (const p of level.plattformen || []) {
    const br = p.breite || 2.4, ti = p.tiefe || 2.4, ho = p.hoehe || 1.2;
    b.teil(rundKasten(br, ho, ti, 0.14), stoff('#e3c25a'), { pos: [p.x, ho / 2, p.z] });
    for (const s of [1, -1]) b.teil(rundKasten(br + 0.04, 0.09, ti + 0.04, 0.03), stoff('#b98f3a'), { pos: [p.x, ho / 2 + s * ho * 0.24, p.z] });
    for (let i = 0; i < 14; i++) b.teil(zylinder(0.015, 0.015, 0.4, 4), stoff('#f0d67a'), { pos: [p.x + (rnd() - 0.5) * br * 0.9, ho + 0.01, p.z + (rnd() - 0.5) * ti * 0.9], rot: [PI / 2, rnd() * 3, 0] });
    addBox(solids, p.x, p.z, br, ti, ho, 0);
  }

  // Bäume, Büsche, Steine am Rand, dahinter ein Kranz aus Bäumen und Hügeln
  for (const d of level.deko || []) {
    const g = d.groesse || 1;
    if (d.art === 'baum') baueBaum(b, solids, d.x, d.z, g, 0, rnd, laub);
    else if (d.art === 'busch') {
      for (let i = 0; i < 3; i++) b.teil(kugel((0.55 + rnd() * 0.25) * g, 12), stoff(GRUEN[i % GRUEN.length]), { pos: [d.x + (i - 1) * 0.5 * g, 0.38 * g, d.z + (rnd() - 0.5) * 0.4], scale: [1, 0.85, 1] });
      addCylinder(solids, d.x, d.z, 0.7 * g, 0.8 * g, -1);
    } else if (d.art === 'stein') {
      b.teil(kugel(0.8 * g, 10), stoff('#b4afa3'), { pos: [d.x, 0.25 * g, d.z], scale: [1.25, 0.75, 1] });
      addCylinder(solids, d.x, d.z, 0.76 * g, 0.76 * g, -2);
    }
  }
  for (let i = 0; i < 34; i++) {
    const w = (i / 34) * PI * 2 + rnd() * 0.12, d = 27 + rnd() * 16;
    baueBaum(b, null, Math.cos(w) * d, Math.sin(w) * d, 1.2 + rnd() * 0.9, 0, rnd, laub, true);
  }
  for (let i = 0; i < 12; i++) {
    const w = (i / 12) * PI * 2 + 0.2, d = 70 + rnd() * 25, gr = 22 + rnd() * 14;
    b.teil(kugel(gr, 16), stoff(GRUEN[i % GRUEN.length]), { pos: [Math.cos(w) * d, -gr * 0.45, Math.sin(w) * d], scale: [1.5, 0.75, 1.5] });
  }
  // ein paar Sonnenblumen hinter dem Zaun, als Gruß aus der Welt, die danach kommt
  for (let i = 0; i < 16; i++) {
    const x = -15 + i * 2 + rnd(), z = -20.5 - rnd() * 1.5, hoch = 1.8 + rnd() * 0.7;
    b.teil(zylinder(0.04, 0.05, hoch, 6), stoff('#5b9a45'), { pos: [x, hoch / 2, z] });
    b.teil(zylinder(0.22, 0.22, 0.08, 12), stoff('#6b4426'), { pos: [x, hoch, z + 0.05], rot: [PI / 2 - 0.2, 0, 0] });
    for (let k = 0; k < 10; k++) {
      const a = (k / 10) * PI * 2;
      b.teil(kugel(0.12, 6), stoff(k % 2 ? '#ffd23f' : '#ffc21f'), { pos: [x + Math.cos(a) * 0.32, hoch + Math.sin(a) * 0.31, z + 0.03], rot: [-0.2, 0, a], scale: [1.5, 0.55, 0.25] });
    }
  }
  b.fertig();
  scene.add(welt);
  let bewuchs = null;
  if (laub) {
    laub.fertig(scene, { duenner: STIL.low ? 0.5 : 1 });
    const blumenRnd = zufall(44), blumen = [], platz = (level.flaechen || []).map((f) => ({ x: f.x, z: f.z, r: (f.radius || 13) + 0.6 }));
    const wiese = (x, z) => !platz.some((p) => Math.hypot(x - p.x, z - p.z) < p.r) && !(level.plattformen || []).some((p) => Math.abs(x - p.x) < (p.breite || 2.4) / 2 && Math.abs(z - p.z) < (p.tiefe || 2.4) / 2);
    while (blumen.length < 190) {
      const x = (blumenRnd() * 2 - 1) * 26, z = (blumenRnd() * 2 - 1) * 26;
      if (wiese(x, z)) blumen.push({ x, z, g: 0.9 + blumenRnd() * 0.7, farbe: ['#ffffff', '#ffd84f', '#ff9ac1', '#ffb347', '#c9a0ff'][Math.floor(blumenRnd() * 5)] });
    }
    const gruen = new THREE.Color('#7fbf55');
    bewuchs = createBewuchs({ scene, boden: { hoehe: h, farbe: () => gruen, frei: wiese }, groesse: 22, weit: 42, blumen });
  }

  const start = {};
  for (const art of ['ente', 'hase']) start[art] = { x: level.start[art].x, y: 0, z: level.start[art].z };
  return { solids, gelaende, hof: null, start, level, update(dt, zeit) { WIND.zeit.value = zeit; }, vorBild(kamera) { if (laub) { laub.vorBild(kamera); bewuchs.vorBild(kamera); } } };
}
