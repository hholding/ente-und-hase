// Klang: Sounds und Musik entstehen im Browser (Web Audio), es gibt keine Klangdateien und keine
// fremden Lizenzen (assets/LIZENZEN.md). Sounds werden im Moment gespielt. Ein Musikstück (musik.js)
// wird einmal im Hintergrund fertig gerechnet und läuft dann als Schleife: Das kostet beim Spielen fast nichts,
// auch nicht am Fire TV Stick. Browser erlauben Ton erst nach einer Eingabe, darum entsperre().
import { STUECKE } from './musik.js';

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);
const STUFEN = { c: 0, d: 2, e: 4, f: 5, g: 7, a: 9, b: 11 };
const RATE = 24000; // Abtastrate der fertig gerechneten Musik

function note(t) { // "f#5" -> Midi-Nummer
  const m = /^([a-g])([#b]?)(\d)$/.exec(t);
  return m ? STUFEN[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (+m[3] + 1) * 12 : null;
}
function akkord(t) { // "F#m" -> { bass, toene }
  const m = /^([A-G])([#b]?)(m?)(7?)$/.exec(t);
  const g = STUFEN[m[1].toLowerCase()] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0);
  const toene = [g, g + (m[3] ? 3 : 4), g + 7];
  if (m[4]) toene.push(g + 10);
  return { bass: 36 + g, toene: toene.map((n) => { let x = 60 + n; while (x > 70) x -= 12; return x; }).sort((a, b) => a - b) };
}

let rauschDaten = null;
function rauschPuffer(ctx) {
  const p = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate), d = p.getChannelData(0);
  if (!rauschDaten || rauschDaten.length !== d.length) { rauschDaten = new Float32Array(d.length); for (let i = 0; i < d.length; i++) rauschDaten[i] = Math.random() * 2 - 1; }
  d.set(rauschDaten);
  return p;
}

// Werkzeug zum Tönemachen, für den laufenden Klang und für das Vorausrechnen der Musik
function werkzeug(ctx, ausgang) {
  const puffer = rauschPuffer(ctx);
  const w = {
    ton(f0, start, dauer, { f1 = f0, art = 'sine', laut = 0.2, ziel = ausgang, anschlag = 0.006, halten = 0, verstimmt = 0, filter = 0 } = {}) {
      const o = ctx.createOscillator(), g = ctx.createGain();
      o.type = art; o.detune.value = verstimmt;
      o.frequency.setValueAtTime(f0, start);
      if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dauer);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(laut, start + anschlag);
      if (halten) g.gain.setValueAtTime(laut * 0.85, start + Math.max(anschlag, dauer - halten));
      g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
      if (filter) { const f = ctx.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = filter; o.connect(f).connect(g); } else o.connect(g);
      g.connect(ziel);
      o.start(start); o.stop(start + dauer + 0.02);
    },
    rausch(start, dauer, { laut = 0.2, filter = 'bandpass', f0 = 800, f1 = f0, q = 1, ziel = ausgang } = {}) {
      const s = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      s.buffer = puffer; s.loop = true;
      f.type = filter; f.Q.value = q;
      f.frequency.setValueAtTime(f0, start);
      if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), start + dauer);
      g.gain.setValueAtTime(0.0001, start);
      g.gain.exponentialRampToValueAtTime(laut, start + 0.008);
      g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
      s.connect(f).connect(g).connect(ziel);
      s.start(start, (start * 7.3) % 0.5); s.stop(start + dauer + 0.02);
    },
    glocke(m, t, laut = 0.16) { w.ton(hz(m), t, 0.7, { laut }); w.ton(hz(m) * 2.76, t, 0.25, { laut: laut * 0.3 }); w.ton(hz(m) * 5.4, t, 0.08, { laut: laut * 0.12 }); },
  };
  return w;
}

// ---------- Instrumente (m = Midi-Note, t = Beginn, d = Dauer in Sekunden) ----------
const INSTRUMENTE = {
  glocke: (w, m, t, d) => w.glocke(m, t, 0.13),
  floete: (w, m, t, d) => {
    w.ton(hz(m), t, d + 0.06, { art: 'sine', laut: 0.15, anschlag: 0.03, halten: 0.07 });
    w.ton(hz(m) * 2, t, d + 0.04, { art: 'sine', laut: 0.035, anschlag: 0.03, halten: 0.06 });
    w.rausch(t, 0.05, { laut: 0.02, f0: hz(m) * 2, q: 3 });
  },
  holz: (w, m, t) => { w.ton(hz(m), t, 0.28, { laut: 0.2, anschlag: 0.003 }); w.ton(hz(m) * 3.98, t, 0.06, { laut: 0.07, anschlag: 0.002 }); },
  akkordeon: (w, m, t, d) => {
    for (const v of [-7, 7]) w.ton(hz(m), t, d + 0.05, { art: 'sawtooth', laut: 0.055, anschlag: 0.035, halten: 0.06, verstimmt: v, filter: 2200 });
    w.ton(hz(m) / 2, t, d + 0.05, { art: 'square', laut: 0.018, anschlag: 0.035, halten: 0.06, filter: 1200 });
  },
  neon: (w, m, t, d) => {
    w.ton(hz(m), t, Math.max(0.16, d), { art: 'square', laut: 0.055, anschlag: 0.006, halten: 0.05, filter: 2600 });
    w.ton(hz(m), t + 0.19, 0.2, { art: 'square', laut: 0.014, filter: 1800 });
  },
};
const zupf = (w, m, t, laut) => { w.ton(hz(m), t, 0.34, { art: 'triangle', laut, anschlag: 0.004 }); w.ton(hz(m) * 2, t, 0.12, { laut: laut * 0.35, anschlag: 0.003 }); };
const bass = (w, m, t, d, laut = 0.2) => { w.ton(hz(m), t, d, { art: 'triangle', laut, anschlag: 0.01 }); w.ton(hz(m) * 2, t, d * 0.5, { laut: laut * 0.25 }); };

