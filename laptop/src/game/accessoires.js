// Accessoires für Emmi und Hugo in der Laptop-Version, selbst gebaut aus weichen Formen.
// Welche es gibt und wer sie freischaltet, steht in content/aussehen.json.
// Jedes Teil hängt am Kopf-Gelenk der Figur (Kopfmitte bei [0, 0.25, 0.02], Scheitel bei y = 0.535).
// Hugo hat oben die Ohren: Seine Hüte sind kleiner und sitzen keck vor den Ohren auf der Stirn.
// Gebrauch: const a = baueAccessoire('strohhut', 'hase'); kopf.add(a.gruppe); a.dreht dreht sich (Propeller).
import * as THREE from 'three';
import { Bau, gelenk, kugel, kapsel, zylinder, ring, stoff, glanz, metall } from '../engine/bau.js';

const PI = Math.PI;
const SCHEITEL = 0.535;

// Ein Hut sitzt auf dem Scheitel, bei Hugo kleiner und vor den Ohren
function hutSitz(art) {
  const g = new THREE.Group();
  if (art === 'hase') { g.position.set(0, SCHEITEL - 0.045, 0.15); g.rotation.x = 0.34; g.scale.setScalar(0.74); }
  else { g.position.set(0, SCHEITEL - 0.035, 0.02); g.rotation.x = -0.08; }
  return g;
}

