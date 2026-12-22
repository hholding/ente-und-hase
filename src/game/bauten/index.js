// Alle Bauten der Welten ("bauten" in den Level-Dateien), nach Welt in eigenen Dateien.
import { HOF } from './hof.js';
import { FELD } from './feld.js';
import { GARTEN } from './garten.js';
import { RIFF } from './riff.js';
import { DSCHUNGEL } from './dschungel.js';
import { BUCHT } from './bucht.js';
import { INNEN } from './innen.js';

export const BAUTEN = { ...HOF, ...FELD, ...GARTEN, ...RIFF, ...DSCHUNGEL, ...BUCHT, ...INNEN };
