// Netz: Das Spiel (Fernseher) öffnet mit PeerJS einen Raum mit vier Buchstaben.
// Handys verbinden sich über pad.html?room=XXXX und schicken 30-mal pro Sekunde ihren
// Eingabezustand über einen WebRTC-Datenkanal. Erstes Handy = Platz 0 (Ente), zweites = Platz 1 (Hase).
//
// Nachrichten Handy -> Spiel:
//   { t: 'hallo', id }                    einmal nach dem Verbinden, id bleibt beim Neuverbinden gleich
//   [nr, moveX, moveY, knoepfe, camX]     Eingabe, knoepfe: Bit 1 = Springen, Bit 2 = Aktion
// Nachrichten Spiel -> Handy:
//   { t: 'rolle', platz, figur, name, farbe }   welche Figur dieses Handy steuert
//   { t: 'ping' }                               jede Sekunde, damit das Handy einen Abbruch bemerkt
//   { t: 'voll' }                               es sind schon zwei Handys verbunden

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
    conn: null, id: null, nr: -1, zuletzt: 0, aktiv: false,
    zustand: { moveX: 0, moveY: 0, jump: false, action: false, camX: 0 },
  });
  const host = {
    code: '',
    status: 'startet', // 'startet' | 'bereit' | 'getrennt' | 'fehler'
    plaetze: [neuerPlatz(), neuerPlatz()],
    onChange: null,
  };
  let peer = null;
  let versuche = 0;
  let rollen = [null, null];
  let letzterPing = 0;

  try { host.code = sessionStorage.getItem('entehase-raum') || ''; } catch (e) { /* privat */ }
  if (!/^[A-Z]{4}$/.test(host.code)) host.code = neuerCode();

  function melde() { if (host.onChange) host.onChange(host); }
  function merkeCode() { try { sessionStorage.setItem('entehase-raum', host.code); } catch (e) { /* egal */ } }

  function sende(platz, nachricht) {
    const c = platz.conn;
    if (c && c.open) { try { c.send(nachricht); } catch (e) { /* Verbindung gerade weg */ } }
  }

  function sendeRolle(i) {
    if (rollen[i]) sende(host.plaetze[i], Object.assign({ t: 'rolle', platz: i }, rollen[i]));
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

  function weiseZu(conn, id) {
    let i = host.plaetze.findIndex((p) => p.id === id); // bekanntes Handy bekommt seinen Platz zurück
    if (i < 0) i = host.plaetze.findIndex((p) => !p.conn);
    if (i < 0) i = host.plaetze.findIndex((p) => !p.aktiv); // Handy ist verstummt: Platz neu vergeben
    if (i < 0) {
      try { conn.send({ t: 'voll' }); } catch (e) { /* egal */ }
      setTimeout(() => { try { conn.close(); } catch (e) { /* egal */ } }, 500);
      return;
    }
    const p = host.plaetze[i];
    if (p.conn && p.conn !== conn) { try { p.conn.close(); } catch (e) { /* egal */ } }
    p.conn = conn;
    p.id = id;
    p.nr = -1;
    p.zuletzt = performance.now();
    p.aktiv = true;
    const z = p.zustand;
    z.moveX = 0; z.moveY = 0; z.camX = 0; z.jump = false; z.action = false;
    input.setHandy(i, z);
    sendeRolle(i);
    melde();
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
        z.jump = !!(d[3] & 1);
        z.action = !!(d[3] & 2);
        z.camX = begrenze(d[4]);
        p.zuletzt = performance.now();
      } else if (d && d.t === 'hallo') {
        weiseZu(conn, String(d.id).slice(0, 40));
      }
    });
    conn.on('close', () => gibFrei(conn));
    conn.on('error', () => gibFrei(conn));
  }

  function oeffne() {
    if (!window.Peer) { host.status = 'fehler'; melde(); return; }
    const meiner = new window.Peer(PEER_PRAEFIX + host.code, { debug: 0 });
    peer = meiner;
    meiner.on('open', () => { versuche = 0; merkeCode(); host.status = 'bereit'; melde(); });
    meiner.on('connection', nimmAn);
    meiner.on('disconnected', () => {
      if (meiner !== peer || meiner.destroyed) return;
      host.status = 'getrennt'; melde();
      setTimeout(() => { if (meiner === peer && !meiner.destroyed && meiner.disconnected) meiner.reconnect(); }, 2000);
    });
    meiner.on('error', (fehler) => {
      if (meiner !== peer) return;
      if (fehler && fehler.type === 'peer-unavailable') return; // betrifft nur Handys
      if (fehler && fehler.type === 'unavailable-id') {
        // Raum belegt: nach dem Neuladen kurz derselbe (unser alter), sonst ein neuer Code
        if (++versuche > 2) { host.code = neuerCode(); versuche = 0; }
      }
      // PeerJS gibt nach Fehlern beim ersten Verbinden auf: dann von vorne beginnen
      setTimeout(() => {
        if (meiner === peer && meiner.destroyed) { host.status = 'startet'; melde(); oeffne(); }
      }, 1500);
    });
  }

  // Einmal pro Bild aufrufen: stumme Handys anhalten, Pings schicken.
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
    if (jetzt - letzterPing > 1000) {
      letzterPing = jetzt;
      for (const p of host.plaetze) sende(p, { t: 'ping' });
    }
  };

  // liste[i] = { figur, name, farbe } für Platz i
  host.setRollen = function (liste) {
    rollen = liste;
    for (let i = 0; i < 2; i++) sendeRolle(i);
  };

  host.verbunden = (i) => !!host.plaetze[i].conn && host.plaetze[i].aktiv;
  host.padAdresse = () => new URL('pad.html?room=' + host.code, location.href).href;

  oeffne();
  return host;
}
