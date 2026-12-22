// Schnelle Frage an das laufende Spiel: node werkzeuge/probe.mjs <level> "<JavaScript, darf await enthalten, gibt etwas zurück>" [parameter]
import { starte } from './browser.mjs';
import { readFile } from 'node:fs/promises';
const [level, code, mehr = ''] = process.argv.slice(2), t = await starte({});
try {
  await t.oeffne('/?test=1&debug=1&start=ente&stufe=tv&frei=1&level=' + level + mehr); await t.bis('window.__spiel && window.__spiel.zustand() === "spiel"', 40000); await t.js('import("/werkzeuge/bot.js").then(() => 1)');
  const c = code.endsWith('.js') ? await readFile(code, 'utf8') : code;
  console.log(await t.js(`(async () => { const S = __spiel, bot = __bot, k = S.k; const r = await (async () => { ${c} })(); return typeof r === 'string' ? r : JSON.stringify(r, null, 1); })()`));
} catch (e) { console.log(String(e.message).slice(0, 1500)); } finally { for (const f of t.fehler.slice(0, 5)) console.log('Konsole:', f.slice(0, 500)); await t.ende(); }
