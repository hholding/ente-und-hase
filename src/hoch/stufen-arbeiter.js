// Hintergrund-Thread: rechnet gröbere Fassungen von Formen aus (stufen.js schickt sie her)
import { vereinfache } from './vereinfachen.js';
self.onmessage = (e) => { const { nr, form, fehler } = e.data; let aus = null; try { aus = vereinfache(form, fehler); } catch { /* dann bleibt es bei der feinen Form */ } self.postMessage({ nr, aus }, aus ? aus.map((a) => a.buffer) : []); };
