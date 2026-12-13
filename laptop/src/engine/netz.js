// Kopie aus der TV-Version (src/engine/net.js, Stand 13.12.2026 abends). Die Handys öffnen laptop/pad.html.
// Netz: Das Spiel (Fernseher) öffnet mit PeerJS einen Raum mit vier Buchstaben.
// Handys verbinden sich über pad.html?room=XXXX und schicken 30-mal pro Sekunde und sofort bei
// jedem Knopfdruck ihren Eingabezustand über einen WebRTC-Datenkanal. Erstes Handy = Platz 0 (Spieler 1), zweites = Platz 1
// (Spieler 2). Welche Figur ein Platz spielt, entscheidet die Figurenwahl (laptop/src/game/lobby.js).
//
// Der Datenkanal ist ungeordnet und ohne Wiederholung (schnell, aber ein Paket kann fehlen). Darum
// sind alle Nachrichten ganze Zustände, die wiederholt werden, nie einzelne Befehle.
//
// Nachrichten Handy -> Spiel:
//   { t: 'hallo', id, wahl }              nach dem Verbinden, wiederholt bis der erste "stand" kommt.
//                                         id bleibt beim Neuverbinden gleich. wahl = letzte Figurenwahl
//                                         dieses Handys als Vorschlag: { figur, look }
//   [nr, moveX, moveY, knoepfe, camX, spruenge, aktionen]
//                                         Eingabe, knoepfe: Bit 1 = Springen, Bit 2 = Aktion. spruenge und
//                                         aktionen zählen jeden neuen Druck (0 bis 999, dann von vorn): Ändert
//                                         sich die Zahl, gab es einen Druck, auch wenn sein Paket verloren ging.
//   { t: 'wahl', n, ansicht, figur, look, bereit }
//                                         Wunsch in der Figurenwahl: welche Figur das Handy ansieht,
//                                         welche es nimmt (null = freigeben), look = { ente: { skin, acc },
//                                         hase: { skin, acc } }, bereit. n zählt bei jeder Änderung hoch,
//                                         das Handy wiederholt den Wunsch, bis "stand" ihn mit g >= n bestätigt.
// Nachrichten Spiel -> Handy:
//   { t: 'stand', s, phase, ... }         zweimal pro Sekunde und sofort bei jeder Änderung, dient auch als
//                                         Lebenszeichen. s zählt hoch (ältere verwirft das Handy).
//                                         phase: 'start' | 'lobby' | 'spiel' | 'ende'. Dazu aus lobby.js:
//                                         nr, g, ansicht, figur, look, bereit, vergeben, zuZweit, frei, countdown
//                                         und im Spiel rolle: { figur, name, farbe }.
//   { t: 'voll' }                         es sind schon zwei Handys verbunden

export const PEER_PRAEFIX = 'entehase-';
const BUCHSTABEN = 'ABCDEFGHJKLMNPQRSTUVWXYZ'; // ohne I und O, die man mit 1 und 0 verwechselt
const STUMM_NACH_MS = 1000; // kommt so lange nichts vom Handy, bleibt die Figur stehen

function neuerCode() {
  let c = '';
  for (let i = 0; i < 4; i++) c += BUCHSTABEN[Math.floor(Math.random() * BUCHSTABEN.length)];
  return c;
}

function begrenze(v) {
  v = +v || 0;
  return v < -1 ? -1 : v > 1 ? 1 : v;
}

