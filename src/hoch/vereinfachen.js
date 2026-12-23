// Dieselbe Form mit weniger Dreiecken (nur Laptop-Stufe "hoch"). Ecken wandern auf eine Nachbarecke, solange die Fläche dabei
// höchstens um "fehler" Meter abweicht (Fehlerquadriken nach Garland und Heckbert). Die Ecken selbst bleiben, wie sie sind: Heraus
// kommt für jede Stufe nur ein neuer Index. Grenzen zwischen zwei Farben oder Stoffen, harte Kanten und offene Ränder bleiben stehen.
// Reine Rechnung ohne Three.js: läuft im Hintergrund (stufen-arbeiter.js) und in Node.
export function vereinfache({ ort, richtung, farbe, stoff, index }, fehler) {
  const n = ort.length / 3; let T = Uint32Array.from(index), t = T.length / 3;
  // Ecken am selben Ort gehören zusammen (gruppe), auch wenn sie verschiedene Richtungen oder Farben haben
  let voll = 1; while (voll < n * 2) voll *= 2; const tafel = new Int32Array(voll).fill(-1), gruppe = new Uint32Array(n), weiter = new Int32Array(n).fill(-1); let zahl = 0; const erste = [];
  for (let i = 0; i < n; i++) {
    const x = Math.round(ort[i * 3] * 2500), y = Math.round(ort[i * 3 + 1] * 2500), z = Math.round(ort[i * 3 + 2] * 2500); let h = (Math.imul(x, 73856093) ^ Math.imul(y, 19349663) ^ Math.imul(z, 83492791)) & (voll - 1);
    for (;;) { const k = tafel[h]; if (k < 0) { tafel[h] = i; gruppe[i] = zahl++; erste.push(i); break; } if (Math.round(ort[k * 3] * 2500) === x && Math.round(ort[k * 3 + 1] * 2500) === y && Math.round(ort[k * 3 + 2] * 2500) === z && richtung[k * 3] * richtung[i * 3] + richtung[k * 3 + 1] * richtung[i * 3 + 1] + richtung[k * 3 + 2] * richtung[i * 3 + 2] > -0.8) { gruppe[i] = gruppe[k]; weiter[i] = weiter[k]; weiter[k] = i; break; } h = (h + 1) & (voll - 1); }
  }
  const G = zahl, P = new Float64Array(G * 3); for (let g = 0; g < G; g++) { const i = erste[g] * 3; P[g * 3] = ort[i]; P[g * 3 + 1] = ort[i + 1]; P[g * 3 + 2] = ort[i + 2]; }
  { let k = 0; for (let i = 0; i < t; i++) { const a = T[i * 3], b = T[i * 3 + 1], c = T[i * 3 + 2]; if (gruppe[a] === gruppe[b] || gruppe[b] === gruppe[c] || gruppe[a] === gruppe[c]) continue; T[k++] = a; T[k++] = b; T[k++] = c; } t = k / 3; }
  const Q = new Float64Array(G * 11); // a² ab ac ad b² bc bd c² cd d², Gewicht
  const ebene = (g, a, b, c, d, w) => { const q = g * 11; Q[q] += a * a * w; Q[q + 1] += a * b * w; Q[q + 2] += a * c * w; Q[q + 3] += a * d * w; Q[q + 4] += b * b * w; Q[q + 5] += b * c * w; Q[q + 6] += b * d * w; Q[q + 7] += c * c * w; Q[q + 8] += c * d * w; Q[q + 9] += d * d * w; Q[q + 10] += w; };
  const N = new Float64Array(3), normale = (a, b, c) => { a *= 3; b *= 3; c *= 3; const ux = P[b] - P[a], uy = P[b + 1] - P[a + 1], uz = P[b + 2] - P[a + 2], vx = P[c] - P[a], vy = P[c + 1] - P[a + 1], vz = P[c + 2] - P[a + 2]; N[0] = uy * vz - uz * vy; N[1] = uz * vx - ux * vz; N[2] = ux * vy - uy * vx; return Math.hypot(N[0], N[1], N[2]); };
  for (let i = 0; i < t; i++) { const a = gruppe[T[i * 3]], b = gruppe[T[i * 3 + 1]], c = gruppe[T[i * 3 + 2]], l = normale(a, b, c); if (l < 1e-14) continue; const x = N[0] / l, y = N[1] / l, z = N[2] / l, d = -(x * P[a * 3] + y * P[a * 3 + 1] + z * P[a * 3 + 2]); ebene(a, x, y, z, d, l); ebene(b, x, y, z, d, l); ebene(c, x, y, z, d, l); }
  const abstand = (g, h) => { const q = g * 11, x = P[h * 3], y = P[h * 3 + 1], z = P[h * 3 + 2], w = Q[q + 10]; if (w <= 0) return 0; const e = Q[q] * x * x + 2 * Q[q + 1] * x * y + 2 * Q[q + 2] * x * z + 2 * Q[q + 3] * x + Q[q + 4] * y * y + 2 * Q[q + 5] * y * z + 2 * Q[q + 6] * y + Q[q + 7] * z * z + 2 * Q[q + 8] * z + Q[q + 9]; return Math.max(0, e) / w; };
  const passt = (a, b) => !(stoff && stoff[a] !== stoff[b]) && !(farbe && Math.abs(farbe[a * 3] - farbe[b * 3]) + Math.abs(farbe[a * 3 + 1] - farbe[b * 3 + 1]) + Math.abs(farbe[a * 3 + 2] - farbe[b * 3 + 2]) > 0.1);
  let von = new Uint32Array(G + 1), liste = new Uint32Array(t * 3); const ziel = new Int32Array(n), marke = new Uint32Array(G), belegt = new Uint32Array(G), benutzt = new Uint32Array(n); let mk = 0, runde = 0, ersteRunde = true;
  const nachbarn = () => { von.fill(0); for (let i = 0; i < t * 3; i++) von[gruppe[T[i]] + 1]++; for (let g = 0; g < G; g++) von[g + 1] += von[g]; const f = von.slice(0, G); for (let i = 0; i < t * 3; i++) liste[f[gruppe[T[i]]]++] = (i / 3) | 0; };
  const rand = new Uint8Array(G), stufen = [];
  // Offene Ränder: eine Ebene quer zur Fläche hält sie fest
  const raender = () => { rand.fill(0); for (let i = 0; i < t; i++) for (let e = 0; e < 3; e++) { const a = gruppe[T[i * 3 + e]], b = gruppe[T[i * 3 + (e + 1) % 3]]; let z = 0; for (let j = von[a]; j < von[a + 1]; j++) { const d = liste[j] * 3; if (gruppe[T[d]] === b || gruppe[T[d + 1]] === b || gruppe[T[d + 2]] === b) z++; } if (z !== 1) continue; rand[a] = rand[b] = 1;
    if (ersteRunde) { const c = gruppe[T[i * 3 + (e + 2) % 3]], l = normale(a, b, c); if (l < 1e-14) continue; const nx = N[0] / l, ny = N[1] / l, nz = N[2] / l, ex = P[b * 3] - P[a * 3], ey = P[b * 3 + 1] - P[a * 3 + 1], ez = P[b * 3 + 2] - P[a * 3 + 2], el = Math.hypot(ex, ey, ez) || 1, x = (ny * ez - nz * ey) / el, y = (nz * ex - nx * ez) / el, z2 = (nx * ey - ny * ex) / el, d = -(x * P[a * 3] + y * P[a * 3 + 1] + z2 * P[a * 3 + 2]), w = el * el * 3; ebene(a, x, y, z2, d, w); ebene(b, x, y, z2, d, w); } } ersteRunde = false; };
  // Darf Gruppe a auf b wandern? Legt dabei in ziel fest, welche Ecke welche ersetzt
  const darf = (a, b) => {
    let gemeinsam = 0; mk++; for (let j = von[a]; j < von[a + 1]; j++) { const d = liste[j] * 3; let hat = false; for (let e = 0; e < 3; e++) { const g = gruppe[T[d + e]]; if (g === b) hat = true; } if (hat) gemeinsam++; }
    if (gemeinsam > 2 || gemeinsam < 1 || (rand[a] && gemeinsam !== 1)) return false;
    let gleiche = 0; for (let j = von[a]; j < von[a + 1]; j++) { const d = liste[j] * 3; for (let e = 0; e < 3; e++) marke[gruppe[T[d + e]]] = mk; } marke[a] = marke[b] = 0; for (let j = von[b]; j < von[b + 1]; j++) { const d = liste[j] * 3; for (let e = 0; e < 3; e++) { const g = gruppe[T[d + e]]; if (marke[g] === mk) { gleiche++; marke[g] = 0; } } } if (gleiche !== gemeinsam) return false;
    for (let j = von[a]; j < von[a + 1]; j++) {
      const d = liste[j] * 3, x = gruppe[T[d]], y = gruppe[T[d + 1]], z = gruppe[T[d + 2]], va = x === a ? T[d] : y === a ? T[d + 1] : T[d + 2]; if (benutzt[va] !== mk) { benutzt[va] = mk; let best = -1, gut = 0.25; for (let v = erste[b]; v >= 0; v = weiter[v]) { if (!passt(va, v)) continue; const s = richtung[va * 3] * richtung[v * 3] + richtung[va * 3 + 1] * richtung[v * 3 + 1] + richtung[va * 3 + 2] * richtung[v * 3 + 2]; if (s > gut) { gut = s; best = v; } } if (best < 0) return false; ziel[va] = best; }
      if (x === b || y === b || z === b) continue; const l0 = normale(x, y, z), nx = N[0], ny = N[1], nz = N[2], l1 = normale(x === a ? b : x, y === a ? b : y, z === a ? b : z); if (l1 < 1e-12 || nx * N[0] + ny * N[1] + nz * N[2] < 0.35 * l0 * l1) return false;
    }
    return true;
  };
  for (const f of fehler) {
    const grenze = f * f * 0.4; for (let r = 0; r < 26; r++) {
      nachbarn(); raender(); runde++; const lim = r < 4 ? grenze * [0.02, 0.1, 0.35, 0.7][r] : grenze; let weg = 0;
      for (let i = 0; i < t; i++) for (let e = 0; e < 3; e++) {
        const a = gruppe[T[i * 3 + e]], b = gruppe[T[i * 3 + (e + 1) % 3]]; if (belegt[a] === runde || belegt[b] === runde) continue; const ab = abstand(a, b), ba = abstand(b, a); let q = a, z = b, w = ab; if (ba < ab) { q = b; z = a; w = ba; } if (w > lim) continue;
        if (!darf(q, z)) { if (Math.max(ab, ba) > lim) continue; [q, z] = [z, q]; if (!darf(q, z)) continue; }
        for (let j = von[q]; j < von[q + 1]; j++) { const d = liste[j] * 3; for (let s = 0; s < 3; s++) belegt[gruppe[T[d + s]]] = runde; } belegt[z] = runde;
        for (let j = von[q]; j < von[q + 1]; j++) { const d = liste[j] * 3; for (let s = 0; s < 3; s++) if (gruppe[T[d + s]] === q) T[d + s] = ziel[T[d + s]]; } for (let s = 0; s < 11; s++) Q[z * 11 + s] += Q[q * 11 + s]; weg++;
      }
      let k = 0; for (let i = 0; i < t; i++) { const a = T[i * 3], b = T[i * 3 + 1], c = T[i * 3 + 2]; if (gruppe[a] === gruppe[b] || gruppe[b] === gruppe[c] || gruppe[a] === gruppe[c]) continue; T[k++] = a; T[k++] = b; T[k++] = c; } t = k / 3; if (r > 3 && weg < t * 0.004 + 2) break;
    }
    stufen.push(n < 65535 ? Uint16Array.from(T.subarray(0, t * 3)) : T.slice(0, t * 3));
  }
  return stufen;
}
