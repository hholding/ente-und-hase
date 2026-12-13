// Kopie aus der TV-Version (src/engine/input.js, Stand 13.12.2026 abends), damit auch das Handy steuern kann.
// Eingabe. Das Spiel liest pro Spieler nur einen Zustand:
//   { moveX, moveY, jump, action, camX }
//   moveX: -1 links bis 1 rechts, moveY: -1 zurück bis 1 vorwärts, camX: -1 bis 1 (Kamera drehen)
// Alle Quellen (Tastatur, Gamepad, Handy) werden pro Spieler zusammengemischt.
//
// Dazu kommen jumpDruck und actionDruck: Die Taste wurde seit dem letzten Logikschritt neu gedrückt.
// Das merkt sich die Eingabe schon beim Ereignis (keydown, Paket vom Handy), damit ein kurzer Druck
// zwischen zwei Bildern nicht verloren geht. Nach jedem Logikschritt löscht verbraucht() die Merker.

function leer() {
  return { moveX: 0, moveY: 0, jump: false, action: false, camX: 0, jumpDruck: false, actionDruck: false };
}

// Tasten: Buchstaben über e.code (unabhängig vom Tastaturlayout), Sondertasten zusätzlich
// über e.key ("k:..."), weil Fernbedienungen in einer WebView oft kein e.code liefern.
const TASTEN = [
  { // Spieler 1
    links: ['KeyA'], rechts: ['KeyD'], hoch: ['KeyW'], runter: ['KeyS'],
    jump: ['Space'], action: ['KeyE'], camL: ['KeyQ'], camR: ['KeyR'],
  },
  { // Spieler 2 (und die Fernbedienung des Fire TV)
    links: ['ArrowLeft', 'k:ArrowLeft'], rechts: ['ArrowRight', 'k:ArrowRight'],
    hoch: ['ArrowUp', 'k:ArrowUp'], runter: ['ArrowDown', 'k:ArrowDown'],
    jump: ['Enter', 'NumpadEnter', 'k:Enter'],
    action: ['ShiftLeft', 'ShiftRight', 'k:Shift', 'k:MediaPlayPause'],
    camL: ['Comma', 'k:MediaRewind'], camR: ['Period', 'k:MediaFastForward'],
  },
];
const SONDERTASTEN = new Set(['ArrowLeft', 'ArrowRight', 'ArrowUp', 'ArrowDown', 'Enter', 'Shift', 'MediaPlayPause', 'MediaRewind', 'MediaFastForward']);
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
  const merker = [{ jump: false, action: false }, { jump: false, action: false }];
  const padWar = [{ jump: false, action: false }, { jump: false, action: false }];

  window.addEventListener('keydown', (e) => {
    const neu = e.code ? !unten.has(e.code) : !unten.has('k:' + e.key); // nicht die Tastenwiederholung
    if (neu) {
      for (let i = 0; i < 2; i++) {
        if (trifft(TASTEN[i].jump, e)) merker[i].jump = true;
        if (trifft(TASTEN[i].action, e)) merker[i].action = true;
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
    if (taste(t.jump)) s.jump = true;
    if (taste(t.action)) s.action = true;
  }

  function mischeGamepad(s, p, nr) {
    const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
    const links = stickMitTotzone(p.axes[0], p.axes[1]);
    s.moveX += links.x + (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
    s.moveY += -links.y + (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
    s.camX += achse(p.axes[2]) + (b(5) ? 1 : 0) - (b(4) ? 1 : 0);
    const jump = b(0), action = b(1) || b(2), war = padWar[nr];
    if (jump) s.jump = true;
    if (action) s.action = true;
    // Gamepads lassen sich nur einmal pro Bild abfragen: Der Druck wird hier gemerkt
    if (jump && !war.jump) merker[nr].jump = true;
    if (action && !war.action) merker[nr].action = true;
    war.jump = jump; war.action = action;
  }

  function mischeHandy(s, h) {
    s.moveX += h.moveX;
    s.moveY += h.moveY;
    s.camX += h.camX;
    if (h.jump) s.jump = true;
    if (h.action) s.action = true;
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
      s.moveX = 0; s.moveY = 0; s.camX = 0; s.jump = false; s.action = false;
      mischeTastatur(s, TASTEN[i]);
      gamepads[i] = !!padFuer[i];
      if (padFuer[i]) mischeGamepad(s, padFuer[i], i);
      else { padWar[i].jump = false; padWar[i].action = false; }
      if (handys[i]) mischeHandy(s, handys[i]);
      s.moveX = begrenze(s.moveX); s.moveY = begrenze(s.moveY); s.camX = begrenze(s.camX);
      s.jumpDruck = merker[i].jump; s.actionDruck = merker[i].action;
    }
    all.moveX = begrenze(players[0].moveX + players[1].moveX);
    all.moveY = begrenze(players[0].moveY + players[1].moveY);
    all.camX = begrenze(players[0].camX + players[1].camX);
    all.jump = players[0].jump || players[1].jump;
    all.action = players[0].action || players[1].action;
    all.jumpDruck = players[0].jumpDruck || players[1].jumpDruck;
    all.actionDruck = players[0].actionDruck || players[1].actionDruck;
  }

  // Nach jedem Logikschritt aufrufen (in den Menüs einmal pro Bild): Die gemerkten Drücke sind verbraucht.
  function verbraucht() {
    for (let i = 0; i < 2; i++) {
      merker[i].jump = false; merker[i].action = false;
      players[i].jumpDruck = false; players[i].actionDruck = false;
    }
    all.jumpDruck = false; all.actionDruck = false;
  }

  return {
    players,
    all,
    update,
    verbraucht,
    // Ein neuer Druck von außen (net.js, wenn ein Paket vom Handy einen meldet). name: 'jump' oder 'action'
    druck(i, name) { if (merker[i]) merker[i][name] = true; },
    // Zustand eines Handy-Controllers setzen (null = Handy weg, Figur bleibt stehen)
    setHandy(i, zustand) { handys[i] = zustand; },
    hatHandy(i) { return !!handys[i]; },
    hatGamepad(i) { return gamepads[i]; },
  };
}