export function createHost(input) {
  const neuerPlatz = () => ({
    conn: null, id: null, nr: -1, zuletzt: 0, aktiv: false, s: 0, neu: false,
    spruenge: -1, aktionen: -1, // letzte Druckzähler dieses Handys, -1 = noch keiner gesehen
    zustand: { moveX: 0, moveY: 0, jump: false, action: false, camX: 0 },
  });
  const host = {
    code: '',
    status: 'startet', // 'startet' | 'bereit' | 'getrennt' | 'fehler'
    plaetze: [neuerPlatz(), neuerPlatz()],
    onChange: null,
    onHallo: null,   // (platz, wahl, neuesGeraet): ein Handy hat sich gemeldet
    onWahl: null,    // (platz, nachricht): Wunsch aus der Figurenwahl
    standFuer: null, // (platz) => Objekt, das als "stand" an dieses Handy geht
    // So lange (ms) bleibt ein Platz für sein Handy frei, wenn es verstummt oder die Verbindung abbricht.
    // Im Spiel setzt main.js das hoch, damit ein drittes, wartendes Handy niemandem die Figur wegnimmt.
    reservierung: 0,
  };
  let peer = null;
  let versuche = 0;
  let pause = 0, erholeTimer = null, geplantUm = 0; // Wartezeit nach Fehlern der Vermittlung, wächst
  let letzterStand = 0;
  let warOffen = false; // stand der Raum auf dieser Seite schon einmal?

  try { host.code = sessionStorage.getItem('entehase-laptop-raum') || ''; } catch (e) { /* privat */ }
  // Kommt der Code aus dem Speicher, ist es unser eigener Raum von vor dem Neuladen (Levelwechsel)
  const eigenerRaum = /^[A-Z]{4}$/.test(host.code);
  if (!eigenerRaum) host.code = neuerCode();
  // Welches Handy auf welchem Platz war, übersteht ein Neuladen der Seite (zum Beispiel den Wechsel
  // in ein anderes Level): Jedes Handy bekommt beim Wiederverbinden seinen alten Platz.
  try {
    const ids = JSON.parse(sessionStorage.getItem('entehase-laptop-geraete') || '[]');
    host.plaetze.forEach((p, i) => { if (typeof ids[i] === 'string') p.id = ids[i]; });
  } catch (e) { /* egal */ }
  function merkeGeraete() {
    try { sessionStorage.setItem('entehase-laptop-geraete', JSON.stringify(host.plaetze.map((p) => p.id))); } catch (e) { /* egal */ }
  }

  function melde() { if (host.onChange) host.onChange(host); }
  function merkeCode() { try { sessionStorage.setItem('entehase-laptop-raum', host.code); } catch (e) { /* egal */ } }

  function sende(platz, nachricht) {
    const c = platz.conn;
    if (c && c.open) { try { c.send(nachricht); } catch (e) { /* Verbindung gerade weg */ } }
  }

  function sendeStand(i) {
    const p = host.plaetze[i];
    if (!p.conn || !host.standFuer) return;
    p.neu = false;
    sende(p, Object.assign({ t: 'stand', s: ++p.s }, host.standFuer(i)));
  }

  function gibFrei(conn) {
    const i = host.plaetze.findIndex((p) => p.conn === conn);
    if (i < 0) return;
    const p = host.plaetze[i];
    p.conn = null;
    p.aktiv = false;
    input.setHandy(i, null);
    melde();
  }

  function weiseZu(conn, id, wahl) {
    const schon = host.plaetze.findIndex((p) => p.conn === conn);
    if (schon >= 0) { sendeStand(schon); return; } // wiederholtes "hallo": nur noch einmal antworten
    const jetzt = performance.now();
    // gehört der Platz noch einem anderen Handy, das gerade erst weg ist? (nur wenn reservierung > 0)
    const reserviert = (p) => !!p.id && jetzt - p.zuletzt < host.reservierung;
    let i = host.plaetze.findIndex((p) => p.id === id); // bekanntes Handy bekommt seinen Platz zurück
    if (i < 0) i = host.plaetze.findIndex((p) => !p.conn && !p.id);
    if (i < 0) i = host.plaetze.findIndex((p) => !p.conn && !reserviert(p));
    if (i < 0) i = host.plaetze.findIndex((p) => !p.aktiv && !reserviert(p)); // Handy ist verstummt: Platz neu vergeben
    if (i < 0) {
      try { conn.send({ t: 'voll' }); } catch (e) { /* egal */ }
      setTimeout(() => { try { conn.close(); } catch (e) { /* egal */ } }, 500);
      return;
    }
    const p = host.plaetze[i];
    if (p.conn && p.conn !== conn) { try { p.conn.close(); } catch (e) { /* egal */ } }
    const neuesGeraet = p.id !== id;
    p.conn = conn;
    p.id = id;
    merkeGeraete();
    p.s = 0;
    p.nr = -1;
    p.spruenge = -1; p.aktionen = -1;
    p.zuletzt = jetzt;
    p.aktiv = true;
    const z = p.zustand;
    z.moveX = 0; z.moveY = 0; z.camX = 0; z.jump = false; z.action = false;
    input.setHandy(i, z);
    if (host.onHallo) host.onHallo(i, wahl && typeof wahl === 'object' ? wahl : null, neuesGeraet);
    melde();
    sendeStand(i);
  }

  function nimmAn(conn) {
    conn.on('data', (d) => {
      if (Array.isArray(d)) {
        const p = host.plaetze.find((q) => q.conn === conn);
        if (!p) return;
        const nr = +d[0] || 0;
        if (nr <= p.nr && p.nr - nr < 1000) return; // veraltetes Paket (Datenkanal ist ungeordnet)
        p.nr = nr;
        const z = p.zustand;
        z.moveX = begrenze(d[1]);
        z.moveY = begrenze(d[2]);
        const jump = !!(d[3] & 1), action = !!(d[3] & 2);
        const platz = host.plaetze.indexOf(p);
        if (d.length >= 7) {
          // Jeder neue Druck zählt beim Handy hoch: So kommt er an, auch wenn das Paket mit dem
          // gedrückten Knopf fehlt oder Drücken und Loslassen zwischen zwei Bildern liegen.
          const spruenge = +d[5] || 0, aktionen = +d[6] || 0;
          if (p.spruenge >= 0 && spruenge !== p.spruenge) input.druck(platz, 'jump');
          if (p.aktionen >= 0 && aktionen !== p.aktionen) input.druck(platz, 'action');
          p.spruenge = spruenge; p.aktionen = aktionen;
        } else { // älteres pad.html ohne Zähler (noch im Zwischenspeicher des Handys)
          if (jump && !z.jump) input.druck(platz, 'jump');
          if (action && !z.action) input.druck(platz, 'action');
        }
        z.jump = jump;
        z.action = action;
        z.camX = begrenze(d[4]);
        p.zuletzt = performance.now();
      } else if (d && d.t === 'hallo') {
        weiseZu(conn, String(d.id).slice(0, 40), d.wahl);
      } else if (d && d.t === 'wahl') {
        const i = host.plaetze.findIndex((q) => q.conn === conn);
        if (i < 0) return;
        host.plaetze[i].zuletzt = performance.now();
        if (host.onWahl) host.onWahl(i, d);
      }
    });
    conn.on('close', () => gibFrei(conn));
    conn.on('error', () => gibFrei(conn));
  }

  function oeffne() {
    if (!window.Peer) { host.status = 'fehler'; melde(); return; }
    const meiner = new window.Peer(PEER_PRAEFIX + host.code, { debug: 0 });
    peer = meiner;
    meiner.on('open', () => { versuche = 0; pause = 0; warOffen = true; merkeCode(); host.status = 'bereit'; melde(); });
    meiner.on('connection', nimmAn);
    meiner.on('disconnected', () => {
      if (meiner !== peer || meiner.destroyed) return;
      host.status = 'getrennt'; melde();
      erhole(meiner);
    });
    meiner.on('error', (fehler) => {
      if (meiner !== peer) return;
      if (fehler && fehler.type === 'peer-unavailable') return; // betrifft nur Handys
      if (fehler && fehler.type === 'unavailable-id') {
        // Raum belegt: nach dem Neuladen kurz derselbe (unser alter), sonst ein neuer Code.
        // Die Vermittlung antwortet ja, darum hier ohne wachsende Wartezeit.
        // Laptop-Version: Den eigenen Raum gibt die Vermittlung manchmal erst nach einigen Sekunden wieder her.
        // So lange bleibt der Code, sonst fänden die Handys nach einem Levelwechsel nicht zurück.
        if (++versuche > (eigenerRaum && !warOffen ? 8 : 2)) { host.code = neuerCode(); versuche = 0; warOffen = true; }
        erhole(meiner, 1500);
        return;
      }
      erhole(meiner);
    });
  }

  // Nach einem Fehler der Vermittlung wieder verbinden. Mit jedem Fehlschlag wartet das Spiel doppelt so
  // lange (2 s, 4 s ... höchstens 60 s): Wer im Sekundentakt weiter anklopft, wird von PeerJS nur
  // länger ausgesperrt (Fehler 429), und dann kommen auch die Handys nicht mehr rein.
  function erhole(meiner, fest) {
    const jetzt = performance.now();
    if (fest) pause = fest;
    else if (jetzt - geplantUm > 500) pause = pause ? Math.min(pause * 2, 60000) : 2000; // "error" und "disconnected" kommen oft zusammen
    geplantUm = jetzt;
    clearTimeout(erholeTimer);
    erholeTimer = setTimeout(() => {
      if (meiner !== peer) return;
      // PeerJS gibt nach Fehlern beim ersten Verbinden auf (destroyed): dann von vorne beginnen
      if (meiner.destroyed) { host.status = 'startet'; melde(); oeffne(); }
      else if (meiner.disconnected) meiner.reconnect();
    }, pause);
  }

  // Einmal pro Bild aufrufen: stumme Handys anhalten, den Stand schicken.
  host.update = function (jetzt) {
    for (let i = 0; i < 2; i++) {
      const p = host.plaetze[i];
      if (!p.conn) continue;
      const aktiv = jetzt - p.zuletzt < STUMM_NACH_MS;
      if (aktiv !== p.aktiv) {
        p.aktiv = aktiv;
        input.setHandy(i, aktiv ? p.zustand : null);
        melde();
      }
      // Lange stumm (Tab geschlossen, Handy aus): Verbindung beenden und Platz freigeben
      if (!aktiv && jetzt - p.zuletzt > 10000) {
        const alt = p.conn;
        gibFrei(alt);
        try { alt.close(); } catch (e) { /* egal */ }
      }
    }
    const faellig = jetzt - letzterStand > 500;
    if (faellig) letzterStand = jetzt;
    for (let i = 0; i < 2; i++) if (faellig || host.plaetze[i].neu) sendeStand(i);
  };

  // Etwas hat sich geändert, das die Handys wissen müssen: Der Stand geht beim nächsten Bild sofort raus.
  host.standGeaendert = function () {
    for (const p of host.plaetze) p.neu = true;
  };

  host.verbunden = (i) => !!host.plaetze[i].conn && host.plaetze[i].aktiv;
  host.padAdresse = () => new URL('pad.html?room=' + host.code, location.href).href;

  // Beim Verlassen der Seite (Levelwechsel) den Raum sofort freigeben, damit ihn die neue Seite gleich wieder bekommt
  window.addEventListener('pagehide', () => { try { if (peer) peer.destroy(); } catch (e) { /* egal */ } });

  oeffne();
  return host;
}
