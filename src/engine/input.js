// Eingabe. Das Spiel liest pro Spieler nur einen Zustand:
//   { moveX, moveY, jump, action, duck, wechsel, camX }
//   moveX: -1 links bis 1 rechts, moveY: -1 zurück bis 1 vorwärts, camX: -1 bis 1 (Kamera drehen)
// Alle Quellen (Tastatur, Gamepad, Handy) werden pro Spieler zusammengemischt.
//
// duck: ducken, in der Luft stampfen, im Lauf zusammen mit Springen Weitsprung. wechsel: Figur wechseln (allein).
// Dazu kommen jumpDruck, actionDruck, duckDruck und wechselDruck: Die Taste wurde seit dem letzten Logikschritt neu gedrückt.
// Das merkt sich die Eingabe schon beim Ereignis (keydown, Paket vom Handy), damit ein kurzer Druck
// zwischen zwei Bildern nicht verloren geht. Nach jedem Logikschritt löscht verbraucht() die Merker.

const KNOEPFE = ['jump', 'action', 'duck', 'wechsel', 'pause'];
const DRUCK = KNOEPFE.map((k) => k + 'Druck');
function leer() {
  const s = { moveX: 0, moveY: 0, camX: 0 };
  for (let i = 0; i < KNOEPFE.length; i++) { s[KNOEPFE[i]] = false; s[DRUCK[i]] = false; }
  return s;
}
const keine = () => ({ jump: false, action: false, duck: false, wechsel: false, pause: false });

// Tasten: Buchstaben über e.code (unabhängig vom Tastaturlayout), Sondertasten zusätzlich
// über e.key ("k:..."), weil Fernbedienungen in einer WebView oft kein e.code liefern.
const TASTEN = [
  { // Spieler 1
    links: ['KeyA'], rechts: ['KeyD'], hoch: ['KeyW'], runter: ['KeyS'],
    jump: ['Space'], action: ['KeyE'], camL: ['KeyQ'], camR: ['KeyR'],
    duck: ['ShiftLeft', 'KeyC'], wechsel: ['KeyX'], pause: ['Escape', 'KeyP'],
  },
  { // Spieler 2 (und die Fernbedienung des Fire TV)
    links: ['ArrowLeft', 'k:ArrowLeft'], rechts: ['ArrowRight', 'k:ArrowRight'],
    hoch: ['ArrowUp', 'k:ArrowUp'], runter: ['ArrowDown', 'k:ArrowDown'],
    jump: ['Enter', 'NumpadEnter', 'k:Enter'],
    action: ['ShiftRight', 'k:MediaPlayPause'], duck: ['Slash', 'Minus', 'Numpad0'], wechsel: ['KeyN'], pause: [],
    camL: ['Comma', 'k:MediaRewind'], camR: ['Period', 'k:MediaFastForward'],
  },
];
const SONDERTASTEN = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'MediaPlayPause', 'MediaRewind', 'MediaFastForward']);
const KEIN_SCROLLEN = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', ' ']);

const TOTZONE = 0.2;
function achse(v) {
  if (!v || Math.abs(v) < TOTZONE) return 0;
  return (v - Math.sign(v) * TOTZONE) / (1 - TOTZONE);
}
// Runde Totzone über beide Achsen eines Sticks: Unterhalb zählt nichts, darüber wächst der Ausschlag
// von 0 an, die Richtung bleibt genau erhalten (je Achse würde ein schräger Stick zur Achse hin kippen).
const stick = { x: 0, y: 0 };
function stickMitTotzone(x, y) {
  x = x || 0; y = y || 0;
  const d = Math.hypot(x, y);
  if (d < TOTZONE) { stick.x = 0; stick.y = 0; return stick; }
  const f = Math.min(1, (d - TOTZONE) / (1 - TOTZONE)) / d;
  stick.x = x * f; stick.y = y * f;
  return stick;
}
// ---------- Controller ----------
// Der Browser meldet die vier Knöpfe rechts nach ihrer Lage (0 unten, 1 rechts, 2 links, 3 oben). Bei Nintendo sind A und B vertauscht.
// Bei uns gilt der Buchstabe: A springt und sagt ja, B ist Aktion und zurück, auf beiden Controllern.
const PADS = {
  xbox: { name: 'Xbox-Controller', jump: [0], action: [1, 2], wechsel: [3], duck: [6, 7, 10], pause: [9], tasten: { jump: 'A', action: 'B', duck: 'RT', wechsel: 'Y', pause: 'Menü' } },
  ps: { name: 'PlayStation-Controller', jump: [0], action: [1, 2], wechsel: [3], duck: [6, 7, 10], pause: [9], tasten: { jump: 'Kreuz', action: 'Kreis', duck: 'R2', wechsel: 'Dreieck', pause: 'Options' } },
  switch: { name: 'Switch-Controller', jump: [1], action: [0, 2], wechsel: [3], duck: [6, 7, 10], pause: [9], tasten: { jump: 'A', action: 'B', duck: 'ZR', wechsel: 'X', pause: 'Plus' } },
  joycon: { name: 'Joy-Con', jump: [0], action: [1, 2], wechsel: [3], duck: [4, 5, 6, 7], pause: [8, 9], tasten: { jump: 'Knopf unten', action: 'Knopf rechts', duck: 'SR', wechsel: 'Knopf oben', pause: 'Plus' } }, // ein einzelner, quer gehalten
};
export function padArt(id) {
  if (/joy-?con \((l|r)\)|product: 200[67]/i.test(id) && !/l\+r|l\/r/i.test(id)) return 'joycon';
  if (/057e|nintendo|joy-?con|pro controller|switch/i.test(id)) return 'switch';
  if (/045e|xbox|xinput/i.test(id)) return 'xbox';
  return /054c|dualsense|dualshock|playstation|^wireless controller/i.test(id) ? 'ps' : 'xbox';
}
function begrenze(v) { return v < -1 ? -1 : v > 1 ? 1 : v; }
function trifft(liste, e) {
  return liste.includes(e.code) || (SONDERTASTEN.has(e.key) && liste.includes('k:' + e.key));
}

