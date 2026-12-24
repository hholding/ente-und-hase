// Deko einer Art (alle Bäume, alle Kohlköpfe einer Welt) in der Laptop-Stufe "hoch".
// Vor jedem Durchlauf wird Stück für Stück entschieden, was die Kamera sieht und wie fein es sein muss.
// Für die Schatten gibt es eigene, kürzere Listen: Jede Schattenkarte zeichnet nur, was wirklich in sie fällt.
import * as THREE from 'three';
import { bestelle, stufeFuer, eckenzahl, FEHLER } from './stufen.js';

const kugel = new THREE.Sphere(), sicht = new THREE.Frustum(), pv = new THREE.Matrix4();

function netz(geo, material, n, name) {
  const m = new THREE.InstancedMesh(geo, material, n); m.name = name; m.count = 0; m.visible = false; m.frustumCulled = false; m.matrixAutoUpdate = false;
  m.receiveShadow = true; m.castShadow = false; m.userData.puffer = [m.instanceMatrix, null].map((a) => ({ a: (a || new THREE.InstancedBufferAttribute(new Float32Array(n * 16), 16)).setUsage(THREE.DynamicDrawUsage), schluessel: 0 })); m.userData.haufen = true; m.userData.z = 0; return m;
}
// Jede Hälfte des geteilten Bildes hat ihre eigenen Listen. Zur Grafikkarte geht eine Liste nur, wenn sich in ihr etwas geändert hat
let haelfte = 0;
function leere(m) { m.count = 0; m.userData.z = 1e4; m.userData.neu = 17; m.instanceMatrix = m.userData.puffer[haelfte].a; }
function lege(m, o, g, d) {
  const a = m.instanceMatrix.array, k = m.count++ * 16, e = o.e; for (let i = 0; i < 16; i++) a[k + i] = e[i]; if (g < 1) for (let i = 0; i < 11; i++) a[k + i] *= g; if (d < m.userData.z) m.userData.z = d; m.userData.neu = Math.imul(m.userData.neu ^ (o.nr * 64 + Math.round(g * 32)), 0x5bd1e995) ^ (m.userData.neu >>> 13);
}
function fertig(m) { const p = m.userData.puffer[haelfte], s = m.userData.neu + m.count * 7; m.visible = m.count > 0; if (m.count && p.schluessel !== s) { p.schluessel = s; p.a.clearUpdateRanges(); p.a.addUpdateRange(0, m.count * 16); p.a.needsUpdate = true; } }

