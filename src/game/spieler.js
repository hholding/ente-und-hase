// Eine spielbare Figur: Laufen, Ducken, Springen (doppelt, weit, von der Wand), Stampfen, Besonderheiten,
// Schwimmen, Klettern, Huckepack. Die Werte kommen aus content/figuren.json, das Aussehen aus figuren.js,
// die Bewegungen der Gelenke aus animation.js.
import { moveBody, groundHeightAt, bodenKoerper, STUFE } from '../engine/collision.js';
import { baueEmmi, baueHugo, baueFreund } from './figuren.js';
import { animiere } from './animation.js';
import { kunst, puls, trefferlicht, helleFigurAuf, baueLandezeichen } from './bau.js';

const zahl = (v, s) => (typeof v === 'number' && isFinite(v) ? v : s);
const SCHRITT = 1 / 60;      // ein Logikschritt (Sekunden), siehe engine/loop.js
const SCHWERKRAFT = 30;      // m/s² beim Aufsteigen
const FALL_FAKTOR = 1.6;     // beim Fallen zieht es so viel stärker: Sprünge wirken knackig statt schwebend
const SCHEITEL_FAKTOR = 0.6; // am höchsten Punkt hängt die Figur kurz in der Luft, solange die Taste gehalten wird ...
const SCHEITEL_TEMPO = 1.5;  // ... und sie langsamer als so steigt oder fällt (m/s)
const KURZ_FAKTOR = 3;       // Taste früh losgelassen: so viel stärker bremst der Aufstieg (kleiner Hüpfer)
const ANLAUF = 0.27;         // Sekunden vom Stand bis zum vollen Tempo (am Boden)
const BREMSEN = 0.2;         // Sekunden vom vollen Tempo bis zum Stand
const ANLAUF_LUFT = 0.25;    // Sekunden bis zum vollen Tempo in der Luft
const DREH_LAUF = 9;         // Drehtempo bei vollem Lauf (rad/s): enge Kurven werden ein Bogen
const DREH_STAND = 40;       // Drehtempo kurz nach dem Loslaufen
const DREH_LUFT = 12;        // Drehtempo in der Luft
const DREH_ANZEIGE = 28;     // so schnell dreht sich das Aussehen nach einer Sofort-Drehung nach
const SOFORT_BIS = 0.15;     // langsamer als dieser Anteil des vollen Tempos: sofort in Stickrichtung drehen
const WENDE_WINKEL = 2.356;  // Stick mehr als 135 Grad gegen die Blickrichtung ...
const WENDE_AB = 0.6;        // ... bei mehr als 60 % Tempo: Kehrtwende mit kurzem Rutschen
const WENDE_DAUER = 0.15;    // so lange rutscht und bremst die Figur, bevor sie umdreht (Sekunden)
const MAX_FALL = 20;
const COYOTE = 0.12;         // so lange nach der Kante darf man noch abspringen (Sekunden)
const SPRUNGPUFFER = 0.15;   // so früh vor der Landung darf man schon drücken
const FLATTER_FALL = 1.5;    // Fallgeschwindigkeit beim Flattern (m/s)
const STUFE_ZEIT = 0.08;     // so lange zieht das Aussehen nach, wenn die Figur eine Stufe nimmt (Sekunden)
const DOPPEL_HOEHE = 1.25;    // so viel höher geht es mit dem zweiten Sprung in der Luft (Meter)
const WEIT_HOEHE = 1.25;      // Weitsprung: flach ...
const WEIT_SCHWERE = 0.62;    // ... und lang, weil die Schwerkraft dabei schwächer zieht
const STAMPF_PAUSE = 0.18;    // so lange hängt die Figur in der Luft, bevor sie herunterstampft
const STAMPF_TEMPO = 23;
const WAND_RUTSCH = 2.6;      // so langsam rutscht man an einer Wand herunter (m/s)
const WAND_WEG = 6.8;         // Tempo weg von der Wand beim Wandsprung
const WAND_HOEHE = 1.9;
const WAND_GNADE = 0.12;      // so lange nach dem Berühren der Wand zählt der Druck noch
const SPRINT_NACH = 1.1;      // Hase: so lange volles Tempo, dann sprintet er
const DUCK_TEMPO = 0.4;
const KLETTER_TEMPO = 3.2;
const EINTAUCHEN = 0.3;       // so tief liegt eine schwimmende Figur im Wasser
const TAUCH_TEMPO = 4;
const SCHUTZ = 1.4;           // so lange kann nach einem Treffer nichts passieren (Sekunden)
const WASSER_TIEFE = 0.3;    // so tief unter der Wasserfläche platscht es und die Figur taucht wieder auf (Meter)

// Senkrechte Geschwindigkeit nach einem Schritt.
// haelt: die Sprungtaste ist seit dem Absprung unten. kurz: sie wurde im Aufstieg losgelassen.
function falle(vy, dt, haelt, kurz) {
  if (vy > 0) {
    if (kurz) return vy - SCHWERKRAFT * KURZ_FAKTOR * dt;
    if (!haelt) return vy - SCHWERKRAFT * dt;
    if (vy <= SCHEITEL_TEMPO) return vy - SCHWERKRAFT * SCHEITEL_FAKTOR * dt;
    // Der Übergang zum Schweben liegt mitten im Schritt: anteilig rechnen, damit die Sprunghöhe genau stimmt
    const t = (vy - SCHEITEL_TEMPO) / SCHWERKRAFT;
    return t >= dt ? vy - SCHWERKRAFT * dt : SCHEITEL_TEMPO - SCHWERKRAFT * SCHEITEL_FAKTOR * (dt - t);
  }
  if (haelt && vy > -SCHEITEL_TEMPO) return vy - SCHWERKRAFT * SCHEITEL_FAKTOR * dt;
  return vy - SCHWERKRAFT * FALL_FAKTOR * dt;
}

// Absprungtempo, mit dem ein gehaltener Sprung genau "hoehe" Meter hoch geht. Gerechnet wird in
// denselben 60stel-Schritten wie im Spiel, damit die Zahl aus figuren.json wirklich stimmt.
export function sprungTempoFuer(hoehe) {
  const gipfel = (v0) => {
    let vy = v0, y = 0;
    for (let i = 0; i < 600; i++) {
      vy = falle(vy, SCHRITT, true, false);
      if (vy <= 0) break;
      y += vy * SCHRITT;
    }
    return y;
  };
  let unten = 0, oben = 60;
  for (let i = 0; i < 50; i++) {
    const mitte = (unten + oben) / 2;
    if (gipfel(mitte) < hoehe) unten = mitte; else oben = mitte;
  }
  return (unten + oben) / 2;
}