// Begleitung: ein Aufruf je Achtel. i = Achtel im Takt, n = Achtel je Takt, a = Akkord, e = Dauer einer Achtel
const BEGLEITUNG = {
  ukulele(w, i, n, a, t, e) {
    if (i === 0 || i === 4) bass(w, a.bass + (i ? 7 : 12), t, 0.4, 0.17);
    if ([1, 0, 1, 1, 0, 1, 1, 1][i]) a.toene.forEach((m, k) => zupf(w, m + 12, t + (i % 2 ? 2 - k : k) * 0.012, i % 2 ? 0.045 : 0.07));
  },
  tuba(w, i, n, a, t, e) {
    if (i % 4 === 0) { w.ton(hz(a.bass + (i ? 7 : 0)), t, e * 1.7, { art: 'sawtooth', laut: 0.16, anschlag: 0.02, halten: 0.08, filter: 420 }); }
    if (i % 4 === 2) a.toene.forEach((m) => w.ton(hz(m), t, 0.12, { art: 'triangle', laut: 0.05 }));
  },
  harfe(w, i, n, a, t) {
    const l = [a.bass + 12, ...a.toene, a.toene[0] + 12, a.toene[2], a.toene[1], a.toene[0] + 12];
    if (i === 0) bass(w, a.bass, t, 1.1, 0.13);
    const m = l[i % l.length];
    w.ton(hz(m), t, 0.75, { art: 'triangle', laut: 0.06, anschlag: 0.005 });
  },
  marimba(w, i, n, a, t) {
    if (i === 0 || i === 3 || i === 6) bass(w, a.bass + (i === 3 ? 12 : i === 6 ? 7 : 0), t, 0.26, 0.2);
    if ([0, 1, 1, 0, 1, 0, 1, 1][i]) INSTRUMENTE.holz({ ton: (f, s, d, o) => w.ton(f, s, d, { ...o, laut: o.laut * 0.36 }) }, a.toene[i % 3] + (i > 4 ? 12 : 0), t);
  },
  schunkel(w, i, n, a, t, e) {
    if (i === 0 || i === 3) bass(w, a.bass + (i ? 7 : 12), t, 0.3, 0.2);
    if (i === 2 || i === 5) a.toene.forEach((m) => w.ton(hz(m), t, 0.12, { art: 'sawtooth', laut: 0.026, filter: 1500 }));
  },
  walzer(w, i, n, a, t) {
    if (i === 0) bass(w, a.bass + 12, t, 0.45, 0.2);
    if (i === 2 || i === 4) a.toene.forEach((m, k) => zupf(w, m, t + k * 0.008, 0.06));
  },
  puls(w, i, n, a, t, e) {
    w.ton(hz(a.bass + (i % 2 ? 12 : 0)), t, e * 0.85, { art: 'sawtooth', laut: 0.13, filter: 700 });
    if (i % 2 === 1) w.ton(hz(a.toene[(i >> 1) % 3] + 12), t, 0.12, { art: 'square', laut: 0.02, filter: 3000 });
  },
  jagd(w, i, n, a, t, e) {
    w.ton(hz(a.bass + ([0, 0, 12, 0, 7, 0, 12, 7][i])), t, e * 0.8, { art: 'sawtooth', laut: 0.15, filter: 600 });
    if (i === 0 || i === 3 || i === 6) a.toene.forEach((m) => w.ton(hz(m), t, 0.16, { art: 'sawtooth', laut: 0.03, filter: 1700 }));
  },
};
const FLAECHE = {
  akkordeon(w, a, t, d) { a.toene.forEach((m) => w.ton(hz(m), t, d, { art: 'sawtooth', laut: 0.02, anschlag: 0.12, halten: 0.2, verstimmt: m % 2 ? 6 : -6, filter: 900 })); },
  chor(w, a, t, d) { a.toene.forEach((m) => { for (const v of [-9, 8]) w.ton(hz(m), t, d + 0.3, { art: 'triangle', laut: 0.022, anschlag: 0.35, halten: 0.45, verstimmt: v }); }); },
};
const kick = (w, t, l = 0.3) => w.ton(130, t, 0.14, { f1: 45, laut: l, anschlag: 0.003 });
const klatsch = (w, t, l = 0.1) => w.rausch(t, 0.1, { laut: l, f0: 1700, q: 0.8 });
const hut = (w, t, l = 0.035) => w.rausch(t, 0.035, { laut: l, filter: 'highpass', f0: 6500 });
const TROMMEL = {
  leicht(w, i, t) { if (i === 0 || i === 4) kick(w, t, 0.14); if (i === 2 || i === 6) hut(w, t, 0.05); },
  polka(w, i, t) { if (i % 4 === 0) kick(w, t, 0.2); if (i % 4 === 2) klatsch(w, t, 0.07); if (i % 2) hut(w, t, 0.025); },
  conga(w, i, t) { const f = [170, 0, 230, 170, 0, 300, 230, 300][i]; if (f) w.ton(f, t, 0.13, { f1: f * 0.8, laut: 0.16, anschlag: 0.003 }); hut(w, t, i % 2 ? 0.02 : 0.035); },
  jig(w, i, t) { if (i === 0) kick(w, t, 0.22); if (i === 3) klatsch(w, t, 0.09); if (i % 3) hut(w, t, 0.025); },
  schelle(w, i, t) { if (i === 0) kick(w, t, 0.12); if (i % 2 === 0) { w.ton(5200, t, 0.05, { laut: 0.012 }); w.ton(6900, t, 0.04, { laut: 0.01 }); } },
  beat(w, i, t) { if (i === 0 || i === 3 || i === 4) kick(w, t, i === 3 ? 0.18 : 0.32); if (i === 2 || i === 6) klatsch(w, t, 0.14); hut(w, t, i % 2 ? 0.045 : 0.025); },
  marsch(w, i, t) { if (i % 2 === 0) kick(w, t, i % 4 ? 0.18 : 0.3); if (i === 2 || i === 6 || i === 7) klatsch(w, t, 0.1); hut(w, t, 0.025); },
};

