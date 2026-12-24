// Lädt das echte Spiel (src/main.js) in Node, ohne Browser und ohne Bild: gleiche Logik, gleiche Kollision, gleicher Bot.
// Ersetzt sind nur Bildausgabe, Ton und Handy-Leitung. Damit dauert eine Welt Sekunden statt Minuten.
// Für den Beweis am Ende zählt werkzeuge/pruefe.mjs im richtigen Browser.
import { register } from 'node:module';
import { readFileSync } from 'node:fs';
import { fileURLToPath, pathToFileURL } from 'node:url';
import path from 'node:path';
export const WURZEL = process.env.EH_WURZEL ? path.resolve(process.env.EH_WURZEL) : path.join(path.dirname(fileURLToPath(import.meta.url)), '..');
const url = pathToFileURL(WURZEL + '/').href;
const ERSATZ = {
  'engine/renderer.js': `export const BREITE=1280,HOEHE=720,TV_BREITE=960,TV_HOEHE=540; const alles=()=>new Proxy(function(){},{get:(t,p)=>p===Symbol.toPrimitive?()=>0:p in t?t[p]:alles(),set:(t,p,v)=>{t[p]=v;return true;},apply:()=>alles()});
    export function createRenderer(){const size={width:1280,height:720,aspect:1280/720};let maler=null;return{setzeMaler(f){maler=f;},renderer:{shadowMap:{render(l,s,k){if(globalThis.__schatten)globalThis.__schatten(l,s,k);}},extensions:{has:()=>true},setOpaqueSort(){},getRenderTarget:()=>null,render(){},clear(){},setViewport(){},getPixelRatio:()=>1,renderLists:{dispose(){}},info:{render:{},memory:{}},capabilities:{getMaxAnisotropy:()=>1},domElement:{},compile(){},setRenderTarget(){},getContext:alles},size,onResize(){},zeichne(s,c,h,v){if(maler)maler(s,c,h,v);else(h||[c]).forEach((k)=>v&&v(k));},setzeAufloesung(){}};}`,
  // Laptop-Stufe ohne Grafikkarte: Himmel, Nachbild und Spuren malen nur Bilder, für Formen und Regeln braucht sie niemand
  'hoch/himmel.js': `import * as T from 'three'; export function baueHimmel(r,S,thema){const t={texture:new T.Texture()},mesh=new T.Mesh(new T.BoxGeometry(2,2,2),new T.MeshBasicMaterial());mesh.name='himmel';return{mesh,wuerfel:t,umgebung:t,richtung:new T.Vector3(...thema.licht.richtung).normalize(),bild(){},entsorge(){}};}`,
  'hoch/nachbild.js': `import * as T from 'three'; export function createNachbild(r){return{einstellung:{tief:new T.Color(),hell:new T.Color(),strahlenfarbe:new T.Color()},vorab(){},zeichne(s,k,h,vor,l){(h||[{camera:k}]).forEach((x,i)=>{vor(x.camera||x,i,!!h);if(l)r.shadowMap.render(l,s,x.camera||x);});},raeume(){}};}`,
  'hoch/spuren.js': `export function createSpuren(){return{neu(){},bild(){}};}`,
  'engine/klang.js': `export const gespielt=new Set(),musik=new Set(); globalThis.__klang={gespielt,musik}; export function createKlang(){return new Proxy({spiele(n){gespielt.add(n);},musik(n){if(n)musik.add(n);}},{get:(t,p)=>p in t?t[p]:p==='then'?undefined:()=>{},set:()=>true});}`,
  'engine/net.js': `export const PEER_PRAEFIX='x'; export function createHost(){return{code:'TEST',plaetze:[{},{}],verbunden:()=>false,standGeaendert(){},update(){},reservierung:0};}`,
};
register('data:text/javascript,' + encodeURIComponent(`
  const url=${JSON.stringify(url)}, E=${JSON.stringify(ERSATZ)};
  export async function resolve(s,c,n){return s==='three'?{url:url+'vendor/three.module.min.js',shortCircuit:true,format:'module'}:n(s,c);}
  export async function load(u,c,n){const f=u.split('?')[0];
    if(${!!process.env.EH_QUELLEN}&&f===url+'src/game/maler.js'){const r=await n(u,{...c,format:'module'}); // werkzeuge/flaechen.mjs: Jedes Teil merkt sich, welche Zeile es gemalt hat
      let q=typeof r.source==='string'?r.source:new TextDecoder().decode(r.source); const setz=(a,b)=>{if(!q.includes(a))throw new Error('maler.js hat sich geändert: '+a);q=q.replace(a,b);};
      setz('this.t.push(g);','g.userData.quelle=globalThis.__quelle(this); this.t.push(g);'); setz('const g = new THREE.BufferGeometry();','const g = new THREE.BufferGeometry(); g.userData.teile=teile.map((t)=>[t.attributes.position.count/3,t.userData.quelle]);'); return{format:'module',source:q,shortCircuit:true};}
    for(const k in E)if(f===url+'src/'+k)return{format:'module',source:E[k],shortCircuit:true}; return f.startsWith(url)&&f.endsWith('.js')?n(u,{...c,format:'module'}):n(u,c);}`));
