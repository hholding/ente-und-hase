// Rundblick über den Mühlenhof (Zwischenstand): Emmi und Hugo stehen am Start, die Kamera schaut über
// den Teich zu Mühle und Scheune. Q und R drehen die Kamera, W und S fahren näher heran und weg.
// Wird durch das richtige Spiel ersetzt, sobald Laufen und Springen eingebaut sind (PLAN.md, Schritt 4).
import { baueEmmi, baueHugo } from './figuren.js';
import { animiere } from './animation.js';

export function createHofblick({ scene, camera, licht, eingabe, welt, hinweisEl }) {
  const emmi = baueEmmi(), hugo = baueHugo();
  const figuren = [emmi, hugo];
  for (const [f, art] of [[emmi, 'ente'], [hugo, 'hase']]) {
    const s = welt.start[art];
    f.wurzel.position.set(s.x, s.y, s.z);
    f.wurzel.rotation.y = Math.PI + (art === 'ente' ? -0.5 : 0.5); // schauen zum Teich, leicht zueinander
    scene.add(f.wurzel);
  }
  let winkel = 0.1, abstand = 7.5, ziel = { x: -1.5, y: 0.9, z: 11 };
  if (hinweisEl) hinweisEl.textContent = 'Zwischenstand: Rundblick über den Hof  ·  Q und R drehen, W und S fahren näher heran und weg';
  licht.folge(0, 0, 0);

  return {
    figuren,
    setze(w, a, z) { winkel = w; if (a) abstand = a; if (z) ziel = z; },
    step() {},
    render(dt, zeit) {
      winkel += (eingabe.all.camX || 0) * dt * 0.9;
      abstand = Math.max(4, Math.min(40, abstand - (eingabe.all.moveY || 0) * dt * 8));
      for (const f of figuren) animiere(f, { tempo: 0, amBoden: true }, zeit, dt);
      welt.update(dt, zeit);
      const mx = 0, mz = 22; // Drehpunkt: der Start
      camera.position.set(mx + Math.sin(winkel) * abstand, 1.9 + abstand * 0.33, mz + Math.cos(winkel) * abstand);
      camera.lookAt(ziel.x, ziel.y, ziel.z);
    },
  };
}
