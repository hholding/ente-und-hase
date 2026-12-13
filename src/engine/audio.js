// Musik und Sounds aus assets/. Welche Dateien es gibt, steht in content/level1.json unter "klang":
//   { "musik": "assets/musik.ogg", "sprung": "...", "landen": "...", "kaefig": "...", "jubel": "..." }
// Fehlt "klang" oder ein Eintrag, bleibt es an dieser Stelle einfach still.
//
// Browser erlauben Ton erst nach einer Eingabe auf der Seite (Klick, Taste). entsperre() wird
// deshalb beim Spielstart und bei jeder Eingabe aufgerufen. In der TV-App ist Ton sofort erlaubt.

export function createAudio(klang) {
  const stumm = { spiele() {}, entsperre() {}, musikAn() {} };
  if (!klang || typeof klang !== 'object') return stumm;
  const Kontext = window.AudioContext || window.webkitAudioContext;
  if (!Kontext) return stumm;

  let ctx = null;
  const puffer = {};
  const zuletzt = {};
  let musik = null;
  let musikGewollt = false;
  const lautstaerke = typeof klang.lautstaerke === 'number' ? klang.lautstaerke : 1;

  function lade() {
    for (const name in klang) {
      const pfad = klang[name];
      if (name === 'musik' || typeof pfad !== 'string' || !pfad) continue;
      fetch(pfad)
        .then((a) => { if (!a.ok) throw new Error(String(a.status)); return a.arrayBuffer(); })
        .then((daten) => new Promise((ok, nein) => ctx.decodeAudioData(daten, ok, nein)))
        .then((p) => { puffer[name] = p; })
        .catch(() => console.warn('Der Sound ' + pfad + ' (' + name + ') konnte nicht geladen werden.'));
    }
  }

  function starte() {
    if (ctx) return;
    ctx = new Kontext();
    lade();
    if (typeof klang.musik === 'string' && klang.musik) {
      musik = new Audio(klang.musik);
      musik.loop = true;
      musik.volume = Math.min(1, 0.35 * lautstaerke);
      musik.addEventListener('error', () => console.warn('Die Musik ' + klang.musik + ' konnte nicht geladen werden.'));
    }
  }

  const audio = {
    // name: 'sprung', 'landen', 'kaefig', 'jubel' (oder jeder andere Eintrag aus "klang")
    spiele(name, laut = 1) {
      if (!ctx || ctx.state !== 'running' || !puffer[name]) return;
      const jetzt = ctx.currentTime;
      if (zuletzt[name] !== undefined && jetzt - zuletzt[name] < 0.06) return; // nicht doppelt im selben Moment
      zuletzt[name] = jetzt;
      const quelle = ctx.createBufferSource();
      const regler = ctx.createGain();
      quelle.buffer = puffer[name];
      regler.gain.value = laut * lautstaerke;
      quelle.connect(regler).connect(ctx.destination);
      quelle.start();
    },
    musikAn() {
      musikGewollt = true;
      audio.entsperre();
    },
    entsperre() {
      starte();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
      if (musik && musikGewollt && musik.paused) musik.play().catch(() => {});
    },
  };

  for (const ereignis of ['pointerdown', 'keydown', 'touchstart']) {
    window.addEventListener(ereignis, () => audio.entsperre(), { passive: true });
  }
  return audio;
}
