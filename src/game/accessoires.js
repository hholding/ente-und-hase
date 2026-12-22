// Accessoires für Emmi und Hugo, aus einfachen Formen (Liste: docs/figurenwahl.md, "Michelles Liste").
// Jedes Teil ist ein zusammengefasstes Mesh (ein Draw Call). Der Ursprung ist der Ankerpunkt,
// vorne ist +z, Maße in Metern passend zu den einfachen Figuren (Kopf etwa 0,25 m Radius):
//   kopf:    oben auf dem Kopf, etwas eingesunken, damit Hüte aufliegen (Ente [0, 0.99, 0.2], Hase [0, 1.06, 0.08] ab den Füßen)
//   hals:    unten am Kopf     (Ente [0, 0.6, 0.12], Hase [0, 0.66, 0.06])
//   ruecken: hinten am Körper  (Ente [0, 0.5, -0.38], Hase [0, 0.45, -0.27])
// Die Sonnenbrille hängt auch am Kopf-Anker und sitzt von dort aus vor den Augen.
// Gebrauch: const mesh = baueAccessoire('strohhut'); ankerKopf.add(mesh);
import * as THREE from 'three';
import { merge } from '../engine/geo.js';
import { teil, kugel } from './rundformen.js';
import { figurenMaterial } from './bau.js';

const ring = (r, rohr, farbe, opts) => teil(new THREE.TorusGeometry(r, rohr, 6, 18), farbe, opts);
const zyl = (oben, unten, h, farbe, opts, seg = 14) => teil(new THREE.CylinderGeometry(oben, unten, h, seg), farbe, opts);
const box = (b, h, t, farbe, opts) => teil(new THREE.BoxGeometry(b, h, t), farbe, opts);

