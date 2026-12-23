// Vorher-Nachher-Bilder: je Level eine Tafel mit vier (Nordlicht: fünf) Blicken, links vorher, rechts nachher. Braucht ffmpeg.
//   node werkzeuge/vergleich.mjs VORHER NACHHER ZIEL [w1,w2,...]    VORHER und NACHHER sind Ordner von werkzeuge/blicke.mjs
import { spawnSync } from 'node:child_process'; import { mkdirSync, existsSync } from 'node:fs';
const [vor, nach, ziel, liste] = process.argv.slice(2), alle = 'hof,haus,w1,w2,w3,w4,w5,w6,w7,w8,b1,b2,b3,b4,b5,b6,b7,b8,nordlicht'; mkdirSync(ziel, { recursive: true });
for (const l of (liste || alle).split(',')) {
  const b = (l === 'nordlicht' ? [1, 2, 3, 4, 5] : [1, 2, 3, 4]).flatMap((n) => [`${vor}/${l}-${n}.jpg`, `${nach}/${l}-${n}.jpg`]); if (!b.every((x) => existsSync(x))) { console.log(l, 'fehlt', b.filter((x) => !existsSync(x)).join(' ')); continue; }
  const f = b.map((_, i) => `[${i}]scale=960:540:flags=lanczos,pad=964:544:2:2:0xf4ecdc[p${i}]`).join(';') + ';' + b.map((_, i) => `[p${i}]`).join('') + `xstack=inputs=${b.length}:layout=` + b.map((_, i) => `${i % 2 ? 'w0' : 0}_${i < 2 ? 0 : Array(i >> 1).fill('h0').join('+')}`).join('|');
  const r = spawnSync('ffmpeg', ['-y', '-loglevel', 'error', ...b.flatMap((x) => ['-i', x]), '-filter_complex', f, '-q:v', '4', `${ziel}/${l}.jpg`], { encoding: 'utf8' }); console.log(l, r.status ? r.stderr.slice(0, 300) : 'ok');
}
