// Wie fein muss eine Form gerade sein? Jede größere Form bekommt gröbere Fassungen, die im Hintergrund entstehen. Gezeigt wird immer
// die gröbste, deren Abweichung auf dem Bildschirm kleiner als ein Bildpunkt bleibt. Bis sie fertig sind, bleibt es bei der feinen Form.
import * as THREE from 'three';
import { baueStufen } from './packen.js';

export const FEHLER = [0.004, 0.01, 0.02, 0.04, 0.08, 0.16, 0.3]; // Abweichung je Stufe in Metern
const PUNKT = 0.00086; // so groß ist ein Bildpunkt in 1 m Abstand (1080 Zeilen)
let arbeiter = null, nr = 0; const offen = new Map();
export const wartend = () => offen.size, eingetroffen = () => fertige; let fertige = 0;

function schicke(form, felder, fertig) {
  if (typeof Worker === 'undefined') { if (globalThis.STUFEN_SOFORT) fertig(baueStufen(form, felder, FEHLER)); return; }
  if (!arbeiter) { arbeiter = new Worker(new URL('./stufen-arbeiter.js', import.meta.url), { type: 'module' }); arbeiter.onmessage = (e) => { const f = offen.get(e.data.nr); offen.delete(e.data.nr); fertige++; if (f && e.data.aus) f(e.data.aus); }; arbeiter.onerror = () => { offen.clear(); }; }
  offen.set(++nr, fertig); arbeiter.postMessage({ nr, form, felder, fehler: FEHLER }, [...new Set(Object.values(form).filter(Boolean).map((a) => a.buffer))]); // der Auszug gehört danach dem Hintergrund, kopiert werden nur die Eckenwerte
}
// Was der Rechner braucht: Orte, Richtungen, Farben und Stoff jeder Ecke. bereiche: Teile, die später umgefärbt werden, bleiben getrennt
function auszug(g, bereiche) {
  const a = g.attributes, n = a.position.count, farbe = a.color ? new Float32Array(n * 3) : null, stoff = new Float32Array(n); if (farbe) for (let i = 0; i < n; i++) { farbe[i * 3] = a.color.getX(i); farbe[i * 3 + 1] = a.color.getY(i); farbe[i * 3 + 2] = a.color.getZ(i); }
  if (a.ort) for (let i = 0; i < n; i++) stoff[i] = a.ort.getW(i); (bereiche || []).forEach((b, k) => { for (let i = b.von; i < b.von + b.zahl; i++) stoff[i] += (k + 1) * 32; });
  return { ort: new Float32Array(a.position.array), richtung: new Float32Array(a.normal.array), farbe, stoff, index: g.index ? g.index.array.slice() : Uint32Array.from({ length: n }, (_, i) => i) };
}
export const eckenzahl = (g) => (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0);
const taugt = (g) => eckenzahl(g) > 900 && g.attributes.normal && g.attributes.normal.itemSize === 3 && !g.attributes.position.isInterleavedBufferAttribute && !Object.keys(g.morphAttributes).length;

// Eine fertig gepackte Fassung als Form von Three.js
function huelle(g, { index, d }) {
  const h = new THREE.BufferGeometry(); if (!d) { for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(index, 1)); return h; }
  const namen = Object.keys(g.attributes), puffer = new THREE.InterleavedBuffer(d, namen.reduce((s, k) => s + g.attributes[k].itemSize, 0)); let o = 0; for (const k of namen) { const s = g.attributes[k].itemSize; h.setAttribute(k, new THREE.InterleavedBufferAttribute(puffer, s, o)); o += s; } h.setIndex(new THREE.BufferAttribute(index, 1)); return h;
}
// Bestellt die Stufen einer Form. Danach steht in g.userData.stufen: [fein, …], gleiche Einträge heißen "lohnt nicht gröber"
export function bestelle(g, { bereiche = null, verstreut = !!bereiche, wennFertig = null } = {}) { // verstreut: Ecken mit der feinen Form teilen (nötig, wenn das Spiel sie später umfärbt)
  if (g.userData.stufen) return; g.userData.stufen = [g]; if (!taugt(g)) return;
  const felder = verstreut ? null : Object.values(g.attributes).map((a) => ({ a: a.array, s: a.itemSize, norm: a.normalized }));
  schicke(auszug(g, bereiche), felder, (aus) => {
    let letzte = g; const l = [g]; for (const s of aus) { if (s) { const h = huelle(g, s); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; h.userData.fein = g; letzte = h; } l.push(letzte); }
    g.userData.stufen = l; if (wennFertig) wennFertig(l);
  });
}
// d: Abstand in Metern, grob: 1 = ein Bildpunkt, mehr = gröber
export function stufeFuer(d, grob = 1) { const e = d * PUNKT * grob; let i = 0; while (i < FEHLER.length && FEHLER[i] <= e) i++; return i; }
export const fassung = (g, i) => { const s = g.userData.stufen; return s && s.length > 1 ? s[i] : g; };
export const feine = (g) => g.userData.fein || g;
export function vergiss(g) { const s = g.userData.stufen; if (!s) return; for (const h of new Set(s)) if (h !== g) h.dispose(); }