// Rechnet ein Stück fertig. Der Ausklang am Ende wird vorne wieder dazugemischt, damit die Schleife nahtlos ist.
async function rechneStueck(name) {
  const s = STUECKE[name], achtel = 30 / s.tempo;
  const teile = Array.from(s.ablauf).map((k) => {
    const [ak, mel] = s[k];
    return { akkorde: ak.split(' ').map(akkord), melodie: mel.replace(/\|/g, ' ').split(/\s+/).filter(Boolean) };
  });
  const gesamt = teile.reduce((n, t) => n + t.akkorde.length * s.takt, 0) * achtel, rest = 1.2;
  const off = new OfflineAudioContext(1, Math.ceil((gesamt + rest) * RATE), RATE);
  const presse = off.createDynamicsCompressor();
  presse.threshold.value = -16; presse.ratio.value = 4; presse.connect(off.destination);
  const w = werkzeug(off, presse);
  let nr = 0;
  teile.forEach((teil, tn) => {
    teil.akkorde.forEach((a, takt) => {
      const t0 = (nr + takt * s.takt) * achtel;
      if (s.flaeche && tn > 0) FLAECHE[s.flaeche](w, a, t0, achtel * s.takt);
      for (let i = 0; i < s.takt; i++) {
        const t = t0 + (i + (i % 2 ? s.swing || 0 : 0)) * achtel + 0.002;
        BEGLEITUNG[s.begleitung](w, i, s.takt, a, t, achtel);
        if (s.trommel) TROMMEL[s.trommel](w, i, t);
        const k = takt * s.takt + i, m = note(teil.melodie[k] || '.');
        if (m !== null) {
          let l = 1;
          while (teil.melodie[k + l] === '-') l++;
          INSTRUMENTE[s.melodie](w, m, t, l * achtel);
          if (tn % 2 === 1 && s.zweite && (i % 4 === 0 || l > 1)) { // Unterstimme: der nächste Akkordton unter der Melodie
            let u = m - 3; const drin = (x) => a.toene.some((y) => (y - x) % 12 === 0);
            while (!drin(u)) u--;
            INSTRUMENTE[s.zweite](w, u, t, l * achtel);
          }
        }
      }
    });
    nr += teil.akkorde.length * s.takt;
  });
  const roh = await off.startRendering();
  const laenge = Math.round(gesamt * RATE), quelle = roh.getChannelData(0);
  const fertig = new AudioBuffer({ length: laenge, numberOfChannels: 1, sampleRate: RATE });
  const ziel = fertig.getChannelData(0);
  ziel.set(quelle.subarray(0, laenge));
  for (let i = laenge; i < quelle.length; i++) ziel[i - laenge] += quelle[i];
  return fertig;
}

