// Schwimmen und Tauchen (Michelles Wunsch, 13.12.): Die Ente geht im Teich nicht unter.
// - Wer schwimmen kann (Ente, oder "schwimmt": true in content/figuren.json), treibt an der Oberfläche,
//   paddelt etwas langsamer und kann aus dem Wasser abspringen.
// - Aktionstaste halten: abtauchen, so lange die Luft reicht. Unter Wasser erwischt sie kein Blechhecht.
// - Wer nicht schwimmen kann (Hase), fällt wie bisher durch und verliert Herzen.
// Wo Wasser ist, steht in content/level1.json unter "wasser" (siehe docs/datenformat.md).
// Läuft nach spieler.step() (main.js), damit spieler.js selbst nicht umgebaut werden muss.
import * as THREE from 'three';
import { zahl } from './welt.js';

const EINTAUCHEN = 0.3;    // so tief liegt die Ente im Wasser (Füße unter der Oberfläche)
const TAUCHTIEFE = 1.5;    // so tief taucht sie ab
const TAUCHTEMPO = 4;      // m/s runter und wieder hoch
const PADDELN = 0.7;       // Anteil vom Lauftempo an der Oberfläche
const UNTER_WASSER = 0.8;  // Anteil vom Lauftempo beim Tauchen
const RAND = 0.4;          // Abstand zum Rand der Wasserfläche

// Wasserfläche aus dem Level: { x, z, breite, tiefe, y, luft }. Ohne Eintrag gibt es kein Wasser.
export function wasserZone(level) {
  const w = level && level.wasser;
  if (!w) return null;
  const x = zahl(w.x, 0), z = zahl(w.z, 0), b = zahl(w.breite, 10), t = zahl(w.tiefe, 10);
  return { x0: x - b / 2, x1: x + b / 2, z0: z - t / 2, z1: z + t / 2, y: zahl(w.y, -0.5), luft: zahl(w.luft, 3) };
}

export function imWasser(zone, x, z) {
  return !!zone && x > zone.x0 && x < zone.x1 && z > zone.z0 && z < zone.z1;
}

