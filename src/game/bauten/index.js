// Alle Bauten der Welten ("bauten" in den Level-Dateien), nach Welt in eigenen Dateien.
import { HOF } from './hof.js';
import { FELD } from './feld.js';

export const BAUTEN = { ...HOF, ...FELD };
