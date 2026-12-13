// Eingabe. Das Spiel liest pro Spieler nur einen Zustand:
//   { moveX, moveY, jump, action, camX }
//   moveX: -1 links bis 1 rechts, moveY: -1 zurück bis 1 vorwärts, camX: -1 bis 1 (Kamera drehen)
// Alle Quellen (Tastatur, Gamepad, Handy) werden pro Spieler zusammengemischt.

function leer() {
  return { moveX: 0, moveY: 0, jump: false, action: false, camX: 0 };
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
function begrenze(v) { return v < -1 ? -1 : v > 1 ? 1 : v; }

export function createInput() {
  const unten = new Set();
  const handys = [null, null]; // Zustände der Handy-Controller, von net.js gesetzt
  const players = [leer(), leer()];
  const all = leer(); // alle Quellen zusammen (Solo-Modus und Menüs)
  const gamepads = [false, false];

  window.addEventListener('keydown', (e) => {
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

  function mischeGamepad(s, p) {
    const b = (i) => !!(p.buttons[i] && p.buttons[i].pressed);
    s.moveX += achse(p.axes[0]) + (b(15) ? 1 : 0) - (b(14) ? 1 : 0);
    s.moveY += -achse(p.axes[1]) + (b(12) ? 1 : 0) - (b(13) ? 1 : 0);
    s.camX += achse(p.axes[2]) + (b(5) ? 1 : 0) - (b(4) ? 1 : 0);
    if (b(0)) s.jump = true;
    if (b(1) || b(2)) s.action = true;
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
      if (padFuer[i]) mischeGamepad(s, padFuer[i]);
      if (handys[i]) mischeHandy(s, handys[i]);
      s.moveX = begrenze(s.moveX); s.moveY = begrenze(s.moveY); s.camX = begrenze(s.camX);
    }
    all.moveX = begrenze(players[0].moveX + players[1].moveX);
    all.moveY = begrenze(players[0].moveY + players[1].moveY);
    all.camX = begrenze(players[0].camX + players[1].camX);
    all.jump = players[0].jump || players[1].jump;
    all.action = players[0].action || players[1].action;
  }

  return {
    players,
    all,
    update,
    // Zustand eines Handy-Controllers setzen (null = Handy weg, Figur bleibt stehen)
    setHandy(i, zustand) { handys[i] = zustand; },
    hatHandy(i) { return !!handys[i]; },
    hatGamepad(i) { return gamepads[i]; },
  };
}
