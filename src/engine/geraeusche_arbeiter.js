// Rechnet die Schleifen aus geraeusche.js in einem eigenen Faden (Worker)
import { rechne } from './geraeusche.js';
onmessage = (e) => { const seiten = rechne(e.data); postMessage({ name: e.data, seiten }, seiten.map((s) => s.buffer)); };
