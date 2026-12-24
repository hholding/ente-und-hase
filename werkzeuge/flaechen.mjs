// Sucht deckungsgleiche Flächen: Zwei verschiedenfarbige Flächen in derselben Ebene streiten sich um jeden Bildpunkt und flackern,
// sobald sich die Kamera bewegt. Läuft ohne Browser (ohne.mjs) und baut dafür jedes Level so, wie das Spiel es baut.
//   node werkzeuge/flaechen.mjs [hof,w1,...] [--stufe=tv|hoch] [--alles] [--naehe=0.002] [--ab=0.006]
// Gezählt werden Paare, die weniger als "naehe" Meter auseinander liegen, in dieselbe Richtung schauen, verschieden gefärbt sind und von
// außen zu sehen sind. Wie sehr das auffällt, ist Fläche in m² mal Farbunterschied (Schwarz gegen Weiß = 3), ab "ab" zählt es als Stelle. Ohne --stufe laufen beide Stufen. --alles: jede Stelle statt der ersten je Codezeile.
process.env.EH_QUELLEN = '1';
const args = process.argv.slice(2), an = (n, s) => { const a = args.find((r) => r === '--' + n || r.startsWith('--' + n + '=')); return a ? a.split('=')[1] || '1' : s; };
const ALLE = ['hof', 'haus', 'nordlicht', 'w1', 'w2', 'w3', 'w4', 'w5', 'w6', 'w7', 'w8', 'b1', 'b2', 'b3', 'b4', 'b5', 'b6', 'b7', 'b8'];
const welche = (args.find((a) => !a.startsWith('--')) || ALLE.join(',')).split(','), stufe = an('stufe');

if (!stufe) { // jede Stufe in einem eigenen Prozess: Der Baukasten merkt sich die Stufe
  const { spawnSync } = await import('node:child_process'); let s = 0;
  for (const st of ['tv', 'hoch']) s |= spawnSync(process.execPath, [process.argv[1], ...args, '--stufe=' + st], { stdio: 'inherit' }).status;
  process.exit(s ? 1 : 0);
}
const NAEHE = +an('naehe', 0.002), AB = +an('ab', 0.006), ZELLE = 2, WEIT = 2.5, TIEF = 24;
const { ladeSpiel, WURZEL } = await import('./ohne.mjs');
Error.stackTraceLimit = 14;
const kurz = (z) => { const m = /src\/(.+?\.js).*?:(\d+):(\d+)/.exec(z || ''); return m ? m[1] + ':' + m[2] + ':' + m[3] : null; };
globalThis.__quelle = () => { const l = new Error().stack.split('\n').slice(2).map(kurz).filter((z) => z && !/maler\.js|bauhilfe\.js/.test(z)); return l.slice(0, 2).join(' < '); };
const S = await ladeSpiel('?test=1&debug=1&start=ente&frei=1&stufe=' + stufe + '&level=' + welche[0]), T = S.THREE;
const FREMD = /^(himmel|wolken|laub|gras|wiese|fell|schwarm|partikel|wetter|wasser|faelle|gischt|vorland|blaetter|falter|klein|suchlicht|frostwelle|scheibe|lichthof|seegischt)/;