class El {
  constructor() { this.children = new Proxy([], { get: (t, p) => typeof p === 'string' && /^\d+$/.test(p) && !(p in t) ? (t[p] = new El()) : t[p] }); this.style = { setProperty() {}, removeProperty() {} }; this.dataset = {}; this.classList = { add() {}, remove() {}, toggle() {}, contains: () => false }; this.width = this.height = 64; this.clientWidth = this.offsetWidth = 1280; this.clientHeight = this.offsetHeight = 720; this.textContent = ''; }
  get firstElementChild() { return this.erstes || (this.erstes = new El()); } get lastElementChild() { return this.letztes || (this.letztes = new El()); } get nextElementSibling() { return this.naechstes || (this.naechstes = new El()); }
  append(...a) { this.children.push(...a); } appendChild(a) { this.children.push(a); return a; } prepend(...a) { this.children.unshift(...a); } insertBefore(a) { this.children.push(a); return a; } replaceChildren(...a) { this.children = a; }
  remove() {} removeChild() {} setAttribute() {} getAttribute() { return null; } removeAttribute() {} addEventListener() {} removeEventListener() {} focus() {} blur() {} click() {} closest() { return null; } contains() { return false; } animate() { return { cancel() {} }; }
  querySelector() { return new El(); } querySelectorAll() { return [new El(), new El(), new El(), new El()]; } getBoundingClientRect() { return { left: 0, top: 0, width: 100, height: 40, right: 100, bottom: 40 }; } cloneNode() { return new El(); } toDataURL() { return ''; }
  getContext() { return new Proxy({}, { get: (t, p) => p in t ? t[p] : p === 'measureText' ? () => ({ width: 10 }) : p === 'getImageData' || p === 'createImageData' ? (a, b, w, h) => ({ data: new Uint8ClampedArray((w || a) * (h || b) * 4) }) : () => ({ addColorStop() {} }), set: (t, p, v) => { t[p] = v; return true; } }); }
}
export const fehler = [], warnungen = [];
export async function ladeSpiel(suche = '', { stand } = {}) {
  const lager = new Map(Object.entries(stand || {})), G = globalThis, setz = (k, v) => Object.defineProperty(G, k, { value: v, configurable: true, writable: true }), ids = new Map();
  setz('window', G); setz('location', { search: suche, href: 'http://x/' + suche, origin: 'http://x', hostname: 'x', pathname: '/' }); setz('navigator', { userAgent: 'node', getGamepads: () => [], maxTouchPoints: 0 });
  setz('localStorage', { getItem: (k) => lager.has(k) ? lager.get(k) : null, setItem: (k, v) => lager.set(k, String(v)), removeItem: (k) => lager.delete(k) });
  setz('document', { body: new El(), documentElement: new El(), hidden: false, createElement: () => new El(), createElementNS: () => new El(), createTextNode: () => new El(), getElementById: (i) => { if (!ids.has(i)) ids.set(i, new El()); return ids.get(i); }, querySelector: () => new El(), querySelectorAll: () => [new El(), new El(), new El(), new El()], addEventListener() {}, removeEventListener() {} });
  setz('addEventListener', () => {}); setz('removeEventListener', () => {}); setz('innerWidth', 1280); setz('innerHeight', 720); setz('devicePixelRatio', 1); setz('matchMedia', () => ({ matches: false, addEventListener() {} })); setz('requestAnimationFrame', () => 1); setz('cancelAnimationFrame', () => {});
  setz('Image', El); setz('fetch', async (p) => ({ ok: true, status: 200, text: async () => readFileSync(path.join(WURZEL, p.split('?')[0]), 'utf8') }));
  const e0 = console.error, w0 = console.warn; console.error = (...a) => { fehler.push(a.map((x) => x && x.stack || String(x)).join(' ')); }; console.warn = (...a) => { warnungen.push(a.join(' ')); }; void e0; void w0;
  process.on('unhandledRejection', (f) => fehler.push(f && f.stack || String(f)));
  await import(url + 'src/main.js'); for (let i = 0; i < 2000 && !(G.__spiel && ['spiel', 'start'].includes(G.__spiel.zustand())) && !fehler.length; i++) await new Promise((r) => setTimeout(r, 5));
  if (!G.__spiel || fehler.length) throw new Error('Spiel startet nicht: ' + (fehler[0] || 'kein __spiel')); await import(url + 'werkzeuge/bot.js'); return G.__spiel;
}
// Namen aller Sounds und Stücke, die im Spiel vorkamen, aber in klang.js oder musik.js fehlen
export function fehlendeKlaenge() {
  const q = readFileSync(path.join(WURZEL, 'src/engine/klang.js'), 'utf8'), m = readFileSync(path.join(WURZEL, 'src/engine/musik.js'), 'utf8'), da = (t, n) => new RegExp('(^|[\\s{,])[\'"]?' + n + '[\'"]?\\s*[:(]', 'm').test(t);
  return [...[...globalThis.__klang.gespielt].filter((n) => !da(q, n)), ...[...globalThis.__klang.musik].filter((n) => !da(m, n)).map((n) => 'Musik ' + n)];
}
