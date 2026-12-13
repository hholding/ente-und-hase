// Eine spielbare Figur: Laufen, Springen, Besonderheit (Flattern oder Hochsprung), Animation.
// Die Werte kommen aus content/figuren.json.
import { moveBody, groundHeightAt, STUFE } from '../engine/collision.js';
import { baueEnte, baueHase, baueSchatten } from './figuren.js';
import { zahl } from './welt.js';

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
function sprungTempoFuer(hoehe) {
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

export class Spieler {
  constructor(art, cfg, welt) {
    this.art = art;
    this.cfg = cfg || {};
    this.name = this.cfg.name || art;
    this.farbe = this.cfg.farbe || '#f2c14e'; // Farbe für Anzeige und Handy, ein Skin setzt sie neu (aussehen.js)
    this.solids = welt.solids;
    this.fallHoehe = welt.fallHoehe;
    this.wasser = null;      // Wasserfläche des Levels { x0, x1, z0, z1, y } aus schwimmen.js, main.js setzt sie
    this.schwimmer = false;  // wer schwimmen kann, geht nicht unter: schwimmen.js hält ihn an der Oberfläche
    this.geschuetzt = false; // beim letzten Zurücksetzen blinkte die Figur noch: kostet keine Herzen
    this.platschOrt = { x: 0, y: 0, z: 0 };           // dort ist die Figur zuletzt ins Wasser gefallen
    this.startpunkt = welt.start[art];

    this.tempo = zahl(this.cfg.tempo, 6);
    let hoehe = zahl(this.cfg.sprunghoehe, 1.6);
    if (this.cfg.besonderheit === 'hochsprung') hoehe *= 1 + zahl(this.cfg.hochsprungProzent, 60) / 100;
    this.sprungTempo = sprungTempoFuer(hoehe);
    this.flatterMax = this.cfg.besonderheit === 'flattern' ? zahl(this.cfg.flatterSekunden, 1.5) : 0;

    this.body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.38, h: 1.0, grounded: false };
    this.modell = art === 'hase' ? baueHase(this.cfg) : baueEnte(this.cfg);
    this.schatten = baueSchatten();
    this.ereignisse = []; // 'sprung', 'landen', 'flattern', 'wende', 'platsch', 'zurueck': liest das Spiel für Sounds aus
    // Dem folgt die Kamera (engine/camera.js): gezeichnete Position, letzte Bodenhöhe, Geschwindigkeit
    this.punkt = { x: 0, y: 0, z: 0, bodenY: 0, vx: 0, vz: 0, tempo: this.tempo };
    this.eingabeAus = { moveX: 0, moveY: 0, jump: false, action: false, camX: 0 };
    this.zuruecksetzen();
  }

  zuruecksetzen() {
    const s = this.startpunkt;
    this.setze(s.x, s.y, s.z);
    this.warSprungtaste = true; // die Taste, die das Spiel startet, löst keinen Sprung aus
    this.warAktion = true;
    this.blick = Math.PI; // schaut vom Start weg in die Welt (Richtung -z)
    this.sicher = { x: s.x, y: s.y, z: s.z };
  }

  setze(x, y, z) {
    const b = this.body;
    b.x = x; b.y = y; b.z = z; b.vx = 0; b.vy = 0; b.vz = 0; b.grounded = false;
    this.px = x; this.py = y; this.pz = z;
    const p = this.punkt;
    p.x = x; p.y = y; p.z = z; p.bodenY = y; p.vx = 0; p.vz = 0;
    this.coyote = 0; this.puffer = 0; this.warSprungtaste = false; this.warAktion = false;
    this.imSprung = false; this.haelt = false;
    this.lauf = 0; this.rutschX = 0; this.rutschZ = 0; this.liefAmBoden = false;
    this.wende = 0; this.wendeBremse = 0; this.blickVersatz = 0; this.stufenVersatz = 0;
    this.blickSchritt = 0; // um so viel hat sich die gezeigte Blickrichtung im letzten Logikschritt gedreht
    this.flatterAn = false; this.flattert = false; this.flatterRest = this.flatterMax;
    this.bodenZeit = 0; this.zaehler = 0; this.stauchung = 0; this.phase = 0; this.blinken = 0;
    this.aktionGedrueckt = false;
  }

  // Ein Logikschritt. eingabe: { moveX, moveY, jump, action, camX }, kameraYaw: Drehung der Kamera.
  step(dt, eingabe, kameraYaw) {
    const b = this.body;
    const inp = eingabe || this.eingabeAus;
    this.px = b.x; this.py = b.y + this.stufenVersatz; this.pz = b.z;
    const blickVorher = this.blick + this.blickVersatz;

    // --- Laufen, relativ zur Kamera ---
    let mx = inp.moveX, my = inp.moveY;
    let staerke = Math.hypot(mx, my);
    if (staerke > 1) { mx /= staerke; my /= staerke; staerke = 1; }
    const s = Math.sin(kameraYaw), c = Math.cos(kameraYaw);
    const wx = mx * c - my * s, wz = -mx * s - my * c;
    const lenkt = staerke > 0.15;
    // So weit müsste sich die Figur drehen, um in Stickrichtung zu schauen (kürzester Weg)
    let diff = lenkt ? Math.atan2(wx, wz) - this.blick : 0;
    diff = Math.atan2(Math.sin(diff), Math.cos(diff));

    if (b.grounded) {
      // Am Boden läuft die Figur immer dorthin, wohin sie schaut: Sie dreht sich zur Stickrichtung,
      // "lauf" ist ihr Tempo in Blickrichtung. Enge Kurven bei vollem Tempo werden so zu einem Bogen.
      if (!this.liefAmBoden) {
        // Gerade gelandet: Tempo in Blickrichtung mitnehmen, der Rest (seitlich, Schubs) rutscht aus
        const bx = Math.sin(this.blick), bz = Math.cos(this.blick);
        this.lauf = Math.max(0, b.vx * bx + b.vz * bz);
        this.rutschX = b.vx - bx * this.lauf; this.rutschZ = b.vz - bz * this.lauf;
      }
      const ist = Math.hypot(b.vx, b.vz) / this.tempo; // echtes Tempo nach dem letzten Schritt (an der Wand: 0)
      const bremse = (this.tempo / BREMSEN) * dt;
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
          const ziel = staerke * this.tempo;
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
      // In der Luft: Geschwindigkeit weich zur Stickrichtung ziehen, die Figur dreht sich hinterher
      this.wende = 0;
      const zielX = wx * this.tempo, zielZ = wz * this.tempo;
      const a = (this.tempo / ANLAUF_LUFT) * dt;
      const dx = zielX - b.vx, dz = zielZ - b.vz, d = Math.hypot(dx, dz);
      if (d <= a) { b.vx = zielX; b.vz = zielZ; } else { b.vx += (dx / d) * a; b.vz += (dz / d) * a; }
      const maxDreh = DREH_LUFT * dt;
      this.blick += diff > maxDreh ? maxDreh : diff < -maxDreh ? -maxDreh : diff;
    }
    this.liefAmBoden = b.grounded;
    // Nach einer Sofort-Drehung zieht das Aussehen kurz nach (rund 0,1 s für eine halbe Drehung)
    const nach = DREH_ANZEIGE * dt;
    this.blickVersatz = this.blickVersatz > nach ? this.blickVersatz - nach : this.blickVersatz < -nach ? this.blickVersatz + nach : 0;

    // --- Springen mit Coyote-Time und Sprungpuffer ---
    // jumpDruck: der Druck wurde schon beim Tastenereignis gemerkt (input.js), auch wenn er zwischen zwei Bildern lag
    const gedrueckt = !!inp.jumpDruck || (inp.jump && !this.warSprungtaste);
    this.warSprungtaste = inp.jump;
    this.puffer = gedrueckt ? SPRUNGPUFFER : this.puffer - dt;
    this.coyote = b.grounded ? COYOTE : this.coyote - dt;
    if (this.puffer > 0 && this.coyote > 0) {
      b.vy = this.sprungTempo;
      b.grounded = false;
      this.puffer = 0; this.coyote = 0;
      this.imSprung = true;
      this.haelt = true;
      this.stauchung = 0.3;
      this.ereignisse.push('sprung');
    } else if (gedrueckt && !b.grounded && this.flatterMax > 0) {
      // Flattern: in der Luft noch einmal drücken. Es läuft, solange die Taste unten bleibt.
      this.flatterAn = true;
    }
    if (!inp.jump) { this.haelt = false; this.flatterAn = false; }
    if (b.vy <= 0) this.imSprung = false;

    // Hoch mit normaler Schwerkraft, am Scheitel kurz schweben, dann schneller fallen.
    // Taste im Aufstieg losgelassen = kleiner Hüpfer.
    b.vy = falle(b.vy, dt, this.haelt, this.imSprung && !this.haelt);

    const flatterte = this.flattert;
    this.flattert = this.flatterAn && !b.grounded && this.flatterRest > 0;
    if (this.flattert) {
      this.flatterRest -= dt;
      if (b.vy < -FLATTER_FALL) b.vy = Math.min(-FLATTER_FALL, b.vy + 90 * dt);
      if (!flatterte) this.ereignisse.push('flattern');
    }
    if (b.vy < -MAX_FALL) b.vy = -MAX_FALL;

    const warInDerLuft = !b.grounded;
    const fallTempo = b.vy;
    moveBody(b, this.solids, dt);
    // Stufe genommen: Die Figur steht sofort richtig, ihr Aussehen zieht in rund 80 ms nach.
    const zieh = (STUFE / STUFE_ZEIT) * dt, sv = this.stufenVersatz;
    this.stufenVersatz = (sv > zieh ? sv - zieh : sv < -zieh ? sv + zieh : 0) - b.stufe;

    if (b.grounded) {
      if (warInDerLuft && fallTempo < -4) {
        this.stauchung = -Math.min(0.35, -fallTempo * 0.02);
        this.ereignisse.push('landen');
      }
      this.flatterRest = this.flatterMax;
      this.flatterAn = false;
      this.haelt = false;
      this.bodenZeit += dt;
      // Letzten sicheren Standpunkt merken (nicht direkt an einer Kante)
      if (this.bodenZeit > 0.25 && (this.zaehler++ % 6) === 0 && this.stehtSicher()) {
        this.sicher.x = b.x; this.sicher.y = b.y; this.sicher.z = b.z;
      }
    } else {
      this.bodenZeit = 0;
    }

    // --- Ins Wasser oder aus der Welt gefallen: zurück zum letzten sicheren Standpunkt ---
    // Wer nicht schwimmen kann, platscht schon knapp unter der Wasserfläche und blinkt nur kurz.
    const w = this.wasser;
    const imWasser = !!w && !this.schwimmer && b.y < w.y - WASSER_TIEFE
      && b.x > w.x0 && b.x < w.x1 && b.z > w.z0 && b.z < w.z1;
    if (imWasser || b.y < this.fallHoehe) {
      if (imWasser) {
        this.platschOrt.x = b.x; this.platschOrt.y = w.y; this.platschOrt.z = b.z;
        this.ereignisse.push('platsch');
      }
      const blick = this.blick;
      // Wer noch vom letzten Mal blinkt, verliert nicht gleich wieder Herzen (main.js fragt "geschuetzt" ab).
      // Das Blinken läuft dann einfach aus, damit der Schutz nicht ewig hält.
      const rest = this.blinken;
      this.geschuetzt = rest > 0;
      this.setze(this.sicher.x, this.sicher.y + 0.05, this.sicher.z);
      this.blick = blick;
      this.blinken = this.geschuetzt ? rest : imWasser ? 0.7 : 1.2;
      this.warSprungtaste = inp.jump;
      this.ereignisse.push('zurueck');
    }

    this.aktionGedrueckt = !!inp.actionDruck || (inp.action && !this.warAktion);
    this.warAktion = inp.action;
    const gedreht = this.blick + this.blickVersatz - blickVorher;
    this.blickSchritt = Math.atan2(Math.sin(gedreht), Math.cos(gedreht));
  }

  // Sofort um "winkel" drehen. Das Aussehen dreht sich weich hinterher (blickVersatz).
  dreheSofort(winkel) {
    this.blick += winkel;
    const v = this.blickVersatz - winkel;
    this.blickVersatz = Math.atan2(Math.sin(v), Math.cos(v));
  }

  stehtSicher() {
    const b = this.body, rand = 0.7;
    const ok = (ox, oz) => groundHeightAt(this.solids, b.x + ox, b.z + oz, b.y + 0.3) >= b.y - 0.3;
    return ok(rand, 0) && ok(-rand, 0) && ok(0, rand) && ok(0, -rand);
  }

  // Einmal pro Bild: Modell zwischen zwei Logikschritten einpassen und animieren.
  render(alpha, dt, zeit) {
    const b = this.body, m = this.modell;
    const x = this.px + (b.x - this.px) * alpha;
    const y = this.py + (b.y + this.stufenVersatz - this.py) * alpha;
    const z = this.pz + (b.z - this.pz) * alpha;
    m.wurzel.position.set(x, y, z);
    // Auch die Blickrichtung liegt zwischen zwei Logikschritten: den letzten Dreh nur anteilig zeigen
    m.wurzel.rotation.y = this.blick + this.blickVersatz - this.blickSchritt * (1 - alpha);
    const p = this.punkt;
    p.x = x; p.y = y; p.z = z; p.vx = b.vx; p.vz = b.vz;
    if (b.grounded) p.bodenY = y;

    const tempo = Math.hypot(b.vx, b.vz);
    const anteil = Math.min(1, tempo / this.tempo);
    if (b.grounded && tempo > 0.5) this.phase += tempo * dt * 2.4;

    // Stauchen beim Absprung und bei der Landung, federt zurück
    this.stauchung *= Math.exp(-dt * 9);
    const sy = 1 + this.stauchung, sxz = 1 - this.stauchung * 0.5;
    m.pose.scale.set(sxz, sy, sxz);

    const hase = m.art === 'hase';
    const wippen = b.grounded ? Math.abs(Math.sin(this.phase)) * (hase ? 0.14 : 0.06) * anteil : 0;
    m.pose.position.y = wippen;
    m.pose.rotation.z = hase ? 0 : Math.sin(this.phase) * 0.13 * anteil; // Ente watschelt
    // Beim Laufen leicht nach vorn geneigt, bei der Kehrtwende stemmt sich die Figur nach hinten
    const neigung = this.wende > 0 ? -0.3
      : b.grounded ? anteil * (hase ? 0.18 : 0.08) : Math.max(-0.3, Math.min(0.3, -b.vy * 0.02));
    m.pose.rotation.x += (neigung - m.pose.rotation.x) * Math.min(1, dt * 12);

    if (m.fluegel) {
      let w = 0.08;
      if (this.flattert) w = 1.0 + Math.sin(zeit * 42) * 0.55;
      else if (!b.grounded) w = 0.55;
      m.fluegel[0].rotation.z = w;
      m.fluegel[1].rotation.z = -w;
    }
    if (m.ohren) {
      let o = -0.12 - anteil * 0.45 + b.vy * 0.035;
      if (this.flattert) o += Math.sin(zeit * 42) * 0.3;
      o = Math.max(-1.1, Math.min(0.35, o));
      for (let i = 0; i < 2; i++) {
        const ohr = m.ohren[i];
        ohr.rotation.x += (o - ohr.rotation.x) * Math.min(1, dt * 14);
        ohr.rotation.z = (i === 0 ? -1 : 1) * 0.12;
      }
    }

    // Nach dem Zurücksetzen kurz blinken
    if (this.blinken > 0) {
      this.blinken -= dt;
      m.wurzel.visible = this.blinken <= 0 || Math.floor(this.blinken * 10) % 2 === 0;
    }

    // Schatten auf dem Boden unter der Figur, wird mit der Höhe kleiner
    const boden = groundHeightAt(this.solids, x, z, y + 0.3);
    if (boden === -Infinity) {
      this.schatten.visible = false;
    } else {
      this.schatten.visible = true;
      const g = Math.max(0.35, 1 - (y - boden) * 0.12);
      this.schatten.position.set(x, boden + 0.03, z);
      this.schatten.scale.set(g, 1, g);
    }
  }
}