// ---------- Sounds ----------
const SOUNDS = {
  sprung: (w, t) => w.ton(360, t, 0.16, { f1: 760, art: 'triangle', laut: 0.2 }),
  doppelsprung: (w, t) => { w.ton(520, t, 0.16, { f1: 1050, art: 'triangle', laut: 0.2 }); w.rausch(t, 0.12, { laut: 0.08, f0: 1500, f1: 3000 }); },
  weitsprung: (w, t) => { w.ton(300, t, 0.3, { f1: 900, art: 'triangle', laut: 0.2 }); w.rausch(t, 0.3, { laut: 0.12, f0: 600, f1: 2200 }); },
  wandsprung: (w, t) => { w.ton(180, t, 0.07, { f1: 90, laut: 0.25 }); w.ton(480, t + 0.03, 0.16, { f1: 900, art: 'triangle', laut: 0.2 }); },
  landen: (w, t) => { w.rausch(t, 0.09, { laut: 0.2, filter: 'lowpass', f0: 500 }); w.ton(120, t, 0.1, { f1: 60, laut: 0.22 }); },
  flattern: (w, t) => { for (let i = 0; i < 5; i++) w.rausch(t + i * 0.075, 0.05, { laut: 0.1, f0: 1400, q: 2 }); },
  sprint: (w, t) => w.rausch(t, 0.3, { laut: 0.1, f0: 500, f1: 1800 }),
  wende: (w, t) => w.rausch(t, 0.14, { laut: 0.1, f0: 1100, f1: 500 }),
  tritt: (w, t) => w.rausch(t, 0.05, { laut: 0.1, f0: 700, q: 2 }),
  ducken: (w, t) => w.ton(300, t, 0.08, { f1: 190, art: 'triangle', laut: 0.1 }),
  stampfstart: (w, t) => w.ton(500, t, 0.18, { f1: 900, art: 'square', laut: 0.05 }),
  bums: (w, t) => { w.ton(110, t, 0.28, { f1: 40, laut: 0.45 }); w.rausch(t, 0.2, { laut: 0.3, filter: 'lowpass', f0: 900, f1: 150 }); },
  platsch: (w, t) => { w.rausch(t, 0.38, { laut: 0.3, f0: 1400, f1: 300, q: 0.8 }); w.ton(300, t, 0.2, { f1: 90, laut: 0.12 }); },
  tauchen: (w, t) => { w.ton(520, t, 0.32, { f1: 170, laut: 0.14 }); w.rausch(t, 0.3, { laut: 0.14, filter: 'lowpass', f0: 900, f1: 250 }); },
  zug: (w, t) => { w.ton(240, t, 0.18, { f1: 420, laut: 0.1 }); w.rausch(t, 0.22, { laut: 0.1, filter: 'lowpass', f0: 500, f1: 1000 }); },
  luft: (w, t) => { [620, 780, 980].forEach((f, i) => w.ton(f, t + i * 0.06, 0.09, { f1: f * 1.3, laut: 0.12 })); },
  luftknapp: (w, t) => { w.ton(880, t, 0.09, { art: 'square', laut: 0.05 }); w.ton(880, t + 0.16, 0.09, { art: 'square', laut: 0.05 }); },
  stampfen: (w, t) => { w.ton(190, t, 0.2, { f1: 520, art: 'triangle', laut: 0.22 }); w.ton(1320, t, 0.12, { art: 'square', laut: 0.06 }); w.ton(1980, t + 0.01, 0.16, { art: 'square', laut: 0.04 }); w.rausch(t, 0.07, { laut: 0.15, filter: 'highpass', f0: 3000 }); },
  autsch: (w, t) => { w.ton(330, t, 0.28, { f1: 110, art: 'sawtooth', laut: 0.13 }); w.ton(220, t, 0.28, { f1: 80, art: 'square', laut: 0.05 }); },
  herz: (w, t) => { w.glocke(88, t, 0.14); w.glocke(93, t + 0.09, 0.14); },
  kern: (w, t) => { w.glocke(86, t, 0.1); w.glocke(91, t + 0.06, 0.1); },
  kernalle: (w, t) => [79, 84, 88, 91, 96].forEach((m, i) => w.glocke(m, t + i * 0.07, 0.12)),
  wurf: (w, t) => { w.ton(420, t, 0.14, { f1: 820, laut: 0.16 }); w.rausch(t, 0.12, { laut: 0.1, f0: 900, f1: 2200 }); },
  eitreffer: (w, t) => { w.ton(900, t, 0.08, { f1: 300, laut: 0.18 }); w.rausch(t, 0.12, { laut: 0.2, f0: 1800, f1: 600 }); },
  eineu: (w, t) => { w.ton(300, t, 0.07, { f1: 600, laut: 0.12 }); w.ton(500, t + 0.07, 0.07, { f1: 900, laut: 0.1 }); },
  wirbel: (w, t) => w.rausch(t, 0.24, { laut: 0.18, f0: 500, f1: 2400, q: 1.4 }),
  schalter: (w, t) => { w.ton(180, t, 0.06, { art: 'square', laut: 0.12 }); w.ton(620, t + 0.05, 0.12, { art: 'triangle', laut: 0.16 }); },
  schalteraus: (w, t) => { w.ton(520, t, 0.07, { art: 'triangle', laut: 0.12 }); w.ton(300, t + 0.05, 0.1, { art: 'triangle', laut: 0.12 }); },
  schwachstelle: (w, t) => [72, 79, 84].forEach((m, i) => w.glocke(m, t + i * 0.16, 0.09)), // Bosse: Hier ist gerade die Schwachstelle
  klappern: (w, t) => { for (let i = 0; i < 5; i++) { w.ton(520 + (i % 2) * 130, t + i * 0.09, 0.06, { art: 'triangle', laut: 0.1 }); w.ton(210, t + i * 0.09, 0.05, { art: 'square', laut: 0.03 }); } },
  glockeleise: (w, t) => { w.ton(660, t, 0.9, { laut: 0.05 }); w.ton(660 * 2.4, t, 0.5, { laut: 0.02 }); },
  tick: (w, t) => w.ton(1400, t, 0.03, { art: 'square', laut: 0.04 }),
  tor: (w, t) => { w.rausch(t, 0.5, { laut: 0.16, filter: 'lowpass', f0: 300, f1: 700 }); w.ton(90, t, 0.5, { f1: 150, art: 'sawtooth', laut: 0.05 }); },
  feder: (w, t) => { w.ton(180, t, 0.34, { f1: 900, art: 'triangle', laut: 0.24 }); w.ton(270, t + 0.03, 0.3, { f1: 1200, laut: 0.1 }); },
  wippe: (w, t) => { w.ton(140, t, 0.1, { f1: 80, laut: 0.35 }); w.ton(300, t + 0.05, 0.4, { f1: 1300, art: 'triangle', laut: 0.2 }); },
  kaefig: (w, t) => { w.ton(240, t, 0.07, { art: 'square', laut: 0.14 }); w.rausch(t, 0.06, { laut: 0.2, filter: 'highpass', f0: 2500 }); [72, 76, 79, 84].forEach((m, i) => w.glocke(m, t + 0.12 + i * 0.09, 0.15)); },
  kiste: (w, t) => { w.rausch(t, 0.18, { laut: 0.3, f0: 700, f1: 250, q: 0.7 }); w.ton(170, t, 0.12, { f1: 80, art: 'square', laut: 0.1 }); },
  eisbruch: (w, t) => { for (let i = 0; i < 6; i++) w.ton(1800 + ((i * 733) % 1500), t + i * 0.03, 0.1, { art: 'triangle', laut: 0.08 }); w.rausch(t, 0.25, { laut: 0.18, filter: 'highpass', f0: 2500 }); },
  greifen: (w, t) => { w.ton(260, t, 0.09, { f1: 420, art: 'triangle', laut: 0.14 }); w.ton(420, t + 0.07, 0.09, { f1: 560, art: 'triangle', laut: 0.12 }); },
  absetzen: (w, t) => { w.ton(420, t, 0.09, { f1: 260, art: 'triangle', laut: 0.13 }); w.rausch(t + 0.05, 0.07, { laut: 0.14, filter: 'lowpass', f0: 500 }); },
  buddeln: (w, t) => { for (let i = 0; i < 5; i++) w.rausch(t + i * 0.09, 0.08, { laut: 0.2, filter: 'lowpass', f0: 900 - i * 60 }); },
  schnuppern: (w, t) => { for (let i = 0; i < 3; i++) w.rausch(t + i * 0.13, 0.08, { laut: 0.09, f0: 2400, f1: 1400, q: 2 }); },
  jubel: (w, t) => { [67, 72, 76, 79, 84].forEach((m, i) => w.ton(hz(m), t + i * 0.1, 0.3, { art: 'triangle', laut: 0.16 })); [72, 76, 79].forEach((m) => w.ton(hz(m), t + 0.5, 0.7, { art: 'triangle', laut: 0.11 })); },
  goldei: (w, t) => {
    [[67, 0], [72, 0.12], [76, 0.24], [79, 0.36], [76, 0.52], [79, 0.64], [84, 0.8]].forEach(([m, d]) => { w.ton(hz(m), t + d, 0.32, { art: 'triangle', laut: 0.18 }); w.ton(hz(m) * 2, t + d, 0.2, { laut: 0.05 }); });
    [72, 76, 79].forEach((m) => w.ton(hz(m), t + 0.8, 1.0, { art: 'triangle', laut: 0.09 }));
    [96, 100, 103, 108].forEach((m, i) => w.glocke(m, t + 0.9 + i * 0.08, 0.07));
  },
  sieg: (w, t) => {
    [72, 72, 72, 76, 79, 84].forEach((m, i) => w.ton(hz(m), t + [0, 0.15, 0.3, 0.45, 0.75, 1.05][i], 0.4, { art: 'triangle', laut: 0.18 }));
    [60, 64, 67, 72].forEach((m) => w.ton(hz(m), t + 1.05, 1.4, { art: 'triangle', laut: 0.1 }));
    [84, 88, 91, 96].forEach((m, i) => w.glocke(m, t + 1.1 + i * 0.12, 0.12));
  },
  erscheint: (w, t) => [88, 84, 91, 96].forEach((m, i) => w.glocke(m, t + i * 0.08, 0.12)),
  ohnmacht: (w, t) => [67, 63, 60, 55].forEach((m, i) => w.ton(hz(m), t + i * 0.16, 0.3, { art: 'triangle', laut: 0.16 })),
  zurueck: (w, t) => w.ton(500, t, 0.3, { f1: 200, art: 'triangle', laut: 0.12 }),
  blase: (w, t) => w.ton(620, t, 0.07, { f1: 880, laut: 0.08 }),
  funke: (w, t) => { w.ton(1250, t, 0.07, { art: 'square', laut: 0.06 }); w.ton(1650, t + 0.1, 0.09, { art: 'square', laut: 0.06 }); w.rausch(t, 0.25, { laut: 0.04, filter: 'highpass', f0: 4000 }); },
  funk: (w, t) => { w.rausch(t, 0.28, { laut: 0.1, f0: 1800, q: 3 }); w.ton(880, t + 0.3, 0.1, { art: 'triangle', laut: 0.12 }); w.ton(1320, t + 0.42, 0.16, { art: 'triangle', laut: 0.12 }); w.rausch(t + 0.62, 0.12, { laut: 0.06, f0: 1800, q: 3 }); },
  wechsel: (w, t) => { w.rausch(t, 0.22, { laut: 0.16, f0: 600, f1: 2400, q: 1.5 }); w.glocke(84, t + 0.05, 0.1); },
  quak: (w, t) => { for (let i = 0; i < 2; i++) { w.ton(520, t + i * 0.16, 0.12, { f1: 380, art: 'sawtooth', laut: 0.09 }); w.ton(780, t + i * 0.16, 0.12, { f1: 560, art: 'square', laut: 0.04 }); } },
  pfiff: (w, t) => { w.ton(900, t, 0.12, { f1: 1500, laut: 0.12 }); w.ton(1500, t + 0.14, 0.2, { f1: 1050, laut: 0.12 }); },
  wuff: (w, t) => { for (let i = 0; i < 2; i++) { w.ton(240, t + i * 0.2, 0.12, { f1: 130, art: 'sawtooth', laut: 0.14 }); w.rausch(t + i * 0.2, 0.08, { laut: 0.1, f0: 600 }); } },
  miau: (w, t) => { w.ton(520, t, 0.18, { f1: 820, art: 'sawtooth', laut: 0.07, filter: 2000 }); w.ton(820, t + 0.17, 0.3, { f1: 420, art: 'sawtooth', laut: 0.07, filter: 1800 }); },
  piep: (w, t) => { for (let i = 0; i < 3; i++) w.ton(1900 + i * 150, t + i * 0.1, 0.07, { f1: 2500, laut: 0.07 }); },
  lachen: (w, t) => { for (let i = 0; i < 5; i++) w.ton(300 + (i % 2) * 60, t + i * 0.13, 0.1, { f1: 240, art: 'sawtooth', laut: 0.09 }); },
  surren: (w, t) => { w.ton(72, t, 3.5, { f1: 96, art: 'sawtooth', laut: 0.07, anschlag: 0.8 }); w.rausch(t, 3.5, { laut: 0.07, f0: 260, f1: 420, q: 3 }); },
  stottern: (w, t) => { for (let i = 0; i < 9; i++) { w.ton(80 + (i % 3) * 14, t + i * 0.24, 0.13, { art: 'sawtooth', laut: 0.11 }); w.rausch(t + i * 0.24, 0.08, { laut: 0.1, filter: 'lowpass', f0: 500 }); } },
  zauber: (w, t) => [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => w.glocke(m, t + i * 0.12, 0.11)),
  portal: (w, t) => { w.ton(200, t, 0.9, { f1: 1200, laut: 0.12 }); [60, 67, 72, 79, 84].forEach((m, i) => w.glocke(m, t + i * 0.12, 0.1)); w.rausch(t, 0.9, { laut: 0.1, f0: 400, f1: 3000 }); },
  kikeriki: (w, t) => [[0, 620, 0.12], [0.14, 760, 0.12], [0.28, 700, 0.12], [0.42, 940, 0.5]].forEach(([d, f, l]) => { w.ton(f, t + d, l, { f1: f * (l > 0.3 ? 0.8 : 1.05), art: 'sawtooth', laut: 0.12 }); w.ton(f * 1.5, t + d, l, { art: 'square', laut: 0.035 }); }),
  welle: (w, t) => w.rausch(t, 0.7, { laut: 0.16, filter: 'lowpass', f0: 300, f1: 1100 }),
  rums: (w, t) => { w.ton(90, t, 0.35, { f1: 40, laut: 0.4 }); w.rausch(t, 0.25, { laut: 0.3, filter: 'lowpass', f0: 700, f1: 150 }); },
  bosstreffer: (w, t) => { w.ton(1100, t, 0.5, { art: 'square', laut: 0.07 }); w.ton(1660, t, 0.6, { art: 'square', laut: 0.05 }); w.ton(160, t, 0.3, { f1: 420, art: 'triangle', laut: 0.22 }); },
  schuss: (w, t) => { w.ton(150, t, 0.25, { f1: 50, laut: 0.35 }); w.rausch(t, 0.2, { laut: 0.25, f0: 1000, f1: 200 }); },
  rakete: (w, t) => { w.rausch(t, 0.7, { laut: 0.16, f0: 500, f1: 1600, q: 1.2 }); w.ton(300, t, 0.6, { f1: 700, art: 'sawtooth', laut: 0.05 }); },
  knall: (w, t) => { w.rausch(t, 0.35, { laut: 0.38, filter: 'lowpass', f0: 2600, f1: 200 }); w.ton(140, t, 0.3, { f1: 40, laut: 0.35 }); },
  frost: (w, t) => { w.rausch(t, 0.6, { laut: 0.12, filter: 'highpass', f0: 3000 }); [96, 93, 98, 91].forEach((m, i) => w.ton(hz(m), t + i * 0.08, 0.2, { laut: 0.05 })); },
  laser: (w, t) => { w.ton(1500, t, 0.4, { f1: 300, art: 'sawtooth', laut: 0.07 }); w.ton(1520, t, 0.4, { f1: 310, art: 'square', laut: 0.03 }); },
  laden: (w, t) => w.ton(120, t, 1.0, { f1: 700, art: 'sawtooth', laut: 0.07, filter: 1500 }),
  heul: (w, t) => { w.ton(330, t, 0.5, { f1: 440, laut: 0.14, anschlag: 0.1 }); w.ton(400, t + 0.55, 0.7, { f1: 290, laut: 0.14, anschlag: 0.1 }); },
  gebruell: (w, t) => { w.ton(130, t, 0.8, { f1: 70, art: 'sawtooth', laut: 0.16, filter: 900 }); w.rausch(t, 0.7, { laut: 0.2, filter: 'lowpass', f0: 800, f1: 200 }); },
  bergglocke: (w, t) => { for (let i = 0; i < 3; i++) { w.ton(660, t + i * 0.28, 0.9, { laut: 0.16 }); w.ton(660 * 2.4, t + i * 0.28, 0.5, { laut: 0.07 }); } },
  schraube: (w, t) => { for (let i = 0; i < 4; i++) w.ton(700 + i * 90, t + i * 0.08, 0.06, { art: 'square', laut: 0.06 }); },
  segel: (w, t) => w.rausch(t, 0.6, { laut: 0.24, filter: 'lowpass', f0: 400, f1: 1600 }),
  trommel: (w, t) => { for (const [d, f] of [[0, 150], [0.17, 118], [0.3, 150], [0.47, 105]]) { w.ton(f, t + d, 0.2, { f1: f * 0.55, laut: 0.3 }); w.rausch(t + d, 0.05, { laut: 0.12, filter: 'lowpass', f0: 900 }); } },
  affe: (w, t) => { for (let i = 0; i < 5; i++) { const f = 330 + i * 45; w.ton(f, t + i * 0.13, 0.1, { f1: f * 1.45, art: 'triangle', laut: 0.17, filter: 1800 }); w.rausch(t + i * 0.13 + 0.07, 0.05, { laut: 0.05, f0: 1400 }); } },
  bootspfeife: (w, t) => { w.ton(1500, t, 0.22, { f1: 2250, laut: 0.08, anschlag: 0.03 }); w.ton(2250, t + 0.2, 0.5, { f1: 2230, laut: 0.08, halten: 0.3 }); w.ton(2230, t + 0.68, 0.28, { f1: 1450, laut: 0.08 }); },
  knarren: (w, t) => { for (let i = 0; i < 9; i++) { const f = 95 + ((i * 37) % 30) + i * 5; w.ton(f, t + i * 0.055, 0.05, { f1: f * 0.8, art: 'sawtooth', laut: 0.09, filter: 1100 }); } },
  uhu: (w, t) => { for (const [d, l] of [[0, 0.22], [0.42, 0.14], [0.6, 0.5]]) w.ton(345, t + d, l, { f1: 310, laut: 0.18, anschlag: 0.05, halten: l * 0.4 }); },
  blaetter: (w, t) => { for (let i = 0; i < 5; i++) w.rausch(t + i * 0.07, 0.12, { laut: 0.07, filter: 'highpass', f0: 2600 + ((i * 611) % 900) }); },
  psst: (w, t) => { w.rausch(t, 0.05, { laut: 0.1, filter: 'highpass', f0: 1800 }); w.rausch(t + 0.05, 0.5, { laut: 0.09, filter: 'highpass', f0: 5200 }); },
  lawine: (w, t) => { w.rausch(t, 2.4, { laut: 0.34, filter: 'lowpass', f0: 160, f1: 620 }); for (let i = 0; i < 9; i++) w.ton(62 + ((i * 17) % 20), t + i * 0.23, 0.26, { f1: 38, laut: 0.22 }); },
  knacken: (w, t) => { for (let i = 0; i < 6; i++) { w.rausch(t + i * i * 0.014, 0.03, { laut: 0.14, filter: 'highpass', f0: 2200 + i * 350 }); w.ton(1900 + ((i * 577) % 1300), t + i * i * 0.014, 0.05, { art: 'triangle', laut: 0.06 }); } },
  // Nordlicht: alles leise und weich
  decke: (w, t) => { w.rausch(t, 0.32, { laut: 0.09, filter: 'lowpass', f0: 1400, f1: 500 }); w.rausch(t + 0.22, 0.26, { laut: 0.06, filter: 'lowpass', f0: 900, f1: 380 }); },
  polster: (w, t) => { w.rausch(t, 0.22, { laut: 0.12, filter: 'lowpass', f0: 520, f1: 200 }); w.ton(105, t, 0.14, { f1: 70, laut: 0.1 }); w.ton(210, t + 0.1, 0.16, { f1: 175, art: 'sawtooth', laut: 0.012, filter: 900 }); },
  kluntje: (w, t) => { for (const [d, f, l] of [[0, 3150, 0.08], [0.09, 2780, 0.045], [0.16, 3420, 0.028]]) { w.ton(f, t + d, 0.24, { laut: l, anschlag: 0.002 }); w.ton(f * 1.52, t + d, 0.1, { laut: l * 0.4, anschlag: 0.002 }); } },
  teeguss: (w, t) => { w.rausch(t, 1.9, { laut: 0.055, f0: 900, f1: 1900, q: 1.6 }); for (let i = 0; i < 22; i++) w.ton(420 + i * 21 + ((i * 137) % 90), t + 0.06 + i * 0.08, 0.07, { f1: 560 + i * 26, laut: 0.03 }); },
  kandis: (w, t) => { for (const d of [0.05, 0.31, 0.42, 0.9, 1.38, 1.46, 2.2]) { w.rausch(t + d, 0.018, { laut: 0.17, filter: 'highpass', f0: 3000 }); w.ton(2300 + ((d * 7919) % 1500), t + d, 0.045, { art: 'triangle', laut: 0.055, anschlag: 0.002 }); } },
  sahne: (w, t) => { w.ton(520, t, 0.1, { f1: 760, laut: 0.045 }); [76, 83, 88].forEach((m, i) => w.ton(hz(m), t + 0.2 + i * 0.22, 1.1, { laut: 0.03, anschlag: 0.12 })); },
  schluck: (w, t) => { w.rausch(t, 0.2, { laut: 0.05, f0: 1500, f1: 2600, q: 2 }); w.ton(190, t + 0.26, 0.12, { f1: 320, laut: 0.1 }); w.rausch(t + 0.62, 0.7, { laut: 0.04, filter: 'lowpass', f0: 1300, f1: 420 }); },
  kessel: (w, t) => { w.ton(1180, t, 1.7, { f1: 1530, laut: 0.022, anschlag: 0.6, halten: 0.5 }); w.rausch(t, 1.7, { laut: 0.02, filter: 'highpass', f0: 3600 }); },
  bojenglocke: (w, t) => { for (const [d, l] of [[0, 0.11], [1.15, 0.055], [2.5, 0.075]]) { w.ton(392, t + d, 2.6, { laut: l, anschlag: 0.004 }); w.ton(1081, t + d, 1.3, { laut: l * 0.4, anschlag: 0.003 }); w.ton(196, t + d, 1.8, { laut: l * 0.5, anschlag: 0.02 }); } },
  robbe: (w, t) => { w.ton(205, t, 0.5, { f1: 265, art: 'sawtooth', laut: 0.06, anschlag: 0.08, filter: 620 }); w.ton(262, t + 0.44, 0.75, { f1: 165, art: 'sawtooth', laut: 0.06, anschlag: 0.06, filter: 560 }); },
  schnarchen: (w, t) => { w.rausch(t, 1.1, { laut: 0.05, filter: 'lowpass', f0: 210, f1: 420 }); w.rausch(t + 1.35, 1.0, { laut: 0.035, filter: 'lowpass', f0: 620, f1: 240 }); },
  maeh: (w, t) => { for (let i = 0; i < 6; i++) w.ton(395 - i * 9, t + i * 0.075, 0.075, { f1: 372 - i * 9, art: 'sawtooth', laut: 0.03, filter: 1100 }); },
  moewe: (w, t) => { for (const [d, f] of [[0, 1240], [0.42, 1330], [0.8, 1210]]) w.ton(f, t + d, 0.34, { f1: f * 0.68, art: 'triangle', laut: 0.022, anschlag: 0.05 }); },
  moewenkueken: (w, t) => { for (const [d, f] of [[0, 1500], [0.16, 1720], [0.4, 1580]]) w.ton(f, t + d, 0.13, { f1: f * 1.35, art: 'triangle', laut: 0.07, anschlag: 0.012 }); },
  windfahne: (w, t) => { for (let i = 0; i < 7; i++) w.ton(640 + i * 34, t + i * 0.07, 0.07, { f1: 610 + i * 34, art: 'sawtooth', laut: 0.02, filter: 1600 }); w.rausch(t + 0.2, 1.1, { laut: 0.07, f0: 380, f1: 900, q: 1.4 }); },
  aufreissen: (w, t) => { [48, 55, 60, 67, 72, 79].forEach((m, i) => { for (const v of [-6, 6]) w.ton(hz(m), t + i * 0.7, 6.4 - i * 0.5, { art: 'triangle', laut: 0.034, anschlag: 1.6, halten: 2.2, verstimmt: v }); }); },
  nordlicht1: (w, t) => { for (const v of [-5, 5]) { w.ton(hz(74), t, 4.6, { laut: 0.024, anschlag: 1.2, halten: 1.6, verstimmt: v }); w.ton(hz(81), t + 0.8, 4.2, { laut: 0.018, anschlag: 1.3, halten: 1.6, verstimmt: v }); } },
  nordlicht2: (w, t) => { for (const v of [-5, 5]) { w.ton(hz(72), t, 4.6, { laut: 0.024, anschlag: 1.2, halten: 1.6, verstimmt: v }); w.ton(hz(79), t + 0.9, 4.2, { laut: 0.018, anschlag: 1.3, halten: 1.6, verstimmt: v }); w.ton(hz(88), t + 1.8, 3, { laut: 0.008, anschlag: 1, halten: 1, verstimmt: v }); } },
  menue: (w, t) => w.ton(660, t, 0.05, { art: 'triangle', laut: 0.1 }),
  menueja: (w, t) => { w.ton(660, t, 0.07, { art: 'triangle', laut: 0.12 }); w.ton(990, t + 0.06, 0.12, { art: 'triangle', laut: 0.12 }); },
  menuezu: (w, t) => { w.ton(700, t, 0.07, { art: 'triangle', laut: 0.1 }); w.ton(470, t + 0.06, 0.1, { art: 'triangle', laut: 0.1 }); },
};