// matrizen: Lage jedes Stücks. laub: { material, tiefe, stufen: [fein, grob] } oder null. stoert(o, box, c): steht das Stück im Weg?
export function baueHaufen({ scene, art, geo, matrizen, durch, dicht, laub, ultra, stoert, eigene }) {
  geo.computeBoundingBox(); geo.computeBoundingSphere(); const bx = geo.boundingBox, bk = geo.boundingSphere.clone(), breite = Math.max(bx.max.x - bx.min.x, bx.max.y - bx.min.y, bx.max.z - bx.min.z);
  if (laub) for (const g of laub.stufen) g.computeBoundingSphere(); if (laub) { const l = laub.stufen[0].boundingSphere; bk.radius = Math.max(bk.radius, bk.center.distanceTo(l.center) + l.radius); }
  let gross = 0; const v = new THREE.Vector3();
  const kr = laub ? (() => { const g = laub.stufen[0]; g.computeBoundingBox(); const b = g.boundingBox; return { r: Math.max(b.max.x, -b.min.x, b.max.z, -b.min.z), u: b.min.y }; })() : null; // Krone: Halbmesser und Unterkante
  const stuecke = matrizen.map((m, nr) => { const e = Array.from(m.elements), g = Math.hypot(e[0], e[1], e[2]); v.copy(bk.center).applyMatrix4(m); gross = Math.max(gross, g * breite); return { nr, e, g, x: v.x, y: v.y, z: v.z, r: bk.radius * g, gross: g * breite, d: 0, stufe: 0 }; }), n = stuecke.length;
  const name = 'deko-' + art, alle = [], neu = (g, m, nm, wer = n) => { const x = netz(g, m, wer, nm); scene.add(x); alle.push(x); return x; };
  const fein = neu(geo, dicht, name), bild = Array(FEHLER.length + 1).fill(fein), bilder = [fein], klar = neu(geo, durch, name), blatt = laub && laub.stufen.map((g) => neu(g, laub.material, 'laub'));
  const wurf = [0, 1].map(() => neu(geo, dicht, name)), wurfBlatt = laub && [0, 1].map((i) => { const m = neu(laub.stufen[ultra && !i ? 0 : 1], laub.material, 'laub'); m.customDepthMaterial = laub.tiefe; return m; });
  for (const l of [...wurf, ...(wurfBlatt || [])]) l.castShadow = true;
  bestelle(geo, { wennFertig(stufen) { stufen.forEach((g, i) => { if (!i) return; if (g === stufen[i - 1]) bild[i] = bild[i - 1]; else { eigene.push(g); bild[i] = neu(g, dicht, name); bilder.push(bild[i]); } }); wurf.forEach((m, i) => { m.geometry = stufen[ultra ? 1 + i : i ? 4 : 2]; }); } });
  const sichtbar = [], genau = art === 'sonnenblume' && n < 80 ? 0.4 : 1; // wenige Sonnenblumen: Blätter bleiben auch fern erhalten
  return {
    art, alle, schwer: n * eckenzahl(geo) * 0.3, // grob, wie viel dieser Haufen im fernen Schatten kostet
    werfer: (i) => wurfBlatt ? [wurf[i], wurfBlatt[i]] : [wurf[i]],
    fuerKamera(k, geteilt, halb) {
      haelfte = halb; const c = k.position, grob = ultra ? 0.5 : geteilt ? 3.4 : 1.8, weit = geteilt ? 30 : ultra ? 110 : 62; sicht.setFromProjectionMatrix(pv.multiplyMatrices(k.projectionMatrix, k.matrixWorldInverse)); sichtbar.length = 0;
      for (const o of stuecke) {
        o.d = Math.max(0, Math.hypot(o.x - c.x, o.y - c.y, o.z - c.z) - o.r); o.stufe = stufeFuer(o.d, grob * genau / o.g);
        o.weit = Math.max(geteilt ? 26 : 38, o.gross * weit); if (o.d > o.weit) continue; kugel.center.set(o.x, o.y, o.z); kugel.radius = o.r + 0.2; if (sicht.intersectsSphere(kugel)) sichtbar.push(o);
      }
      bilder.forEach(leere); leere(klar); if (blatt) blatt.forEach(leere);
      for (const o of sichtbar) {
        const g = Math.min(1, Math.ceil((o.weit - o.d) / (o.weit * 0.1) * 32) / 32), im = o.d < 34 && stoert(o, bx, c); if (im && art === 'kelp' || laub && o.gross > 2.5 && Math.hypot(o.e[12] - c.x, o.e[14] - c.z) < kr.r * o.g + 1.6 && c.y > o.e[13] + kr.u * o.g - 1.6) continue; /* Kamera steckt in der Krone: ganz weg statt Stamm ohne Blätter */ lege(im ? klar : bild[o.stufe], o, g, o.d); // am Rand der Sichtweite wachsen die Stücke heran statt aufzuspringen
        if (blatt) lege(blatt[o.d < (ultra ? 34 : geteilt ? 8 : 16) ? 0 : 1], o, g, o.d + 0.5);
      }
      bilder.forEach(fertig); fertig(klar); if (blatt) blatt.forEach(fertig);
    },
    // Schattenkarte i (0 nah, 1 fern): t ist ihre Mitte, w ihre halbe Kantenlänge, rechts und auf ihre Achsen
    fuerSchatten(i, t, w, rechts, auf, halb) {
      haelfte = halb; const l = wurf[i], b = wurfBlatt && wurfBlatt[i]; leere(l); if (b) leere(b);
      for (const o of stuecke) {
        if (i && o.gross < 0.7) continue; const x = o.x - t.x, y = o.y - t.y, z = o.z - t.z; if (Math.abs(x * rechts.x + y * rechts.y + z * rechts.z) > w + o.r || Math.abs(x * auf.x + y * auf.y + z * auf.z) > w + o.r) continue;
        lege(l, o, 1, 0); if (b) lege(b, o, 1, 0);
      }
      fertig(l); if (b) fertig(b);
    },
    nachSchatten(i) { wurf[i].visible = false; if (wurfBlatt) wurfBlatt[i].visible = false; },
    entsorge() { for (const m of alle) m.dispose(); },
  };
}
