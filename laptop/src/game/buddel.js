// Opa Buddel, der Maulwurf. Er taucht aus seinem Hügel neben dem Start auf, begrüßt die beiden und meldet
// sich danach mit Tipps. Stehen die Figuren weit weg, kommt der Tipp über die Buddelfunke (Zeile unten im Bild).
// Die Sätze stehen in docs/konzeptmappe/welten/00-prolog-muehlenhof.md.
import * as THREE from 'three';
import { addCylinder, groundHeightAt } from '../engine/collision.js';
import { baueBuddel, baueHuegel } from './tiere.js';
import { animiere } from './animation.js';

const NAH = 9; // so nah am Hügel spricht er selbst, sonst über die Funke

export const SAETZE = {
  hallo: [
    'Hoppla, wer buddelt denn da? Ach, ich selbst. Der Fuchs hat eure Freunde eingesperrt. Ich hab\'s gesehen. Also, gehört.',
    'Hier, meine Buddelfunke. Wenn ihr nicht weiterwisst, funke ich euch an.',
  ],
  huhnGesehen: 'Ein Blechhuhn! Die sind innen hohl. Und oben besonders empfindlich. Spring drauf!',
  huhnBesiegt: 'Hoho! Wie in meiner Jugend. Nur mit mehr Blech.',
  festgehangen: 'Manche Käfige erreicht nur einer von euch. Probiert\'s mal mit dem anderen.',
  nurTilda: 'Schilder lügen nicht. Außer die orangen.',
  schluss: 'Die Eier sind hinter den Türen in andere Welten. Die große Sonnenblume da, die riecht nach Abenteuer.',
};

// sage(punkt, hoehe, name, text, sekunden, farbe): Sprechblase. funke(text, sekunden): Zeile unten im Bild.
export function createBuddel({ scene, welt, level, sage, funke, klang }) {
  const ort = level.buddel || { x: 3.2, z: 21.3 };
  const y = groundHeightAt(welt.solids, ort.x, ort.z);
  const huegel = baueHuegel();
  huegel.position.set(ort.x, y, ort.z);
  const modell = baueBuddel();
  const st = welt.start.ente;
  const blick = Math.atan2(st.x - ort.x, st.z + 1.5 - ort.z);
  modell.wurzel.rotation.y = blick;
  scene.add(huegel, modell.wurzel);
  addCylinder(welt.solids, ort.x, ort.z, 0.6, y + 0.3, y - 1);
  const punkt = new THREE.Vector3(ort.x, y, ort.z);

  let hoch = 0;        // 0 = im Hügel, 1 = ganz draußen
  let schlange = [];   // Sätze, die er noch sagen will: { text, sekunden }
  let redet = 0, pause = 0, wachRest = 0;
  const gesagt = new Set();
  let ohneFortschritt = 0;

  const buddel = {
    punkt, modell,
    zuruecksetzen() { schlange = []; redet = 0; pause = 0; wachRest = 0; hoch = 0; gesagt.clear(); ohneFortschritt = 0; },
    zeige(an) { huegel.visible = an; modell.wurzel.visible = an; },
    fortschritt() { ohneFortschritt = 0; },

    // Er taucht auf und sagt die Sätze nacheinander.
    sprich(texte) {
      for (const t of [].concat(texte)) schlange.push({ text: t, sekunden: Math.max(3.2, 1.6 + t.length * 0.055) });
    },
    // Einen Tipp nur einmal sagen. nah: steht eine Figur in seiner Nähe? Dann selbst, sonst über die Funke.
    melde(kennwort, punkte) {
      if (gesagt.has(kennwort)) return false;
      gesagt.add(kennwort);
      const text = SAETZE[kennwort];
      const nah = punkte.some((p) => Math.hypot(p.x - ort.x, p.z - ort.z) < NAH);
      if (nah) buddel.sprich(text);
      else { funke('Opa Buddel über die Buddelfunke: ' + text, Math.max(5, 2 + text.length * 0.06)); if (klang) klang.spiele('funke'); }
      return true;
    },

    step(dt) {
      ohneFortschritt += dt;
      if (redet > 0) { redet -= dt; if (redet <= 0) pause = 0.35; }
      else if (pause > 0) pause -= dt;
      else if (schlange.length && hoch > 0.9) {
        const s = schlange.shift();
        sage(punkt, 1.35, 'Opa Buddel', s.text, s.sekunden, '#6d5a51');
        if (klang) klang.spiele('blase');
        redet = s.sekunden;
      }
      const wach = schlange.length > 0 || redet > 0 || pause > 0;
      if (wach) wachRest = 1.2; else if (wachRest > 0) wachRest -= dt;
      const ziel = wach || wachRest > 0 ? 1 : 0;
      hoch += Math.max(-dt * 2.2, Math.min(dt * 2.6, ziel - hoch));
    },
    get sekundenOhneFortschritt() { return ohneFortschritt; },
    get beschaeftigt() { return schlange.length > 0 || redet > 0; },

    render(dt, zeit) {
      const w = modell.wurzel;
      // schaut bis zum Bauch aus dem Hügel, wackelt beim Auftauchen
      const k = hoch * hoch * (3 - 2 * hoch);
      w.position.set(ort.x, y - 1.25 + k * 1.3 + Math.sin(k * Math.PI) * 0.18, ort.z);
      w.visible = huegel.visible && hoch > 0.02;
      huegel.scale.setScalar(1 + Math.sin(k * Math.PI) * 0.06);
      if (!w.visible) return;
      animiere(modell, { tempo: 0, amBoden: true, vy: 0 }, zeit, dt);
      if (redet > 0) {
        // beim Reden fuchtelt er mit den Pfoten
        modell.armL.rotation.x += Math.sin(zeit * 9) * 0.12 - 0.1;
        modell.armR.rotation.x += Math.cos(zeit * 7) * 0.12 - 0.1;
        modell.kopf.rotation.x += Math.sin(zeit * 11) * 0.02;
      }
    },
  };
  return buddel;
}