// ---------- Musik aus Dateien ----------
// assets/musik/liste.json nennt die Dateien (werkzeuge/musik.mjs schreibt sie). Steht ein Stück nicht drin oder klappt es nicht, spielt die gerechnete Musik.
const ORT = 'assets/musik/'; let liste = null;
async function ladeStueck(name, rate) {
  if (!liste) liste = fetch(ORT + 'liste.json', { cache: 'no-cache' }).then((r) => (r.ok ? r.text() : '[]')).then(JSON.parse).catch(() => []);
  const wahl = (await liste).map((e) => (typeof e === 'string' ? { datei: e } : e)).filter((e) => e.datei.replace(/\.\w+$/, '') === name).sort((a, b) => /wav$/i.test(a.datei) - /wav$/i.test(b.datei)); // .ogg zuerst
  for (const e of wahl) {
    try { const r = await fetch(ORT + e.datei); if (!r.ok) throw new Error('nicht da'); const puffer = await new OfflineAudioContext(2, 1, rate).decodeAudioData(await r.arrayBuffer()); return { puffer, von: e.von || 0, bis: Math.min(e.bis || puffer.duration, puffer.duration), laut: e.laut === undefined ? 1 : e.laut, datei: e.datei }; } catch (f) { console.warn('Musikdatei ' + e.datei + ' geht hier nicht (' + f.message + ')'); }
  }
  return null;
}

