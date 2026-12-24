// Der ferne Schatten der Laptop-Stufe "hoch" (62 m um die Figur) in zwei Lagen.
// Früher wurde die ganze Karte nur alle 20 Bilder neu gezeichnet: Die Schatten der Mühlenflügel sprangen dreimal
// in der Sekunde bis zu 2,8 m weit über Dach und Wände, und jedes 20. Bild brauchte viel länger als die anderen.
// Jetzt liegt alles, was sich nie rührt, in einer eigenen Karte. Sie wird nur neu gezeichnet, wenn die Figur weitergeht,
// und auch dann in Scheiben über mehrere Bilder. Jedes zweite Bild kommt sie als Kopie in die gezeigte Karte,
// und darüber alles, was sich bewegt. Die Schatten gleiten, und kein Bild trägt die ganze Arbeit.
import * as THREE from 'three';

const SCHEIBEN = 5, SPRUNG = 45; // so viele Teile hat ein Neubau. Ab so vielen Metern auf einmal (Schnitt, Tür) entsteht alles sofort

// licht: das ferne Sonnenlicht. haufen: Liste der Deko-Haufen. dazwischen(meshes, zeichne): tauscht kurz gröbere Formen ein
export function baueFernschatten({ renderer, scene, licht, weite, rechts, auf, richtung, haufen, dazwischen }) {
  const s = licht.shadow, gl = renderer.getContext && renderer.getContext(), eintraege = new Map(), lagen = [0, 1].map(() => ({ ruhe: null, ort: new THREE.Vector3(), ziel: new THREE.Vector3(), stand: -1 }));
  const huelle = { visible: true, layers: { test: () => false }, children: [] }, _z = new THREE.Vector3(), lose = []; let bau = null, stand = 0, gesammelt = false;

  const zaehler = { scheibe: 0, bewegt: 0 };

  function teileVon(o) { const l = []; o.traverse((m) => { if (m.isMesh && m.castShadow) l.push(m); }); return l; }
  const sichtbar = (m) => { for (let o = m; o; o = o.parent) if (!o.visible) return false; return true; };
  const lage = (e) => { for (const t of e.teile) { t.da = sichtbar(t.m); t.e = Array.from(t.m.matrixWorld.elements); } };
  const geruehrt = (e) => e.teile.some((t) => { if (sichtbar(t.m) !== t.da) return true; const a = t.m.matrixWorld.elements; for (let i = 0; i < 16; i++) if (Math.abs(a[i] - t.e[i]) > 1e-5) return true; return false; });
  // Wer steht, wer bewegt sich? Stapel und Figuren gelten immer als bewegt, alles andere erst, wenn es sich zum ersten Mal rührt
  function sammle() {
    gesammelt = true; const da = new Set();
    for (const o of scene.children) {
      if (o.userData.haufen || (!o.isMesh && !o.children.length)) continue; const alt = eintraege.get(o), m = teileVon(o); if (!m.length) continue; da.add(o);
      if (alt && alt.teile.length === m.length) continue; const e = { o, teile: m.map((x) => ({ m: x })), ruhig: !m.some((x) => x.isInstancedMesh || x.isSkinnedMesh) && !(alt && !alt.ruhig) };
      if (e.ruhig) { lage(e); stand++; } else if (alt && alt.ruhig) stand++; eintraege.set(o, e);
    }
    for (const [o, e] of eintraege) if (!da.has(o)) { eintraege.delete(o); if (e.ruhig) stand++; }
  }
  const ecken = (m) => { const g = m.geometry; return ((g.index || g.attributes.position).count) * (m.isInstancedMesh ? Math.max(1, m.count) : 1); };
  function scheibenVon() { // gleich schwere Scheiben
    const l = []; for (const e of eintraege.values()) if (e.ruhig) l.push({ o: e.o, g: e.teile.reduce((a, t) => a + ecken(t.m), 0) }); for (const h of haufen) l.push({ h, g: h.schwer });
    l.sort((a, b) => b.g - a.g); const t = Array.from({ length: SCHEIBEN }, () => ({ g: 0, l: [] })); for (const x of l) { let k = t[0]; for (const q of t) if (q.g < k.g) k = q; k.g += x.g + 2000; k.l.push(x); } return t.filter((x) => x.l.length).map((x) => x.l);
  }
  function stelle(ort) { licht.target.position.copy(ort); licht.position.copy(ort).addScaledVector(richtung, 130); licht.target.updateMatrixWorld(); licht.updateMatrixWorld(); }
  // Ein Durchlauf: karte ist das Ziel, grund die Karte, die darunter liegt (null: leer, false: weiterzeichnen)
  function male(karte, grund, kinder, zeichne) {
    const zeigt = s.map, loesche = renderer.clear; s.map = karte; huelle.children = kinder; s.needsUpdate = true;
    if (grund !== null) renderer.clear = grund === false ? () => {} : () => {
      const P = renderer.properties, a = P.get(grund).__webglFramebuffer, b = P.get(s.map).__webglFramebuffer, w = grund.width; gl.bindFramebuffer(gl.READ_FRAMEBUFFER, a);
      gl.blitFramebuffer(0, 0, w, w, 0, 0, w, w, gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT, gl.NEAREST); gl.bindFramebuffer(gl.READ_FRAMEBUFFER, b);
    };
    try { zeichne(huelle); } finally { renderer.clear = loesche; } const neu = s.map; s.map = zeigt; return neu;
  }
  function scheibe(h, zeichne) { // die nächste Scheibe des Neubaus
    const hf = [], kinder = [], M = s.matrix.clone(); for (const x of bau.teile[bau.i]) if (x.h) { hf.push(x.h); x.h.fuerSchatten(1, bau.ort, weite, rechts, auf, h); kinder.push(...x.h.werfer(1)); } else if (x.o.parent) kinder.push(x.o);
    stelle(bau.ort); dazwischen(kinder, () => { bau.karte = male(bau.karte, bau.i ? false : null, kinder, zeichne); }); for (const x of hf) x.nachSchatten(1); s.matrix.copy(M); /* gezeigt wird noch die alte Karte */ bau.i++; zaehler.scheiben++;
  }
  function tausche(h) { const l = lagen[h], alt = l.ruhe; l.ruhe = bau.karte; l.ort.copy(bau.ort); l.stand = bau.stand; if (alt) lose.push(alt); bau = null; }

  return {
    sammle, zaehler,
    // Wohin die Karte dieser Bildhälfte soll. In großen ganzen Bildpunkten: Kanten flimmern nicht
    wunsch(h, x, y, z) { const st = weite * 2 / s.mapSize.x * 48; _z.set(x, y, z); const a = Math.round(_z.dot(rechts) / st) * st, b = Math.round(_z.dot(auf) / st) * st, c = Math.round(_z.dot(richtung) / 6) * 6; lagen[h].ziel.set(0, 0, 0).addScaledVector(rechts, a).addScaledVector(auf, b).addScaledVector(richtung, c); s.needsUpdate = true; },
    bild(h, nr, zeichne) {
      if (!gesammelt) sammle(); for (const e of eintraege.values()) if (e.ruhig && geruehrt(e)) { e.ruhig = false; stand++; }
      const l = lagen[h], sofort = !l.ruhe || l.ort.distanceTo(l.ziel) > SPRUNG, dran = (nr + h) % 2 === 0; let frisch = false;
      if (sofort && bau) { if (bau.karte) lose.push(bau.karte); bau = null; }
      if (!bau && (sofort || l.stand !== stand || l.ort.distanceToSquared(l.ziel) > 0.01)) bau = { h, ort: l.ziel.clone(), stand, teile: scheibenVon(), i: 0, karte: lose.pop() || null };
      if (bau && bau.h === h && (sofort || !dran)) { do scheibe(h, zeichne); while (sofort && bau.i < bau.teile.length); if (bau.i >= bau.teile.length) { tausche(h); frisch = true; } }
      if (dran || frisch || !s.map) { const kinder = []; for (const e of eintraege.values()) if (!e.ruhig && e.o.visible) kinder.push(e.o); stelle(l.ort); dazwischen(kinder, () => { s.map = male(s.map, l.ruhe, kinder, zeichne); }); zaehler.bewegt++; }
      s.needsUpdate = false;
    },
    entsorge() { for (const m of [...lagen.map((l) => l.ruhe), ...lose, bau && bau.karte]) if (m) m.dispose(); eintraege.clear(); lose.length = 0; bau = null; },
  };
}
