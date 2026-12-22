// Gleiche Ecken zusammenlegen: Die Baukästen (bau.js, maler.js) liefern jede Ecke einmal je Dreieck. Mit Index rechnet die
// Grafikkarte jede nur einmal, das spart bei runden Formen rund vier Fünftel der Eckenarbeit. Das Bild bleibt gleich.
import * as THREE from 'three';

// rollen: Bereiche, die später umgefärbt werden (Skins). Sie bleiben für sich, von und zahl werden angepasst.
export function schweisse(g, rollen = []) {
  if (g.index || g.morphAttributes.position) return g; const n = g.attributes.position.count; if (n < 300) return g;
  const namen = Object.keys(g.attributes), att = namen.map((k) => g.attributes[k]); if (att.some((a) => a.isInterleavedBufferAttribute || a.isInstancedBufferAttribute)) return g;
  const sicht = att.map((a) => { const r = a.array, w = r.BYTES_PER_ELEMENT * a.itemSize; return w % 4 ? { a: r, s: a.itemSize } : { a: new Int32Array(r.buffer, r.byteOffset, n * w / 4), s: w / 4 }; });
  const bereich = rollen.length ? new Int32Array(n) : null; rollen.forEach((r, x) => bereich.fill(x + 1, r.von, r.von + r.zahl)); let voll = 1; while (voll < n * 2) voll *= 2; const tafel = new Int32Array(voll).fill(-1), neu = new Uint32Array(n), alt = new Uint32Array(n); let zahl = 0;
  for (let i = 0; i < n; i++) {
    let h = bereich ? 17 + bereich[i] * 977 : 17; for (const { a, s } of sicht) for (let j = 0, o = i * s; j < s; j++) h = Math.imul(h ^ a[o + j], 0x5bd1e995) ^ (h >>> 13); h = (h ^ (h >>> 15)) & (voll - 1);
    for (;;) { const k = tafel[h]; if (k < 0) { tafel[h] = zahl; alt[zahl] = i; neu[i] = zahl++; break; } const q = alt[k]; let gleich = !bereich || bereich[i] === bereich[q]; if (gleich) for (const { a, s } of sicht) { for (let j = 0; j < s; j++) if (a[i * s + j] !== a[q * s + j]) { gleich = false; break; } if (!gleich) break; } if (gleich) { neu[i] = k; break; } h = (h + 1) & (voll - 1); }
  }
  if (zahl > n * 0.85) return g;
  for (const r of rollen) { let bis = -1; const von = neu[r.von]; for (let i = r.von; i < r.von + r.zahl; i++) if (neu[i] > bis) bis = neu[i]; r.von = von; r.zahl = bis - von + 1; }
  att.forEach((a, x) => { const s = a.itemSize, r = new a.array.constructor(zahl * s), v = a.array; for (let i = 0; i < zahl; i++) for (let j = 0, q = alt[i] * s; j < s; j++) r[i * s + j] = v[q + j]; g.setAttribute(namen[x], new THREE.BufferAttribute(r, s, a.normalized)); });
  g.setIndex(new THREE.BufferAttribute(zahl < 65535 ? new Uint16Array(neu) : neu, 1)); return g;
}
