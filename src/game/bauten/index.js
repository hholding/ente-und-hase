// Alle Bauten der Welten ("bauten" in den Level-Dateien), nach Welt in eigenen Dateien.
import { HOF } from './hof.js';
import { FELD } from './feld.js';
import { GARTEN } from './garten.js';
import { RIFF } from './riff.js';
import { DSCHUNGEL } from './dschungel.js';
import { BUCHT } from './bucht.js';
import { WALD } from './wald.js';
import { ALM } from './alm.js';
import { STADT } from './stadt.js';
import { INNEN } from './innen.js';
import { NORDSEE } from './nordsee.js';

export const BAUTEN = { ...HOF, ...FELD, ...GARTEN, ...RIFF, ...DSCHUNGEL, ...BUCHT, ...WALD, ...ALM, ...STADT, ...INNEN, ...NORDSEE };
