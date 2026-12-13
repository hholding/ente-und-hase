// Klang der Laptop-Version: Sounds und Musik werden im Browser selbst erzeugt (Web Audio), es gibt
// keine Klangdateien und damit auch keine fremden Lizenzen. Die Musik ist eine kleine selbst
// geschriebene Melodie: Ukulele (gezupft), Glockenspiel, Bass und ein leises Akkordeon.
// Browser erlauben Ton erst nach einer Eingabe (Klick, Taste), darum entsperre() bei jeder Eingabe.
// Taste M schaltet den Ton aus und wieder an.

const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12);

// Jedes Stück: Tempo, Akkorde je Takt (Bass, drei Akkordtöne), Melodie in Achteln (0 = Pause)
const STUECKE = {
  hof: {
    tempo: 104,
    akkorde: [[48, 60, 64, 67], [48, 60, 64, 67], [53, 60, 65, 69], [48, 60, 64, 67], [43, 59, 62, 67], [45, 60, 64, 69], [53, 60, 65, 69], [43, 59, 62, 67]],
    melodie: [
      76, 0, 79, 0, 84, 0, 79, 0, 76, 79, 76, 0, 74, 0, 72, 0,
      77, 0, 81, 0, 84, 0, 81, 0, 79, 0, 76, 0, 72, 0, 0, 0,
      74, 0, 79, 0, 83, 0, 79, 0, 84, 83, 81, 0, 76, 0, 81, 0,
      81, 0, 77, 0, 79, 0, 83, 0, 84, 0, 0, 0, 79, 76, 72, 0,
    ],
    schlag: [1, 0, 1, 1, 0, 1, 1, 1], // Ukulele: runter, -, runter, rauf, -, rauf, runter, rauf
  },
  boss: {
    tempo: 138,
    akkorde: [[45, 57, 60, 64], [45, 57, 60, 64], [41, 57, 60, 65], [40, 56, 59, 64]],
    melodie: [81, 0, 84, 81, 0, 79, 81, 0, 81, 0, 84, 81, 0, 88, 86, 84, 81, 0, 84, 81, 0, 79, 77, 0, 76, 0, 80, 83, 0, 80, 76, 0],
    schlag: [1, 0, 1, 0, 1, 1, 0, 1],
  },
};