export const ACCESSOIRES = {
  strohhut: {
    name: 'Strohhut',
    bau(art) {
      const g = hutSitz(art), stroh = stoff('#ecc96b'), dunkel = stoff('#d2a94c');
      new Bau(g)
        .teil(zylinder(0.4, 0.41, 0.028, 32), stroh, { pos: [0, 0.01, 0] })
        .teil(ring(0.4, 0.016, 32), dunkel, { pos: [0, 0.012, 0], rot: [PI / 2, 0, 0] })
        .teil(kugel(0.215, 28), stroh, { pos: [0, 0.03, 0], scale: [1, 0.86, 1] })
        .teil(zylinder(0.212, 0.218, 0.055, 28), stoff('#d64541', 0.6), { pos: [0, 0.05, 0] })
        .fertig();
      return { gruppe: g };
    },
  },
  schleife: {
    name: 'Schleife',
    bau(art) {
      const g = new THREE.Group(), rosa = stoff('#ee6a96', 0.6), dunkel = stoff('#cf4877', 0.6);
      if (art === 'hase') { g.position.set(0.15, 0.5, 0.075); g.rotation.set(0.25, 0, -0.3); }
      else { g.position.set(0.15, 0.5, 0.1); g.rotation.set(0.2, 0, -0.5); }
      new Bau(g)
        .teil(kugel(0.085, 18), rosa, { pos: [0.085, 0.01, 0], rot: [0, 0, 0.25], scale: [1.05, 0.8, 0.45] })
        .teil(kugel(0.085, 18), rosa, { pos: [-0.085, 0.01, 0], rot: [0, 0, -0.25], scale: [1.05, 0.8, 0.45] })
        .teil(kugel(0.042, 14), dunkel, { pos: [0, 0, 0.01], scale: [1, 1.1, 0.8] })
        .fertig();
      return { gruppe: g };
    },
  },
  zylinder: {
    name: 'Zylinder',
    bau(art) {
      const g = hutSitz(art), schwarz = stoff('#2b2b2f', 0.5);
      g.rotation.z = -0.12;
      new Bau(g)
        .teil(zylinder(0.3, 0.3, 0.026, 32), schwarz, { pos: [0, 0.015, 0] })
        .teil(zylinder(0.2, 0.185, 0.3, 28), schwarz, { pos: [0, 0.175, 0] })
        .teil(zylinder(0.189, 0.191, 0.06, 28), stoff('#b8323c', 0.6), { pos: [0, 0.06, 0] })
        .fertig();
      return { gruppe: g };
    },
  },
  sonnenbrille: {
    name: 'Sonnenbrille',
    bau(art) {
      const g = new THREE.Group(), glas = glanz('#18222e'), rahmen = stoff('#10151c', 0.4);
      const y = art === 'hase' ? 0.3 : 0.295, z = art === 'hase' ? 0.285 : 0.295;
      const b = new Bau(g);
      for (const s of [1, -1]) {
        b.teil(kugel(0.1, 22), glas, { pos: [s * 0.14, y, z], rot: [-0.08, s * 0.42, 0], scale: [1, 0.86, 0.22] });
        b.teil(ring(0.097, 0.013, 24), rahmen, { pos: [s * 0.14, y, z + 0.004], rot: [-0.08, s * 0.42, 0], scale: [1, 0.86, 1] });
        b.teil(kapsel(0.011, 0.24, 8), rahmen, { pos: [s * 0.275, y + 0.012, z - 0.17], rot: [PI / 2, 0, -s * 0.2] }); // Bügel
      }
      b.teil(kapsel(0.012, 0.06, 8), rahmen, { pos: [0, y + 0.02, z + 0.03], rot: [0, 0, PI / 2] });
      b.fertig();
      return { gruppe: g };
    },
  },
  krone: {
    name: 'Krone',
    bau(art) {
      const g = hutSitz(art), gold = metall('#f0c64a');
      const b = new Bau(g);
      b.teil(new THREE.CylinderGeometry(0.2, 0.185, 0.1, 28, 1, true), gold, { pos: [0, 0.06, 0] });
      b.teil(ring(0.186, 0.016, 28), gold, { pos: [0, 0.012, 0], rot: [PI / 2, 0, 0] });
      for (let i = 0; i < 6; i++) {
        const w = (i / 6) * PI * 2 + PI / 6;
        b.teil(new THREE.ConeGeometry(0.052, 0.12, 4), gold, { pos: [Math.sin(w) * 0.193, 0.165, Math.cos(w) * 0.193], rot: [0, w + PI / 4, 0] });
        b.teil(kugel(0.022, 10), gold, { pos: [Math.sin(w) * 0.193, 0.235, Math.cos(w) * 0.193] });
        b.teil(kugel(0.024, 10), glanz(i % 2 ? '#d5453f' : '#3f8fd6'), { pos: [Math.sin(w + PI / 6) * 0.198, 0.06, Math.cos(w + PI / 6) * 0.198] });
      }
      b.fertig();
      return { gruppe: g };
    },
  },
  blumenkranz: {
    name: 'Blumenkranz',
    bau(art) {
      const g = new THREE.Group(), gruen = stoff('#5f9e4a');
      g.position.set(0, art === 'hase' ? 0.43 : 0.45, 0.02);
      g.rotation.x = -0.22;
      const R = art === 'hase' ? 0.262 : 0.255;
      const b = new Bau(g);
      b.teil(ring(R, 0.026, 32), gruen, { rot: [PI / 2, 0, 0] });
      const farben = ['#f2708f', '#fff3d0', '#f5c542', '#b58be0', '#f2708f', '#ffffff', '#f59a3c', '#b58be0', '#fff3d0'];
      farben.forEach((f, i) => {
        const w = (i / farben.length) * PI * 2 + 0.2, x = Math.sin(w) * R, z = Math.cos(w) * R;
        for (let k = 0; k < 5; k++) {
          const a = (k / 5) * PI * 2;
          b.teil(kugel(0.03, 8), stoff(f, 0.6), { pos: [x + Math.cos(a) * 0.034 * Math.cos(w), 0.022 + Math.sin(a) * 0.034, z - Math.cos(a) * 0.034 * Math.sin(w)], scale: 0.95 });
        }
        b.teil(kugel(0.024, 8), stoff('#f5b82e', 0.6), { pos: [x * 1.06, 0.022, z * 1.06] });
        b.teil(kugel(0.036, 8), stoff('#79b85a'), { pos: [Math.sin(w + 0.35) * R, 0.012, Math.cos(w + 0.35) * R], scale: [1.3, 0.5, 0.8] });
      });
      b.fertig();
      return { gruppe: g };
    },
  },
  propeller: {
    name: 'Propellermütze',
    bau(art) {
      const g = hutSitz(art);
      const b = new Bau(g), farben = ['#e2483f', '#f5c542', '#3f8fd6', '#5fae4e'];
      // Kappe aus vier bunten Vierteln, kleiner Schirm vorne
      farben.forEach((f, i) => b.teil(new THREE.SphereGeometry(0.235, 10, 12, (i * PI) / 2, PI / 2, 0, PI / 2), stoff(f, 0.6), { pos: [0, -0.01, 0], scale: [1, 0.8, 1] }));
      b.teil(zylinder(0.14, 0.14, 0.018, 20), stoff('#e2483f', 0.6), { pos: [0, 0.01, 0.2], rot: [0.18, 0, 0], scale: [1, 1, 0.75] });
      b.teil(zylinder(0.014, 0.014, 0.09, 8), metall('#cfd6dc'), { pos: [0, 0.215, 0] });
      b.fertig();
      const dreht = gelenk(g, 0, 0.265, 0);
      new Bau(dreht)
        .teil(kugel(0.026, 10), stoff('#f5c542', 0.6))
        .teil(kugel(0.07, 14), stoff('#f5c542', 0.6), { pos: [0.1, 0, 0], rot: [0.5, 0, 0], scale: [1.5, 0.12, 0.55] })
        .teil(kugel(0.07, 14), stoff('#e2483f', 0.6), { pos: [-0.1, 0, 0], rot: [-0.5, 0, 0], scale: [1.5, 0.12, 0.55] })
        .fertig();
      return { gruppe: g, dreht };
    },
  },
};

// Baut ein Accessoire für 'ente' oder 'hase'. Gibt { gruppe, dreht? } zurück oder null, wenn es das nicht gibt.
export function baueAccessoire(kennung, art) {
  const a = ACCESSOIRES[kennung];
  return a ? a.bau(art) : null;
}
