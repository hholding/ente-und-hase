// Hintergrund-Thread: rechnet gröbere Fassungen von Formen aus und packt sie (stufen.js schickt sie her)
import { baueStufen } from './packen.js';
self.onmessage = (e) => { const { nr, form, felder, fehler } = e.data; let aus = null; try { aus = baueStufen(form, felder, fehler); } catch { /* dann bleibt es bei der feinen Form */ } self.postMessage({ nr, aus }, (aus || []).filter(Boolean).flatMap((s) => (s.d ? [s.index.buffer, s.d.buffer] : [s.index.buffer]))); };
