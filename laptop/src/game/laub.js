// Laub: Aus glatten Kugelkronen werden buschige Kronen. Auf jede Kugel kommen kleine Blätter (InstancedMesh),
// die sich mit der Krone im Wind wiegen und dazu ein wenig zittern.
import * as THREE from 'three';
import { windMaterial } from '../engine/wind.js';
import { zufall } from './hof.js';

const FELD = 17; // Blätter liegen in Feldern dieser Kantenlänge, damit nur gezeichnet wird, was im Bild ist

function blattForm() {
  const g = new THREE.BufferGeometry();
  // Raute mit zwei Dreiecken, leicht gewölbt. Mitte im Ursprung, Oberseite nach +z.
  g.setAttribute('position', new THREE.BufferAttribute(new Float32Array([0, -0.5, -0.06, 0.33, 0.04, 0.05, 0, 0.5, -0.06, -0.33, 0.04, 0.05]), 3));
  g.setAttribute('normal', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), 3));
  g.setIndex([0, 1, 2, 0, 2, 3]);
  return g;
}

export function createLaub() {
  const kugeln = [], netze = [], v = new THREE.Vector3();
  return {
    // kugel: { x, y, z, r, sy (Höhe zu Breite), farbe, wind, dicht (Blätter je m²), gross (Blattgröße), gruppe, schnee (0 bis 1) }
    kugel(k) { kugeln.push(Object.assign({ sy: 1, dicht: 20, gross: 0.29, gruppe: 0, schnee: 0 }, k)); },

    fertig(scene, { duenner = 1 } = {}) {
      const rnd = zufall(77), felder = new Map(), jeGruppe = new Map();
      for (const k of kugeln) { if (!jeGruppe.has(k.gruppe)) jeGruppe.set(k.gruppe, []); jeGruppe.get(k.gruppe).push(k); }
      const n = new THREE.Vector3(), vorn = new THREE.Vector3(0, 0, 1), q = new THREE.Quaternion(), dreh = new THREE.Quaternion(), p = new THREE.Vector3(), s = new THREE.Vector3(), m = new THREE.Matrix4();
      const grund = new THREE.Color(), c = new THREE.Color(), weiss = new THREE.Color('#f4faff');
      for (const k of kugeln) {
        const anzahl = Math.round(4 * Math.PI * k.r * k.r * k.dicht * duenner), nachbarn = jeGruppe.get(k.gruppe);
        grund.set(k.farbe);
        for (let i = 0; i < anzahl; i++) {
          const ny = rnd() * 1.85 - 0.85, w = rnd() * 6.283, f = Math.sqrt(1 - Math.min(1, ny * ny));
          n.set(Math.cos(w) * f, ny, Math.sin(w) * f);
          const r = k.r * (0.97 + rnd() * 0.1);
          p.set(k.x + n.x * r, k.y + n.y * r * k.sy, k.z + n.z * r);
          // Blätter, die in einer Nachbarkugel steckten, sieht niemand
          let innen = false;
          for (const o of nachbarn) if (o !== k && (p.x - o.x) ** 2 + ((p.y - o.y) / o.sy) ** 2 + (p.z - o.z) ** 2 < (o.r * 0.94) ** 2) { innen = true; break; }
          if (innen) continue;
          const ober = n.y;
          n.x += (rnd() - 0.5) * 1.3; n.y += (rnd() - 0.35) * 1.0; n.z += (rnd() - 0.5) * 1.3; n.normalize();
          q.setFromUnitVectors(vorn, n).multiply(dreh.setFromAxisAngle(vorn, rnd() * 6.283));
          const g = k.gross * (0.7 + rnd() * 0.6);
          m.compose(p, q, s.set(g, g, g));
          const oben = (p.y - k.y) / (k.r * k.sy); // -1 unten, 1 oben: unten satter, oben heller
          c.copy(grund).multiplyScalar(0.92 + oben * 0.2 + (rnd() - 0.5) * 0.28);
          c.r *= 1 + rnd() * 0.22;
          if (k.schnee && ober > 0.55 - k.schnee * 0.7 + rnd() * 0.35) c.copy(weiss).multiplyScalar(0.92 + rnd() * 0.08);
          const feld = Math.round(p.x / FELD) + ',' + Math.round(p.z / FELD);
          if (!felder.has(feld)) felder.set(feld, []);
          felder.get(feld).push([m.elements.slice(), c.r, c.g, c.b, k.wind]);
        }
      }
      const mat = windMaterial(new THREE.MeshStandardMaterial({ roughness: 0.8, side: THREE.DoubleSide }), { flattern: true, weich: true, durchsicht: true });
      const form = blattForm();
      for (const F of felder.values()) {
        // gemischt, damit vorBild() alle Kronen gleichmäßig ausdünnt
        for (let i = F.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)), t = F[i]; F[i] = F[j]; F[j] = t; }
        const zahl = F.length, geo = form.clone(), farben = new Float32Array(zahl * 3), winde = new Float32Array(zahl * 4);
        F.forEach((b, i) => { farben.set([b[1], b[2], b[3]], i * 3); winde.set(b[4], i * 4); });
        geo.setAttribute('wind', new THREE.InstancedBufferAttribute(winde, 4));
        const mesh = new THREE.InstancedMesh(geo, mat, zahl);
        F.forEach((b, i) => mesh.instanceMatrix.array.set(b[0], i * 16));
        mesh.instanceColor = new THREE.InstancedBufferAttribute(farben, 3);
        mesh.receiveShadow = true; // den Schatten werfen die Kugeln darunter
        mesh.computeBoundingSphere(); mesh.boundingSphere.radius += 1;
        mesh.name = 'laub'; mesh.userData.alle = zahl; netze.push(mesh);
        scene.add(mesh);
      }
    },

    // Weit weg reicht weniger: ab 14 m vom Feldrand wird das Laub dünner, ab 45 m bleibt knapp die Hälfte.
    vorBild(kamera) {
      for (const m of netze) {
        const d = v.copy(m.boundingSphere.center).distanceTo(kamera.position) - m.boundingSphere.radius;
        m.count = Math.ceil(m.userData.alle * (1 - 0.55 * Math.max(0, Math.min(1, (d - 14) / 31))));
      }
    },
  };
}
