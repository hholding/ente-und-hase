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
function begrenze(v) { return v < -1 ? -1 : v > 1 ? 1 : v; }
function trifft(liste, e) {
  return liste.includes(e.code) || (SONDERTASTEN.has(e.key) && liste.includes('k:' + e.key));
}

export function createInput() {
  const unten = new Set();
  const handys = [null, null]; // Zustände der Handy-Controller, von net.js gesetzt
  const players = [leer(), leer()];
  const all = leer(); // alle Quellen zusammen (Solo-Modus und Menüs)
  const gamepads = [false, false];
  // Neue Drücke seit dem letzten Logikschritt, je Spieler. Gesetzt beim Ereignis, gelöscht in verbraucht().
  const merker = [keine(), keine()];
  const padWar = [keine(), keine()];

  window.addEventListener('keydown', (e) => {
    const neu = e.code ? !unten.has(e.code) : !unten.has('k:' + e.key); // nicht die Tastenwiederholung
    if (neu) {
      for (let i = 0; i < 2; i++) {
        for (const k of KNOEPFE) if (trifft(TASTEN[i][k], e)) merker[i][k] = true;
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
    const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
    const links = stickMitTotzone(p.axes[0], p.axes[1]);
    s.moveX += links.x + (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
    s.moveY += -links.y + (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
    s.camX += achse(p.axes[2]) + (b(5) ? 1 : 0) - (b(4) ? 1 : 0);
    const jetzt = [b(0), b(1) || b(2), b(6) || b(7) || b(10), b(3), b(9)], war = padWar[nr];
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

  // Einmal pro Bild aufrufen.
  function update() {
    const pads = navigator.getGamepads ? navigator.getGamepads() : [];
    let padNr = 0;
    const padFuer = [null, null];
    for (let i = 0; i < pads.length && padNr < 2; i++) {
      if (pads[i] && pads[i].connected) padFuer[padNr++] = pads[i];
    }
    for (let i = 0; i < 2; i++) {
      const s = players[i];
      s.moveX = 0; s.moveY = 0; s.camX = 0;
      for (const k of KNOEPFE) s[k] = false;
      mischeTastatur(s, TASTEN[i]);
      gamepads[i] = !!padFuer[i];
      if (padFuer[i]) mischeGamepad(s, padFuer[i], i);
      else for (const k of KNOEPFE) padWar[i][k] = false;
      if (handys[i]) mischeHandy(s, handys[i]);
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

  return {
    players,
    all,
    update,
    verbraucht,
    // Ein neuer Druck von außen (net.js, wenn ein Paket vom Handy einen meldet). name: siehe KNOEPFE
    druck(i, name) { if (merker[i]) merker[i][name] = true; },
    // Zustand eines Handy-Controllers setzen (null = Handy weg, Figur bleibt stehen)
    setHandy(i, zustand) { handys[i] = zustand; },
    hatHandy(i) { return !!handys[i]; },
    hatGamepad(i) { return gamepads[i]; },
  };
}
