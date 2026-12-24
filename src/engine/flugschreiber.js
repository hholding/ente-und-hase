// Flugschreiber (?flug=1): hält die letzten 20 Sekunden Bild für Bild fest, um Ruckler zu finden. Ohne den Schalter wird diese Datei nicht geladen.
// Taste F9 oder der Knopf unten links speichert alles als Datei. Auswerten: node werkzeuge/flugbericht.mjs DATEI
// Felder je Bild (Zeiten in ms): t Uhr, ganz Abstand zum vorigen Bild, logik, zeichnen, skript (alles zusammen), gpu (Grafikkarte, wenn der Browser
// es verrät), rufe und dreiecke, shader/geo/tex: wie viele neu dazukamen, nah/fern/scheibe/bewegt: erneuerte Schattenkarten, sammeln: Formenliste neu,
// formen: im Hintergrund fertig gewordene Formen, speicher in MB, level, ort, geteilt, zustand, lang: über 33 ms
const DAUER = 20000, LANG = 33;

export function createFlugschreiber({ renderer, arbeit = {}, lage }) {
  const gl = renderer.getContext(), uhr = gl.getExtension && gl.getExtension('EXT_disjoint_timer_query_webgl2'), info = renderer.info, bilder = [], frei = [], offen = []; let jetzt = null, letztes = 0, vor = null, anfrage = null, gezeigt = 0;
  info.autoReset = false;
  const stand = () => ({ shader: info.programs ? info.programs.length : 0, geo: info.memory.geometries, tex: info.memory.textures, ...arbeit }), ms = (x) => Math.round(x * 100) / 100;
  const knopf = document.createElement('button'); knopf.type = 'button'; knopf.style.cssText = 'position:fixed;left:8px;bottom:8px;z-index:99;font:14px sans-serif;padding:6px 10px;background:#1b1626;color:#fff;border:2px solid #f0b42e;border-radius:8px'; document.body.appendChild(knopf);
  function holeUhren() { if (!uhr) return; const kaputt = gl.getParameter(uhr.GPU_DISJOINT_EXT); while (offen.length && gl.getQueryParameter(offen[0].q, gl.QUERY_RESULT_AVAILABLE)) { const o = offen.shift(); if (!kaputt) o.b.gpu = ms(gl.getQueryParameter(o.q, gl.QUERY_RESULT) / 1e6); frei.push(o.q); } }
  const F = {
    bilder, laeuft: true,
    anfang() { // vor Eingabe und Logik
      if (anfrage) { gl.endQuery(uhr.TIME_ELAPSED_EXT); frei.push(anfrage); anfrage = null; } // das letzte Bild wurde nicht gezeichnet (Laden)
      const n = performance.now(); if (letztes && jetzt) jetzt.ganz = ms(n - letztes); if (jetzt && jetzt.ganz > LANG) jetzt.lang = true; letztes = n; holeUhren();
      jetzt = { t: ms(n), ganz: 0, logik: 0, zeichnen: 0, skript: 0, gpu: null }; info.reset(); if (!vor) vor = stand();
      if (uhr && offen.length < 8) { anfrage = frei.pop() || gl.createQuery(); gl.beginQuery(uhr.TIME_ELAPSED_EXT, anfrage); }
    },
    nachLogik() { if (jetzt) jetzt.logik = ms(performance.now() - letztes); },
    ende() {
      if (!jetzt) return; const n = performance.now(); if (anfrage) { gl.endQuery(uhr.TIME_ELAPSED_EXT); offen.push({ q: anfrage, b: jetzt }); anfrage = null; }
      jetzt.skript = ms(n - letztes); jetzt.zeichnen = ms(jetzt.skript - jetzt.logik); jetzt.rufe = info.render.calls; jetzt.dreiecke = info.render.triangles; const s = stand(); for (const k in s) { const d = s[k] - (vor[k] || 0); if (d) jetzt[k] = ms(d); } vor = s;
      if (performance.memory) jetzt.speicher = ms(performance.memory.usedJSHeapSize / 1048576); Object.assign(jetzt, lage()); bilder.push(jetzt); while (bilder.length && n - bilder[0].t > DAUER) bilder.shift();
      if (n - gezeigt > 1000) { gezeigt = n; const l = bilder.filter((b) => b.lang).length, x = bilder.map((b) => b.ganz).sort((a, b) => a - b), t = `Flugschreiber: ${l} Hänger in 20 s, 95 % unter ${x.length ? x[Math.floor(x.length * 0.95)].toFixed(1) : '-'} ms · F9 speichert`; if (knopf.textContent !== t) knopf.textContent = t; }
    },
    daten() { const e = gl.getExtension && gl.getExtension('WEBGL_debug_renderer_info'); return { art: 'ente-und-hase-flug', zeit: new Date().toISOString(), adresse: location.search, chip: String(e ? gl.getParameter(e.UNMASKED_RENDERER_WEBGL) : ''), groesse: [renderer.domElement.width, renderer.domElement.height], gpuUhr: !!uhr, bilder: bilder.filter((b) => b.ganz > 0) }; },
    speichere() { const a = document.createElement('a'), u = URL.createObjectURL(new Blob([JSON.stringify(F.daten())], { type: 'application/json' })); a.href = u; a.download = 'flug-' + (lage().level || 'spiel') + '-' + new Date().toISOString().slice(0, 19).replace(/[:T]/g, '-') + '.json'; a.click(); setTimeout(() => URL.revokeObjectURL(u), 5000); },
  };
  knopf.onclick = () => { F.speichere(); knopf.blur(); }; addEventListener('keydown', (e) => { if (e.code === 'F9') { e.preventDefault(); F.speichere(); } });
  return F;
}
