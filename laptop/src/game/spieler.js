// Eine spielbare Figur: Laufen, Springen, Besonderheit (Flattern oder Hochsprung), Schwimmen und Tauchen.
// Aus der TV-Version übernommen (src/game/spieler.js und schwimmen.js, Stand 13.12.2026) und für das
// Gelände der Laptop-Version angepasst. Die Werte kommen aus content/figuren.json.
import * as THREE from 'three';
import { moveBody, groundHeightAt } from '../engine/collision.js';
import { baueFigur } from './figuren.js';
import { baueAccessoire } from './accessoires.js';
import { animiere } from './animation.js';
import { STIL } from '../engine/stil.js';

const SCHWERKRAFT = 30;      // m/s²
const BESCHL_BODEN = 50;     // wie schnell die Figur am Boden auf Tempo kommt
const BESCHL_LUFT = 25;
const MAX_FALL = 26;
const COYOTE = 0.1;          // so lange nach der Kante darf man noch abspringen (Sekunden)
const SPRUNGPUFFER = 0.1;    // so früh vor der Landung darf man schon drücken
const FLATTER_FALL = 1.5;    // Fallgeschwindigkeit beim Flattern (m/s)
const DREHTEMPO = 14;        // Radiant pro Sekunde
// Wasser
const SCHWIMMTIEFE = 0.55;   // ab dieser Wassertiefe schwimmt die Ente, davor watet sie
const EINTAUCHEN = 0.28;     // so tief liegt sie beim Schwimmen im Wasser
const TAUCHTIEFE = 1.2;      // so tief taucht sie ab
const TAUCHTEMPO = 4;        // m/s runter und wieder hoch
const PADDELN = 0.7;         // Anteil vom Lauftempo an der Oberfläche
const UNTER_WASSER = 0.8;    // Anteil vom Lauftempo beim Tauchen

const zahl = (v, ersatz) => (typeof v === 'number' && isFinite(v) ? v : ersatz);
const ringGeo = new THREE.RingGeometry(0.46, 0.56, 28).rotateX(-Math.PI / 2);

export class Spieler {
  constructor(art, cfg, welt, scene) {
    this.art = art;
    this.cfg = cfg || {};
    this.name = this.cfg.name || art;
    this.farbe = this.cfg.farbe || '#f2c14e'; // Farbe des Skins, für das Handy und die Anzeige
    this.solids = welt.solids;
    this.gelaende = welt.gelaende;
    this.startpunkt = welt.start[art];
    this.kannSchwimmen = typeof this.cfg.schwimmt === 'boolean' ? this.cfg.schwimmt : art === 'ente';
    this.luftMax = zahl(welt.level.teich && welt.level.teich.luft, 3);

    this.tempo = zahl(this.cfg.tempo, 6);
    let hoehe = zahl(this.cfg.sprunghoehe, 1.6);
    if (this.cfg.besonderheit === 'hochsprung') hoehe *= 1 + zahl(this.cfg.hochsprungProzent, 60) / 100;
    // Kleiner Zuschlag gleicht die Rechnung in festen 60stel-Schritten aus.
    this.sprungTempo = Math.sqrt(2 * SCHWERKRAFT * hoehe) + SCHWERKRAFT / 120;
    this.flatterMax = this.cfg.besonderheit === 'flattern' ? zahl(this.cfg.flatterSekunden, 1.5) : 0;

    this.body = { x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, r: 0.38, h: 1.0, grounded: false };
    this.modell = baueFigur(art);
    scene.add(this.modell.wurzel);
    // Wasserring, solange die Figur schwimmt
    this.ring = new THREE.Mesh(ringGeo, new THREE.MeshBasicMaterial({ color: '#f2fbff', transparent: true, opacity: 0.8, depthWrite: false }));
    this.ring.visible = false;
    this.ring.renderOrder = 2;
    scene.add(this.ring);
    this.ereignisse = []; // 'sprung', 'landen', 'flattern', 'platsch', 'tauchen', 'zurueck': liest das Spiel aus
    this.platschOrt = { x: 0, z: 0 }; // wo es zuletzt geplatscht hat
    this.eingabeAus = { moveX: 0, moveY: 0, jump: false, action: false, camX: 0 };
    this.dabei = true;
    this.zuruecksetzen();
  }

