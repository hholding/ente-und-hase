// Dauergeräusche (Level Nordlicht): Meer, Grollen, Wind, Regen, Regen auf dem Dach, Ofen. Alles aus Code, keine Dateien.
// Jede Schleife wird einmal als Stereo-Puffer gerechnet (rechne) und läuft dann mit eigenem Regler. Die Schleifen sind nahtlos,
// weil Rauschen, Filter und Bewegung im Kreis laufen. Einzelne Wellen (welle) kommen live dazu, passend zum Bild.
export const RATE = 24000;
const PI2 = Math.PI * 2;
const SEK = { meer: 11, grollen: 9, wind: 12, regen: 8, dach: 9, ofen: 11 };

function wuerfel(saat) { let a = saat >>> 0; return () => { a = (a + 0x6D2B79F5) | 0; let t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }
// Biquad-Filter (Tiefpass, Hochpass, Bandpass). mitte darf eine Funktion von i sein. Der Anlauf rechnet das Ende vorweg: Die Schleife schließt genau
function filter(x, art, mitte, q = 0.7) {
  const n = x.length, y = new Float32Array(n), vor = Math.min(n, RATE); let x1 = 0, x2 = 0, y1 = 0, y2 = 0, b0 = 0, b1 = 0, b2 = 0, a1 = 0, a2 = 0;
  const stelle = (f) => { const w = PI2 * Math.min(f, RATE * 0.45) / RATE, c = Math.cos(w), al = Math.sin(w) / (2 * q), a0 = 1 + al; if (art === 'tief') { b0 = b2 = (1 - c) / 2 / a0; b1 = (1 - c) / a0; } else if (art === 'hoch') { b0 = b2 = (1 + c) / 2 / a0; b1 = -(1 + c) / a0; } else { b0 = al / a0; b1 = 0; b2 = -al / a0; } a1 = -2 * c / a0; a2 = (1 - al) / a0; };
  const fn = typeof mitte === 'function'; if (!fn) stelle(mitte);
  for (let j = -vor; j < n; j++) { const i = j < 0 ? j + n : j; if (fn && (i & 63) === 0) stelle(mitte(i)); const e = x[i], a = b0 * e + b1 * x1 + b2 * x2 - a1 * y1 - a2 * y2; x2 = x1; x1 = e; y2 = y1; y1 = a; if (j >= 0) y[i] = a; }
  return y;
}
// Weiche Bewegung zwischen 0 und 1, die nach der ganzen Schleife wieder am Anfang ist. m: Schwingungen je Schleife
const wiege = (n, liste, ph) => { const T = new Float32Array(Math.ceil(n / 64) + 2); for (let j = 0; j < T.length; j++) { let s = 0, g = 0; for (const [m, a] of liste) { s += a * Math.sin(PI2 * m * j * 64 / n + ph * m); g += a; } T[j] = 0.5 + 0.5 * s / g; } return (i) => { const j = i >> 6, e = (i & 63) / 64; return T[j] + (T[j + 1] - T[j]) * e; }; };
const mische = (...teile) => { const y = new Float32Array(teile[0][0].length); for (const [x, l] of teile) { const fn = typeof l === 'function'; for (let i = 0; i < y.length; i++) y[i] += x[i] * (fn ? l(i) : l); } return y; };
// Einzelne Tropfen oder Funken: kurze, abklingende Töne an zufälligen Stellen, am Ende geht es vorn weiter
function tupfen(y, w, zahl, { f, dauer, laut, rausch = 0 }) {
  const n = y.length; for (let t = 0; t < zahl; t++) { const o = Math.floor(w() * n), hz = f[0] * Math.pow(f[1] / f[0], w()), d = Math.floor((dauer[0] + w() * (dauer[1] - dauer[0])) * RATE), l = laut * Math.pow(w(), 2.6), ph = w() * PI2; for (let i = 0; i < d; i++) { const h = Math.exp(-5 * i / d) * Math.min(1, i / 8); y[(o + i) % n] += l * h * (Math.sin(ph + PI2 * hz * i / RATE) * (1 - rausch) + (w() * 2 - 1) * rausch); } }
}

// Eine Schleife rechnen: [links, rechts]. Reines JavaScript, läuft auch ohne Browser (werkzeuge/horch.mjs)
export function rechne(name) {
  const n = SEK[name] * RATE, seiten = [];
  for (let s = 0; s < 2; s++) {
    const w = wuerfel(101 + s * 977 + name.length * 31), weiss = () => { const x = new Float32Array(n); for (let i = 0; i < n; i++) x[i] = w() * 2 - 1; return x; }, ph = s * 0.9, A = wiege(n, [[2, 1], [3, 0.5]], ph), B = wiege(n, [[2, 1], [5, 0.4]], ph + 0.7), C = wiege(n, [[1, 1], [4, 0.5]], ph), R = wiege(n, [[2, 1], [3, 0.7]], ph), F = wiege(n, [[3, 1], [7, 0.6], [11, 0.5]], ph); let y;
    if (name === 'meer') { const r = weiss(); y = mische([filter(filter(r, 'tief', 620), 'hoch', 90), (i) => 0.34 + 0.3 * A(i)], [filter(r, 'band', 1500, 0.6), (i) => 0.05 + 0.12 * B(i)]); }
    else if (name === 'grollen') { const r = weiss(); y = mische([filter(filter(r, 'tief', 120), 'tief', 95), (i) => 1.5 + 2.2 * R(i)]); }
    else if (name === 'wind') { const r = weiss(), H = wiege(n, [[1, 1], [3, 0.6], [5, 0.35]], ph * 0.5), G = wiege(n, [[2, 1], [5, 0.5], [7, 0.3]], 1.3 + ph); y = mische([filter(r, 'band', (i) => 240 + 330 * H(i), 5), (i) => 0.35 + 1.05 * H(i)], [filter(r, 'band', (i) => 620 + 520 * G(i), 9), (i) => 0.5 * G(i) * G(i)], [filter(r, 'tief', 300), 0.18]); }
    else if (name === 'regen') { const r = weiss(); y = mische([filter(filter(r, 'hoch', 1700), 'tief', 7000), (i) => 0.12 + 0.035 * C(i)]); tupfen(y, w, 1500, { f: [1800, 5200], dauer: [0.004, 0.014], laut: 0.34, rausch: 0.35 }); }
    else if (name === 'dach') { const r = weiss(); y = mische([filter(filter(r, 'tief', 1100), 'hoch', 160), 0.11]); tupfen(y, w, 1000, { f: [230, 900], dauer: [0.018, 0.05], laut: 0.5, rausch: 0.12 }); tupfen(y, w, 26, { f: [420, 760], dauer: [0.09, 0.16], laut: 0.3 }); y = filter(y, 'tief', 2600); }
    else { const r = weiss(); y = mische([filter(filter(r, 'tief', 260), 'hoch', 50), (i) => 0.28 + 0.3 * F(i)]); tupfen(y, w, 150, { f: [900, 4200], dauer: [0.003, 0.012], laut: 0.55, rausch: 0.6 }); tupfen(y, w, 13, { f: [500, 1400], dauer: [0.012, 0.03], laut: 0.9, rausch: 0.5 }); }
    seiten.push(y);
  }
  // Auf gleiche Lautheit bringen, damit die Regler vergleichbar sind
  let e = 0; for (const y of seiten) for (let i = 0; i < n; i++) e += y[i] * y[i]; const v = 0.1 / Math.sqrt(e / n / 2); let max = 0; for (const y of seiten) for (let i = 0; i < n; i++) { y[i] *= v; const a = Math.abs(y[i]); if (a > max) max = a; }
  if (max > 0.95) for (const y of seiten) for (let i = 0; i < n; i++) { const a = y[i]; if (Math.abs(a) > 0.6) y[i] = Math.sign(a) * (0.6 + 0.35 * Math.tanh((Math.abs(a) - 0.6) / 0.35)); }
  return seiten;
}

const lager = new Map(); // je Schleife ein Versprechen auf die fertigen Puffer, bleibt für den nächsten Besuch (auch wenn man mitten im Rechnen geht)
// Rechnen in einem eigenen Faden, damit das Bild am Fernseher dabei nicht stockt
let arbeiter = null, wartend = 0;
function hole(name) {
  if (!lager.has(name)) lager.set(name, new Promise((gut) => {
    let a; const selbst = () => { ende(); gut(rechne(name)); }, fertig = (e) => { if (e.data.name === name) { ende(); gut(e.data.seiten); } };
    const ende = () => { if (a) { a.removeEventListener('message', fertig); a.removeEventListener('error', selbst); } if (--wartend === 0 && arbeiter) { arbeiter.terminate(); arbeiter = null; } };
    wartend++; try { if (!arbeiter) arbeiter = new Worker(new URL('./geraeusche_arbeiter.js', import.meta.url), { type: 'module' }); a = arbeiter; a.addEventListener('message', fertig); a.addEventListener('error', selbst); a.postMessage(name); } catch (e) { selbst(); }
  }));
  return lager.get(name);
}
export function createGeraeusche(klang) {
  let L = null, bus = null, dumpf = null, aus = false, rausch = null, zuletzt = 0; const stimmen = {}, ist = {};
  async function baue(name) {
    const [a, b] = await hole(name); if (aus || !L) return; const p = L.ctx.createBuffer(2, a.length, RATE); p.copyToChannel(a, 0); p.copyToChannel(b, 1);
    const q = L.ctx.createBufferSource(), g = L.ctx.createGain(); q.buffer = p; q.loop = true; g.gain.value = 0; q.connect(g).connect(name === 'dach' || name === 'ofen' ? bus : dumpf); q.start(0, Math.random() * SEK[name]); stimmen[name] = { q, g }; ist[name] = 0; if (name === 'meer') rausch = p;
  }
  async function starte() {
    L = klang.leitung; if (!L || !L.ctx) { L = null; return; }
    bus = L.ctx.createGain(); bus.connect(L.ziel); dumpf = L.ctx.createBiquadFilter(); dumpf.type = 'lowpass'; dumpf.frequency.value = 11000; dumpf.Q.value = 0.3; dumpf.connect(bus);
    for (const n of ['meer', 'wind', 'ofen', 'regen', 'dach', 'grollen']) await baue(n).catch((e) => console.warn('Geräusch "' + n + '" ließ sich nicht rechnen:', e));
  }
  return {
    get bereit() { return Object.keys(stimmen).length; }, ist,
    // werte: Lautstärke je Schleife (0 bis 1), drinnen: 0 (draußen) bis 1 (Fenster zu)
    setze(werte, drinnen, jetzt) {
      if (!L) { if (!aus && klang.leitung && klang.leitung.ctx) starte(); return; } if (jetzt - zuletzt < 0.1 && jetzt > zuletzt) return; zuletzt = jetzt; const t = L.ctx.currentTime;
      for (const n in stimmen) { const v = werte[n] || 0; if (Math.abs(v - ist[n]) < 0.004) continue; ist[n] = v; stimmen[n].g.gain.setTargetAtTime(v, t, 0.35); }
      const f = 11000 * Math.pow(560 / 11000, drinnen); if (Math.abs(f - (ist.dumpf || 0)) > 20) { ist.dumpf = f; dumpf.frequency.setTargetAtTime(f, t, 0.3); }
    },
    // Eine Welle läuft auf: anschwellen, brechen, mit Zischen zurück. staerke 0 bis 1, gross: die siebte
    welle(staerke, gross, seite = 0) {
      if (!L || !rausch || L.ctx.state !== 'running') return; const c = L.ctx, t = c.currentTime + 0.02, laut = (0.5 + staerke * 0.8) * (gross ? 1.7 : 1), lang = gross ? 7 : 4.6;
      const pan = c.createStereoPanner ? c.createStereoPanner() : c.createGain(); if (pan.pan) pan.pan.value = seite; pan.connect(dumpf);
      const zweig = (art, f0, f1, f2, l, an, ab, vor) => { const q = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); q.buffer = rausch; q.loop = true; f.type = art; f.Q.value = 0.5; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(f1, t + vor + an); f.frequency.exponentialRampToValueAtTime(f2, t + vor + an + ab); g.gain.setValueAtTime(0.0001, t); g.gain.setValueAtTime(0.0001, t + vor); g.gain.exponentialRampToValueAtTime(l, t + vor + an); g.gain.exponentialRampToValueAtTime(0.0001, t + vor + an + ab); q.connect(f).connect(g).connect(pan); q.start(t, Math.random() * 9); q.stop(t + vor + an + ab + 0.05); q.onended = () => { g.disconnect(); if (art === 'highpass') setTimeout(() => pan.disconnect(), 3000); }; };
      zweig('lowpass', 240, gross ? 1500 : 1100, 260, laut, gross ? 1.6 : 1.1, lang * 0.6, 0); zweig('highpass', 1200, 1700, 3400, laut * 0.6, 1.0, lang * 0.62, gross ? 1.1 : 0.7); if (gross) zweig('lowpass', 60, 130, 50, laut * 1.6, 1.3, 3.4, 0);
    },
    entsorge() { aus = true; if (L) { const t = L.ctx.currentTime; bus.gain.setTargetAtTime(0, t, 0.25); for (const n in stimmen) stimmen[n].q.stop(t + 1.4); const b = bus; setTimeout(() => b.disconnect(), 1700); } L = null; },
  };
}
