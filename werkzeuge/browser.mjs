// Testhelfer: kleiner Webserver plus unsichtbarer Edge (oder Chrome), gesteuert über das DevTools-Protokoll.
// Keine Abhängigkeiten, läuft mit Node ab Version 22. Die öffentliche Handy-Vermittlung (0.peerjs.com) ist
// immer gesperrt, damit Tests dort nie anklopfen (siehe AGENTS.md).
//   const t = await starte({ breite: 1280, hoehe: 720 });
//   await t.oeffne('/?debug=1'); await t.js('1 + 1'); await t.bild('datei.png'); await t.ende();
import http from 'node:http';
import { readFile, writeFile, mkdir, rm, readdir, stat } from 'node:fs/promises';
import { existsSync, rmSync, readFileSync } from 'node:fs';
import { spawn, execFile } from 'node:child_process';
import path from 'node:path';
import os from 'node:os';
import { fileURLToPath } from 'node:url';

// EH_WURZEL: einen anderen Stand des Repos ausliefern (Vorher-Bilder). EH_GPU=stark: die starke Grafikkarte nehmen. EH_FREI=1: ohne Bildraten-Grenze.
export const WURZEL = process.env.EH_WURZEL ? path.resolve(process.env.EH_WURZEL) : path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const ARTEN = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript; charset=utf-8', '.mjs': 'text/javascript; charset=utf-8', '.css': 'text/css; charset=utf-8', '.json': 'application/json; charset=utf-8', '.png': 'image/png', '.jpg': 'image/jpeg', '.svg': 'image/svg+xml', '.md': 'text/plain; charset=utf-8', '.ogg': 'audio/ogg', '.mp3': 'audio/mpeg' };
const BROWSER = [
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  '/usr/bin/chromium', '/usr/bin/google-chrome',
];

export const warte = (ms) => new Promise((r) => setTimeout(r, ms));

// ersatz: { '/pfad': 'Inhalt' } liefert statt der Datei diesen Text (für nachgebaute Teile wie die Handy-Leitung)
export async function server(ersatz = {}) {
  const s = http.createServer(async (req, res) => {
    try {
      let p = decodeURIComponent(new URL(req.url, 'http://x').pathname);
      if (p.endsWith('/')) p += 'index.html';
      if (ersatz[p] !== undefined) { res.writeHead(200, { 'content-type': ARTEN[path.extname(p)] || 'text/plain', 'cache-control': 'no-store' }); res.end(ersatz[p]); return; }
      const datei = path.join(WURZEL, p);
      if (!datei.startsWith(WURZEL)) throw new Error('außerhalb');
      const inhalt = await readFile(datei);
      res.writeHead(200, { 'content-type': ARTEN[path.extname(datei)] || 'application/octet-stream', 'cache-control': 'no-store' });
      res.end(inhalt);
    } catch (e) { res.writeHead(404); res.end('fehlt'); }
  });
  await new Promise((r) => s.listen(0, '127.0.0.1', r));
  return { url: 'http://127.0.0.1:' + s.address().port, ende: () => s.close() };
}

// Mehrere Agenten testen gleichzeitig. Wer Bildraten misst ({ messung: true } oder EH_MESSUNG=1), hat den Rechner für sich:
// Die Messung wartet, bis alle anderen Testbrowser fertig sind, und neue Tests warten, bis die Messung vorbei ist.
const LAEUFT = path.join(os.tmpdir(), 'entehase-laeuft'), MESSUNG = path.join(LAEUFT, 'messung');
const lebt = (pid) => { try { process.kill(pid, 0); return true; } catch (e) { return e.code === 'EPERM'; } };
async function melde(messung) {
  await mkdir(LAEUFT, { recursive: true });
  for (;;) {
    let pid = 0; try { pid = +(await readFile(MESSUNG, 'utf8')); } catch (e) { /* keine Messung */ }
    if (pid && pid !== process.pid && lebt(pid)) { await warte(1000); continue; }
    if (!messung || pid === process.pid) break;
    if (pid) await rm(MESSUNG, { force: true });
    try { await writeFile(MESSUNG, String(process.pid), { flag: 'wx' }); break; } catch (e) { await warte(500); }
  }
  if (messung) for (;;) { const da = []; for (const n of await readdir(LAEUFT)) if (+n && +n !== process.pid && lebt(+n)) try { if (Date.now() - (await stat(path.join(LAEUFT, n))).mtimeMs < 7200000) da.push(n); } catch (e) { /* gerade weg */ } // älter als 2 Stunden: Rest eines alten Laufs, die Nummer gehört längst einem anderen Programm
    if (!da.length) break; await warte(1000); }
  await writeFile(path.join(LAEUFT, String(process.pid)), '');
}
process.on('exit', () => { for (const f of [path.join(LAEUFT, String(process.pid))]) try { rmSync(f, { force: true }); } catch (e) { /* egal */ } try { if (+readFileSync(MESSUNG, 'utf8') === process.pid) rmSync(MESSUNG, { force: true }); } catch (e) { /* keine Messung */ } });

