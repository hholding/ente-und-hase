// Eine spielbare Figur: Laufen, Springen, Besonderheit (Flattern oder Hochsprung), Animation.
// Die Werte kommen aus content/figuren.json.
import { moveBody, groundHeightAt } from '../engine/collision.js';
import { baueEnte, baueHase, baueSchatten } from './figuren.js';
import { zahl } from './welt.js';

const SCHRITT = 1 / 60;      // ein Logikschritt (Sekunden), siehe engine/loop.js
const SCHWERKRAFT = 30;      // m/s² beim Aufsteigen
const FALL_FAKTOR = 1.6;     // beim Fallen zieht es so viel stärker: Sprünge wirken knackig statt schwebend
const SCHEITEL_FAKTOR = 0.6; // am höchsten Punkt hängt die Figur kurz in der Luft, solange die Taste gehalten wird ...
const SCHEITEL_TEMPO = 1.5;  // ... und sie langsamer als so steigt oder fällt (m/s)
const KURZ_FAKTOR = 3;       // Taste früh losgelassen: so viel stärker bremst der Aufstieg (kleiner Hüpfer)
const BESCHL_BODEN = 50;     // wie schnell die Figur am Boden auf Tempo kommt
const BESCHL_LUFT = 25;
const MAX_FALL = 20;
const COYOTE = 0.12;         // so lange nach der Kante darf man noch abspringen (Sekunden)
const SPRUNGPUFFER = 0.15;   // so früh vor der Landung darf man schon drücken
const FLATTER_FALL = 1.5;    // Fallgeschwindigkeit beim Flattern (m/s)
const DREHTEMPO = 14;        // Radiant pro Sekunde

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
    this.startpunkt = welt.start[art];

    this.tempo = zahl(this.cfg.tempo, 6);
    let hoehe = zahl(this.cfg.sprunghoehe, 1.6);
    if (this.cfg.besonderheit === 'hochsprung') hoehe *= 1 + zahl(this.cfg.hochsprungProzent, 60) / 100;
    this.sprungTempo = sprungTempoFuer(hoehe);
    this.flatterMax = this.cfg.besonderheit === 'flattern' ? zahl(this.cfg.flatterSekunden, 1.5) : 0;

    this.body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.38, h: 1.0, grounded: false };
    this.modell = art === 'hase' ? baueHase(this.cfg) : baueEnte(this.cfg);
    this.schatten = baueSchatten();
    this.ereignisse = []; // 'sprung', 'landen', 'flattern', 'zurueck': liest das Spiel für Sounds aus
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
    this.flatterAn = false; this.flattert = false; this.flatterRest = this.flatterMax;
    this.bodenZeit = 0; this.zaehler = 0; this.stauchung = 0; this.phase = 0; this.blinken = 0;
    this.aktionGedrueckt = false;
  }

  // Ein Logikschritt. eingabe: { moveX, moveY, jump, action, camX }, kameraYaw: Drehung der Kamera.
  step(dt, eingabe, kameraYaw) {
    const b = this.body;
    const inp = eingabe || this.eingabeAus;
    this.px = b.x; this.py = b.y; this.pz = b.z;

    // --- Laufen, relativ zur Kamera ---
    let mx = inp.moveX, my = inp.moveY;
    const staerke = Math.hypot(mx, my);
    if (staerke > 1) { mx /= staerke; my /= staerke; }
    const s = Math.sin(kameraYaw), c = Math.cos(kameraYaw);
    const wx = mx * c - my * s, wz = -mx * s - my * c;
    const zielX = wx * this.tempo, zielZ = wz * this.tempo;
    const a = (b.grounded ? BESCHL_BODEN : BESCHL_LUFT) * dt;
    const dx = zielX - b.vx, dz = zielZ - b.vz, d = Math.hypot(dx, dz);
    if (d <= a) { b.vx = zielX; b.vz = zielZ; } else { b.vx += (dx / d) * a; b.vz += (dz / d) * a; }

    if (staerke > 0.15) {
      let diff = Math.atan2(wx, wz) - this.blick;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // kürzester Weg
      const maxDreh = DREHTEMPO * dt;
      this.blick += diff > maxDreh ? maxDreh : diff < -maxDreh ? -maxDreh : diff;
    }

    // --- Springen mit Coyote-Time und Sprungpuffer ---
    const gedrueckt = inp.jump && !this.warSprungtaste;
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

    // --- Aus der Welt gefallen: zurück zum letzten sicheren Standpunkt ---
    if (b.y < this.fallHoehe) {
      const blick = this.blick;
      this.setze(this.sicher.x, this.sicher.y + 0.05, this.sicher.z);
      this.blick = blick;
      this.blinken = 1.2;
      this.warSprungtaste = inp.jump;
      this.ereignisse.push('zurueck');
    }

    this.aktionGedrueckt = inp.action && !this.warAktion;
    this.warAktion = inp.action;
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
    const y = this.py + (b.y - this.py) * alpha;
    const z = this.pz + (b.z - this.pz) * alpha;
    m.wurzel.position.set(x, y, z);
    m.wurzel.rotation.y = this.blick;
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
    const neigung = b.grounded ? anteil * (hase ? 0.18 : 0.08) : Math.max(-0.3, Math.min(0.3, -b.vy * 0.02));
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