  // Zieht der Figur einen Skin (Farben aus content/aussehen.json) und ein Accessoire an: Sie baut sich neu.
  // Das Modell-Objekt und seine Wurzel bleiben dieselben, nur die Gelenke darunter sind neu.
  kleide(skin, accessoire) {
    const m = this.modell, s = skin || {};
    const farben = this.art === 'hase'
      ? { farbe: s.farbe, innen: s.akzentfarbe }
      : { farbe: s.farbe, kopf: s.kopffarbe, bauch: s.bauch, schnabel: s.akzentfarbe, tuch: s.tuch };
    for (const k of Object.keys(farben)) if (!farben[k]) delete farben[k];
    const neu = baueFigur(this.art, farben);
    m.wurzel.remove(m.pose);
    m.pose.traverse((o) => { if (o.geometry) o.geometry.dispose(); });
    m.wurzel.add(neu.pose);
    Object.assign(m, neu, { wurzel: m.wurzel, dreht: null });
    const a = accessoire ? baueAccessoire(accessoire, this.art) : null;
    if (a) { m.kopf.add(a.gruppe); m.dreht = a.dreht || null; }
    if (s.farbe) this.farbe = s.farbe;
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
    this.coyote = 0; this.puffer = 0; this.warSprungtaste = false; this.warAktion = false;
    this.imSprung = false; this.flattert = false; this.flatterRest = this.flatterMax;
    this.bodenZeit = 0; this.zaehler = 0; this.stauchung = 0; this.blinken = 0;
    this.aktionGedrueckt = false;
    this.stauchTempo = 0; this.landeZeit = 9; this.landeWucht = 0; this.wendeZeit = 9; this.drehung = 0; this.letzterBlick = this.blick || 0; this.weg = 0;
    this.schwimmt = false; this.taucht = false; this.luft = this.luftMax; this.ringZeit = 0;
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
    const tempo = this.tempo * (this.taucht ? UNTER_WASSER : this.schwimmt ? PADDELN : 1);
    const zielX = wx * tempo, zielZ = wz * tempo;
    const a = (b.grounded ? BESCHL_BODEN : BESCHL_LUFT) * dt;
    // Kehrtwende im vollen Lauf: kurz rutschen (nur zu sehen, nicht zu spüren)
    this.wendeZeit += dt;
    if (b.grounded && staerke > 0.5 && this.wendeZeit > 0.4 && b.vx * wx + b.vz * wz < -this.tempo * 0.35) { this.wendeZeit = 0; this.ereignisse.push('wende'); }
    const dx = zielX - b.vx, dz = zielZ - b.vz, d = Math.hypot(dx, dz);
    if (d <= a) { b.vx = zielX; b.vz = zielZ; } else { b.vx += (dx / d) * a; b.vz += (dz / d) * a; }

    if (staerke > 0.15) {
      let diff = Math.atan2(wx, wz) - this.blick;
      diff = Math.atan2(Math.sin(diff), Math.cos(diff)); // kürzester Weg
      const maxDreh = DREHTEMPO * dt;
      this.blick += diff > maxDreh ? maxDreh : diff < -maxDreh ? -maxDreh : diff;
    }

    // --- Springen mit Coyote-Time und Sprungpuffer ---
    // jumpDruck: ein neuer Druck, den die Eingabe schon beim Ereignis gemerkt hat (kurzer Tipp am Handy)
    const gedrueckt = inp.jumpDruck || (inp.jump && !this.warSprungtaste);
    this.warSprungtaste = inp.jump;
    this.puffer = gedrueckt ? SPRUNGPUFFER : this.puffer - dt;
    this.coyote = b.grounded ? COYOTE : this.coyote - dt;
    if (this.puffer > 0 && this.coyote > 0) {
      b.vy = this.sprungTempo;
      b.grounded = false;
      this.puffer = 0; this.coyote = 0;
      this.imSprung = true;
      this.schwimmt = false;
      this.stauchung = 0.3;
      this.ereignisse.push('sprung');
    }
    // Taste früh loslassen = kleiner Hüpfer
    if (this.imSprung && !inp.jump && b.vy > 0) { b.vy *= 0.45; this.imSprung = false; }
    if (b.vy <= 0) this.imSprung = false;

    b.vy -= SCHWERKRAFT * dt;

    // --- Flattern: Sprungtaste in der Luft halten bremst den Fall ---
    const flatterte = this.flattert;
    this.flattert = false;
    if (this.flatterMax > 0 && !b.grounded && !this.schwimmt && inp.jump && b.vy < 0 && this.flatterRest > 0) {
      this.flattert = true;
      this.flatterRest -= dt;
      if (b.vy < -FLATTER_FALL) b.vy = Math.min(-FLATTER_FALL, b.vy + 90 * dt);
      if (!flatterte) this.ereignisse.push('flattern');
    }
    if (b.vy < -MAX_FALL) b.vy = -MAX_FALL;

    const warInDerLuft = !b.grounded && !this.schwimmt;
    const fallTempo = b.vy;
    moveBody(b, this.solids, dt);

    // --- Wasser ---
    const g = this.gelaende, tiefe = g.wasserTiefe(b.x, b.z);
    const schwamm = this.schwimmt, tauchte = this.taucht;
    this.schwimmt = false; this.taucht = false;
    if (this.kannSchwimmen && tiefe > SCHWIMMTIEFE && b.vy <= 0) {
      const oben = g.wasserY - EINTAUCHEN;
      if (b.y <= oben + 0.01 || (schwamm && b.y < oben + 0.15)) {
        this.schwimmt = true;
        if (!schwamm) { this.platschOrt.x = b.x; this.platschOrt.z = b.z; this.ereignisse.push('platsch'); this.stauchung = -0.25; }
        const willTauchen = inp.action && tiefe > TAUCHTIEFE && (tauchte ? this.luft > 0 : this.luft > 0.5);
        if (willTauchen) {
          this.taucht = true;
          this.luft -= dt;
          if (!tauchte) this.ereignisse.push('tauchen');
          b.y = Math.max(Math.max(g.wasserY - TAUCHTIEFE - EINTAUCHEN, g.hoehe(b.x, b.z) + 0.05), b.y - TAUCHTEMPO * dt);
        } else {
          b.y = Math.min(oben, b.y + TAUCHTEMPO * dt);
          if (b.y < oben - 0.05) this.taucht = true; // taucht noch auf
          else this.luft = Math.min(this.luftMax, this.luft + dt * 1.5);
        }
        b.vy = 0;
        b.grounded = false;
        if (!this.taucht) { this.coyote = COYOTE + dt; this.flatterRest = this.flatterMax; } else this.coyote = 0;
      }
    }
    if (!this.schwimmt) this.luft = Math.min(this.luftMax, this.luft + dt * 1.5);

    // Schritte und Paddelzüge für Staub und Tropfen
    this.weg += Math.hypot(b.vx, b.vz) * dt;
    if (this.weg > (this.schwimmt ? 0.9 : 1.15)) {
      this.weg = 0;
      if (this.schwimmt && !this.taucht) this.ereignisse.push('paddeln');
      else if (b.grounded && staerke > 0.7) this.ereignisse.push('schritt');
    }
    if (b.grounded) {
      if (warInDerLuft && fallTempo < -4) {
        this.stauchung = -Math.min(0.35, -fallTempo * 0.02);
        this.landeZeit = 0; this.landeWucht = Math.min(1, -fallTempo / 16);
        this.ereignisse.push('landen');
      }
      this.flatterRest = this.flatterMax;
      this.bodenZeit += dt;
      // Letzten sicheren Standpunkt merken (trocken und nicht direkt an einer Kante)
      if (this.bodenZeit > 0.25 && (this.zaehler++ % 6) === 0 && tiefe < 0.05 && this.stehtSicher()) {
        this.sicher.x = b.x; this.sicher.y = b.y; this.sicher.z = b.z;
      }
    } else {
      this.bodenZeit = 0;
    }

    // --- Wer nicht schwimmen kann, geht im tiefen Wasser unter: zurück zum letzten sicheren Standpunkt ---
    if (!this.kannSchwimmen && tiefe > 0.75 && b.y < g.wasserY - 0.55) {
      const blick = this.blick;
      this.platschOrt.x = b.x; this.platschOrt.z = b.z;
      this.ereignisse.push('platsch');
      this.setze(this.sicher.x, this.sicher.y + 0.05, this.sicher.z);
      this.blick = blick;
      this.blinken = 1.2;
      this.warSprungtaste = inp.jump;
      this.ereignisse.push('zurueck');
    }

    this.aktionGedrueckt = !!inp.actionDruck || (inp.action && !this.warAktion);
    this.warAktion = inp.action;
  }