export async function starte({ breite = 1280, hoehe = 720, gpu = true, sichtbar = false, messung = process.env.EH_MESSUNG === '1', ersatz = {} } = {}) {
  await melde(messung);
  const exe = BROWSER.find((b) => existsSync(b));
  if (!exe) throw new Error('Kein Edge oder Chrome gefunden');
  const srv = await server(ersatz);
  const profil = path.join(os.tmpdir(), 'entehase-test-' + process.pid + '-' + Math.floor(Math.random() * 1e6));
  await mkdir(profil, { recursive: true });
  const proc = spawn(exe, [
    ...(sichtbar ? [] : ['--headless=new']), '--remote-debugging-port=0', '--user-data-dir=' + profil,
    '--no-first-run', '--no-default-browser-check', '--disable-extensions', '--mute-audio', '--autoplay-policy=no-user-gesture-required',
    '--disable-background-timer-throttling', '--disable-renderer-backgrounding', '--disable-backgrounding-occluded-windows',
    ...(process.env.EH_GPU === 'stark' ? ['--force_high_performance_gpu'] : []), ...(process.env.EH_FREI === '1' ? ['--disable-frame-rate-limit', '--disable-gpu-vsync'] : []),
    ...(gpu ? ['--enable-gpu', '--ignore-gpu-blocklist', '--use-angle=d3d11'] : []),
    `--window-size=${breite},${hoehe}`, 'about:blank',
  ], { stdio: 'ignore' });
  let port = 0;
  for (let i = 0; i < 100 && !port; i++) {
    await warte(100);
    try { port = +(await readFile(path.join(profil, 'DevToolsActivePort'), 'utf8')).split('\n')[0]; } catch (e) { /* noch nicht da */ }
  }
  if (!port) { proc.kill(); throw new Error('Browser startet nicht'); }
  const liste = await (await fetch(`http://127.0.0.1:${port}/json`)).json();
  const seite = liste.find((x) => x.type === 'page');
  const ws = new WebSocket(seite.webSocketDebuggerUrl);
  await new Promise((r, f) => { ws.onopen = r; ws.onerror = f; });

  let nr = 0;
  const offen = new Map();
  const fehler = [];   // Konsolenfehler und Ausnahmen
  const meldungen = []; // alles aus der Konsole
  ws.onmessage = (m) => {
    const d = JSON.parse(m.data);
    if (d.id) {
      const p = offen.get(d.id); offen.delete(d.id);
      if (d.error) p.f(new Error(d.error.message)); else p.r(d.result);
      return;
    }
    if (d.method === 'Runtime.exceptionThrown') fehler.push((d.params.exceptionDetails.exception && d.params.exceptionDetails.exception.description) || d.params.exceptionDetails.text);
    if (d.method === 'Runtime.consoleAPICalled') {
      const text = d.params.args.map((a) => a.value !== undefined ? String(a.value) : a.description || '').join(' ');
      meldungen.push(d.params.type + ': ' + text);
      if (d.params.type === 'error') fehler.push(text);
    }
    if (d.method === 'Log.entryAdded' && d.params.entry.level === 'error' && !/peerjs/.test(d.params.entry.url || '')) fehler.push(d.params.entry.text + ' ' + (d.params.entry.url || ''));
  };
  const cdp = (method, params = {}) => new Promise((r, f) => { const id = ++nr; offen.set(id, { r, f }); ws.send(JSON.stringify({ id, method, params })); });
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Log.enable'); await cdp('Network.enable');
  await cdp('Network.setBlockedURLs', { urls: ['*peerjs.com*'] });
  await cdp('Emulation.setDeviceMetricsOverride', { width: breite, height: hoehe, deviceScaleFactor: 1, mobile: false });

  const t = {
    url: srv.url, fehler, meldungen, cdp,
    async oeffne(pfad, { bereit = 'document.readyState === "complete"', ms = 30000 } = {}) {
      await cdp('Page.navigate', { url: srv.url + pfad });
      await warte(300);
      return t.bis(bereit, ms);
    },
    // Ausdruck (oder Rumpf mit await) in der Seite auswerten
    async js(ausdruck) {
      const r = await cdp('Runtime.evaluate', { expression: ausdruck, awaitPromise: true, returnByValue: true });
      if (r.exceptionDetails) throw new Error('In der Seite: ' + ((r.exceptionDetails.exception && r.exceptionDetails.exception.description) || r.exceptionDetails.text) + '\n' + ausdruck.slice(0, 300));
      return r.result.value;
    },
    async bis(ausdruck, ms = 15000) {
      const ende = Date.now() + ms;
      for (;;) {
        let w = false;
        try { w = await t.js(ausdruck); } catch (e) { if (Date.now() > ende) throw e; }
        if (w) return w;
        if (Date.now() > ende) throw new Error('Zeit abgelaufen: ' + ausdruck.slice(0, 200) + '\n' + fehler.slice(-5).join('\n'));
        await warte(80);
      }
    },
    async bild(datei, { q = 80 } = {}) {
      const jpg = /\.jpe?g$/.test(datei);
      const r = await cdp('Page.captureScreenshot', jpg ? { format: 'jpeg', quality: q } : { format: 'png' });
      await mkdir(path.dirname(path.resolve(datei)), { recursive: true });
      await writeFile(datei, Buffer.from(r.data, 'base64'));
    },
    async taste(code, an) {
      const key = { Space: ' ', Enter: 'Enter', Escape: 'Escape', ShiftRight: 'Shift' }[code] || code.replace(/^Key/, '').toLowerCase();
      await cdp('Input.dispatchKeyEvent', { type: an ? 'keyDown' : 'keyUp', code, key });
    },
    async tippe(code, ms = 80) { await t.taste(code, true); await warte(ms); await t.taste(code, false); },
    async klick(x, y) {
      for (const type of ['mousePressed', 'mouseReleased']) await cdp('Input.dispatchMouseEvent', { type, x, y, button: 'left', clickCount: 1 });
    },
    async ende() {
      try { await Promise.race([cdp('Browser.close'), warte(1500)]); } catch (e) { /* schon zu */ }
      try { ws.close(); } catch (e) { /* egal */ }
      if (process.platform === 'win32') await new Promise((r) => execFile('taskkill', ['/PID', String(proc.pid), '/T', '/F'], () => r()));
      else proc.kill('SIGKILL');
      srv.ende();
      await warte(300);
      await rm(profil, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 }).catch(() => {});
    },
  };
  return t;
}