export function createKlang() {
  const Kontext = window.AudioContext || window.webkitAudioContext;
  const stumm = { spiele() {}, entsperre() {}, musik() {}, umschalten() { return false; }, get an() { return false; } };
  if (!Kontext) return stumm;

  let ctx = null, haupt = null, sounds = null, musikRegler = null, rauschen = null;
  let an = true, stueck = null, naechsterSchlag = 0, schlagNr = 0, taktgeber = null;
  const zuletzt = {};

  function starte() {
    if (ctx) return;
    ctx = new Kontext();
    haupt = ctx.createGain(); haupt.gain.value = an ? 0.9 : 0;
    const presse = ctx.createDynamicsCompressor();
    haupt.connect(presse).connect(ctx.destination);
    sounds = ctx.createGain(); sounds.gain.value = 0.9; sounds.connect(haupt);
    musikRegler = ctx.createGain(); musikRegler.gain.value = 0.32; musikRegler.connect(haupt);
    rauschen = ctx.createBuffer(1, ctx.sampleRate, ctx.sampleRate);
    const d = rauschen.getChannelData(0);
    for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  }

  // Ein Ton: von f0 nach f1 gleitend, mit schnellem Anschlag und weichem Ausklang.
  function ton(f0, start, dauer, { f1 = f0, art = 'sine', laut = 0.2, ziel = sounds, anschlag = 0.006 } = {}) {
    const o = ctx.createOscillator(), g = ctx.createGain();
    o.type = art;
    o.frequency.setValueAtTime(f0, start);
    if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(Math.max(20, f1), start + dauer);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(laut, start + anschlag);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
    o.connect(g).connect(ziel);
    o.start(start); o.stop(start + dauer + 0.02);
  }

  // Rauschen durch einen Filter: für Platschen, Landen, Flattern, Wind
  function rausch(start, dauer, { laut = 0.2, filter = 'bandpass', f0 = 800, f1 = f0, q = 1, ziel = sounds } = {}) {
    const q0 = ctx.createBufferSource(), f = ctx.createBiquadFilter(), g = ctx.createGain();
    q0.buffer = rauschen; q0.loop = true;
    f.type = filter; f.Q.value = q;
    f.frequency.setValueAtTime(f0, start);
    if (f1 !== f0) f.frequency.exponentialRampToValueAtTime(Math.max(30, f1), start + dauer);
    g.gain.setValueAtTime(0.0001, start);
    g.gain.exponentialRampToValueAtTime(laut, start + 0.01);
    g.gain.exponentialRampToValueAtTime(0.0001, start + dauer);
    q0.connect(f).connect(g).connect(ziel);
    q0.start(start, Math.random() * 0.5); q0.stop(start + dauer + 0.02);
  }

  const glocke = (midi, t, laut = 0.16, ziel = sounds) => {
    ton(hz(midi), t, 0.6, { laut, ziel });
    ton(hz(midi) * 2.76, t, 0.25, { laut: laut * 0.3, ziel });
  };

  const SOUNDS = {
    sprung: (t) => ton(360, t, 0.16, { f1: 760, art: 'triangle', laut: 0.2 }),
    landen: (t) => { rausch(t, 0.09, { laut: 0.22, filter: 'lowpass', f0: 500 }); ton(120, t, 0.1, { f1: 60, laut: 0.25 }); },
    flattern: (t) => { for (let i = 0; i < 5; i++) rausch(t + i * 0.075, 0.05, { laut: 0.1, f0: 1400, q: 2 }); },
    platsch: (t) => { rausch(t, 0.38, { laut: 0.3, f0: 1400, f1: 300, q: 0.8 }); ton(300, t, 0.2, { f1: 90, laut: 0.12 }); },
    tauchen: (t) => { ton(520, t, 0.32, { f1: 170, laut: 0.14 }); rausch(t, 0.3, { laut: 0.14, filter: 'lowpass', f0: 900, f1: 250 }); },
    stampfen: (t) => { ton(190, t, 0.2, { f1: 520, art: 'triangle', laut: 0.22 }); ton(1320, t, 0.12, { art: 'square', laut: 0.06 }); ton(1980, t + 0.01, 0.16, { art: 'square', laut: 0.04 }); rausch(t, 0.07, { laut: 0.15, filter: 'highpass', f0: 3000 }); },
    autsch: (t) => { ton(330, t, 0.28, { f1: 110, art: 'sawtooth', laut: 0.13 }); ton(220, t, 0.28, { f1: 80, art: 'square', laut: 0.05 }); },
    herz: (t) => { glocke(88, t, 0.14); glocke(93, t + 0.09, 0.14); },
    kaefig: (t) => {
      ton(240, t, 0.07, { art: 'square', laut: 0.14 }); rausch(t, 0.06, { laut: 0.2, filter: 'highpass', f0: 2500 });
      [72, 76, 79, 84].forEach((m, i) => glocke(m, t + 0.12 + i * 0.09, 0.15));
    },
    jubel: (t) => { [67, 72, 76, 79, 84].forEach((m, i) => ton(hz(m), t + i * 0.1, 0.3, { art: 'triangle', laut: 0.16 })); [72, 76, 79].forEach((m) => ton(hz(m), t + 0.5, 0.7, { art: 'triangle', laut: 0.11 })); },
    sieg: (t) => {
      [72, 72, 72, 76, 79, 84].forEach((m, i) => ton(hz(m), t + [0, 0.15, 0.3, 0.45, 0.75, 1.05][i], 0.4, { art: 'triangle', laut: 0.18 }));
      [60, 64, 67, 72].forEach((m) => ton(hz(m), t + 1.05, 1.4, { art: 'triangle', laut: 0.1 }));
      [84, 88, 91, 96].forEach((m, i) => glocke(m, t + 1.1 + i * 0.12, 0.12));
    },
    ohnmacht: (t) => { [67, 63, 60, 55].forEach((m, i) => ton(hz(m), t + i * 0.16, 0.3, { art: 'triangle', laut: 0.16 })); },
    zurueck: (t) => ton(500, t, 0.3, { f1: 200, art: 'triangle', laut: 0.12 }),
    blase: (t) => ton(620, t, 0.07, { f1: 880, laut: 0.1 }),
    funke: (t) => { ton(1250, t, 0.07, { art: 'square', laut: 0.06 }); ton(1650, t + 0.1, 0.09, { art: 'square', laut: 0.06 }); rausch(t, 0.25, { laut: 0.04, filter: 'highpass', f0: 4000 }); },
    wechsel: (t) => { rausch(t, 0.22, { laut: 0.16, f0: 600, f1: 2400, q: 1.5 }); glocke(84, t + 0.05, 0.1); },
    quak: (t) => { for (let i = 0; i < 2; i++) { ton(520, t + i * 0.16, 0.12, { f1: 380, art: 'sawtooth', laut: 0.09 }); ton(780, t + i * 0.16, 0.12, { f1: 560, art: 'square', laut: 0.04 }); } },
    lachen: (t) => { for (let i = 0; i < 5; i++) ton(300 + (i % 2) * 60, t + i * 0.13, 0.1, { f1: 240, art: 'sawtooth', laut: 0.09 }); },
    surren: (t) => { ton(72, t, 4.5, { f1: 96, art: 'sawtooth', laut: 0.07, anschlag: 0.8 }); rausch(t, 4.5, { laut: 0.07, f0: 260, f1: 420, q: 3 }); },
    stottern: (t) => { for (let i = 0; i < 9; i++) { ton(80 + (i % 3) * 14, t + i * 0.24, 0.13, { art: 'sawtooth', laut: 0.11 }); rausch(t + i * 0.24, 0.08, { laut: 0.1, filter: 'lowpass', f0: 500 }); } },
    zauber: (t) => { [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => glocke(m, t + 0.4 + i * 0.16, 0.11)); },
    kikeriki: (t) => { [[0, 620, 0.12], [0.14, 760, 0.12], [0.28, 700, 0.12], [0.42, 940, 0.5]].forEach(([d, f, l]) => { ton(f, t + d, l, { f1: f * (l > 0.3 ? 0.8 : 1.05), art: 'sawtooth', laut: 0.12 }); ton(f * 1.5, t + d, l, { art: 'square', laut: 0.035 }); }); },
    welle: (t) => rausch(t, 0.7, { laut: 0.16, filter: 'lowpass', f0: 300, f1: 1100 }),
    rums: (t) => { ton(90, t, 0.35, { f1: 40, laut: 0.4 }); rausch(t, 0.25, { laut: 0.3, filter: 'lowpass', f0: 700, f1: 150 }); },
    bosstreffer: (t) => { ton(1100, t, 0.5, { art: 'square', laut: 0.07 }); ton(1660, t, 0.6, { art: 'square', laut: 0.05 }); ton(160, t, 0.3, { f1: 420, art: 'triangle', laut: 0.22 }); },
    ei: (t) => { [79, 84, 88, 91].forEach((m, i) => glocke(m, t + i * 0.11, 0.13)); },
  };

  // ---------------------------------------------------------------- Musik
  function zupf(midi, t, laut) { // Ukulele: kurzer, heller Ton
    ton(hz(midi), t, 0.32, { art: 'triangle', laut, ziel: musikRegler, anschlag: 0.004 });
    ton(hz(midi) * 2, t, 0.12, { laut: laut * 0.35, ziel: musikRegler, anschlag: 0.003 });
  }
  function akkordeon(toene, t, dauer) {
    for (const m of toene) {
      const o = ctx.createOscillator(), f = ctx.createBiquadFilter(), g = ctx.createGain();
      o.type = 'sawtooth'; o.frequency.value = hz(m); o.detune.value = (m % 2 ? 6 : -6);
      f.type = 'lowpass'; f.frequency.value = 900;
      g.gain.setValueAtTime(0.0001, t);
      g.gain.linearRampToValueAtTime(0.028, t + 0.12);
      g.gain.setValueAtTime(0.028, t + dauer - 0.15);
      g.gain.linearRampToValueAtTime(0.0001, t + dauer);
      o.connect(f).connect(g).connect(musikRegler);
      o.start(t); o.stop(t + dauer + 0.02);
    }
  }
  function plane() {
    if (!ctx || !stueck || ctx.state !== 'running') return;
    const s = STUECKE[stueck], achtel = 30 / s.tempo;
    if (naechsterSchlag < ctx.currentTime) naechsterSchlag = ctx.currentTime + 0.05;
    while (naechsterSchlag < ctx.currentTime + 0.35) {
      const t = naechsterSchlag, imTakt = schlagNr % 8, takt = Math.floor(schlagNr / 8) % s.akkorde.length;
      const runde = Math.floor(schlagNr / (8 * s.akkorde.length));
      const [bass, ...toene] = s.akkorde[takt];
      if (imTakt === 0 || imTakt === 4) ton(hz(bass - (imTakt === 4 ? 0 : 0)), t, 0.4, { art: 'triangle', laut: 0.2, ziel: musikRegler });
      if (s.schlag[imTakt]) toene.forEach((m, i) => zupf(m + 12, t + i * 0.012, imTakt % 2 ? 0.05 : 0.075));
      if (imTakt === 0 && runde % 2 === 1) akkordeon(toene, t, achtel * 8);
      const m = s.melodie[(schlagNr % s.melodie.length)];
      if (m && (runde % 2 === 0 || stueck === 'boss')) glocke(m, t, 0.085, musikRegler);
      schlagNr++;
      naechsterSchlag += achtel;
    }
  }

  const klang = {
    get an() { return an; },
    // name: siehe SOUNDS. Derselbe Sound spielt nicht zweimal im selben Moment.
    spiele(name) {
      if (!ctx || ctx.state !== 'running' || !an || !SOUNDS[name]) return;
      const jetzt = ctx.currentTime;
      if (zuletzt[name] !== undefined && jetzt - zuletzt[name] < 0.07) return;
      zuletzt[name] = jetzt;
      SOUNDS[name](jetzt + 0.005);
    },
    // name: 'hof', 'boss' oder null (still)
    musik(name) {
      if (stueck === name) return;
      stueck = name && STUECKE[name] ? name : null;
      schlagNr = 0; naechsterSchlag = 0;
      if (stueck && !taktgeber) taktgeber = setInterval(plane, 90);
    },
    entsperre() {
      starte();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    umschalten() {
      an = !an;
      if (haupt) haupt.gain.setTargetAtTime(an ? 0.9 : 0, ctx.currentTime, 0.05);
      return an;
    },
  };
  for (const ereignis of ['pointerdown', 'keydown']) window.addEventListener(ereignis, () => klang.entsperre(), { passive: true });
  return klang;
}
