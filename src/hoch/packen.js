// Aus einer Form alle gröberen Fassungen rechnen und gleich fertig packen. Reine Rechnung ohne Three.js: läuft im
// Hintergrund (stufen-arbeiter.js) und in Node. Früher packte der Hauptfaden selbst: Bei der größten Welt stand das Bild dafür 46 ms.
import { vereinfache } from './vereinfachen.js';

const TEILER = { Uint8Array: 255, Uint8ClampedArray: 255, Uint16Array: 65535, Uint32Array: 4294967295, Int8Array: 127, Int16Array: 32767, Int32Array: 2147483647 };
// Eigene, dicht gepackte Ecken für eine gröbere Fassung: Lägen sie verstreut in der feinen Form, müsste die Grafikkarte viel öfter in den Speicher greifen
function packe(felder, idx) {
  const n = felder[0].a.length / felder[0].s, neu = new Int32Array(n).fill(-1), alt = new Uint32Array(n), I = new Uint32Array(idx.length); let z = 0; for (let i = 0; i < idx.length; i++) { let k = neu[idx[i]]; if (k < 0) { k = neu[idx[i]] = z; alt[z++] = idx[i]; } I[i] = k; }
  const breite = felder.reduce((s, f) => s + f.s, 0), d = new Float32Array(z * breite); let o = 0;
  for (const { a, s, norm } of felder) { const t = norm ? TEILER[a.constructor.name] || 1 : 1; for (let i = 0; i < z; i++) for (let j = 0; j < s; j++) { const v = a[alt[i] * s + j] / t; d[i * breite + o + j] = v < -1 && t !== 1 ? -1 : v; } o += s; }
  return { index: z < 65535 ? Uint16Array.from(I) : I, d };
}
// form: Auszug für vereinfache. felder: alle Eckenwerte [{ a, s, norm }] oder null (Ecken bleiben bei der feinen Form). Ergebnis je Stufe: null heißt "wie die Stufe davor"
export function baueStufen(form, felder, fehler) {
  let letzte = form.index.length; return vereinfache(form, fehler).map((idx) => { if (!idx.length || idx.length >= letzte * 0.9) return null; letzte = idx.length; return felder ? packe(felder, idx) : { index: idx, d: null }; });
}