export const ACCESSOIRES = {
  strohhut: {
    name: 'Strohhut', sitz: 'kopf',
    bau: () => [
      zyl(0.36, 0.36, 0.025, '#e6c36a', { pos: [0, -0.03, 0] }, 18),
      zyl(0.16, 0.19, 0.15, '#e6c36a', { pos: [0, 0.05, 0] }),
      zyl(0.195, 0.195, 0.045, '#d64541', { pos: [0, 0.0, 0] }),
    ],
  },
  schleife: {
    name: 'Schleife', sitz: 'kopf',
    bau: () => [
      teil(kugel(0.07, 0), '#e85d8a', { pos: [0.21, -0.03, 0.02], scale: [0.6, 1, 1.4], rot: [0, 0, 0.5] }),
      teil(kugel(0.07, 0), '#e85d8a', { pos: [0.11, 0.05, 0.02], scale: [0.6, 1, 1.4], rot: [0, 0, 0.5] }),
      teil(kugel(0.04, 0), '#c9436d', { pos: [0.16, 0.01, 0.02] }),
    ],
  },
  halstuch: {
    name: 'Rotes Halstuch', sitz: 'hals',
    bau: () => [
      ring(0.2, 0.045, '#d64541', { rot: [Math.PI / 2, 0, 0], scale: [1, 1.1, 1] }),
      teil(new THREE.ConeGeometry(0.1, 0.18, 3), '#d64541', { pos: [0, -0.09, 0.2], rot: [Math.PI, 0, 0], scale: [1, 1, 0.35] }),
      teil(kugel(0.018, 0), '#ffffff', { pos: [0.03, -0.06, 0.225] }),
      teil(kugel(0.018, 0), '#ffffff', { pos: [-0.04, -0.1, 0.22] }),
    ],
  },
  krone: {
    name: 'Krone', sitz: 'kopf',
    bau: () => {
      const t = [zyl(0.14, 0.13, 0.09, '#f2c94c', { pos: [0, 0.02, 0] })];
      for (let i = 0; i < 5; i++) {
        const w = (i / 5) * Math.PI * 2;
        t.push(teil(new THREE.ConeGeometry(0.04, 0.1, 4), '#f2c94c', { pos: [Math.sin(w) * 0.12, 0.11, Math.cos(w) * 0.12] }));
        t.push(teil(kugel(0.022, 0), i % 2 ? '#d64541' : '#4fa3e0', { pos: [Math.sin(w) * 0.14, 0.03, Math.cos(w) * 0.14] }));
      }
      return t;
    },
  },
  sonnenbrille: {
    name: 'Sonnenbrille', sitz: 'kopf',
    bau: () => [
      zyl(0.075, 0.075, 0.02, '#1f2a36', { pos: [0.1, -0.115, 0.24], rot: [Math.PI / 2, 0, 0] }),
      zyl(0.075, 0.075, 0.02, '#1f2a36', { pos: [-0.1, -0.115, 0.24], rot: [Math.PI / 2, 0, 0] }),
      box(0.07, 0.02, 0.02, '#2b2b2b', { pos: [0, -0.095, 0.245] }),
      box(0.02, 0.02, 0.2, '#2b2b2b', { pos: [0.18, -0.095, 0.15] }),
      box(0.02, 0.02, 0.2, '#2b2b2b', { pos: [-0.18, -0.095, 0.15] }),
      teil(kugel(0.018, 0), '#ffffff', { pos: [0.12, -0.085, 0.255] }), // Glanzpunkt
    ],
  },
  blumenkranz: {
    name: 'Blumenkranz', sitz: 'kopf',
    bau: () => {
      const t = [ring(0.19, 0.025, '#5f9e4a', { pos: [0, -0.03, 0], rot: [Math.PI / 2, 0, 0] })];
      const farben = ['#f4a7b9', '#ffffff', '#f2c94c', '#b28dd6'];
      for (let i = 0; i < 8; i++) {
        const w = (i / 8) * Math.PI * 2;
        t.push(teil(kugel(0.045, 0), farben[i % 4], { pos: [Math.sin(w) * 0.19, -0.01, Math.cos(w) * 0.19] }));
        t.push(teil(kugel(0.018, 0), '#f2a541', { pos: [Math.sin(w) * 0.19, 0.03, Math.cos(w) * 0.19] }));
      }
      return t;
    },
  },
  zylinder: {
    name: 'Zylinder', sitz: 'kopf',
    bau: () => [
      zyl(0.3, 0.3, 0.025, '#2b2b2b', { pos: [0, -0.03, 0] }, 18),
      zyl(0.16, 0.16, 0.3, '#2b2b2b', { pos: [0, 0.13, 0] }),
      zyl(0.165, 0.165, 0.05, '#8e3b46', { pos: [0, 0.02, 0] }),
    ],
  },
  rucksack: {
    name: 'Rucksack', sitz: 'ruecken',
    bau: () => [
      box(0.32, 0.34, 0.16, '#4f8a5b', { pos: [0, 0, -0.08] }),
      box(0.33, 0.12, 0.17, '#3f7049', { pos: [0, 0.13, -0.085] }),       // Klappe
      box(0.2, 0.12, 0.04, '#3f7049', { pos: [0, -0.07, -0.175] }),      // Vordertasche
      box(0.05, 0.36, 0.03, '#7a5230', { pos: [0.11, 0.06, 0.02], rot: [0.2, 0, 0] }), // Träger
      box(0.05, 0.36, 0.03, '#7a5230', { pos: [-0.11, 0.06, 0.02], rot: [0.2, 0, 0] }),
      teil(kugel(0.05, 0), '#a0703f', { pos: [0.1, 0.22, -0.1], scale: [1, 1.2, 1] }), // Nuss von Flitz
      teil(kugel(0.04, 0), '#6b4a2b', { pos: [0.1, 0.27, -0.1], scale: [1.2, 0.6, 1.2] }),
    ],
  },
};

const cache = {};

// Liefert ein neues Mesh für das Accessoire (Geometrie wird geteilt), oder null bei unbekannter Kennung.
export function baueAccessoire(kennung) {
  const a = ACCESSOIRES[kennung];
  if (!a) { console.warn('Unbekanntes Accessoire:', kennung); return null; }
  if (!cache[kennung]) cache[kennung] = merge(a.bau());
  const mesh = new THREE.Mesh(cache[kennung], figurenMaterial);
  mesh.name = 'accessoire_' + kennung;
  return mesh;
}

// Ankerpunkte der einfachen Figuren (Meter ab den Füßen, vorne +z), bis Lucas' Anker fertig sind.
export const ANKER_EINFACH = {
  ente: { kopf: [0, 0.99, 0.2], hals: [0, 0.6, 0.12], ruecken: [0, 0.5, -0.38] },
  hase: { kopf: [0, 1.06, 0.08], hals: [0, 0.66, 0.06], ruecken: [0, 0.45, -0.27] },
};