  stehtSicher() {
    const b = this.body, rand = 0.7, g = this.gelaende;
    const ok = (ox, oz) => groundHeightAt(this.solids, b.x + ox, b.z + oz, b.y + 0.3) >= b.y - 0.3 && g.wasserTiefe(b.x + ox, b.z + oz) < 0.05;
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

    const tempo = Math.hypot(b.vx, b.vz);
    // Wie schnell sich die Figur gerade dreht (geglättet), für die Neigung in die Kurve
    let dreh = this.blick - this.letzterBlick;
    dreh = Math.atan2(Math.sin(dreh), Math.cos(dreh));
    this.letzterBlick = this.blick;
    if (dt > 0) this.drehung += (Math.max(-9, Math.min(9, dreh / dt)) - this.drehung) * Math.min(1, dt * 9);
    this.landeZeit += dt;
    const haltung = {
      tempo: Math.min(1, tempo / this.tempo), amBoden: b.grounded, vy: b.vy,
      flattert: this.flattert, schwimmt: this.schwimmt, taucht: this.taucht,
    };
    if (STIL.schick) { haltung.drehung = this.drehung; haltung.landung = Math.max(0, 1 - this.landeZeit / 0.32) * (0.35 + this.landeWucht * 0.65); haltung.wende = Math.max(0, 1 - this.wendeZeit / 0.3); }
    animiere(m, haltung, zeit, dt);

    // Stauchen beim Absprung und bei der Landung, federt zurück
    // (neuer Look: eine Feder, die einmal nachschwingt)
    if (STIL.schick) {
      const h = Math.min(dt, 0.033);
      this.stauchTempo += (-300 * this.stauchung - 17 * this.stauchTempo) * h;
      this.stauchung += this.stauchTempo * h;
    } else this.stauchung *= Math.exp(-dt * 9);
    const sy = 1 + this.stauchung, sxz = 1 - this.stauchung * 0.5;
    m.pose.scale.set(sxz, sy, sxz);
    if (m.dreht) m.dreht.rotation.y += dt * (5 + tempo * 4); // Propellermütze

    // Nach dem Zurücksetzen kurz blinken
    if (this.blinken > 0) {
      this.blinken -= dt;
      m.wurzel.visible = this.blinken <= 0 || Math.floor(this.blinken * 10) % 2 === 0;
    }

    // Wasserring: breitet sich aus und verblasst, beim Tauchen schneller
    this.ring.visible = this.schwimmt && this.dabei;
    if (this.ring.visible) {
      this.ringZeit += dt * (this.taucht ? 2.2 : 1.1 + tempo * 0.15);
      const puls = this.ringZeit % 1;
      this.ring.position.set(x, this.gelaende.wasserY + 0.02, z);
      this.ring.scale.setScalar(0.8 + puls * 1.0);
      this.ring.material.opacity = 0.8 * (1 - puls * 0.75);
    }
  }
}