// sparsam: am Fernseher Musikdateien mit weniger Abtastwerten und nur zwei Stücke im Speicher
export function createKlang({ musik = 0.7, sound = 0.9, sparsam = false } = {}) {
  const Kontext = window.AudioContext || window.webkitAudioContext;
  let ctx = null, w = null, sounds = null, musikRegler = null, umgebung = null;
  let lautMusik = musik, lautSound = sound, gedaempft = false;
  let stueck = null, laeuft = null; // gewünschtes Stück, gerade klingende Quelle { name, quelle, regler }
  const fertig = new Map();   // name -> { puffer, von, bis, laut } (nur die letzten drei, wegen des Speichers)
  const zuletzt = {};
  const gespielt = new Set(); // für die Tests: welche Sounds und Stücke kamen vor

  function starte() {
    if (ctx || !Kontext) return;
    ctx = new Kontext();
    const presse = ctx.createDynamicsCompressor();
    presse.connect(ctx.destination);
    sounds = ctx.createGain(); sounds.gain.value = lautSound; sounds.connect(presse);
    musikRegler = ctx.createGain(); musikRegler.gain.value = lautMusik * 0.75; musikRegler.connect(presse);
    umgebung = ctx.createGain(); umgebung.gain.value = lautSound; umgebung.connect(ctx.destination); // Dauergeräusche (geraeusche.js) gehen an der Presse vorbei, sonst pumpt sie
    w = werkzeug(ctx, sounds);
  }

  async function wechsleStueck() {
    if (!ctx || ctx.state !== 'running') return;
    if (laeuft && laeuft.name === stueck) return;
    if (!stueck) { blendeAus(0.4); return; }
    const name = stueck;
    if (!fertig.has(name)) {
      fertig.set(name, null);
      let p = null;
      try { p = await ladeStueck(name, sparsam ? 24000 : 44100); if (!p) { const puffer = await rechneStueck(name); p = { puffer, von: 0, bis: puffer.duration, laut: 1 }; } } catch (e) { console.warn('Musik "' + name + '" ließ sich nicht rechnen:', e); }
      if (!p) { fertig.delete(name); return; }
      fertig.set(name, p);
      for (const k of fertig.keys()) if (fertig.size > (sparsam ? 2 : 3) && k !== name && k !== stueck) fertig.delete(k);
    }
    const p = fertig.get(name);
    if (!p || stueck !== name || (laeuft && laeuft.name === name)) return;
    blendeAus(0.5); // Das alte Stück spielt weiter, bis das neue fertig ist, dann gehen beide weich ineinander über
    const quelle = ctx.createBufferSource(), regler = ctx.createGain();
    quelle.buffer = p.puffer; quelle.loop = true; quelle.loopStart = p.von; quelle.loopEnd = p.bis;
    regler.gain.setValueAtTime(0, ctx.currentTime); regler.gain.linearRampToValueAtTime(p.laut, ctx.currentTime + 1.2);
    quelle.connect(regler).connect(musikRegler);
    quelle.start();
    laeuft = { name, quelle, regler, datei: p.datei || null };
  }
  function blendeAus(weich) { if (!laeuft) return; const alt = laeuft, t = ctx.currentTime, g = alt.regler.gain; laeuft = null; if (g.cancelAndHoldAtTime) g.cancelAndHoldAtTime(t); else g.cancelScheduledValues(t); g.setTargetAtTime(0, t, weich); alt.quelle.stop(t + weich * 7); }
  function setzeLaut() {
    if (!ctx) return;
    sounds.gain.setTargetAtTime(lautSound, ctx.currentTime, 0.03); umgebung.gain.setTargetAtTime(lautSound * (gedaempft ? 0.4 : 1), ctx.currentTime, 0.2);
    musikRegler.gain.setTargetAtTime(lautMusik * 0.75 * (gedaempft ? 0.35 : 1), ctx.currentTime, 0.1);
  }

  const klang = {
    gespielt, SOUNDS, rechneStueck,
    get laeuft() { return laeuft ? laeuft.name : null; },
    get datei() { return laeuft ? laeuft.datei : null; }, // aus welcher Datei es kommt, null: gerechnet
    get stueck() { return stueck; },
    get leitung() { return ctx && ctx.state === 'running' ? { ctx, ziel: umgebung } : null; }, // für Dauergeräusche
    // Derselbe Sound spielt nicht zweimal im selben Moment. laut: Anteil, zum Beispiel für ferne Dinge
    spiele(name) {
      gespielt.add(name);
      if (!SOUNDS[name]) { console.warn('Diesen Sound gibt es nicht: ' + name); return; }
      if (!ctx || ctx.state !== 'running' || lautSound <= 0) return;
      const jetzt = ctx.currentTime;
      if (zuletzt[name] !== undefined && jetzt - zuletzt[name] < 0.06) return;
      zuletzt[name] = jetzt;
      SOUNDS[name](w, jetzt + 0.004);
    },
    musik(name) {
      const neu = name && STUECKE[name] ? name : null;
      if (neu) gespielt.add('musik:' + neu);
      if (stueck === neu) return;
      stueck = neu;
      wechsleStueck();
    },
    daempfe(an) { gedaempft = an; setzeLaut(); }, // im Pause-Menü
    laut(m, s) { lautMusik = m; lautSound = s; setzeLaut(); },
    entsperre() {
      starte();
      if (!ctx) return;
      if (ctx.state === 'suspended') ctx.resume().then(wechsleStueck).catch(() => {});
      else wechsleStueck();
    },
  };
  for (const e of ['pointerdown', 'keydown']) window.addEventListener(e, () => klang.entsperre(), { passive: true });
  document.addEventListener('visibilitychange', () => {
    if (!ctx) return;
    if (document.visibilityState === 'hidden') ctx.suspend(); else ctx.resume().then(wechsleStueck).catch(() => {});
  });
  return klang;
}
