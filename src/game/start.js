// Startbildschirm: Titel, Anfangstext, "1 Spieler" oder "2 Spieler", QR-Code für die Handys.
// Von hier geht es in die Figurenwahl (lobby.js): per "Los geht's" oder von selbst, sobald sich
// ein Handy verbindet. Bedienbar per Mausklick auf große Knöpfe (Fernseher), Gamepad und Tastatur.

import { passeEin } from './anzeige.js';

export function zeichneQr(canvas, text) {
  if (!window.qrcode) return;
  const qr = window.qrcode(0, 'M');
  qr.addData(text);
  qr.make();
  const n = qr.getModuleCount(), rand = 3, px = 6;
  canvas.width = canvas.height = (n + rand * 2) * px;
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#fff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#000';
  for (let z = 0; z < n; z++) {
    for (let s = 0; s < n; s++) if (qr.isDark(z, s)) ctx.fillRect((s + rand) * px, (z + rand) * px, px, px);
  }
}

// onStart(anzahl): weiter zur Figurenwahl mit 1 oder 2 Spielern
export function createStart({ anfangstext, host, input, istTv, onStart }) {
  const el = document.getElementById('start');
  const karten = Array.from(el.querySelectorAll('.wahl'));
  const anzahlen = karten.map((k) => (k.dataset.anzahl === '2' ? 2 : 1));
  document.getElementById('anfangstext').textContent = anfangstext || '';
  if (istTv) document.getElementById('tastaturtipp').hidden = true;

  let wahl = 0;
  let offen = false;
  let warSprung = true, warSeite = 0;
  let qrFuer = '';

  function zeigeGeraete() {
    for (let i = 0; i < 2; i++) {
      const zeile = document.getElementById('geraet' + i);
      const da = host.verbunden(i);
      const pad = input.hatGamepad(i);
      zeile.textContent = !da && pad ? 'Spieler ' + (i + 1) + ': ' + input.padName(i) : 'Handy ' + (i + 1) + ': ' + (da ? 'verbunden' : 'noch nicht da');
      zeile.classList.toggle('da', da || pad);
    }
    const adresse = host.padAdresse();
    if (adresse !== qrFuer) {
      qrFuer = adresse;
      zeichneQr(document.getElementById('qr'), adresse);
      document.getElementById('raumcode').textContent = host.code;
      document.getElementById('padadresse').textContent = adresse.replace(/^https?:\/\//, '').replace(/\?.*$/, '');
    }
    const netz = document.getElementById('netzstatus');
    netz.textContent = host.status === 'bereit' ? '' : host.status === 'fehler' ? 'Handy-Verbindung nicht möglich (kein Internet?)' : 'Raum wird geöffnet…';
  }

  function waehle(i) {
    wahl = (i + karten.length) % karten.length;
    karten.forEach((k, j) => k.classList.toggle('gewaehlt', j === wahl));
  }

  function los() {
    if (offen) onStart(anzahlen[wahl]);
  }

  karten.forEach((k, i) => k.addEventListener('click', () => { waehle(i); k.blur(); }));
  document.getElementById('los').addEventListener('click', (e) => { e.currentTarget.blur(); los(); });

  return {
    anzahl: () => anzahlen[wahl],
    zeige(an) {
      offen = an;
      el.hidden = !an;
      if (an) { warSprung = true; warSeite = 0; waehle(wahl); zeigeGeraete(); passeEin(el); }
    },
    // Einmal pro Bild, solange der Startbildschirm offen ist.
    update() {
      const e = input.all;
      const seite = e.moveX > 0.5 ? 1 : e.moveX < -0.5 ? -1 : Math.abs(e.moveX) < 0.3 ? 0 : warSeite;
      if (seite !== 0 && seite !== warSeite) waehle(wahl + seite);
      warSeite = seite;
      if (e.jumpDruck || (e.jump && !warSprung)) los();
      warSprung = e.jump;
    },
    // Handys und Gamepads kommen und gehen: ab und zu neu anzeigen
    auffrischen() { if (offen) zeigeGeraete(); },
  };
}
