// Stapel: Alle gleichen beweglichen Teile einer Welt (Eier, Plattformen, Gegnerbeine ...) sind zusammen EIN Draw Call.
// Ein Teil ist ein leerer Knoten (THREE.Object3D) im Szenenbaum. Man bewegt ihn wie jedes andere Objekt, gezeichnet
// wird er vom InstancedMesh seiner Form.
//   stapel.form('ei', () => geometrie)      Form einmal anmelden (zweites Mal: nichts passiert)
//   const k = stapel.neu('ei', eltern)      Knoten anlegen (eltern: Szene oder anderer Knoten)
//   k.visible = false                       ausblenden (gilt auch für Kinder)
//   stapel.farbe(k, '#ff0000')              eigene Tönung
// Bewegte Dinge: bewege(k) einmal anmelden. Dann merkt sich vorher() die Lage vor dem Logikschritt, und
// render(alpha) zeigt sie dazwischen: So läuft alles bei 30, 60 und 120 Bildern gleich weich.
import * as THREE from 'three';
import { figurenMaterial, kunst } from './bau.js';


export function createStapel(scene, { schatten = false } = {}) {
  const formen = new Map();
  const bewegte = [];
  const weiss = new THREE.Color('#ffffff');

  const st = {
    stoff: null, // eigener Grundstoff für neue Formen (nur Stufe "hoch": Bosse geben die Sicht auf die Figuren frei)
    form(name, baue, material) {
      if (!formen.has(name)) formen.set(name, { geo: typeof baue === 'function' ? baue() : baue, material: material || (st.stoff && !kunst.deckend.test(name) ? st.stoff : figurenMaterial), knoten: [], mesh: null, bunt: false });
      if (kunst && !formen.get(name).geschweisst) { const f = formen.get(name); f.geschweisst = true; kunst.schweisse(f.geo); }
      return name;
    },
    hat: (name) => formen.has(name),
    neu(name, eltern) {
      const f = formen.get(name);
      if (!f) throw new Error('Unbekannte Form: ' + name);
      const k = new THREE.Object3D();
      k.userData.form = f; k.userData.tint = null;
      f.knoten.push(k);
      (eltern || scene).add(k);
      return k;
    },
    // Einen Knoten aufnehmen, den es schon gibt (Landezeichen: Sie ziehen mit der Figur von Welt zu Welt). Tönung und renderOrder bringt er mit
    nimm(name, k) { const f = formen.get(name); k.userData.form = f; f.bunt = f.geordnet = true; if (!f.knoten.includes(k)) f.knoten.push(k); scene.add(k); return k; },
    entferne(k) {
      const f = k.userData.form;
      if (f) { const i = f.knoten.indexOf(k); if (i >= 0) f.knoten.splice(i, 1); }
      for (const c of k.children.slice()) st.entferne(c);
      if (k.parent) k.parent.remove(k);
      const j = bewegte.indexOf(k); if (j >= 0) bewegte.splice(j, 1);
    },
    farbe(k, farbe) { k.userData.tint = farbe ? new THREE.Color(farbe) : null; k.userData.form.bunt = true; },
    // Alles unter k heller zeichnen (0: normal, 1: fast doppelt so hell). Für das weiche Aufleuchten nach einem Treffer
    hell(k, q) { if (k.userData.form) { k.userData.hell = q; k.userData.form.bunt = true; } for (const c of k.children) st.hell(c, q); },
    bewege(k) { k.userData.von = k.position.clone(); k.userData.nach = k.position.clone(); k.userData.wv = 0; k.userData.wn = 0; bewegte.push(k); return k; },
    // Lage eines angemeldeten Knotens im Logikschritt setzen. sofort: ohne Übergang (Neustart)
    setze(k, x, y, z, winkel, sofort) {
      const u = k.userData;
      u.nach.set(x, y, z);
      if (winkel !== undefined) u.wn = winkel;
      if (sofort) { u.von.copy(u.nach); u.wv = u.wn; }
    },
    vorher() { for (const k of bewegte) { const u = k.userData; u.von.copy(u.nach); u.wv = u.wn; } },
    zwischen(alpha) {
      for (const k of bewegte) {
        const u = k.userData;
        k.position.lerpVectors(u.von, u.nach, alpha);
        let d = u.wn - u.wv; if (d > Math.PI) d -= Math.PI * 2; else if (d < -Math.PI) d += Math.PI * 2;
        k.rotation.y = u.wv + d * alpha;
      }
    },
    // Nach scene.updateMatrixWorld() aufrufen: Lagen in die Instanzen schreiben. (x, z)-Punkte: nur Nahes zeichnen.
    zeichne(punkte, weit) {
      const w2 = weit * weit;
      for (const f of formen.values()) {
        const n = f.knoten.length;
        if (!n) { if (f.mesh) f.mesh.visible = false; continue; }
        if (!f.mesh || f.platz < n) {
          if (f.mesh) { scene.remove(f.mesh); f.mesh.dispose(); }
          f.platz = Math.ceil(n * 1.4) + 2;
          f.mesh = new THREE.InstancedMesh(f.geo, f.material, f.platz);
          f.mesh.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
          f.mesh.frustumCulled = false; f.mesh.matrixAutoUpdate = false;
          f.mesh.castShadow = schatten && !f.material.userData.ohneSchatten; f.mesh.receiveShadow = !!schatten && !!f.material.userData.allstoff;
          scene.add(f.mesh);
        }
        if (f.bunt && !f.mesh.instanceColor) f.mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(f.platz * 3).fill(1), 3);
        const m = f.mesh.instanceMatrix.array;
        let i = 0, vorn = 0;
        for (const k of f.knoten) {
          let o = k, da = true;
          while (o && o !== scene) { if (!o.visible) { da = false; break; } o = o.parent; }
          if (!da) continue;
          const e = k.matrixWorld.elements;
          if (punkte && !k.userData.immer) {
            let nah = false;
            for (const p of punkte) { const dx = e[12] - p.x, dz = e[14] - p.z; if (dx * dx + dz * dz < w2) { nah = true; break; } }
            if (!nah) continue;
          }
          m.set(e, i * 16);
          if (f.bunt) { const c = k.userData.tint || weiss, h = 1 + (k.userData.hell || 0) * 0.9; f.mesh.instanceColor.setXYZ(i, c.r * h, c.g * h, c.b * h); }
          if (k.renderOrder > vorn) vorn = k.renderOrder;
          i++;
        }
        if (f.geordnet) f.mesh.renderOrder = vorn;
        f.mesh.count = i; f.mesh.visible = i > 0;
        if (i) { f.mesh.instanceMatrix.needsUpdate = true; if (f.bunt) f.mesh.instanceColor.needsUpdate = true; }
      }
    },
    // Fernseher, einmal je Kamera nach zeichne(): Formen ausblenden, von denen kein Teil im Bild liegt (spart Draw Calls)
    fuerKamera(ebenen) {
      for (const f of formen.values()) {
        if (!f.mesh || !f.mesh.count) continue;
        if (f.r === undefined) { f.geo.computeBoundingSphere(); const b = f.geo.boundingSphere; f.r = b.radius + b.center.length(); }
        const m = f.mesh.instanceMatrix.array; let da = false;
        for (let i = 0; i < f.mesh.count && !da; i++) {
          const o = i * 16, x = m[o + 12], y = m[o + 13], z = m[o + 14];
          const g = Math.sqrt(Math.max(m[o] * m[o] + m[o + 1] * m[o + 1] + m[o + 2] * m[o + 2], m[o + 4] * m[o + 4] + m[o + 5] * m[o + 5] + m[o + 6] * m[o + 6], m[o + 8] * m[o + 8] + m[o + 9] * m[o + 9] + m[o + 10] * m[o + 10]));
          da = true;
          for (let j = 0; j < 4; j++) { const p = ebenen[j]; if (p.normal.x * x + p.normal.y * y + p.normal.z * z + p.constant < -f.r * g - 0.1) { da = false; break; } }
        }
        f.mesh.visible = da;
      }
    },
    entsorge() { for (const f of formen.values()) { f.geo.dispose(); if (f.mesh) f.mesh.dispose(); } formen.clear(); bewegte.length = 0; },
  };
  return st;
}