export function createInput() {
  const unten = new Set();
  const handys = [null, null]; // Zustände der Handy-Controller, von net.js gesetzt
  const players = [leer(), leer()];
  const all = leer(); // alle Quellen zusammen (Solo-Modus und Menüs)
  // Jeder Controller behält seinen Platz, auch wenn der andere abgesteckt wird: { index, id, art, da }
  const plaetze = [null, null]; let zuletzt = [null, null], zuletztAlle = null; // womit zuletzt gespielt wurde: 'pad', 'tasten' oder 'handy'
  const benutzt = (i, womit) => { zuletzt[i] = womit; zuletztAlle = [i, womit]; };
  // Neue Drücke seit dem letzten Logikschritt, je Spieler. Gesetzt beim Ereignis, gelöscht in verbraucht().
  const merker = [keine(), keine()];
  const padWar = [keine(), keine()];

  window.addEventListener('keydown', (e) => {
    const neu = e.code ? !unten.has(e.code) : !unten.has('k:' + e.key); // nicht die Tastenwiederholung
    if (neu) {
      for (let i = 0; i < 2; i++) {
        for (const k of KNOEPFE) if (trifft(TASTEN[i][k], e)) merker[i][k] = true;
        for (const k in TASTEN[i]) if (trifft(TASTEN[i][k], e)) benutzt(i, 'tasten');
      }
    }
    if (e.code) unten.add(e.code);
    if (SONDERTASTEN.has(e.key)) unten.add('k:' + e.key);
    const aufKnopf = e.target && e.target.closest && e.target.closest('a, button, input');
    if (KEIN_SCROLLEN.has(e.key) || (e.key === 'Enter' && !aufKnopf)) e.preventDefault();
  });
  window.addEventListener('keyup', (e) => {
    if (e.code) unten.delete(e.code);
    if (SONDERTASTEN.has(e.key)) unten.delete('k:' + e.key);
  });
  window.addEventListener('blur', () => unten.clear());

  function taste(liste) {
    for (let i = 0; i < liste.length; i++) if (unten.has(liste[i])) return true;
    return false;
  }

  function mischeTastatur(s, t) {
    s.moveX += (taste(t.rechts) ? 1 : 0) - (taste(t.links) ? 1 : 0);
    s.moveY += (taste(t.hoch) ? 1 : 0) - (taste(t.runter) ? 1 : 0);
    s.camX += (taste(t.camR) ? 1 : 0) - (taste(t.camL) ? 1 : 0);
    for (const k of KNOEPFE) if (taste(t[k])) s[k] = true;
  }

  function mischeGamepad(s, p, nr) {
    const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed), A = PADS[plaetze[nr].art], eins = (l) => l.some(b), schulter = A !== PADS.joycon;
    const links = stickMitTotzone(p.axes[0], p.axes[1]);
    const kreuzX = (b(15) ? 1 : 0) - (b(14) ? 1 : 0), kreuzY = (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
    s.moveX += links.x + kreuzX;
    s.moveY += -links.y + kreuzY;
    s.camX += achse(p.axes[2]) + (schulter && b(5) ? 1 : 0) - (schulter && b(4) ? 1 : 0);
    const jetzt = KNOEPFE.map((k) => eins(A[k])), war = padWar[nr];
    if (links.x || links.y || kreuzX || kreuzY || jetzt.includes(true)) benutzt(nr, 'pad');
    // Gamepads lassen sich nur einmal pro Bild abfragen: Der Druck wird hier gemerkt
    KNOEPFE.forEach((k, i) => {
      if (jetzt[i]) s[k] = true;
      if (jetzt[i] && !war[k]) merker[nr][k] = true;
      war[k] = jetzt[i];
    });
  }

  function mischeHandy(s, h) {
    s.moveX += h.moveX;
    s.moveY += h.moveY;
    s.camX += h.camX;
    for (const k of KNOEPFE) if (h[k]) s[k] = true;
  }

  // Welcher Controller gehört zu welchem Spieler? Neue nehmen zuerst ihren alten Platz, dann den eines verschwundenen, dann einen freien.
  // Ein Platz mit Handy kommt zuletzt dran, damit Handy und Controller zwei Spieler sind.
  const padFuer = [null, null];
  function ordne() {
    const alle = (navigator.getGamepads ? Array.from(navigator.getGamepads()) : []).filter((p) => p && p.connected && p.buttons.length >= 8 && p.axes.length >= 2); padFuer[0] = padFuer[1] = null;
    for (let i = 0; i < 2; i++) { const o = plaetze[i]; if (!o || !o.da) continue; padFuer[i] = alle.find((p) => p.index === o.index && p.id === o.id) || null; if (!padFuer[i]) { o.da = false; if (api.onPad) api.onPad(i, false, PADS[o.art]); } }
    for (const p of alle) {
      if (padFuer.includes(p)) continue; const frei = (test) => [0, 1].find((i) => !padFuer[i] && test(plaetze[i], i));
      let i = frei((o) => o && o.id === p.id); if (i === undefined) i = frei((o, j) => o && !handys[j]); if (i === undefined) i = frei((o, j) => !o && !handys[j]); if (i === undefined) i = frei(() => true); if (i === undefined) break;
      plaetze[i] = { index: p.index, id: p.id, art: padArt(p.id), da: true }; padFuer[i] = p; if (api.onPad) api.onPad(i, true, PADS[plaetze[i].art]);
    }
    for (let i = 0; i < 2; i++) { const j = 1 - i; if (handys[i] && padFuer[i] && !handys[j] && !padFuer[j]) { padFuer[j] = padFuer[i]; plaetze[j] = plaetze[i]; padFuer[i] = plaetze[i] = null; for (const k of KNOEPFE) { padWar[j][k] = padWar[i][k]; padWar[i][k] = false; } } }
  }

  // Einmal pro Bild aufrufen.
  function update() {
    ordne();
    for (let i = 0; i < 2; i++) {
      const s = players[i];
      s.moveX = 0; s.moveY = 0; s.camX = 0;
      for (const k of KNOEPFE) s[k] = false;
      mischeTastatur(s, TASTEN[i]);
      if (padFuer[i]) mischeGamepad(s, padFuer[i], i);
      else for (const k of KNOEPFE) padWar[i][k] = false;
      if (handys[i]) { mischeHandy(s, handys[i]); if (handys[i].moveX || handys[i].moveY || KNOEPFE.some((k) => handys[i][k])) benutzt(i, 'handy'); }
      s.moveX = begrenze(s.moveX); s.moveY = begrenze(s.moveY); s.camX = begrenze(s.camX);
      for (let k = 0; k < KNOEPFE.length; k++) s[DRUCK[k]] = merker[i][KNOEPFE[k]];
    }
    all.moveX = begrenze(players[0].moveX + players[1].moveX);
    all.moveY = begrenze(players[0].moveY + players[1].moveY);
    all.camX = begrenze(players[0].camX + players[1].camX);
    for (const k of KNOEPFE) all[k] = players[0][k] || players[1][k];
    for (const k of DRUCK) all[k] = players[0][k] || players[1][k];
  }

  // Nach jedem Logikschritt aufrufen (in den Menüs einmal pro Bild): Die gemerkten Drücke sind verbraucht.
  function verbraucht() {
    for (let i = 0; i < 2; i++) {
      for (const k of KNOEPFE) merker[i][k] = false;
      for (const k of DRUCK) players[i][k] = false;
    }
    for (const k of DRUCK) all[k] = false;
  }

  const api = {
    players,
    all,
    update,
    verbraucht,
    // Ein neuer Druck von außen (net.js, wenn ein Paket vom Handy einen meldet). name: siehe KNOEPFE
    druck(i, name) { if (merker[i]) merker[i][name] = true; },
    // Zustand eines Handy-Controllers setzen (null = Handy weg, Figur bleibt stehen)
    setHandy(i, zustand) { handys[i] = zustand; },
    hatHandy(i) { return !!handys[i]; },
    hatGamepad(i) { return !!(plaetze[i] && plaetze[i].da); },
    padName(i) { return plaetze[i] ? PADS[plaetze[i].art].name : ''; },
    // Wie die Tasten auf dem Controller heißen, mit dem Spieler i zuletzt gespielt hat (ohne i: irgendwer). null: Tastatur oder Handy
    namen(i) { const [nr, womit] = i === undefined ? zuletztAlle || [0, null] : [i, zuletzt[i]]; return womit === 'pad' && plaetze[nr] && plaetze[nr].da ? PADS[plaetze[nr].art].tasten : null; },
    onPad: null, // (platz, da, art): Controller angesteckt oder weg
  };
  return api;
}
