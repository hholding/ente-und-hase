// Startbildschirm: "1 Spieler" (Ente oder Hase) oder "2 Spieler" wählen, Handys verbinden, starten.
// Bedienbar per Mausklick auf große Knöpfe (Fernseher), per Handy-Controller, Gamepad und Tastatur.

function zeichneQr(canvas, text) {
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

export function createStart({ figuren, anfangstext, host, input, istTv, onStart }) {
  const el = document.getElementById('start');
  const karten = Array.from(el.querySelectorAll('.wahl'));
  const modi = karten.map((k) => k.dataset.modus); // 'ente', 'hase', '2'
  const nameEnte = (figuren.ente && figuren.ente.name) || 'Ente';
  const nameHase = (figuren.hase && figuren.hase.name) || 'Hase';
  const namen = { ente: nameEnte, hase: nameHase, 2: nameEnte + ' und ' + nameHase };
  karten.forEach((k) => { k.querySelector('b').textContent = namen[k.dataset.modus]; });
  document.getElementById('anfangstext').textContent = anfangstext || '';
  if (istTv) document.getElementById('tastaturtipp').hidden = true;

  let wahl = 0;
  let selbstGewaehlt = false;
  let offen = false;
  let warSprung = true, warSeite = 0;
  let qrFuer = '';

  function rolle(art) {
    const f = figuren[art] || {};
    return { figur: art, name: f.name || art, farbe: f.farbe || '#f2c14e' };
  }
  // Welche Figur steuert welches Handy? Allein hören alle Handys auf dieselbe Figur.
  function rollenFuer(modus) {
    if (modus === 'ente') return [rolle('ente'), rolle('ente')];
    if (modus === 'hase') return [rolle('hase'), rolle('hase')];
    return [rolle('ente'), rolle('hase')];
  }

  function zeigeWahl() {
    karten.forEach((k, i) => k.classList.toggle('gewaehlt', i === wahl));
    host.setRollen(rollenFuer(modi[wahl]));
    zeigeGeraete();
  }

  function zeigeGeraete() {
    const rollen = rollenFuer(modi[wahl]);
    for (let i = 0; i < 2; i++) {
      const zeile = document.getElementById('geraet' + i);
      const da = host.verbunden(i);
      const pad = input.hatGamepad(i);
      let text = 'Handy ' + (i + 1) + ' (' + rollen[i].name + '): ';
      text += da ? 'verbunden' : pad ? 'Controller erkannt' : 'noch nicht da';
      zeile.textContent = text;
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

  function waehle(i, vonHand) {
    wahl = (i + modi.length) % modi.length;
    if (vonHand) selbstGewaehlt = true;
    zeigeWahl();
  }

  function los() {
    if (!offen) return;
    onStart(modi[wahl]);
  }

  karten.forEach((k, i) => k.addEventListener('click', () => { waehle(i, true); k.blur(); }));
  document.getElementById('los').addEventListener('click', (e) => { e.currentTarget.blur(); los(); });

  host.onChange = () => {
    // Sind zwei Handys da und hat noch niemand gewählt, schlagen wir "2 Spieler" vor.
    if (offen && !selbstGewaehlt && host.verbunden(0) && host.verbunden(1)) wahl = modi.indexOf('2');
    if (offen) zeigeWahl();
  };

  return {
    rollenFuer,
    zeige(an) {
      offen = an;
      el.hidden = !an;
      if (an) { warSprung = true; warSeite = 0; zeigeWahl(); }
    },
    // Einmal pro Bild, solange der Startbildschirm offen ist.
    update() {
      const e = input.all;
      const seite = e.moveX > 0.5 ? 1 : e.moveX < -0.5 ? -1 : Math.abs(e.moveX) < 0.3 ? 0 : warSeite;
      if (seite !== 0 && seite !== warSeite) waehle(wahl + seite, true);
      warSeite = seite;
      if (e.jump && !warSprung) los();
      warSprung = e.jump;
    },
    // Gamepads tauchen ohne Ereignis auf: ab und zu neu anzeigen
    auffrischen() { if (offen) zeigeGeraete(); },
  };
}
