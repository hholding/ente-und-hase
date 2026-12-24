// Figurenwahl (Lobby) wie bei Mario Party, zwischen Startbildschirm und Spiel. Konzept: docs/figurenwahl.md.
// Beide Figuren stehen auf Podesten und drehen sich. Jeder Mitspieler sucht sich eine Figur, eine Farbe
// (Skin) und ein Accessoire aus und meldet sich bereit. Sind alle bereit, zählt es 3, 2, 1 und geht los.
//
// Mitspieler sind die verbundenen Handys (sie wählen auf dem Handy, pad.html) und, wenn Plätze übrig
// sind, Spieler am Gerät selbst: Die wählen unten im Pult, per Mausklick oder mit Pfeiltasten und Enter.
//
// Regeln:
// - Zu zweit gibt es jede Figur nur einmal. Wer zuerst "Nehme ich" drückt, hat sie.
// - Vor "Bereit" kann man die Figur wieder freigeben und neu wählen. Allein ist die Wahl frei.
// - Die Fähigkeit (Flattern, Hochsprung) gehört zur Figur, nicht zum Platz: Spieler 1 kann den Hasen spielen.
// - Gesperrtes Aussehen (aussehen.js) lässt sich ansehen, aber nicht anziehen.
import * as THREE from 'three';
import { merge } from '../engine/geo.js';
import { passeHoehe } from './anzeige.js';
import { teil } from './rundformen.js';
import { figurenMaterial } from './bau.js';
import { zeichneQr } from './start.js';

const ARTEN = ['ente', 'hase'];
const COUNTDOWN = 3;          // Sekunden
const PODEST_HOEHE = 0.38;
const PODEST_ABSTAND = 1.55;   // so weit steht jedes Podest neben der Mitte
const SPIELERFARBEN = ['#e76f51', '#3a86c8'];
const KOENNEN = { flattern: 'kann flattern', hochsprung: 'springt extra hoch' };
const SPEICHER = 'entehase-lokal';

const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

