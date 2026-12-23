// Nordlicht am Strand: Hier gibt es kein Ei, das zählt. Geprüft wird, dass alles geht (siehe bot.js)
const N = 'k.nordsee', js = (t) => ['js', t], soll = (bed, was) => js(`if (!(${bed})) throw new Error(${JSON.stringify(was)})`), zaehler = soll('S.speicher.gesamt() === 0', 'Hier darf kein Ei zählen');
const sturm = [['zu', 2.4, 13.5], ['aktion'], ['aktion'], ['aktion'], soll(N + '.stufe === 4', 'Windfahne steht nicht auf Sturm'), ['bisJs', N + '.sturm > 0.95 && ' + N + '.regnet > 0.9', 40]];
const kate = [['zu', 14.6, 18.6], ['zu', 14.5, 15.2, 1.8]], rahmen = ['tor', 'haus'], insBild = ['tor', 'nordlicht'];
const amSteg = soll('k.figuren.filter((f) => f.dabei).every((f) => Math.hypot(f.body.x + 12, f.body.z + 7) < 4 && f.body.y > 0.5)', 'Ankunft an der Boje stimmt nicht'), amBild = soll('Math.hypot(b.x + 3.2, b.z - 19.6) < 3', 'Ankunft am Bild stimmt nicht');
export default {
  gesehen: ['abspann', 'epilog'],
  wege: {
    bild: [rahmen, soll('Math.hypot(k.figuren[0].body.x - 4.7, k.figuren[0].body.z - 11.4) < 3', 'Rückweg ins Haus kommt woanders an'), insBild, js('const b = k.figuren[0].body; if (Math.hypot(b.x + 3.2, b.z - 19.6) > 3) throw new Error("Ankunft am Bild stimmt nicht")'), zaehler],
    boje: [['zu', -12, 7.4], ['zu', -12, -7.6, 0.95], ['lauf', -12, -9], ['hole'], ['aktion'], ['ruhe'], soll('S.L.name === "w3"', 'Boje führt nicht ins Riff'), ['warte', 1.5], ['zu', -37, -31.9], ['hole'], ['aktion'], ['ruhe'], soll('S.L.name === "nordlicht"', 'Boje im Riff führt nicht nach Nordlicht'), amSteg, zaehler],
    sturm: [...sturm, ['zu', 1, 21], ['aktion']],
    welle: [['figur', 'hase'], ['zu', 3, 2], ['lauf', 3, -13, { sek: 9, egal: true }], ['warte', 3], soll('k.figuren.every((f) => !f.dabei || f.art !== "hase" || f.body.z > -7)', 'Der Hase wird nicht an Land getragen'), soll('!k.ohnmachten', 'Ohnmacht am Strand')],
    korb: [['zu', -3, 3], ['aktion'], ['warte', 3], soll(N + '.sitze[0].plaetze.some((p) => p.wer && p.deckeT === 1)', 'Sitzt nicht mit Decke im Strandkorb'), ['halt', { jump: true }, 0.2], ['warte', 1], soll('!' + N + '.sitze[0].plaetze.some((p) => p.wer)', 'Aufstehen klappt nicht')],
    tee: [...sturm, ...kate, ['zu', 12.5, 13.7, 1.8], ['aktion'], ['warte', 1.6], soll(N + '.kate.S.plaetze.some((p) => p.wer)', 'Sitzt nicht im Sessel'), ...[0, 1, 2, 3, 4, 5].flatMap(() => [['aktion'], ['warte', 4]]), soll(N + '.kate.getrunken === 1', 'Tee nicht ausgetrunken'), ['bis', 'polarlicht', 60], ['bisJs', N + '.licht > 0.95', 40], ['halt', { jump: true }, 0.2], ['warte', 1], ['zu', 14.5, 15, 1.8], ['zu', 14.6, 19], ['zu', 2.4, 13.5], ['aktion'], soll(N + '.stufe === 0', 'Nach dem Nordlicht kommt keine Brise')],
    kueken: [['zu', -18.9, -1.2], ['aktion'], ['warte', 0.4], ['bis', 'kueken', 8], ['warte', 1], ['zu', -6, 6], ['warte', 1], soll('Math.hypot(k.dinge.find((o) => o.robbe).K.x - k.figuren[0].body.x, k.dinge.find((o) => o.robbe).K.z - k.figuren[0].body.z) < 5', 'Das Küken folgt nicht'), zaehler, rahmen, insBild, soll('k.dinge.find((o) => o.robbe).geschluepft', 'Das Küken ist nach der Rückkehr weg')],
    robbe: [['zu', -20.4, -3.6], ['aktion'], ['warte', 1], soll('!k.ist("kueken")', 'Kraulen darf das Ei nicht öffnen')],
  },
};
