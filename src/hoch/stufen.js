// Wie fein muss eine Form gerade sein? Jede größere Form bekommt gröbere Fassungen, die im Hintergrund entstehen. Gezeigt wird immer
// die gröbste, deren Abweichung auf dem Bildschirm kleiner als ein Bildpunkt bleibt. Bis sie fertig sind, bleibt es bei der feinen Form.
import * as THREE from 'three';
import { vereinfache } from './vereinfachen.js';

export const FEHLER = [0.004, 0.01, 0.02, 0.04, 0.08, 0.16, 0.3]; // Abweichung je Stufe in Metern
const PUNKT = 0.00086; // so groß ist ein Bildpunkt in 1 m Abstand (1080 Zeilen)
let arbeiter = null, nr = 0; const offen = new Map();
export const wartend = () => offen.size;

function schicke(form, fertig) {
  if (typeof Worker === 'undefined') { if (globalThis.STUFEN_SOFORT) fertig(vereinfache(form, FEHLER)); return; }
  if (!arbeiter) { arbeiter = new Worker(new URL('./stufen-arbeiter.js', import.meta.url), { type: 'module' }); arbeiter.onmessage = (e) => { const f = offen.get(e.data.nr); offen.delete(e.data.nr); if (f && e.data.aus) f(e.data.aus); }; arbeiter.onerror = () => { offen.clear(); }; }
  offen.set(++nr, fertig); arbeiter.postMessage({ nr, form, fehler: FEHLER });
}
// Was der Rechner braucht: Orte, Richtungen, Farben und Stoff jeder Ecke. bereiche: Teile, die später umgefärbt werden, bleiben getrennt
function auszug(g, bereiche) {
  const a = g.attributes, n = a.position.count, farbe = a.color ? new Float32Array(n * 3) : null, stoff = new Float32Array(n); if (farbe) for (let i = 0; i < n; i++) { farbe[i * 3] = a.color.getX(i); farbe[i * 3 + 1] = a.color.getY(i); farbe[i * 3 + 2] = a.color.getZ(i); }
  if (a.ort) for (let i = 0; i < n; i++) stoff[i] = a.ort.getW(i); (bereiche || []).forEach((b, k) => { for (let i = b.von; i < b.von + b.zahl; i++) stoff[i] += (k + 1) * 32; });
  return { ort: new Float32Array(a.position.array), richtung: new Float32Array(a.normal.array), farbe, stoff, index: g.index ? g.index.array.slice() : Uint32Array.from({ length: n }, (_, i) => i) };
}
export const eckenzahl = (g) => (g.index ? g.index.count : g.attributes.position ? g.attributes.position.count : 0);
const taugt = (g) => eckenzahl(g) > 900 && g.attributes.normal && g.attributes.normal.itemSize === 3 && !g.attributes.position.isInterleavedBufferAttribute && !Object.keys(g.morphAttributes).length;

// Eigene, dicht gepackte Ecken für eine gröbere Fassung: Lägen sie verstreut in der feinen Form, müsste die Grafikkarte viel öfter in den Speicher greifen
function packe(g, idx) {
  const n = g.attributes.position.count, neu = new Int32Array(n).fill(-1), alt = new Uint32Array(n), I = new Uint32Array(idx.length); let z = 0; for (let i = 0; i < idx.length; i++) { let k = neu[idx[i]]; if (k < 0) { k = neu[idx[i]] = z; alt[z++] = idx[i]; } I[i] = k; }
  const h = new THREE.BufferGeometry(), namen = Object.keys(g.attributes), breite = namen.reduce((s, k) => s + g.attributes[k].itemSize, 0), d = new Float32Array(z * breite), puffer = new THREE.InterleavedBuffer(d, breite); let o = 0;
  for (const k of namen) { const a = g.attributes[k], s = a.itemSize, q = a.array; for (let i = 0; i < z; i++) for (let j = 0; j < s; j++) d[i * breite + o + j] = a.normalized ? THREE.MathUtils.denormalize(q[alt[i] * s + j], q) : q[alt[i] * s + j]; h.setAttribute(k, new THREE.InterleavedBufferAttribute(puffer, s, o)); o += s; }
  h.setIndex(new THREE.BufferAttribute(z < 65535 ? Uint16Array.from(I) : I, 1)); return h;
}
// Bestellt die Stufen einer Form. Danach steht in g.userData.stufen: [fein, …], gleiche Einträge heißen "lohnt nicht gröber"
export function bestelle(g, { bereiche = null, verstreut = !!bereiche, wennFertig = null } = {}) { // verstreut: Ecken mit der feinen Form teilen (nötig, wenn das Spiel sie später umfärbt)
  if (g.userData.stufen) return; g.userData.stufen = [g]; if (!taugt(g)) return;
  schicke(auszug(g, bereiche), (aus) => {
    let letzte = g; const l = [g]; for (const idx of aus) {
      if (idx.length < eckenzahl(letzte) * 0.9 && idx.length) { let h; if (verstreut) { h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(new THREE.BufferAttribute(idx, 1)); } else h = packe(g, idx); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; h.userData.fein = g; letzte = h; } l.push(letzte);
    }
    g.userData.stufen = l; if (wennFertig) wennFertig(l);
  });
}
// d: Abstand in Metern, grob: 1 = ein Bildpunkt, mehr = gröber
export function stufeFuer(d, grob = 1) { const e = d * PUNKT * grob; let i = 0; while (i < FEHLER.length && FEHLER[i] <= e) i++; return i; }
export const fassung = (g, i) => { const s = g.userData.stufen; return s && s.length > 1 ? s[i] : g; };
export const feine = (g) => g.userData.fein || g;
export function vergiss(g) { const s = g.userData.stufen; if (!s) return; for (const h of new Set(s)) if (h !== g) h.dispose(); }
