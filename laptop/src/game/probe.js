// Probebühne (?probe=figuren): Emmi und Hugo auf einem Stück Wiese, zum Ansehen und Abnehmen.
// Tasten: 1 Stehen, 2 Laufen, 3 Springen, 4 Flattern, 5 Schwimmen. Q und R drehen die Kamera.
import * as THREE from 'three';
import { Bau, kugel, zylinder, stoff } from '../engine/bau.js';
import { baueEmmi, baueHugo } from './figuren.js';
import { animiere } from './animation.js';

export function createProbe({ scene, camera, licht, eingabe, hinweisEl }) {
  // Wiese mit Sandweg, ein paar Blumen und Steinen
  const boden = new THREE.Mesh(new THREE.CircleGeometry(40, 64), new THREE.MeshStandardMaterial({ color: '#86bd5c', roughness: 1 }));
  boden.rotation.x = -Math.PI / 2;
  boden.receiveShadow = true;
  scene.add(boden);
  const deko = new THREE.Group();
  const b = new Bau(deko);
  b.teil(zylinder(2.6, 2.6, 0.02, 48), stoff('#e3cf9f', 1), { pos: [0, 0.01, 0.2], scale: [1.5, 1, 0.9] });
  const blumen = ['#ffffff', '#ffd84f', '#ff9ac1', '#ffffff', '#ffb347'];
  for (let i = 0; i < 46; i++) {
    const w = i * 2.399, d = 2.9 + (i % 7) * 0.75 + (i % 3) * 0.3;
    const x = Math.sin(w) * d * 1.3, z = Math.cos(w) * d - 0.8;
    b.teil(zylinder(0.012, 0.012, 0.16, 5), stoff('#5aa23c'), { pos: [x, 0.08, z] });
    b.teil(kugel(0.05, 10), stoff(blumen[i % blumen.length], 0.7), { pos: [x, 0.17, z], scale: [1, 0.45, 1] });
    b.teil(kugel(0.022, 8), stoff('#f2b632', 0.7), { pos: [x, 0.185, z] });
  }
  for (const [x, z, g] of [[-2.6, -1.6, 0.5], [2.9, -2.2, 0.7], [3.4, 0.9, 0.35], [-3.3, 1.2, 0.4]]) {
    b.teil(kugel(g, 14), stoff('#a9a59c', 0.95), { pos: [x, g * 0.35, z], scale: [1.2, 0.7, 1] });
  }
  b.fertig();
  scene.add(deko);

  const emmi = baueEmmi(), hugo = baueHugo();
  emmi.wurzel.position.set(-0.62, 0, 0);
  hugo.wurzel.position.set(0.62, 0, 0);
  emmi.wurzel.rotation.y = 0.22;
  hugo.wurzel.rotation.y = -0.22;
  scene.add(emmi.wurzel, hugo.wurzel);
  const figuren = [emmi, hugo];

  let modus = 1, winkel = 0, sprungZeit = 0;
  const NAMEN = { 1: 'Stehen', 2: 'Laufen', 3: 'Springen', 4: 'Flattern (nur Emmi)', 5: 'Schwimmen' };
  window.addEventListener('keydown', (e) => {
    const n = Number(e.key);
    if (n >= 1 && n <= 5) { modus = n; sprungZeit = 0; zeigeHinweis(); }
  });
  function zeigeHinweis() {
    if (hinweisEl) hinweisEl.textContent = 'Probebild: ' + NAMEN[modus] + '  ·  Tasten 1 bis 5 wechseln die Bewegung, Q und R drehen die Kamera';
  }
  zeigeHinweis();
  licht.folge(0, 0, 0);

  return {
    figuren,
    setze(m, w) { modus = m; if (typeof w === 'number') winkel = w; zeigeHinweis(); },
    step() {},
    render(dt, zeit) {
      winkel += (eingabe.all.camX || 0) * dt * 1.6;
      sprungZeit += dt;
      for (const f of figuren) {
        const zustand = { tempo: 0, amBoden: true, vy: 0 };
        let y = 0;
        if (modus === 2) zustand.tempo = 1;
        if (modus === 3 || (modus === 4 && f.art === 'hase')) {
          const t = sprungZeit % 1.3, hoch = f.art === 'hase' ? 1.5 : 0.95;
          if (t < 0.9) { const p = t / 0.9; y = 4 * hoch * p * (1 - p); zustand.amBoden = false; zustand.vy = (1 - 2 * p) * 6; }
        }
        if (modus === 4 && f.art === 'ente') { y = 0.9 + Math.sin(zeit * 1.5) * 0.15; zustand.amBoden = false; zustand.vy = -1.5; zustand.flattert = true; }
        if (modus === 5 && f.art === 'ente') { zustand.schwimmt = true; zustand.tempo = 0.5; zustand.amBoden = false; }
        f.wurzel.position.y = y;
        animiere(f, zustand, zeit, dt);
      }
      const r = 3.6;
      camera.position.set(Math.sin(winkel) * r, 1.25, Math.cos(winkel) * r);
      camera.lookAt(0, 0.72, 0);
    },
  };
}