// Was welche Figur kann. figuren.json darf es mit "kann": [...] ändern.
const KANN = {
  ente: ['flattern', 'schwimmen', 'werfen'],
  hase: ['sprint', 'wirbel'],
  hund: ['schwimmen', 'buddeln'],
  katze: ['wandklettern', 'wirbel', 'leise'],
};
const BAUER = {
  ente: (c) => baueEmmi({ farbe: c.farbe, kopf: c.kopffarbe || c.farbe, schnabel: c.akzentfarbe }),
  hase: (c) => baueHugo({ farbe: c.farbe, innen: c.akzentfarbe }),
  hund: () => baueFreund('freund1', { groesse: 1.0 }),
  katze: () => baueFreund('freund2', { groesse: 1.0 }),
};

export class Spieler {
  constructor(art, cfg) {
    this.art = art;
    this.cfg = cfg || {};
    this.name = this.cfg.name || art;
    this.farbe = this.cfg.farbe || '#f2c14e'; // Farbe für Anzeige und Handy, ein Skin setzt sie neu (aussehen.js)
    this.kann = {};
    for (const k of this.cfg.kann || KANN[art] || []) this.kann[k] = true;
    this.tempo = zahl(this.cfg.tempo, 6);
    let hoehe = zahl(this.cfg.sprunghoehe, 1.6);
    if (this.cfg.besonderheit === 'hochsprung') hoehe *= 1 + zahl(this.cfg.hochsprungProzent, 60) / 100;
    this.sprungHoehe = hoehe;
    this.sprungTempo = sprungTempoFuer(hoehe);
    this.doppelTempo = sprungTempoFuer(DOPPEL_HOEHE * zahl(this.cfg.doppelFaktor, 1));
    this.wandTempo = sprungTempoFuer(WAND_HOEHE);
    this.weitTempo = Math.sqrt(2 * SCHWERKRAFT * WEIT_SCHWERE * WEIT_HOEHE);
    this.weitFaktor = zahl(this.cfg.weitFaktor, 1.35);
    this.flatterMax = this.kann.flattern ? zahl(this.cfg.flatterSekunden, 1.5) : 0;

    this.body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.38, h: 1.0, grounded: false, auf: null };
    this.modell = BAUER[art](this.cfg);
    this.modell.kopfHoehe = this.modell.hoehe + 0.15;
    this.schatten = baueLandezeichen();
    this.ereignisse = []; // Namen von Klängen und Effekten, das Spiel liest sie nach jedem Schritt aus
    // Dem folgt die Kamera (engine/camera.js): gezeichnete Position, letzte Bodenhöhe, Geschwindigkeit
    this.punkt = { x: 0, y: 0, z: 0, bodenY: 0, vx: 0, vz: 0, tempo: this.tempo };
    this.eingabeAus = { moveX: 0, moveY: 0, jump: false, action: false, duck: false, wechsel: false, camX: 0 };
    this.startpunkt = { x: 0, y: 0, z: 0 };
    this.sicher = { x: 0, y: 0, z: 0 };
    this.solids = []; this.welt = null; this.fallHoehe = -20;
    this.zustand = {}; // für animiere()
    this.dabei = false;
    this.wartet = false; // allein: die Figur, die gerade nicht gesteuert wird
    this.setze(0, 0, 0);
  }

  // In ein Level setzen
  betrete(welt, start) {
    this.welt = welt;
    this.solids = welt.solids;
    this.fallHoehe = welt.fallHoehe;
    this.startpunkt = start;
    this.zuruecksetzen();
  }

  zuruecksetzen() {
    const s = this.startpunkt;
    this.setze(s.x, s.y, s.z);
    this.warSprungtaste = true; // die Taste, die das Spiel startet, löst keinen Sprung aus
    this.warAktion = true; this.warDuck = true;
    this.blick = s.blick === undefined ? Math.PI : s.blick; // schaut vom Start weg in die Welt (Richtung -z)
    this.sicher.x = s.x; this.sicher.y = s.y; this.sicher.z = s.z;
  }

  setze(x, y, z) {
    const b = this.body;
    if (this.getragenVon) { this.getragenVon.traegt = null; this.getragenVon = null; }
    if (this.traegt) { this.traegt.getragenVon = null; this.traegt = null; }
    b.x = x; b.y = y; b.z = z; b.vx = 0; b.vy = 0; b.vz = 0; b.grounded = false; b.auf = null; b.wand = null; b.h = 1.0;
    this.px = x; this.py = y; this.pz = z;
    const p = this.punkt;
    p.x = x; p.y = y; p.z = z; p.bodenY = y; p.vx = 0; p.vz = 0; p.steht = 1; p.frei = 1; this.ruheSeit = 1;
    this.modus = 'normal'; this.griff = null; this.unsichtbar = false; this.traegtDing = null; this.langsam = 0; this.geradeGelandet = false; this.fallHart = 0;
    this.coyote = 0; this.puffer = 0; this.warSprungtaste = false; this.warAktion = false; this.warDuck = false;
    this.imSprung = false; this.haelt = false; this.doppelFrei = false; this.weit = false; this.luftLahm = 0;
    this.stampf = 0; this.stampfLandung = 0; this.geduckt = false; this.duckSeit = 1; this.vollSeit = 0; this.sprint = false;
    this.wandZeit = 1; this.wandNX = 0; this.wandNZ = 0; this.wandVerbraucht = null; this.rutschtWand = false;
    this.lauf = 0; this.rutschX = 0; this.rutschZ = 0; this.liefAmBoden = false;
    this.wende = 0; this.wendeBremse = 0; this.blickVersatz = 0; this.stufenVersatz = 0;
    this.blickSchritt = 0; // um so viel hat sich die gezeigte Blickrichtung im letzten Logikschritt gedreht
    this.flatterAn = false; this.flattert = false; this.flatterRest = this.flatterMax;
    this.bodenZeit = 0; this.zaehler = 0; this.stauchung = 0; this.blinken = 0; this.warBlinken = 1; this.hellZeit = 0; this.schutz = 0;
    this.aktionGedrueckt = false; this.geste = null; this.gesteZeit = 0;
    this.schwimmt = false; this.taucht = false; this.wasserY = 0; this.luft = this.luftMax || 30; this.aufwind = 0;
    this.belag = null; this.drall = 0;
  }

  // Ein Treffer: wegschubsen (von (x, z) weg) und kurz unverwundbar sein. false = gerade geschützt.
  stosse(x, z, staerke = 7) {
    if (this.schutz > 0 || this.wartet || this.modus === 'szene') return false;
    const b = this.body;
    let dx = b.x - x, dz = b.z - z;
    const d = Math.hypot(dx, dz) || 1;
    if (this.modus !== 'normal') this.lasseLos(0, 0, 0);
    if (this.traegt) this.setzeAb();
    b.vx = (dx / d) * staerke; b.vz = (dz / d) * staerke; b.vy = 7;
    b.grounded = false; this.luftLahm = 0.35; this.stampf = 0; this.weit = false; this.sprint = false; this.vollSeit = 0;
    this.imSprung = false; this.haelt = false;
    this.schutz = SCHUTZ; this.blinken = SCHUTZ;
    this.zeige('autsch', 0.4);
    return true;
  }

  // In die Luft werfen (Feder, Wippe, Kanone): hoehe in Metern, dazu waagerechtes Tempo, das "lahm" Sekunden gehalten wird
  schleudere(hoehe, vx, vz, lahm = 0) {
    const b = this.body;
    b.vy = Math.sqrt(2 * SCHWERKRAFT * hoehe) + SCHWERKRAFT / 120;
    if (vx !== undefined) { b.vx = vx; b.vz = vz; }
    b.grounded = false; b.auf = null;
    this.modus = 'normal'; this.stampf = 0; this.weit = false; this.imSprung = false; this.haelt = false; this.puffer = 0; this.coyote = 0;
    this.doppelFrei = true; this.flatterRest = this.flatterMax; this.wandVerbraucht = null;
    this.luftLahm = lahm; this.stauchung = 0.4; this.geduckt = false; b.h = 1;
  }

  // Kurze Armbewegung für animation.js: 'wurf', 'wirbel', 'buddeln', 'autsch', 'jubel', 'winken', 'benutzen'
  zeige(geste, sekunden) { this.geste = geste; this.gesteZeit = sekunden; this.gesteDauer = sekunden; }

  // ---------- Huckepack ----------
  hebeHoch(anderer) {
    if (this.traegt || this.getragenVon || anderer.traegt || anderer.getragenVon) return false;
    this.traegt = anderer; anderer.getragenVon = this;
    anderer.modus = 'normal'; anderer.stampf = 0; anderer.geduckt = false; anderer.body.h = 1;
    this.ereignisse.push('greifen');
    this.stauchung = -0.2;
    return true;
  }
  setzeAb() {
    const a = this.traegt;
    if (!a) return;
    this.traegt = null; a.getragenVon = null;
    const b = this.body, ab = a.body;
    ab.vx = Math.sin(this.blick) * 3; ab.vz = Math.cos(this.blick) * 3; ab.vy = 4; ab.grounded = false;
    this.ereignisse.push('absetzen');
  }
  // Der Getragene springt vom Kopf des Trägers ab
  springeAb() {
    const t = this.getragenVon;
    if (!t) return;
    t.traegt = null; this.getragenVon = null;
    const b = this.body;
    b.vx = t.body.vx; b.vz = t.body.vz; b.vy = this.sprungTempo; b.grounded = false; b.auf = null;
    this.imSprung = true; this.haelt = true; this.doppelFrei = true; this.flatterRest = this.flatterMax;
    this.wandVerbraucht = null; this.stauchung = 0.3; this.puffer = 0;
    t.stauchung = -0.25;
    this.ereignisse.push('sprung');
  }

  // Festhalten (Liane, Seil) loslassen, mit Schwung
  lasseLos(vx, vy, vz) {
    const g = this.griff;
    this.griff = null; this.modus = 'normal'; this.griffPause = 0.35;
    if (g && g.los) g.los(this);
    const b = this.body;
    b.vx = vx; b.vy = vy; b.vz = vz; b.grounded = false;
    this.doppelFrei = true; this.flatterRest = this.flatterMax; this.luftLahm = 0.25; this.wandVerbraucht = null;
  }

  // Ein Logikschritt. eingabe: siehe engine/input.js, kameraYaw: Drehung der Kamera.
  step(dt, eingabe, kameraYaw) {
    const b = this.body, welt = this.welt;
    const inp = eingabe || this.eingabeAus;
    this.px = b.x; this.py = b.y + this.stufenVersatz; this.pz = b.z;
    const blickVorher = this.blick + this.blickVersatz;
    const unter = !!(welt && welt.unterwasser);

    // Neue Drücke: schon beim Tastenereignis gemerkt (input.js), auch wenn sie zwischen zwei Bildern lagen
    const gedrueckt = !!inp.jumpDruck || (inp.jump && !this.warSprungtaste);
    const duckDruck = !!inp.duckDruck || (!!inp.duck && !this.warDuck);
    this.aktionGedrueckt = !!inp.actionDruck || (inp.action && !this.warAktion);
    this.warSprungtaste = inp.jump; this.warDuck = !!inp.duck; this.warAktion = inp.action;
    this.duckSeit = duckDruck ? 0 : this.duckSeit + dt;
    this.schutz -= dt;
    if (this.gesteZeit > 0 && (this.gesteZeit -= dt) <= 0) this.geste = null;
    if (this.griffPause > 0) this.griffPause -= dt;
    this.stampfLandung = 0; this.geradeGelandet = false; this.eingabeHaelt = !!inp.jump;

    // Huckepack: Wer getragen wird, sitzt oben und kann nur abspringen
    if (this.getragenVon) {
      const t = this.getragenVon.body;
      b.x = t.x; b.z = t.z; b.y = t.y + 0.92; b.vx = t.vx; b.vz = t.vz; b.vy = 0; b.grounded = false; b.auf = null;
      this.blick = this.getragenVon.blick; this.blickVersatz = this.getragenVon.blickVersatz; this.stufenVersatz = this.getragenVon.stufenVersatz;
      this.blickSchritt = this.getragenVon.blickSchritt;
      this.schwimmt = false; this.flattert = false;
      if (gedrueckt) this.springeAb();
      return;
    }

    // --- Laufrichtung, relativ zur Kamera ---
    let mx = inp.moveX, my = inp.moveY;
    let staerke = Math.hypot(mx, my);
    if (staerke > 1) { mx /= staerke; my /= staerke; staerke = 1; }
    const s = Math.sin(kameraYaw), c = Math.cos(kameraYaw);
    const wx = mx * c - my * s, wz = -mx * s - my * c;
    const lenkt = staerke > 0.15;

    if (this.modus === 'griff') { // Liane oder Seil: das Ding führt die Figur
      this.griff.fuehre(this, dt, wx, wz);
      if (gedrueckt && this.griff) this.griff.absprung(this);
      this.blickSchritt = 0;
      return;
    }
    if (this.modus === 'klettern') { this.klettere(dt, mx, my, gedrueckt, duckDruck); this.nachher(blickVorher); return; }

    // So weit müsste sich die Figur drehen, um in Stickrichtung zu schauen (kürzester Weg)
    let diff = lenkt ? Math.atan2(wx, wz) - this.blick : 0;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));

    // --- Ducken: kleiner und langsam. Unter einer niedrigen Decke bleibt die Figur geduckt. ---
    const wollteDucken = this.geduckt;
    if (b.grounded && !this.schwimmt && inp.duck && this.stampf <= 0) this.geduckt = true;
    else if (this.geduckt && !this.deckeUeber()) this.geduckt = false;
    if (this.geduckt && !wollteDucken) this.ereignisse.push('ducken');
    b.h = this.geduckt ? 0.55 : 1.0;

    // --- Sprint (Hase): nach kurzem vollem Lauf von selbst ---
    const eis = this.belag === 'eis';
    if (this.kann.sprint && b.grounded && lenkt && staerke > 0.9 && !this.geduckt && Math.abs(diff) < 1.2 && Math.hypot(b.vx, b.vz) > this.tempo * 0.85) {
      this.vollSeit += dt;
      if (this.vollSeit > SPRINT_NACH && !this.sprint) { this.sprint = true; this.ereignisse.push('sprint'); }
    } else if (b.grounded || !lenkt) { this.vollSeit = 0; this.sprint = false; }
    let max = this.tempo * (this.sprint ? 1.42 : 1);
    if (this.geduckt) max *= DUCK_TEMPO;
    if (this.traegt || this.traegtDing) max *= 0.92;
    if (this.schwimmt) max *= this.taucht ? 0.85 : 0.72;
    if (unter) max *= this.kann.schwimmen ? 0.85 : 0.72;
    if (this.langsam > 0) { this.langsam -= dt; max *= 0.45; }
    this.maxTempo = max;

    if (this.stampf > 0 || this.stampf < 0) {
      // Stampfen: kurz hängen, dann senkrecht herunter
      b.vx *= 1 - Math.min(1, dt * 14); b.vz *= 1 - Math.min(1, dt * 14);
    } else if (b.grounded && !eis && !(b.steil > 1)) {
      // Am Boden läuft die Figur immer dorthin, wohin sie schaut: Sie dreht sich zur Stickrichtung,
      // "lauf" ist ihr Tempo in Blickrichtung. Enge Kurven bei vollem Tempo werden so zu einem Bogen.
      if (!this.liefAmBoden) {
        // Gerade gelandet: Tempo in Blickrichtung mitnehmen, der Rest (seitlich, Schubs) rutscht aus
        const bx = Math.sin(this.blick), bz = Math.cos(this.blick);
        this.lauf = Math.max(0, b.vx * bx + b.vz * bz);
        this.rutschX = b.vx - bx * this.lauf; this.rutschZ = b.vz - bz * this.lauf;
      }
      const ist = Math.hypot(b.vx, b.vz) / this.tempo; // echtes Tempo nach dem letzten Schritt (an der Wand: 0)
      const bremse = (this.tempo / BREMSEN) * dt * (this.geduckt && this.lauf > max ? 0.35 : 1);
      if (this.wende > 0) {
        // Kehrtwende: kurz in die alte Richtung rutschen und bremsen, dann umdrehen
        this.wende -= dt;
        this.lauf = Math.max(0, this.lauf - this.wendeBremse * dt);
        if (this.wende <= 0) { this.lauf = 0; if (lenkt) this.dreheSofort(diff); }
      } else if (lenkt) {
        if (Math.abs(diff) > WENDE_WINKEL && ist > WENDE_AB) {
          this.wende = WENDE_DAUER;
          this.wendeBremse = this.lauf / WENDE_DAUER;
          this.ereignisse.push('wende');
        } else {
          if (ist < SOFORT_BIS) {
            this.dreheSofort(diff); // aus dem Stand: sofort in die neue Richtung
          } else {
            const frei = 1 - Math.min(1, ist);
            const maxDreh = (DREH_LAUF + (DREH_STAND - DREH_LAUF) * frei * frei) * dt;
            this.blick += diff > maxDreh ? maxDreh : diff < -maxDreh ? -maxDreh : diff;
          }
          const ziel = staerke * max;
          if (this.lauf < ziel) this.lauf = Math.min(ziel, this.lauf + (this.tempo / ANLAUF) * dt);
          else this.lauf = Math.max(ziel, this.lauf - bremse);
        }
      } else {
        this.lauf = Math.max(0, this.lauf - bremse);
      }
      const rutsch = Math.hypot(this.rutschX, this.rutschZ);
      if (rutsch <= bremse) { this.rutschX = 0; this.rutschZ = 0; }
      else { this.rutschX *= 1 - bremse / rutsch; this.rutschZ *= 1 - bremse / rutsch; }
      b.vx = Math.sin(this.blick) * this.lauf + this.rutschX;
      b.vz = Math.cos(this.blick) * this.lauf + this.rutschZ;
    } else {
      // In der Luft (und auf Eis): Geschwindigkeit weich zur Stickrichtung ziehen, die Figur dreht sich hinterher
      this.wende = 0;
      let zielX = wx * max, zielZ = wz * max;
      let a = (this.tempo / ANLAUF_LUFT) * dt;
      if (b.grounded) a *= lenkt ? 0.22 : 0.09; // Eis
      else if (this.luftLahm > 0) a *= 0.08;
      else if (this.weit) {
        // Weitsprung: Tempo halten, nur wenig lenken
        const v = Math.hypot(b.vx, b.vz);
        a *= 0.3;
        if (lenkt) { zielX = wx * Math.max(v, max); zielZ = wz * Math.max(v, max); } else { zielX = b.vx; zielZ = b.vz; }
      } else if (!lenkt && this.drall > 0) a *= 0.2;
      const dx = zielX - b.vx, dz = zielZ - b.vz, d = Math.hypot(dx, dz);
      if (d <= a) { b.vx = zielX; b.vz = zielZ; } else { b.vx += (dx / d) * a; b.vz += (dz / d) * a; }
      if (b.grounded && b.steil > 0.05) { // am Hang rutscht man (Eisrutsche, steile Kante)
        const zieh = Math.min(16, 14 * b.steil / Math.sqrt(1 + b.steil * b.steil)) * dt;
        b.vx -= (b.hangX / b.steil) * zieh * (b.steil > 1 ? 1.6 : 1); b.vz -= (b.hangZ / b.steil) * zieh * (b.steil > 1 ? 1.6 : 1);
        const v = Math.hypot(b.vx, b.vz), grenze = 13;
        if (v > grenze) { b.vx *= grenze / v; b.vz *= grenze / v; }
      }
      const maxDreh = DREH_LUFT * dt;
      if (this.luftLahm <= 0 || !lenkt) this.blick += diff > maxDreh ? maxDreh : diff < -maxDreh ? -maxDreh : diff;
      this.lauf = Math.hypot(b.vx, b.vz);
    }
    if (this.luftLahm > 0) this.luftLahm -= dt;
    this.liefAmBoden = b.grounded && !eis;
    // Nach einer Sofort-Drehung zieht das Aussehen kurz nach (rund 0,1 s für eine halbe Drehung)
    const nach = DREH_ANZEIGE * dt;
    this.blickVersatz = this.blickVersatz > nach ? this.blickVersatz - nach : this.blickVersatz < -nach ? this.blickVersatz + nach : 0;

    // --- Springen mit Coyote-Time und Sprungpuffer ---
    this.puffer = gedrueckt ? SPRUNGPUFFER : this.puffer - dt;
    this.coyote = b.grounded ? COYOTE : this.coyote - dt;
    const tempoJetzt = Math.hypot(b.vx, b.vz);
    if (this.stampf > 0) {
      if ((this.stampf -= dt) <= 0) this.stampf = -1;
    } else if (this.puffer > 0 && this.coyote > 0 && this.stampf === 0) {
      const weit = b.grounded && (inp.duck || this.duckSeit < 0.2) && tempoJetzt > this.tempo * 0.38 && !this.schwimmt && !this.traegt;
      if (weit && !this.deckeUeber()) {
        // Weitsprung: geduckt aus dem Lauf
        const v = Math.max(this.tempo, this.sprint ? this.tempo * 1.25 : 0) * this.weitFaktor;
        b.vx = Math.sin(this.blick) * v; b.vz = Math.cos(this.blick) * v;
        b.vy = this.weitTempo;
        this.weit = true; this.haelt = false; this.imSprung = false; this.doppelFrei = false;
        this.geduckt = false; b.h = 1;
        this.ereignisse.push('weitsprung');
      } else {
        b.vy = this.sprungTempo * (unter ? 0.62 : 1);
        this.imSprung = true; this.haelt = true; this.weit = false; this.doppelFrei = true;
        if (this.geduckt && !this.deckeUeber()) { this.geduckt = false; b.h = 1; }
        this.ereignisse.push(this.schwimmt ? 'platsch' : 'sprung');
      }
      b.grounded = false; b.auf = null;
      this.puffer = 0; this.coyote = 0; this.schwimmt = false;
      this.stauchung = 0.3;
    } else if (gedrueckt && !b.grounded && this.stampf === 0) {
      // Reicht der Doppelsprung noch bis zur Kante, will man hinauf und nicht von der Wand weg
      if (this.wandZeit < WAND_GNADE && !unter && !(this.doppelFrei && this.wandTop - b.y < DOPPEL_HOEHE + 0.2)) {
        // Wandsprung: weg von der Wand und hoch. Dieselbe Wand zählt erst nach der nächsten Landung wieder.
        b.vx = this.wandNX * WAND_WEG; b.vz = this.wandNZ * WAND_WEG; b.vy = this.wandTempo;
        this.blick = Math.atan2(b.vx, b.vz); this.blickVersatz = 0;
        this.wandVerbraucht = { x: this.wandNX, z: this.wandNZ };
        this.wandZeit = 1; this.luftLahm = 0.24; this.imSprung = true; this.haelt = true; this.weit = false; this.puffer = 0;
        this.stauchung = 0.3;
        this.ereignisse.push('wandsprung');
      } else if (unter && this.kann.schwimmen) {
        b.vy = Math.max(b.vy, 4.6); this.haelt = true; this.stauchung = 0.2; this.puffer = 0;
        this.ereignisse.push('zug');
      } else if (this.doppelFrei) {
        b.vy = Math.max(b.vy * 0.2, 0) + this.doppelTempo * (unter ? 0.62 : 1);
        this.doppelFrei = false; this.imSprung = true; this.haelt = true; this.stauchung = 0.3; this.puffer = 0;
        this.drehung = 1; // Salto (animation.js)
        this.ereignisse.push('doppelsprung');
        if (this.flatterMax > 0) this.flatterAn = true; // Taste unten halten: danach flattert die Ente
      } else if (this.flatterMax > 0) this.flatterAn = true;
    }
    if (!inp.jump) { this.haelt = false; this.flatterAn = false; }
    if (b.vy <= 0) this.imSprung = false;

    // Stampfen: in der Luft ducken
    if (duckDruck && !b.grounded && !this.schwimmt && this.stampf === 0 && this.coyote <= 0 && !unter) {
      if (this.traegt) this.setzeAb();
      this.stampf = STAMPF_PAUSE; this.weit = false; this.flatterAn = false; this.luftLahm = 0;
      this.ereignisse.push('stampfstart');
    }

    // --- Senkrecht: Hoch mit normaler Schwerkraft, am Scheitel kurz schweben, dann schneller fallen ---
    if (this.stampf > 0) b.vy = 1.2;
    else if (this.stampf < 0) b.vy = -STAMPF_TEMPO;
    else if (this.weit) b.vy -= SCHWERKRAFT * WEIT_SCHWERE * dt;
    else if (unter) {
      b.vy -= (b.vy > 0 ? 9 : 6) * dt;
      const grenze = inp.duck ? 7 : inp.jump ? 1.6 : 3.2;
      if (inp.duck) b.vy -= 14 * dt;
      if (b.vy < -grenze) b.vy = Math.min(-grenze, b.vy + 30 * dt);
    } else b.vy = falle(b.vy, dt, this.haelt, this.imSprung && !this.haelt);

    const flatterte = this.flattert;
    this.flattert = this.flatterAn && !b.grounded && b.vy <= 0 && this.flatterRest > 0 && this.stampf === 0;
    if (this.flattert) {
      if (this.aufwind <= 0) this.flatterRest -= dt;
      if (b.vy < -FLATTER_FALL) b.vy = Math.min(-FLATTER_FALL, b.vy + 90 * dt);
      if (!flatterte) this.ereignisse.push('flattern');
    }
    // Aufwind (Windsäule, dinge.js setzt aufwind): trägt alle, Flatternde am besten
    if (this.aufwind > 0) {
      const ziel = this.flatterAn || this.flattert ? this.aufwind : this.aufwind * 0.35;
      if (b.vy < ziel) b.vy = Math.min(ziel, b.vy + 55 * dt);
      this.flatterRest = this.flatterMax;
    }
    this.aufwind = 0;
    // An der Wand langsamer rutschen
    this.rutschtWand = false;
    if (!b.grounded && this.wandZeit < 0.05 && b.vy < -WAND_RUTSCH && this.stampf === 0 && !this.flattert && lenkt && wx * this.wandNX + wz * this.wandNZ < -0.3) {
      b.vy = Math.min(-WAND_RUTSCH, b.vy + 80 * dt);
      this.rutschtWand = true;
    }
    if (b.vy < -MAX_FALL && this.stampf === 0) b.vy = -MAX_FALL;

    // Förderband, Strömung, Wind: schiebt mit
    const auf = b.auf;
    let schubX = this.schubX || 0, schubZ = this.schubZ || 0;
    if (b.grounded && auf && auf.bandX !== undefined && !auf.bandAus) { schubX += auf.bandX; schubZ += auf.bandZ; }
    this.schubX = 0; this.schubZ = 0;
    const eigenX = b.vx, eigenZ = b.vz;
    b.vx += schubX; b.vz += schubZ;

    const warInDerLuft = !b.grounded;
    const fallTempo = b.vy, vorX = b.vx, vorZ = b.vz;
    moveBody(b, this.solids, dt);
    if (schubX || schubZ) { // der Schub gehört nicht zum eigenen Tempo
      b.vx = b.vx === vorX ? eigenX : b.vx - schubX; b.vz = b.vz === vorZ ? eigenZ : b.vz - schubZ;
    }

    // Stufe genommen: Die Figur steht sofort richtig, ihr Aussehen zieht in rund 80 ms nach.
    const zieh = (STUFE / STUFE_ZEIT) * dt, sv = this.stufenVersatz;
    this.stufenVersatz = (sv > zieh ? sv - zieh : sv < -zieh ? sv + zieh : 0) - b.stufe;

    // Wand berührt? (für Wandsprung und Klettern)
    this.wandZeit += dt;
    if (b.wand && !b.grounded) {
      const v = this.wandVerbraucht;
      if (!b.wand.glatt && !b.wand.istGelaende && !b.wand.luftig && !(v && v.x * b.wandX + v.z * b.wandZ > 0.3)) { this.wandZeit = 0; this.wandNX = b.wandX; this.wandNZ = b.wandZ; this.wandTop = b.wand.top; }
    }
    const w = b.wand;
    if (w && w.kletter && (w.kletter === 'alle' || this.kann.wandklettern) && !this.traegt && this.stampf === 0 && !(this.griffPause > 0)
      && lenkt && wx * b.wandX + wz * b.wandZ < -0.4 && b.y < w.top - 0.3) {
      this.modus = 'klettern'; this.kletterWand = w; b.vx = b.vy = b.vz = 0; this.geduckt = false; b.h = 1;
      this.ereignisse.push('greifen');
    }

    if (b.grounded) {
      if (this.stampf < 0) {
        this.stampf = 0; this.stampfLandung = 1; this.stauchung = -0.4;
        this.ereignisse.push('bums');
      } else if (warInDerLuft && fallTempo < -4) {
        this.geradeGelandet = true; this.fallHart = -fallTempo;
        this.stauchung = -Math.min(0.35, -fallTempo * 0.02);
        this.ereignisse.push('landen');
      }
      this.belag = b.auf ? b.auf.belag || null : welt && welt.belagAn ? welt.belagAn(b.x, b.z) : null;
      this.flatterRest = this.flatterMax;
      this.flatterAn = false; this.haelt = false; this.doppelFrei = false; this.weit = false; this.wandVerbraucht = null; this.wandZeit = 1;
      this.bodenZeit += dt;
      // Letzten sicheren Standpunkt merken (nicht direkt an einer Kante, nicht auf etwas Bewegtem)
      if (this.bodenZeit > 0.25 && (this.zaehler++ % 6) === 0 && !(b.auf && (b.auf.bewegt || b.auf.unsicher)) && b.steil < 0.8 && this.stehtSicher()) {
        this.sicher.x = b.x; this.sicher.y = b.y; this.sicher.z = b.z;
      }
    } else {
      this.bodenZeit = 0;
      if (b.vy < -1) this.belag = null;
    }
    this.wasserSchritt(dt, inp, gedrueckt);
    if (b.y < this.fallHoehe) this.zurueck(1.2);

    // Wer jemanden trägt, nimmt ihn mit
    this.nachher(blickVorher);
  }

  nachher(blickVorher) {
    const gedreht = this.blick + this.blickVersatz - blickVorher;
    this.blickSchritt = Math.atan2(Math.sin(gedreht), Math.cos(gedreht));
  }

  // Zurück zum letzten sicheren Standpunkt. Kostet Herzen (das Spiel liest 'zurueck').
  zurueck(blinken) {
    const blick = this.blick, war = this.schutz > 0, t = this.traegt;
    this.geschuetzt = war;
    if (t) this.setzeAb();
    this.setze(this.sicher.x, this.sicher.y + 0.05, this.sicher.z);
    if (t) t.setze(this.sicher.x, this.sicher.y + 1.1, this.sicher.z);
    this.blick = blick;
    this.blinken = blinken; this.schutz = blinken;
    this.warSprungtaste = true;
    this.ereignisse.push('zurueck');
  }

  // Klettern an einer Ranke, Stange oder (Katze) an einer Kratzwand
  klettere(dt, mx, my, gedrueckt, duckDruck) {
    const b = this.body, w = this.kletterWand;
    let nx, nz;
    if (w.r !== undefined) { nx = b.x - w.x; nz = b.z - w.z; const d = Math.hypot(nx, nz) || 1; nx /= d; nz /= d; }
    else {
      const cx = Math.max(w.minX, Math.min(w.maxX, b.x)), cz = Math.max(w.minZ, Math.min(w.maxZ, b.z));
      nx = b.x - cx; nz = b.z - cz; const d = Math.hypot(nx, nz) || 1; nx /= d; nz /= d;
    }
    this.blick = Math.atan2(-nx, -nz); this.blickVersatz = 0;
    if (gedrueckt) { // abspringen, weg von der Wand
      this.modus = 'normal'; this.griffPause = 0.35;
      b.vx = nx * 5.5; b.vz = nz * 5.5; b.vy = this.wandTempo; b.grounded = false;
      this.imSprung = true; this.haelt = true; this.doppelFrei = true; this.flatterRest = this.flatterMax; this.luftLahm = 0.2; this.wandVerbraucht = null;
      this.blick = Math.atan2(nx, nz);
      this.ereignisse.push('wandsprung');
      return;
    }
    if (duckDruck || w.off) { this.modus = 'normal'; this.griffPause = 0.4; b.vy = 0; return; }
    // Seitlich nach dem Stick, von der Wand aus gesehen (Blick zur Wand: rechts ist rechts)
    const qx = -nz, qz = nx;
    b.vx = -nx * 1.5 - qx * mx * KLETTER_TEMPO * 0.7; b.vz = -nz * 1.5 - qz * mx * KLETTER_TEMPO * 0.7;
    b.vy = my * KLETTER_TEMPO;
    this.kletterLauf = (this.kletterLauf || 0) + Math.hypot(mx, my) * dt;
    if (this.kletterLauf > 0.32) { this.kletterLauf = 0; this.ereignisse.push('tritt'); }
    const vy = b.vy;
    moveBody(b, this.solids, dt);
    this.stufenVersatz = 0;
    if (b.y > w.top - 0.76 && vy > 0) { // oben angekommen: mit Schwung hinauf
      this.modus = 'normal'; this.griffPause = 0.3;
      b.vy = 8.4; b.vx = -nx * 4; b.vz = -nz * 4; b.grounded = false; this.imSprung = false; this.haelt = false; this.luftLahm = 0.12; this.doppelFrei = true;
      return;
    }
    if (b.grounded || !b.wand || b.y + 0.4 < w.bottom) { this.modus = 'normal'; if (vy < 0 || !b.wand) this.griffPause = 0.25; }
  }

  // Wasser: Wer schwimmen kann, treibt an der Oberfläche und taucht mit der Aktionstaste. Alle anderen gehen unter.
  wasserSchritt(dt, inp) {
    const b = this.body, welt = this.welt;
    const war = this.schwimmt;
    this.schwimmt = false; this.taucht = false;
    if (!welt || welt.unterwasser || !welt.wasserAn) return;
    const w = welt.wasserAn(b.x, b.z);
    if (!w) { this.warTauchen = false; return; }
    this.wasserY = w.y;
    const oben = w.y - EINTAUCHEN;
    if (b.y > oben + 0.01 && !(war && b.vy <= 0 && b.y < oben + 0.15)) return;
    if (!this.kann.schwimmen) {
      const boden = groundHeightAt(this.solids, b.x, b.z, b.y + STUFE);
      if (b.y < w.y - 0.75 || (b.y < w.y - WASSER_TIEFE && !b.grounded && boden < w.y - 0.75)) {
        this.platschOrt = { x: b.x, y: w.y, z: b.z };
        this.ereignisse.push('platsch');
        this.zurueck(0.9);
      }
      return;
    }
    if (b.grounded && b.y >= oben - 0.05) return; // steht im Flachen
    this.schwimmt = true;
    if (!war) { this.platschOrt = { x: b.x, y: w.y, z: b.z }; this.ereignisse.push('platsch'); this.stauchung = -0.2; if (this.stampf < 0) this.stampf = 0; this.luft = welt.luft || 8; }
    const boden = groundHeightAt(this.solids, b.x, b.z, b.y + STUFE);
    const will = inp.action && !this.greiftStatt && this.luft > 0 && this.art === 'ente';
    if (will) {
      this.taucht = true; this.luft -= dt;
      if (!this.warTauchen) this.ereignisse.push('tauchen');
      b.y = Math.max(boden === -Infinity ? oben - 4 : boden, b.y - TAUCH_TEMPO * dt);
      this.coyote = 0;
    } else {
      b.y = Math.min(oben, b.y + TAUCH_TEMPO * 1.1 * dt);
      if (b.y < oben - 0.05) { this.taucht = true; this.coyote = 0; }
      else { this.luft = Math.min(welt.luft || 8, this.luft + dt * 4); this.coyote = 0.1 + dt; this.flatterRest = this.flatterMax; }
    }
    this.warTauchen = will;
    b.vy = 0; b.grounded = false; this.stampf = 0; this.weit = false;
  }

  // Ist über der geduckten Figur eine Decke, die Aufstehen verhindert?
  deckeUeber() {
    const b = this.body;
    for (const s of this.solids) {
      if (s.off || s.einweg || s.bottom <= b.y + 0.3 || s.bottom >= b.y + 1.0) continue;
      const dx = s.r !== undefined ? Math.max(0, Math.hypot(b.x - s.x, b.z - s.z) - s.r) : Math.max(s.minX - b.x, 0, b.x - s.maxX);
      const dz = s.r !== undefined ? 0 : Math.max(s.minZ - b.z, 0, b.z - s.maxZ);
      if (Math.hypot(dx, dz) < b.r * 0.8) return true;
    }
    return false;
  }

  // Sofort um "winkel" drehen. Das Aussehen dreht sich weich hinterher (blickVersatz).
  dreheSofort(winkel) {
    this.blick += winkel;
    const v = this.blickVersatz - winkel;
    this.blickVersatz = Math.atan2(Math.sin(v), Math.cos(v));
  }

  stehtSicher() {
    const b = this.body, rand = 0.7;
    const ok = (ox, oz) => groundHeightAt(this.solids, b.x + ox, b.z + oz, b.y + 0.9) >= b.y - 0.6;
    if (this.welt && this.welt.wasserAn) { const w = this.welt.wasserAn(b.x, b.z); if (w && b.y < w.y - 0.2) return false; }
    return ok(rand, 0) && ok(-rand, 0) && ok(0, rand) && ok(0, -rand);
  }

  // Einmal pro Bild: Modell zwischen zwei Logikschritten einpassen und animieren.
  render(alpha, dt, zeit) {
    const b = this.body, m = this.modell;
    let x = this.px + (b.x - this.px) * alpha, y = this.py + (b.y + this.stufenVersatz - this.py) * alpha, z = this.pz + (b.z - this.pz) * alpha;
    const t = this.getragenVon;
    if (t) { x = t.px + (t.body.x - t.px) * alpha; z = t.pz + (t.body.z - t.pz) * alpha; y = t.py + (t.body.y + t.stufenVersatz - t.py) * alpha + 0.92; }
    m.wurzel.position.set(x, y, z);
    // Auch die Blickrichtung liegt zwischen zwei Logikschritten: den letzten Dreh nur anteilig zeigen
    m.wurzel.rotation.y = this.blick + this.blickVersatz - this.blickSchritt * (1 - alpha);
    const p = this.punkt;
    p.x = x; p.y = y; p.z = z; p.vx = b.vx; p.vz = b.vz;
    if (b.grounded || this.schwimmt || this.modus !== 'normal') p.bodenY = y;
    if (t) p.bodenY = t.punkt.bodenY;
    // Darf sich die Kamera von selbst drehen? steht: nicht in der Luft. frei: auch nicht zwischen zwei Sprüngen und nicht auf kleinen oder bewegten Trittflächen
    const steht = b.grounded || this.schwimmt || !!t || this.modus !== 'normal'; this.ruheSeit = steht ? this.ruheSeit + dt : 0;
    const eng = !this.schwimmt && b.auf && (b.auf.bewegt || b.auf.unsicher || (b.auf.r !== undefined ? b.auf.r : Math.min(b.auf.maxX - b.auf.minX, b.auf.maxZ - b.auf.minZ) / 2) < 2.2);
    const auf = (wert, an) => (an ? Math.min(1, wert + dt / 0.5) : Math.max(0, wert - dt / 0.1)); p.steht = auf(p.steht, steht); p.frei = auf(p.frei, steht && this.ruheSeit > 1 && !eng);

    // Stauchen beim Absprung und bei der Landung, federt zurück
    this.stauchung *= Math.exp(-dt * 9);
    const sy = 1 + this.stauchung, sxz = 1 - this.stauchung * 0.5;
    m.pose.scale.set(sxz, sy, sxz);
    if (this.drehung > 0) this.drehung = Math.max(0, this.drehung - dt * 2.6);

    const u = this.zustand, tempo = Math.hypot(b.vx, b.vz);
    u.tempo = Math.min(1, tempo / this.tempo); u.schnell = this.sprint; u.vy = b.vy;
    u.amBoden = b.grounded || !!t; u.flattert = this.flattert; u.schwimmt = this.schwimmt || (!!this.welt && this.welt.unterwasser && !b.grounded && this.kann.schwimmen);
    u.taucht = this.taucht; u.duckt = this.geduckt; u.stampft = this.stampf !== 0; u.weit = this.weit; u.wand = this.rutschtWand;
    u.klettert = this.modus === 'klettern' ? Math.hypot(b.vx, b.vy) : -1; u.haengt = this.modus === 'griff' && !this.griff.sitzt;
    u.traegt = !!this.traegt || !!this.traegtDing; u.sitzt = !!t || (this.modus === 'griff' && !!this.griff.sitzt); u.wendet = this.wende > 0; u.salto = this.drehung || 0;
    u.geste = this.geste; u.gesteT = this.geste ? 1 - this.gesteZeit / this.gesteDauer : 0;
    if (kunst) kunst.schwung.zurueck(m); // Stufe "hoch": Ohren und Halstuch schwingen nach
    animiere(m, u, zeit, dt);
    if (kunst) kunst.schwung.bild(m, dt, zeit, u);

    // Nach einem Treffer oder dem Zurücksetzen: weich aufleuchten, danach schimmert die Figur leicht, solange ihr nichts passieren kann
    if (this.blinken > 0) { if (this.blinken > this.warBlinken + 0.05) this.hellZeit = 0; this.hellZeit += dt; this.blinken -= dt; helleFigurAuf(m.wurzel, 0.42 * trefferlicht(this.hellZeit) + 0.13 * puls(this.hellZeit, 1.2) * Math.min(1, Math.max(0, this.blinken) * 3)); } else if (this.warBlinken > 0) helleFigurAuf(m.wurzel, 0);
    this.warBlinken = Math.max(0, this.blinken);
    m.wurzel.visible = this.dabei && !this.unsichtbar;

    // Landezeichen genau unter der Figur: auf dem Boden, auf dem Wasser, und über einem Abgrund auf der Höhe, von der sie abgesprungen ist
    let boden = groundHeightAt(this.solids, x, z, y + 0.3); const koerper = bodenKoerper(), w = this.welt && !this.welt.unterwasser && this.welt.wasserAn ? this.welt.wasserAn(x, z) : null, nass = !!w && w.y > boden && y > w.y - 0.1;
    if (nass) boden = w.y; const leer = boden === -Infinity || boden < this.fallHoehe; if (leer) boden = p.bodenY;
    this.schatten.visible = this.dabei && !this.unsichtbar && !t && !this.schwimmt && !(leer && y < boden - 0.4);
    if (this.schatten.visible) {
      const h = y - boden, U = this.schatten.material.uniforms, luft = u.amBoden ? 0 : Math.max(0, Math.min(1, (h - 0.12) / 0.5)), g = Math.max(0.82, 1 - Math.max(0, h) * 0.04);
      U.luft.value = leer ? 1 : luft; U.leer.value = leer ? 1 : 0; this.schatten.renderOrder = nass ? 4 : 1;
      this.schatten.position.set(x, boden + (nass ? 0.08 : 0.03), z);
      this.schatten.scale.set(g, 1, g);
      const n = this.solids.gelaende && !koerper && !nass && !leer ? this.solids.gelaende.neigung(x, z) : null;
      this.schatten.rotation.set(n && n.steil < 1.2 ? Math.atan(n.z) * -1 : 0, 0, n && n.steil < 1.2 ? Math.atan(n.x) : 0);
    }
  }
}