function sammle(scene, mitDeko) { // Dreiecke in Weltkoordinaten
  const P = [], C = [], A = [], Q = [], namen = []; scene.updateMatrixWorld(true);
  const v = new T.Vector3(), m = new T.Matrix4(), dazu = (o, mat, wo) => {
    const g = o.geometry, p = g.attributes.position, c = g.attributes.color, ort = g.attributes.ort, idx = g.index, n = idx ? idx.count : p.count, stoff = o.material; if (!p || Array.isArray(stoff)) return;
    const q = namen.push({ name: o.name || wo || '?', teile: g.userData.teile, doppelt: stoff.side === T.DoubleSide, stoff: stoff.uuid, farbe: stoff.color }) - 1; let teil = 0, bis = g.userData.teile ? g.userData.teile[0][0] : 1e9;
    for (let i = 0; i < n; i += 3) {
      const e = [0, 1, 2].map((j) => (idx ? idx.getX(i + j) : i + j)), t = i / 3; while (t >= bis) bis += g.userData.teile[++teil][0];
      for (const k of e) { v.fromBufferAttribute(p, k).applyMatrix4(mat); P.push(v.x, v.y, v.z); }
      const f = stoff.color || { r: 1, g: 1, b: 1 }; let r = f.r, gr = f.g, b = f.b; if (c && stoff.vertexColors) { r *= (c.getX(e[0]) + c.getX(e[1]) + c.getX(e[2])) / 3; gr *= (c.getY(e[0]) + c.getY(e[1]) + c.getY(e[2])) / 3; b *= (c.getZ(e[0]) + c.getZ(e[1]) + c.getZ(e[2])) / 3; }
      C.push(r, gr, b); A.push(ort ? Math.round(ort.getW(e[0])) : 0); Q.push(q, teil);
    }
  };
  const gesehen = new Set();
  scene.traverse((o) => {
    if (!o.isMesh || o.isSkinnedMesh || !o.geometry.attributes.position || FREMD.test(o.name) || o.material.polygonOffset || o.material.depthTest === false) return; for (let p = o; p; p = p.parent) if (p.name === 'ferne' || (!p.visible && !p.isInstancedMesh && !/kate/.test(p.name))) return;
    if (!o.isInstancedMesh) { dazu(o, o.matrixWorld); return; }
    if (/^deko-/.test(o.name)) { if (mitDeko && !gesehen.has(o.name)) { gesehen.add(o.name); mitDeko(o); } return; }
    for (let i = 0; i < Math.min(o.count, 60); i++) { o.getMatrixAt(i, m); dazu(o, m, 'Ding'); }
  });
  return { P: new Float64Array(P), C, A, Q, namen, n: A.length };
}
function suche(D, frei) {
  const { P, C, A, Q, namen, n } = D, N = new Float64Array(n * 4), fl = new Float64Array(n);
  for (let i = 0; i < n; i++) { const o = i * 9, ax = P[o + 3] - P[o], ay = P[o + 4] - P[o + 1], az = P[o + 5] - P[o + 2], bx = P[o + 6] - P[o], by = P[o + 7] - P[o + 1], bz = P[o + 8] - P[o + 2]; let x = ay * bz - az * by, y = az * bx - ax * bz, z = ax * by - ay * bx; const l = Math.hypot(x, y, z); fl[i] = l / 2; if (l < 1e-9) continue; x /= l; y /= l; z /= l; N[i * 4] = x; N[i * 4 + 1] = y; N[i * 4 + 2] = z; N[i * 4 + 3] = x * P[o] + y * P[o + 1] + z * P[o + 2]; }
  const raum = new Map(), key = (a, b, c) => ((a + 512) * 1024 + (b + 512)) * 1024 + (c + 512);
  for (let i = 0; i < n; i++) { if (fl[i] < 1e-6) continue; const o = i * 9, lo = [], hi = []; for (let j = 0; j < 3; j++) { const a = P[o + j], b = P[o + 3 + j], c = P[o + 6 + j]; lo.push(Math.max(-500, Math.floor((Math.min(a, b, c) - 0.01) / ZELLE))); hi.push(Math.min(500, Math.floor((Math.max(a, b, c) + 0.01) / ZELLE))); }
    for (let a = lo[0]; a <= hi[0]; a++) for (let b = lo[1]; b <= hi[1]; b++) for (let c = lo[2]; c <= hi[2]; c++) { const k = i * 4, q = N[k] * (a + 0.5) * ZELLE + N[k + 1] * (b + 0.5) * ZELLE + N[k + 2] * (c + 0.5) * ZELLE - N[k + 3]; if (Math.abs(q) > ZELLE * 0.88) continue; const s = key(a, b, c); let l = raum.get(s); if (!l) raum.set(s, l = []); l.push(i); } }
  // Verdeckt: Der Strahl trifft nah auf etwas, oder er verlässt unterwegs mehr Körper als er betritt (dann steckt der Punkt in einer Wand oder einem Block)
  const trifft = (x, y, z, dx, dy, dz) => {
    const war = new Set(); let letzte = -1, nah = 1e9, bilanz = 0; const drin = new Set();
    for (let t = 0; t <= TIEF && nah > WEIT; t += 0.2) {
      const s = key(Math.floor((x + dx * t) / ZELLE), Math.floor((y + dy * t) / ZELLE), Math.floor((z + dz * t) / ZELLE)); if (s === letzte || war.has(s)) continue; letzte = s; war.add(s);
      for (const i of raum.get(s) || []) {
        const k = i * 4, nd = N[k] * dx + N[k + 1] * dy + N[k + 2] * dz; if (Math.abs(nd) < 1e-6) continue; const q = (N[k + 3] - N[k] * x - N[k + 1] * y - N[k + 2] * z) / nd; if (q < 1e-4 || q > TIEF || drin.has(i)) continue;
        const px = x + dx * q, py = y + dy * q, pz = z + dz * q, o = i * 9; let ok = true;
        for (let j = 0; j < 3 && ok; j++) { const a = o + j * 3, b = o + (j + 1) % 3 * 3, ex = P[b] - P[a], ey = P[b + 1] - P[a + 1], ez = P[b + 2] - P[a + 2], fx = px - P[a], fy = py - P[a + 1], fz = pz - P[a + 2]; if ((ey * fz - ez * fy) * N[k] + (ez * fx - ex * fz) * N[k + 1] + (ex * fy - ey * fx) * N[k + 2] < -1e-7) ok = false; }
        if (ok) { drin.add(i); if (q < nah) nah = q; if (!namen[Q[i * 2]].doppelt) bilanz += nd > 0 ? 1 : -1; }
      }
    }
    return bilanz > 0 || nah < WEIT;
  };
  const funde = new Map(), paar = new Set();
  for (const l of raum.values()) for (let u = 0; u < l.length; u++) for (let w = u + 1; w < l.length; w++) {
    const i = l[u], j = l[w], a = i * 4, b = j * 4; let d = N[a] * N[b] + N[a + 1] * N[b + 1] + N[a + 2] * N[b + 2]; const doppelt = namen[Q[i * 2]].doppelt || namen[Q[j * 2]].doppelt; if ((doppelt ? Math.abs(d) : d) < 0.99995) continue;
    if (Math.abs(N[a + 3] - (d < 0 ? -1 : 1) * N[b + 3]) > 0.6) continue; const oi = i * 9, oj = j * 9; let fern = 1e9, weit = 0; for (let q = 0; q < 3; q++) { const e = Math.abs(N[a] * P[oj + q * 3] + N[a + 1] * P[oj + q * 3 + 1] + N[a + 2] * P[oj + q * 3 + 2] - N[a + 3]); fern = Math.min(fern, e); weit = Math.max(weit, e); } if (fern > NAEHE || weit > NAEHE * 4) continue;
    const gleich = Math.abs(C[i * 3] - C[j * 3]) + Math.abs(C[i * 3 + 1] - C[j * 3 + 1]) + Math.abs(C[i * 3 + 2] - C[j * 3 + 2]) < 0.025 && A[i] === A[j] && namen[Q[i * 2]].stoff === namen[Q[j * 2]].stoff; if (gleich) continue;
    const id = i < j ? i * n + j : j * n + i; if (paar.has(id)) continue; paar.add(id);
    // Überdeckung in der Ebene
    const nx = Math.abs(N[a]), ny = Math.abs(N[a + 1]), nz = Math.abs(N[a + 2]), [U, V, W] = nx > ny && nx > nz ? [1, 2, 0] : ny > nz ? [2, 0, 1] : [0, 1, 2], f = 1 / Math.max(nx, ny, nz); let poly = [0, 1, 2].map((q) => [P[oi + q * 3 + U], P[oi + q * 3 + V]]); const B = [0, 1, 2].map((q) => [P[oj + q * 3 + U], P[oj + q * 3 + V]]), dreh = Math.sign((B[1][0] - B[0][0]) * (B[2][1] - B[0][1]) - (B[1][1] - B[0][1]) * (B[2][0] - B[0][0])) || 1;
    for (let q = 0; q < 3 && poly.length; q++) { const s = B[q], e = B[(q + 1) % 3], in1 = (p) => ((e[0] - s[0]) * (p[1] - s[1]) - (e[1] - s[1]) * (p[0] - s[0])) * dreh, aus = []; poly.forEach((p, z) => { const r = poly[(z + 1) % poly.length], g = in1(p), h = in1(r); if (g >= 0) aus.push(p); if (g * h < 0) { const t = g / (g - h); aus.push([p[0] + (r[0] - p[0]) * t, p[1] + (r[1] - p[1]) * t]); } }); poly = aus; }
    if (poly.length < 3) continue; let F = 0, su = 0, sv = 0; poly.forEach((p, z) => { const r = poly[(z + 1) % poly.length]; F += p[0] * r[1] - p[1] * r[0]; su += p[0] / poly.length; sv += p[1] / poly.length; }); F = Math.abs(F) / 2 * f; if (F < 1e-5) continue;
    const o = []; o[U] = su; o[V] = sv; o[W] = (N[a + 3] - N[a + U] * su - N[a + V] * sv) / N[a + W];
    const wer = [i, j].map((t) => { const m = namen[Q[t * 2]]; return (m.teile ? m.teile[Q[t * 2 + 1]][1] : null) || '[' + m.name + ']'; }).sort(), schl = wer.join('  |  '); let e = funde.get(schl); if (!e) funde.set(schl, e = []);
    e.push({ o, F, W: F * Math.max(0.05, Math.abs(C[i * 3] - C[j * 3]) + Math.abs(C[i * 3 + 1] - C[j * 3 + 1]) + Math.abs(C[i * 3 + 2] - C[j * 3 + 2])), n: [N[a], N[a + 1], N[a + 2]] });
  }
  // Nur was von außen zu sehen ist: 17 Strahlen je Fund, mindestens 3 müssen frei hinauskommen
  const sichtbar = ({ n: [nx, ny, nz], o: [ox, oy, oz] }) => {
    if (frei && !frei(ox, oy, oz, ny)) return false; const ax = Math.abs(ny) < 0.9 ? [0, 1, 0] : [1, 0, 0]; let ux = ny * ax[2] - nz * ax[1], uy = nz * ax[0] - nx * ax[2], uz = nx * ax[1] - ny * ax[0], sicht = 0; const ul = Math.hypot(ux, uy, uz); ux /= ul; uy /= ul; uz /= ul; const vx = ny * uz - nz * uy, vy = nz * ux - nx * uz, vz = nx * uy - ny * ux;
    for (let r = 0; r < 17 && sicht < 3; r++) { const h = r ? (r < 9 ? 0.75 : 0.4) : 1, q = Math.sqrt(1 - h * h), w = r * Math.PI / 4 + (r > 8 ? 0.4 : 0), c = Math.cos(w) * q, si = Math.sin(w) * q; if (!trifft(ox + nx * 0.004, oy + ny * 0.004, oz + nz * 0.004, nx * h + ux * c + vx * si, ny * h + uy * c + vy * si, nz * h + uz * c + vz * si)) sicht++; }
    return sicht > 2;
  };
  // Stellen zusammenfassen
  const aus = []; for (const [wer, l] of funde) {
    const stellen = []; for (const e of l) { if (!sichtbar(e)) continue; let s = stellen.find((q) => Math.hypot(q.o[0] - e.o[0], q.o[1] - e.o[1], q.o[2] - e.o[2]) < 1.2); if (!s) stellen.push(s = { o: e.o, n: e.n, F: 0, W: 0 }); s.F += e.F; s.W += e.W; }
    for (const s of stellen) if (s.W >= AB) aus.push({ wer, ...s });
  }
  return aus.sort((x, y) => y.W - x.W);
}
let summe = 0; const formen = new Set();
for (const level of welche) {
  if (S.L.name !== level) await S.betrete(level); S.app.ohneSzenen = true; S.logik(1 / 60); S.rendere(1, 1 / 60); const t0 = Date.now(), deko = [];
  const D = sammle(S.L.welt.scene, (o) => { if (!formen.has(o.name + stufe)) { formen.add(o.name + stufe); deko.push(o); } }), L = S.L.welt, unterirdisch = L.gelaende ? (x, y, z, ny) => { const h = L.gelaende.hoehe(x, z); return !(h > y + (ny < -0.5 ? -0.3 : 0.03)); } : null, l = suche(D, unterirdisch);
  for (const o of deko) { const sz = new T.Scene(), m = new T.Mesh(o.geometry, o.material); m.name = o.name; sz.add(m); for (const f of suche(sammle(sz))) if (f.o[1] > 0.02) l.push({ ...f, form: o.name }); }
  summe += l.length; console.log(level.padEnd(10) + stufe.padEnd(5) + String(l.length).padStart(4) + ' Stellen   (' + D.n + ' Dreiecke, ' + ((Date.now() - t0) / 1000).toFixed(1) + ' s)');
  const jeZeile = new Map(); for (const f of l) { if (!jeZeile.has(f.wer)) jeZeile.set(f.wer, []); jeZeile.get(f.wer).push(f); }
  for (const [wer, q] of jeZeile) for (const [i, f] of (an('alles') ? q : q.slice(0, 1)).entries()) console.log('    ' + (i ? '' : q.length + 'x ') + (f.form ? f.form + ' ' : '') + 'x ' + f.o[0].toFixed(1) + ' / y ' + f.o[1].toFixed(2) + ' / z ' + f.o[2].toFixed(1) + ' (' + 'xyz'[[0, 1, 2].sort((a, b) => Math.abs(f.n[b]) - Math.abs(f.n[a]))[0]] + ')  ' + f.F.toFixed(3) + ' m²' + (i ? '' : '   ' + wer));
}
void WURZEL; console.log(stufe + ': ' + summe + ' Stellen insgesamt'); process.exit(summe ? 1 : 0);
