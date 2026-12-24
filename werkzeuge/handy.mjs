// Prüft das Handy als Controller, die Figurenwahl vom Handy aus und das geteilte Bild, ohne die öffentliche Vermittlung:
// Das Spiel und zwei echte Handy-Seiten (pad.html) laufen nebeneinander in einem Fenster. PeerJS ist durch eine kleine
// Leitung über postMessage ersetzt, alles andere ist echt, auch die Berührungen.
//   node werkzeuge/handy.mjs <ordner für Bilder>
import { starte, server, warte } from './browser.mjs';
const LEITUNG = `(() => {
  const post = (m) => window.parent.postMessage(m, '*'), zufall = () => Math.random().toString(36).slice(2), peers = new Map(), leitungen = new Map();
  class Sender { constructor() { this.h = {}; } on(e, f) { (this.h[e] = this.h[e] || []).push(f); return this; } ruf(e, a) { for (const f of (this.h[e] || []).slice()) f(a); } }
  class Leitung extends Sender {
    constructor(cid, seite) { super(); this.cid = cid; this.seite = seite; this.open = false; leitungen.set(cid + seite, this); }
    send(d) { if (this.open) post({ art: 'daten', cid: this.cid, an: this.seite === 'a' ? 'b' : 'a', d: JSON.parse(JSON.stringify(d)) }); }
    close() { if (!this.open) return; this.open = false; post({ art: 'zu', cid: this.cid, an: this.seite === 'a' ? 'b' : 'a' }); this.ruf('close'); }
  }
  window.Peer = class extends Sender {
    constructor(id) { super(); this.id = typeof id === 'string' ? id : zufall(); this.open = this.destroyed = this.disconnected = false; peers.set(this.id, this); setTimeout(() => { this.open = true; this.ruf('open', this.id); }, 60); }
    connect(ziel) { const c = new Leitung(zufall(), 'a'); post({ art: 'anruf', ziel, cid: c.cid }); return c; }
    reconnect() {} disconnect() {} destroy() { this.destroyed = true; peers.delete(this.id); }
  };
  addEventListener('pagehide', () => { for (const c of leitungen.values()) c.close(); });
  addEventListener('message', async (e) => {
    const m = e.data || {}, c = leitungen.get(m.cid + m.an);
    if (m.art === 'anruf' && peers.has(m.ziel)) { const n = new Leitung(m.cid, 'b'); peers.get(m.ziel).ruf('connection', n); n.open = true; n.ruf('open'); post({ art: 'steht', cid: m.cid, an: 'a' }); }
    else if (m.art === 'steht' && c) { c.open = true; c.ruf('open'); }
    else if (m.art === 'daten' && c) c.ruf('data', m.d);
    else if (m.art === 'zu' && c && c.open) { c.open = false; c.ruf('close'); }
    else if (m.art === 'frage') { let r; try { r = await (0, eval)(m.code); } catch (f) { r = 'FEHLER ' + f.message; } window.parent.postMessage({ art: 'antwort', nr: m.nr, r }, '*'); }
  });
})();`;
const HUELLE = `<!doctype html><meta charset="utf-8"><style>body{margin:0;background:#222}iframe{position:absolute;border:0}</style><script>
  addEventListener('message', (e) => { if (e.data.art === 'antwort') { offen.get(e.data.nr)(e.data.r); return; } for (const f of document.querySelectorAll('iframe')) if (f.contentWindow !== e.source) f.contentWindow.postMessage(e.data, '*'); });
  const offen = new Map(); let nr = 0;
  window.frage = (i, code) => new Promise((r) => { offen.set(++nr, r); document.getElementById('f' + i).contentWindow.postMessage({ art: 'frage', nr, code }, '*'); });
  window.rahmen = (i, url, x, y, b, h) => { let f = document.getElementById('f' + i); if (!f) { f = document.createElement('iframe'); f.id = 'f' + i; f.allow = 'autoplay; fullscreen; screen-wake-lock'; document.body.append(f); } f.style.cssText = 'left:' + x + 'px;top:' + y + 'px;width:' + b + 'px;height:' + h + 'px'; f.src = url; };
</script>`;
const ordner = process.argv[2] || '.', ersatz = { '/vendor/peerjs.min.js': LEITUNG, '/huelle.html': HUELLE, '/favicon.ico': '' };
// Jedes Handy bekommt einen eigenen Port und damit einen eigenen Speicher, wie zwei echte Geräte
const pads = [await server(ersatz), await server(ersatz)], t = await starte({ breite: 1280, hoehe: 1080, ersatz }); let schlecht = 0;
const PAD = [{ x: 0, y: 730, b: 630, h: 340 }, { x: 650, y: 730, b: 630, h: 340 }];
const pruefe = (gut, was) => { if (!gut) schlecht++; console.log((gut ? 'ok    ' : 'FEHLT ') + was); };
const S = (a) => t.js(`(() => { const S = document.getElementById('f0').contentWindow.__spiel; return ${a}; })()`);
const wartS = (a, ms = 15000) => t.bis(`(() => { const w = document.getElementById('f0').contentWindow, S = w && w.__spiel; return !!S && (${a}); })()`, ms);
const pad = (i, code) => t.js(`frage(${i + 1}, ${JSON.stringify(code)})`);
const mitte = async (i, id) => { const r = await pad(i, `(() => { const e = document.getElementById('${id}'); e.scrollIntoView({ block: 'nearest' }); const r = e.getBoundingClientRect(); return [r.left + r.width / 2, r.top + r.height / 2]; })()`); return { x: PAD[i].x + r[0], y: PAD[i].y + r[1] }; };
const finger = new Map(); // id -> Punkt; CDP will immer alle liegenden Finger
const beruehre = (type) => t.cdp('Input.dispatchTouchEvent', { type, touchPoints: type === 'touchEnd' && !finger.size ? [] : [...finger].map(([id, p]) => ({ x: p.x, y: p.y, id })) });
async function runter(id, p) { finger.set(id, p); await beruehre('touchStart'); }
async function hoch(id) { finger.delete(id); await beruehre('touchEnd'); }
async function tippe(i, id, ms = 90) { await runter(9, await mitte(i, id)); await warte(ms); await hoch(9); await warte(120); }
async function stick(i, dx, dy, ms) { const p = await mitte(i, 'basis'); await runter(i, p); finger.set(i, { x: p.x + dx * 60, y: p.y - dy * 60 }); await beruehre('touchMove'); await warte(ms); }
// Zweiter Daumen zugleich: Der Testbrowser schickt einen zweiten Finger nicht in ein anderes Fenster. Deshalb löst ihn die Handy-Seite selbst aus.
const daumen = (i, art, dx = 0, dy = 0) => pad(i, `(() => { const b = document.getElementById('basis'), r = b.getBoundingClientRect(), T = new Touch({ identifier: 77, target: b, clientX: r.left + r.width / 2 + ${dx * 60}, clientY: r.top + r.height / 2 - ${dy * 60} }), an = '${art}' !== 'touchend'; b.dispatchEvent(new TouchEvent('${art}', { bubbles: true, cancelable: true, touches: an ? [T] : [], targetTouches: an ? [T] : [], changedTouches: [T] })); return 1; })()`);
try {
  await t.cdp('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
  await t.oeffne('/huelle.html'); await t.js(`rahmen(0, '/?test=1&stufe=tv', 0, 0, 1280, 720), 1`); await wartS(`S.zustand() === 'start'`, 40000);
  const code = await S('S.host.code'); pruefe(/^[A-Z]{4}$/.test(code), 'Raumcode ' + code);
  for (const i of [0, 1]) await t.js(`rahmen(${i + 1}, '${pads[i].url}/pad.html?room=${code}', ${PAD[i].x}, ${PAD[i].y}, ${PAD[i].b}, ${PAD[i].h}), 1`);
  await wartS('S.host.plaetze.filter((p) => p.conn).length === 2'); pruefe(true, 'Zwei Handys verbunden'); await warte(600); await t.bild(ordner + '/handy-1-start.jpg');
  if (await S(`S.zustand()`) === 'start') { await t.js(`(() => { const d = document.getElementById('f0').contentWindow.document; d.querySelectorAll('#wahlreihe button')[1].click(); d.getElementById('los').click(); return 1; })()`); }
  await wartS(`S.zustand() === 'lobby'`); await warte(800); await t.bild(ordner + '/handy-2-figurenwahl.jpg');
  const sicht = (i) => pad(i, `[...document.querySelectorAll('#lobby .lteil.offen')].map((e) => e.id).join()`);
  pruefe(await sicht(0) === 'lfigur', 'Handy 1 zeigt die Figurenwahl (' + await sicht(0) + ')');
  pruefe(await pad(0, `document.getElementById('lnimm').getBoundingClientRect().bottom <= innerHeight`), 'Knopf "Nehme ich" ist quer ohne Scrollen zu sehen'); await tippe(0, 'lnimm'); await warte(500); const a = await pad(0, `document.getElementById('ldutext').textContent`); await t.bild(ordner + '/handy-3-farbe.jpg'); pruefe(await sicht(0) === 'llook', 'Handy 1 hat gewählt: ' + a);
  await tippe(1, 'lnimm'); await warte(500); if (await sicht(1) === 'lfigur') { await tippe(1, 'lvor'); await warte(300); await tippe(1, 'lnimm'); await warte(500); }
  const b = await pad(1, `document.getElementById('ldutext').textContent`); pruefe(await sicht(1) === 'llook' && a !== b, 'Handy 2 hat die andere Figur: ' + b);
  await tippe(0, 'lbereit'); await tippe(1, 'lbereit'); await wartS(`S.zustand() !== 'lobby'`, 12000); await warte(600); pruefe(await S('S.zustand()') === 'menue', 'Beide bereit, Spielstand-Wahl offen'); await t.bild(ordner + '/handy-4-spielstand.jpg');
  await tippe(0, 'springen'); await wartS(`S.zustand() === 'spiel'`); pruefe(true, 'Handy wählt den Spielstand');
  for (let i = 0; i < 70 && await S('!!(S.k && S.k.szene)'); i++) { await tippe(0, 'springen', 60); await warte(150); } pruefe(!await S('!!S.k.szene'), 'Szenen lassen sich vom Handy überspringen'); await warte(1600); await wartS('!S.app.blickt()', 12000).catch(() => {});
  const ort = () => S('S.aktive.map((x) => { const b = x.spieler.body; return [b.x, b.y, b.z]; })'); let vor = await ort();
  await stick(0, -1, 0, 1200); let nach = await ort(); pruefe(nach[0][0] < vor[0][0] - 2 && Math.abs(nach[1][0] - vor[1][0]) < 0.5, 'Stick von Handy 1 bewegt nur seine Figur'); vor = nach;
  await daumen(1, 'touchstart'); await daumen(1, 'touchmove', 1, 0); await warte(1900); nach = await ort(); pruefe(nach[1][0] > vor[1][0] + 2, 'Stick von Handy 2 bewegt die andere, beide zugleich'); await warte(900);
  pruefe(await S('S.teilung.anteil') > 0.9, 'Bild ist geteilt'); await t.bild(ordner + '/handy-5-geteilt.jpg'); await hoch(0); await daumen(1, 'touchend'); await warte(300);
  pruefe(await S('S.aktive.every((x) => Math.hypot(x.spieler.body.vx, x.spieler.body.vz) < 1)'), 'Loslassen hält beide an');
  await runter(9, await mitte(1, 'springen')); await warte(160); const y = (await ort())[1][1]; await hoch(9); pruefe(y > nach[1][1] + 0.4, 'Springen vom Handy'); await warte(900);
  await runter(9, await mitte(0, 'ducken')); await warte(250); pruefe(await S('!!S.aktive[0].eingabe.duck'), 'Ducken vom Handy'); await hoch(9);
  await runter(9, await mitte(0, 'camL')); await warte(250); pruefe(Math.abs(await S('S.aktive[0].eingabe.camX')) > 0.5, 'Kamera vom Handy'); await hoch(9);
  const druck = await S('S.host.plaetze[0].zaehler.slice()'); await tippe(0, 'aktion'); await tippe(0, 'wechsel'); const dr2 = await S('S.host.plaetze[0].zaehler.slice()'); pruefe(dr2.filter((v, i) => v !== druck[i]).length >= 2, 'Aktion und Wechseln kommen an');
  await tippe(1, 'pause'); await wartS(`S.zustand() === 'pause'`, 4000); await warte(400); await t.bild(ordner + '/handy-6-pause.jpg'); pruefe(true, 'Pause vom Handy'); await tippe(1, 'pause'); await wartS(`S.zustand() === 'spiel'`, 4000).catch(() => {}); if (await S('S.zustand()') === 'pause') await tippe(1, 'springen'); await warte(400); pruefe(await S('S.zustand()') === 'spiel', 'Weiter vom Handy');
  const wer = await S('S.aktive[1].spieler.art'); await pad(1, 'setTimeout(() => location.reload(), 50), 1'); await warte(2500); await wartS('S.host.plaetze.filter((p) => p.conn).length === 2'); await warte(800); vor = await ort(); await stick(1, 0, -1, 900); await hoch(1); nach = await ort();
  pruefe(await S('S.aktive[1].spieler.art') === wer && Math.hypot(nach[1][0] - vor[1][0], nach[1][2] - vor[1][2]) > 1.5, 'Handy 2 neu geladen: bekommt seinen Platz zurück und steuert weiter'); await t.bild(ordner + '/handy-7-wieder-da.jpg');
} catch (e) { schlecht++; console.log('ABBRUCH', String(e.message).slice(0, 500)); await t.bild(ordner + '/handy-abbruch.jpg').catch(() => {}); }
finally { console.log(schlecht ? schlecht + ' Punkte fehlen' : 'Handys, Figurenwahl und geteiltes Bild gehen', '· Konsolenfehler: ' + t.fehler.length); for (const f of t.fehler.slice(0, 5)) console.log('  ', f.slice(0, 400)); await t.ende(); for (const p of pads) p.ende(); process.exit(schlecht ? 1 : 0); }