export function createSchwimmen({ scene, level }) {
  const zone = wasserZone(level);
  const kreise = new Map(); // spieler -> { ring, blasen }
  const ringGeo = new THREE.RingGeometry(0.42, 0.52, 20);
  ringGeo.rotateX(-Math.PI / 2);
  const blasenGeo = (() => {
    const teile = [[0.07, 0.12, 0, 0.05], [0.05, -0.1, 0.25, 0.08], [0.04, 0.02, 0.5, -0.1]];
    const geos = teile.map(([r, x, y, z]) => new THREE.SphereGeometry(r, 6, 4).translate(x, y, z));
    const pos = [];
    for (const g of geos) { const n = g.toNonIndexed(); pos.push(...n.attributes.position.array); g.dispose(); n.dispose(); }
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    return g;
  })();
  const ringMat = new THREE.MeshBasicMaterial({ color: '#eaf7ff', transparent: true, opacity: 0.75, depthWrite: false });
  const blasenMat = new THREE.MeshBasicMaterial({ color: '#f4fbff', transparent: true, opacity: 0.85, depthWrite: false });

  function kreisFuer(s) {
    let k = kreise.get(s);
    if (!k) {
      k = { ring: new THREE.Mesh(ringGeo, ringMat), blasen: new THREE.Mesh(blasenGeo, blasenMat), t: 0 };
      k.ring.visible = false; k.blasen.visible = false;
      k.ring.renderOrder = 2; k.blasen.renderOrder = 2;
      scene.add(k.ring, k.blasen);
      kreise.set(s, k);
    }
    return k;
  }

  const kannSchwimmen = (s) => (s.cfg && typeof s.cfg.schwimmt === 'boolean') ? s.cfg.schwimmt : s.art === 'ente';

  const schwimmen = {
    zone,
    kann: kannSchwimmen, // (spieler) => true, wenn die Figur schwimmt statt unterzugehen

    // Nach spieler.step(): hält die Figur an der Oberfläche oder lässt sie tauchen.
    step(s, eingabe, dt) {
      const b = s.body;
      const warImWasser = s.schwimmt;
      s.schwimmt = false;
      s.taucht = false;
      if (s.luft === undefined) s.luft = zone ? zone.luft : 0;
      if (!zone || !kannSchwimmen(s) || b.grounded || !imWasser(zone, b.x, b.z)) {
        if (zone) s.luft = Math.min(zone.luft, s.luft + dt * 1.5);
        return;
      }
      const oben = zone.y - EINTAUCHEN;
      // Noch über dem Wasser (Sprung, Flattern): nichts tun
      if (b.y > oben + 0.01 && !(warImWasser && b.vy <= 0 && b.y < oben + 0.15)) {
        s.luft = Math.min(zone.luft, s.luft + dt * 1.5);
        return;
      }

      s.schwimmt = true;
      if (!warImWasser) {
        s.ereignisse.push('platsch');
        s.stauchung = -0.2;
      }
      // Am Rand der Wasserfläche bleiben (dahinter ist nichts)
      b.x = Math.min(zone.x1 - RAND, Math.max(zone.x0 + RAND, b.x));
      b.z = Math.min(zone.z1 - RAND, Math.max(zone.z0 + RAND, b.z));

      const willTauchen = !!(eingabe && eingabe.action) && s.luft > 0;
      if (willTauchen && !s.tauchteZuletzt && s.luft < 0.4) s.luft = 0; // erst wieder Luft holen
      const unten = zone.y - TAUCHTIEFE - EINTAUCHEN;
      if (willTauchen && s.luft > 0) {
        s.taucht = true;
        s.luft -= dt;
        if (!s.tauchteZuletzt) s.ereignisse.push('tauchen');
        b.y = Math.max(unten, b.y - TAUCHTEMPO * dt);
      } else {
        s.luft = Math.min(zone.luft, s.luft + dt * (b.y >= oben - 0.01 ? 1.5 : 0));
        b.y = Math.min(oben, b.y + TAUCHTEMPO * dt);
        if (b.y < oben - 0.05) s.taucht = true; // taucht noch auf
      }
      s.tauchteZuletzt = willTauchen && s.taucht;
      b.vy = 0;
      // Absprung aus dem Wasser erlauben (nur an der Oberfläche), Flattern wieder auffüllen
      if (!s.taucht) { s.coyote = 0.1 + dt; s.flatterRest = s.flatterMax; }
      else s.coyote = 0;
      // langsamer im Wasser
      const max = s.tempo * (s.taucht ? UNTER_WASSER : PADDELN);
      const v = Math.hypot(b.vx, b.vz);
      if (v > max) { b.vx *= max / v; b.vz *= max / v; }
    },

    // Einmal pro Bild, nach spieler.render(): paddeln, Kreise im Wasser, Blasen beim Tauchen
    render(alle, dt, zeit) {
      if (!zone) return;
      for (const s of alle) {
        if (!kannSchwimmen(s)) continue;
        const k = kreisFuer(s);
        const da = s.dabei !== false && s.schwimmt && s.modell.wurzel.visible !== false;
        k.ring.visible = da;
        k.blasen.visible = da && s.taucht;
        if (!da) continue;
        const m = s.modell, w = m.wurzel;
        k.t += dt;
        // Ring breitet sich aus und wird wieder klein, beim Tauchen schneller
        const puls = (k.t * (s.taucht ? 2.2 : 1.1)) % 1;
        k.ring.position.set(w.position.x, zone.y + 0.03, w.position.z);
        k.ring.scale.setScalar(0.8 + puls * 0.9);
        k.ring.material.opacity = 0.75 * (1 - puls * 0.7);
        if (s.taucht) {
          const steig = (k.t * 1.6) % 1;
          k.blasen.position.set(w.position.x, zone.y - 0.2 + steig * 0.5, w.position.z);
          k.blasen.scale.setScalar(0.7 + steig * 0.5);
        }
        // Paddeln: sanft schaukeln, Flügel angelegt, beim Abtauchen Kopf nach unten
        const tempo = Math.hypot(s.body.vx, s.body.vz);
        m.pose.position.y = Math.sin(zeit * 3) * 0.03;
        m.pose.rotation.z = Math.sin(zeit * 2.2 + (tempo > 0.5 ? zeit * 4 : 0)) * 0.08;
        m.pose.rotation.x = s.taucht ? 0.7 : Math.min(0.12, tempo * 0.03);
        if (m.fluegel) {
          const f = 0.15 + (tempo > 0.5 ? Math.abs(Math.sin(zeit * 8)) * 0.2 : 0);
          m.fluegel[0].rotation.z = f;
          m.fluegel[1].rotation.z = -f;
        }
      }
    },
  };
  return schwimmen;
}