export function createLobby({ el, figuren, aussehen, host, input, camera, spieler, istTv, onStart, onZurueck }) {
  const name = (art) => (figuren[art] && figuren[art].name) || art;
  const standardLook = () => ({ ente: aussehen.standard('ente'), hase: aussehen.standard('hase') });
  const neu = (platz) => ({
    platz, art: null,      // art: 'handy' | 'lokal' | null (spielt nicht mit)
    ansicht: ARTEN[platz], // welche Figur dieser Mitspieler gerade ansieht
    figur: null,           // welche er genommen hat
    look: standardLook(),  // Aussehen je Figur: { skin, acc }
    bereit: false,
    g: 0,                  // letzter verarbeiteter Wunsch des Handys (siehe net.js)
  });
  const tn = [neu(0), neu(1)];
  let offen = false;
  let gewuenscht = 1;      // so viele sollen mitspielen (vom Startbildschirm), Handys zählen immer
  let countdown = 0;       // Sekunden bis zum Start, 0 = läuft nicht
  let gezeigteZahl = 0;
  let zuletzt = 0;

  const dabei = () => tn.filter((t) => t.art);
  // Hat ein anderer Mitspieler diese Figur? Liefert seinen Platz oder -1.
  function besetztVon(art, ausser) {
    const t = tn.find((x) => x.art && x !== ausser && x.figur === art);
    return t ? t.platz : -1;
  }

  // ---------- Regeln ----------
  function schaue(t, art) {
    if (!t.bereit && ARTEN.includes(art)) t.ansicht = art;
  }
  function nimm(t, art) {
    if (t.bereit || !ARTEN.includes(art)) return false;
    if (t.figur === art) return true;
    if (besetztVon(art, t) >= 0) return false;
    t.figur = art;
    t.ansicht = art;
    spieler[art].stauchung = 0.3; // kleiner Hüpfer: "Die gehört jetzt mir"
    return true;
  }
  function gibFrei(t) {
    if (!t.bereit) t.figur = null;
  }
  function kleide(t, art, wunsch) {
    if (!t.bereit && ARTEN.includes(art)) t.look[art] = aussehen.pruefe(art, wunsch, t.look[art]);
  }
  function setzeBereit(t, an) {
    if (an && !t.figur) return;
    t.bereit = !!an;
    if (an && t.art === 'lokal') merkeLokal();
    // Der Nächste am Pult schaut gleich auf eine Figur, die noch zu haben ist
    for (const x of tn) {
      if (x.art === 'lokal' && !x.figur && besetztVon(x.ansicht, x) >= 0) x.ansicht = x.ansicht === 'ente' ? 'hase' : 'ente';
    }
  }

  // ---------- Wer spielt mit? ----------
  // Die letzte Wahl am Gerät selbst merkt sich das Gerät (wie das Handy seine eigene).
  function merkeLokal() {
    try {
      localStorage.setItem(SPEICHER, JSON.stringify(tn.map((t) => (t.art === 'lokal' ? { figur: t.figur, look: t.look } : null))));
    } catch (e) { /* egal */ }
  }
  function vorschlag(t, wahl) {
    Object.assign(t, neu(t.platz));
    if (!wahl || typeof wahl !== 'object') return;
    if (ARTEN.includes(wahl.figur)) t.ansicht = wahl.figur;
    for (const art of ARTEN) if (wahl.look && wahl.look[art]) t.look[art] = aussehen.pruefe(art, wahl.look[art], t.look[art]);
  }

  function ordne() {
    const istHandy = [0, 1].map((i) => !!host.plaetze[i].conn);
    let lokale = Math.max(0, gewuenscht - istHandy.filter(Boolean).length);
    for (let i = 0; i < 2; i++) {
      const t = tn[i];
      const art = istHandy[i] ? 'handy' : lokale > 0 ? 'lokal' : null;
      if (art === 'lokal') lokale--;
      if (art === t.art) continue;
      if (art === 'lokal') {
        let alt = null;
        try { alt = (JSON.parse(localStorage.getItem(SPEICHER) || '[]') || [])[i]; } catch (e) { /* egal */ }
        vorschlag(t, alt);
      }
      // Wer geht oder neu kommt, hält keine Figur fest und ist nicht bereit
      if (art !== 'handy') t.figur = null;
      t.bereit = false;
      t.art = art;
    }
    // Sicherheitsnetz: nie dieselbe Figur zweimal
    if (tn[0].art && tn[1].art && tn[0].figur && tn[0].figur === tn[1].figur) tn[1].figur = null;
  }

  // ---------- Bühne in der 3D-Welt ----------
  // Die Szene gehört dem gerade geladenen Level: setzeBuehne() stellt die Podeste dort hin.
  const mitte = { x: 0, y: 0, z: 0 }, ort = { ente: -PODEST_ABSTAND, hase: PODEST_ABSTAND };
  const podestTeile = [];
  for (const art of ARTEN) {
    const x = ort[art], y = 0, z = 0;
    podestTeile.push(
      teil(new THREE.CylinderGeometry(0.8, 0.9, PODEST_HOEHE, 20), '#fff4d6', { pos: [x, y + PODEST_HOEHE / 2, z] }),
      teil(new THREE.CylinderGeometry(0.905, 0.905, 0.07, 20), '#e76f51', { pos: [x, y + 0.06, z] }),
      teil(new THREE.CylinderGeometry(0.62, 0.62, 0.02, 20), '#ffe9a8', { pos: [x, y + PODEST_HOEHE + 0.005, z] }),
    );
  }
  const podeste = new THREE.Mesh(merge(podestTeile), figurenMaterial); // beide Podeste: ein Draw Call
  podeste.name = 'podeste';
  podeste.visible = false;
  podeste.userData.geteilt = true; // bleibt beim Levelwechsel erhalten (welt.js, entsorge)
  function setzeBuehne(scene, welt) {
    const p = welt.level.podest || [(welt.start.ente.x + welt.start.hase.x) / 2, welt.start.ente.z];
    mitte.x = p[0]; mitte.z = p[1]; mitte.y = welt.hoeheBei(p[0], p[1]);
    ort.ente = mitte.x - PODEST_ABSTAND; ort.hase = mitte.x + PODEST_ABSTAND;
    podeste.position.set(mitte.x, mitte.y, mitte.z);
    scene.add(podeste);
  }
  const drehung = { ente: 0.5, hase: -0.5 };
  const v = new THREE.Vector3();

  // ---------- Anzeige (HTML über dem Bild) ----------
  el.innerHTML =
    '<h1>Wer spielt wen?</h1>' +
    '<div id="lobbyunter"></div>' +
    '<button id="lobbyzurueck" class="kleinknopf">‹ Zurück</button>' +
    // über jeder Figur: Name, Fähigkeit, gewähltes Aussehen und wer sie ansieht oder hat
    ARTEN.map((art) => '<div class="schild" data-figur="' + art + '"><button class="figurkarte"><div><b></b><small></small></div><span></span></button><div class="marken"></div></div>').join('') +
    '<div id="pult" hidden></div>' +
    '<div id="lobbyhandy"><canvas id="lobbyqr" width="10" height="10"></canvas><div><b>Handy als Controller</b><br>QR-Code scannen<br>Raum <b id="lobbyraum"></b></div></div>' +
    '<div id="countdown" hidden></div>';
  const unter = el.querySelector('#lobbyunter');
  const pult = el.querySelector('#pult');
  const handyEcke = el.querySelector('#lobbyhandy');
  const zahlEl = el.querySelector('#countdown');
  const schilder = {}, karten = {}, marken = {};
  for (const art of ARTEN) {
    schilder[art] = el.querySelector('.schild[data-figur="' + art + '"]');
    karten[art] = schilder[art].querySelector('.figurkarte');
    marken[art] = schilder[art].querySelector('.marken');
    karten[art].querySelector('b').textContent = name(art);
    karten[art].querySelector('small').textContent = KOENNEN[figuren[art] && figuren[art].besonderheit] || '';
    karten[art].addEventListener('click', (e) => { e.currentTarget.blur(); const t = amPult(); if (t && !t.bereit) tu(t, 'nimm', art); });
  }
  el.querySelector('#lobbyzurueck').addEventListener('click', (e) => { e.currentTarget.blur(); zurueck(); });
  pult.addEventListener('click', (e) => {
    const b = e.target.closest('[data-akt]');
    const t = amPult();
    if (!b || !t) return;
    tu(t, b.dataset.akt, b.dataset.k);
  });
  let qrFuer = '';

  // ---------- Pult: Wahl am Gerät selbst (Maus, Tastatur, Gamepad) ----------
  // Wo die Tastatur gerade steht. Zeilen: 0 Farbe, 1 Accessoire, 2 "Bereit", 3 "Andere Figur"
  const zeiger = { zeile: 0, skin: 0, acc: 0 };
  let hinweis = '';
  let warX = 0, warY = 0, warJa = true, warZur = true;

  // Wer ist am Pult dran? Der erste Spieler am Gerät, der noch nicht bereit ist, sonst der letzte.
  function amPult() {
    const lokale = tn.filter((t) => t.art === 'lokal');
    return lokale.find((t) => !t.bereit) || lokale[lokale.length - 1] || null;
  }
  const accListe = (art) => [null].concat(aussehen.accessoiresFuer(art)); // null = "Ohne"

  function zeigerAufWahl(t) {
    zeiger.zeile = 0;
    zeiger.skin = Math.max(0, aussehen.skinsFuer(t.figur).findIndex((s) => s.kennung === t.look[t.figur].skin));
    zeiger.acc = Math.max(0, accListe(t.figur).findIndex((a) => (a ? a.kennung : '') === t.look[t.figur].acc));
  }

  // Eine Handlung am Pult, egal ob per Klick oder Taste
  function tu(t, akt, k) {
    hinweis = '';
    if (akt === 'nimm') {
      schaue(t, k);
      if (nimm(t, k)) zeigerAufWahl(t);
      else if (!t.bereit) hinweis = name(k) + ' ist schon vergeben.';
    } else if (akt === 'skin' && t.figur) {
      const liste = aussehen.skinsFuer(t.figur), i = liste.findIndex((s) => s.kennung === k);
      if (i < 0) return;
      zeiger.zeile = 0; zeiger.skin = i;
      if (aussehen.istFrei(liste[i])) kleide(t, t.figur, { skin: k });
      else hinweis = '🔒 ' + aussehen.hinweis(liste[i]);
    } else if (akt === 'acc' && t.figur) {
      const liste = accListe(t.figur), i = liste.findIndex((a) => (a ? a.kennung : '') === k);
      if (i < 0) return;
      zeiger.zeile = 1; zeiger.acc = i;
      if (!liste[i] || aussehen.istFrei(liste[i])) kleide(t, t.figur, { acc: k });
      else hinweis = '🔒 ' + aussehen.hinweis(liste[i]);
    } else if (akt === 'bereit') {
      setzeBereit(t, true);
    } else if (akt === 'frei') {
      gibFrei(t);
    } else if (akt === 'dochnicht') {
      setzeBereit(t, false);
      if (t.figur) { zeigerAufWahl(t); zeiger.zeile = 2; }
    }
    geaendert();
  }

  // Einen Schritt zurück: Figur freigeben, den Spieler davor zurückholen, zuletzt zum Startbildschirm
  function zurueck() {
    const t = amPult();
    hinweis = '';
    if (t && t.bereit) setzeBereit(t, false);
    else if (t && t.figur) gibFrei(t);
    else {
      const davor = t ? tn.find((x) => x.art === 'lokal' && x.bereit && x.platz < t.platz) : null;
      if (!davor) { onZurueck(); return; }
      setzeBereit(davor, false);
    }
    geaendert();
  }

  function chip(akt, k, text, { an, fokus, gesperrt, farbe } = {}) {
    return '<button class="chip' + (an ? ' an' : '') + (fokus ? ' fokus' : '') + (gesperrt ? ' gesperrt' : '') +
      '" data-akt="' + akt + '" data-k="' + esc(k) + '">' +
      (farbe ? '<i style="background:' + esc(farbe) + '"></i>' : '') + esc(text) + (gesperrt ? ' 🔒' : '') + '</button>';
  }

  function zeichnePult() {
    const t = amPult();
    pult.hidden = !t;
    if (!t) return;
    const tipp = hinweis || (istTv ? '' : 'Pfeiltasten und Enter, zurück mit E · oder mit der Maus');
    let h = '<div class="pultkopf"><b style="background:' + SPIELERFARBEN[t.platz] + '">Spieler ' + (t.platz + 1) + '</b>' +
      '<span' + (hinweis ? ' class="wichtig"' : '') + '>' + esc(tipp) + '</span></div>';
    if (t.bereit) {
      h += '<div class="pultzeile mitte"><span class="pulttext">' + esc(name(t.figur)) + ' ist bereit!</span>' +
        '<button class="pultknopf fokus" data-akt="dochnicht">Doch nicht</button></div>';
    } else if (!t.figur) {
      h += '<div class="pultzeile mitte"><span class="pulttext">Wer möchtest du sein?</span>';
      for (const art of ARTEN) {
        const weg = besetztVon(art, t) >= 0;
        h += '<button class="pultknopf' + (t.ansicht === art ? ' fokus' : '') + (weg ? ' gesperrt' : '') + '" data-akt="nimm" data-k="' + art + '">' +
          esc(name(art)) + (weg ? ' (vergeben)' : '') + '</button>';
      }
      h += '</div>';
    } else {
      const look = t.look[t.figur];
      h += '<div class="pultwahl"><div class="pultlinks"><div class="pultzeile"><span class="pultname">Farbe</span>';
      aussehen.skinsFuer(t.figur).forEach((s, i) => {
        h += chip('skin', s.kennung, s.name, { an: look.skin === s.kennung, fokus: zeiger.zeile === 0 && zeiger.skin === i, gesperrt: !aussehen.istFrei(s), farbe: s.kopffarbe || s.farbe });
      });
      h += '</div><div class="pultzeile"><span class="pultname">Accessoire</span>';
      accListe(t.figur).forEach((a, i) => {
        h += chip('acc', a ? a.kennung : '', a ? a.name : 'Ohne', { an: look.acc === (a ? a.kennung : ''), fokus: zeiger.zeile === 1 && zeiger.acc === i, gesperrt: !!a && !aussehen.istFrei(a), farbe: a && a.farbe });
      });
      h += '</div></div><div class="pultrechts">' +
        '<button class="pultknopf gruen' + (zeiger.zeile === 2 ? ' fokus' : '') + '" data-akt="bereit">Bereit</button>' +
        '<button class="pultknopf blass klein' + (zeiger.zeile === 3 ? ' fokus' : '') + '" data-akt="frei">Andere Figur</button></div></div>';
    }
    pult.innerHTML = h; passeHoehe(pult, 0.46);
  }

  function zeichne() {
    const alle = dabei();
    // Jede Figur zeigt das Aussehen dessen, der sie hat, sonst dessen, der sie gerade ansieht
    for (const art of ARTEN) {
      const hat = alle.find((t) => t.figur === art);
      const schaut = alle.filter((t) => !t.figur && t.ansicht === art);
      const wer = hat || schaut[0];
      const look = wer ? wer.look[art] : aussehen.standard(art);
      aussehen.wendeAn(spieler[art], look);
      let h = '';
      for (const t of hat ? [hat] : schaut) {
        h += '<span class="marke' + (t === hat ? ' hat' : '') + '" style="--farbe:' + SPIELERFARBEN[t.platz] + '">Spieler ' + (t.platz + 1) +
          (t.bereit ? ' ✓' : t === hat ? '' : ' schaut') + '</span>';
      }
      marken[art].innerHTML = h;
      karten[art].querySelector('span').textContent = aussehen.beschreibe(art, look);
      karten[art].classList.toggle('vergeben', !!hat);
      karten[art].style.setProperty('--farbe', hat ? SPIELERFARBEN[hat.platz] : 'transparent');
    }
    const stumm = alle.find((t) => t.art === 'handy' && !host.verbunden(t.platz));
    const nurHandys = alle.length > 0 && alle.every((t) => t.art === 'handy');
    unter.textContent = countdown > 0 ? 'Alle bereit. Gleich geht es los!'
      : stumm ? 'Das Handy von Spieler ' + (stumm.platz + 1) + ' ist gerade nicht erreichbar.'
        : alle.length > 1 ? 'Zu zweit gibt es jede Figur nur einmal. Wer zuerst nimmt, hat sie.'
          : nurHandys ? 'Such dir auf dem Handy eine Figur aus.' : 'Such dir eine Figur aus.';
    zeichnePult();
    handyEcke.hidden = !!host.plaetze[0].conn && !!host.plaetze[1].conn;
    const adresse = host.padAdresse();
    if (adresse !== qrFuer) {
      qrFuer = adresse;
      zeichneQr(el.querySelector('#lobbyqr'), adresse);
      el.querySelector('#lobbyraum').textContent = host.code;
    }
  }

  function geaendert() {
    if (offen) zeichne();
    host.standGeaendert();
  }

  // Setzt ein Element über einen Punkt der Welt (die Lobby-Kamera bewegt sich leicht)
  function haenge(element, x, y, z) {
    v.set(x, y, z).project(camera);
    element.style.left = ((v.x * 0.5 + 0.5) * 100).toFixed(2) + '%';
    element.style.top = ((-v.y * 0.5 + 0.5) * 100).toFixed(2) + '%';
  }

  function los() {
    const zuordnung = dabei().map((t) => ({ platz: t.platz, figur: t.figur, look: Object.assign({}, t.look[t.figur]) }));
    for (const t of tn) t.bereit = false; // beim nächsten Besuch der Lobby bestätigt jeder neu
    countdown = 0;
    onStart(zuordnung);
  }

  const lobby = {
    get offen() { return offen; },
    get countdown() { return countdown; },
    teilnehmer: dabei,
    setzeBuehne,

    // anzahl: so viele sollen mitspielen (1 oder 2). Weglassen = wie beim letzten Mal.
    oeffne(anzahl) {
      if (anzahl === 1 || anzahl === 2) gewuenscht = anzahl;
      offen = true;
      el.hidden = false;
      podeste.visible = true;
      countdown = 0; gezeigteZahl = 0; zahlEl.hidden = true;
      warJa = true; warZur = true; warX = 0; warY = 0;
      hinweis = '';
      zuletzt = performance.now();
      for (const t of tn) t.bereit = false;
      ordne();
      const t = amPult();
      if (t && t.figur) zeigerAufWahl(t);
      geaendert();
    },

    schliesse() {
      offen = false;
      el.hidden = true;
      podeste.visible = false;
      countdown = 0;
    },

    // Ein Handy ist gekommen oder gegangen
    geraeteGeaendert() {
      // Im laufenden Spiel bleibt alles, wie es gewählt wurde: Ein Handy, das kurz weg war, hat danach
      // in der Figurenwahl noch seine Figur. Neu geordnet wird erst, wenn die Figurenwahl wieder aufgeht.
      if (!offen) return;
      ordne();
      geaendert();
    },

    // Nach einem Levelwechsel (main.js lädt die Seite neu): Die Wahl aus dem Level davor gilt weiter,
    // damit in der Figurenwahl jeder noch seine Figur hat. handys[platz]: dort saß ein Handy,
    // es verbindet sich gleich wieder.
    uebernimm(zuordnung, handys) {
      for (const z of zuordnung) {
        const t = tn[z.platz];
        Object.assign(t, neu(z.platz));
        t.art = handys && handys[z.platz] ? 'handy' : 'lokal';
        t.figur = z.figur;
        t.ansicht = z.figur;
        t.look[z.figur] = Object.assign({}, z.look);
      }
    },

    // Ein Handy meldet sich an. wahl: seine letzte Figurenwahl als Vorschlag.
    hallo(i, wahl, neuesGeraet) {
      const t = tn[i];
      if (neuesGeraet || t.art !== 'handy') vorschlag(t, wahl);
      t.g = 0;
    },

    // Wunsch eines Handys aus der Figurenwahl (Nachricht "wahl", siehe net.js)
    wunsch(i, d) {
      const t = tn[i];
      const n = +d.n || 0;
      if (t.art !== 'handy' || n <= t.g) return;
      t.g = n;
      if (!d.bereit) setzeBereit(t, false); // erst "Doch nicht", dann darf sich der Rest ändern
      if (!t.bereit) {
        schaue(t, d.ansicht);
        if (d.figur === null) gibFrei(t);
        else nimm(t, d.figur);
        if (d.look && typeof d.look === 'object') for (const art of ARTEN) if (d.look[art]) kleide(t, art, d.look[art]);
        if (d.bereit) setzeBereit(t, true);
      }
      geaendert();
    },

    // Außerhalb der Lobby: Wunsch nur abhaken, damit das Handy ihn nicht endlos wiederholt
    bestaetige(i, n) {
      if ((+n || 0) > tn[i].g) { tn[i].g = +n || 0; host.standGeaendert(); }
    },

    // Was ein Handy über die Figurenwahl wissen muss (geht als "stand" raus, siehe net.js)
    standFuer(i) {
      const t = tn[i];
      return {
        nr: i + 1, g: t.g, ansicht: t.ansicht, figur: t.figur, look: t.look, bereit: t.bereit,
        vergeben: { ente: besetztVon('ente', t), hase: besetztVon('hase', t) },
        zuZweit: dabei().length > 1,
        frei: aussehen.frei(),
        countdown: Math.ceil(countdown),
      };
    },

    // Einmal pro Bild, solange die Lobby offen ist: Tasten fürs Pult und der Countdown.
    update(jetzt) {
      const dt = Math.min(0.25, Math.max(0, (jetzt - zuletzt) / 1000));
      zuletzt = jetzt;

      const e = input.all;
      const sx = e.moveX > 0.5 ? 1 : e.moveX < -0.5 ? -1 : Math.abs(e.moveX) < 0.3 ? 0 : warX;
      const sy = e.moveY > 0.5 ? 1 : e.moveY < -0.5 ? -1 : Math.abs(e.moveY) < 0.3 ? 0 : warY;
      const dx = sx !== warX ? sx : 0, dy = sy !== warY ? sy : 0;
      const ja = e.jumpDruck || (e.jump && !warJa), zur = e.actionDruck || (e.action && !warZur);
      warX = sx; warY = sy; warJa = e.jump; warZur = e.action;
      const t = amPult();
      if (zur) zurueck();
      else if (t && t.bereit) {
        if (ja) tu(t, 'dochnicht');
      } else if (t && !t.figur) {
        if (dx) { schaue(t, t.ansicht === 'ente' ? 'hase' : 'ente'); hinweis = ''; geaendert(); }
        if (ja) tu(t, 'nimm', t.ansicht);
      } else if (t) {
        if (dy) { zeiger.zeile = Math.max(0, Math.min(3, zeiger.zeile - dy)); hinweis = ''; zeichnePult(); }
        if (dx && zeiger.zeile === 0) {
          const liste = aussehen.skinsFuer(t.figur);
          tu(t, 'skin', liste[(zeiger.skin + dx + liste.length) % liste.length].kennung);
        } else if (dx && zeiger.zeile === 1) {
          const liste = accListe(t.figur), a = liste[(zeiger.acc + dx + liste.length) % liste.length];
          tu(t, 'acc', a ? a.kennung : '');
        }
        if (ja && zeiger.zeile < 2) { zeiger.zeile++; zeichnePult(); }
        else if (ja) tu(t, zeiger.zeile === 2 ? 'bereit' : 'frei');
      }
      if (!offen) return; // "Zurück" hat die Lobby gerade verlassen

      // Countdown: läuft nur, solange alle bereit und erreichbar sind
      const alle = dabei();
      const bereit = alle.length > 0 && alle.every((x) => x.bereit && (x.art === 'lokal' || host.verbunden(x.platz)));
      if (!bereit) countdown = 0;
      else if (countdown === 0) countdown = COUNTDOWN;
      else {
        countdown -= dt;
        if (countdown <= 0) { los(); return; }
      }
      const zahl = Math.ceil(countdown);
      if (zahl !== gezeigteZahl) {
        gezeigteZahl = zahl;
        zahlEl.hidden = zahl === 0;
        zahlEl.textContent = zahl;
        zahlEl.classList.remove('tick'); void zahlEl.offsetWidth; zahlEl.classList.add('tick');
        geaendert();
      }
    },

    // Einmal pro Bild vor dem Zeichnen der Figuren: beide auf ihr Podest stellen und drehen.
    stelle(dt) {
      for (const art of ARTEN) {
        const s = spieler[art], b = s.body;
        const fest = tn.some((t) => t.art && t.figur === art && t.bereit); // wer bereit ist, schaut nach vorn
        if (fest) drehung[art] += (0 - Math.atan2(Math.sin(drehung[art]), Math.cos(drehung[art]))) * Math.min(1, dt * 8) ;
        else drehung[art] += dt * 0.8;
        b.x = ort[art]; b.y = mitte.y + PODEST_HOEHE; b.z = mitte.z;
        b.vx = 0; b.vy = 0; b.vz = 0; b.grounded = true;
        s.px = b.x; s.py = b.y; s.pz = b.z;
        s.blick = drehung[art];
        s.blinken = 0;
        s.modell.wurzel.visible = true;
      }
    },

    // Feste Kamera vor den Podesten, wiegt ganz leicht hin und her
    kamera(zeit) {
      camera.position.set(mitte.x + Math.sin(zeit * 0.35) * 0.18, mitte.y + 2.0, mitte.z + 5.4);
      camera.lookAt(mitte.x, mitte.y + 1.08, mitte.z);
      camera.updateMatrixWorld();
    },

    // Nach dem Zeichnen: die Schilder über die Köpfe der Figuren hängen
    schilder() {
      for (const art of ARTEN) haenge(schilder[art], ort[art], mitte.y + PODEST_HOEHE + spieler[art].modell.kopfHoehe + 0.1, mitte.z);
    },
  };
  return lobby;
}
