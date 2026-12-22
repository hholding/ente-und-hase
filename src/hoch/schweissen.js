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

// Von weitem reicht weniger: dieselben Ecken, aber ein Index, der alle Ecken in einem Würfel der Kante "zelle" auf eine legt.
// Ecken mit anderer Richtung, Farbe oder anderem Stoff bleiben getrennt, damit Kanten und Muster stehen bleiben.
export function groeber(g, zelle) {
  if (!g.index) return g; const I = g.index.array, p = g.attributes.position.array, m = g.attributes.normal, c = g.attributes.color, o = g.attributes.ort, n = g.attributes.position.count, tafel = new Map(), ziel = new Int32Array(n).fill(-1);
  const auf = (i) => { if (ziel[i] >= 0) return ziel[i]; let k = ((Math.floor(p[i * 3] / zelle) + 2048) * 4096 + Math.floor(p[i * 3 + 1] / zelle) + 2048) * 4096 + Math.floor(p[i * 3 + 2] / zelle) + 2048; k = k * 32 + Math.round(m.getX(i) * 1.1) * 9 + Math.round(m.getY(i) * 1.1) * 3 + Math.round(m.getZ(i) * 1.1) + 13; k = k * 64 + (c ? Math.min(3, Math.round(c.getX(i) * 3)) * 16 + Math.min(3, Math.round(c.getY(i) * 3)) * 4 + Math.min(3, Math.round(c.getZ(i) * 3)) : 0); k = k * 32 + (o ? o.getW(i) : 0); let z = tafel.get(k); if (z === undefined) tafel.set(k, z = i); return (ziel[i] = z); };
  const neu = []; for (let i = 0; i < I.length; i += 3) { const a = auf(I[i]), b = auf(I[i + 1]), d = auf(I[i + 2]); if (a !== b && b !== d && a !== d) neu.push(a, b, d); }
  if (neu.length > I.length * 0.8) return g; const h = new THREE.BufferGeometry(); for (const k in g.attributes) h.setAttribute(k, g.attributes[k]); h.setIndex(n < 65535 ? new THREE.BufferAttribute(new Uint16Array(neu), 1) : new THREE.BufferAttribute(new Uint32Array(neu), 1)); h.boundingBox = g.boundingBox; h.boundingSphere = g.boundingSphere; return h;
}
