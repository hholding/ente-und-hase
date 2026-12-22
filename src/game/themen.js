// Stimmung je Welt: Himmel, Licht, Nebel, Farben von Boden und Gras, Wasser, Wetter.
// Eine Level-Datei nennt ihr Thema ("thema": "feld") und darf einzelne Werte überschreiben ("stimmung").
export const THEMEN = {
  hof: {
    himmel: { oben: '#4f9fe6', unten: '#dff1fb' }, nebel: ['#dcedf5', 55, 170], wolken: '#ffffff',
    licht: { sonne: '#fff0d2', staerke: 1.5, himmel: '#fff6e0', boden: '#7d8f63', rund: 1.2, richtung: [0.55, 0.9, 0.45] },
    boden: { wiese: ['#83bd58', '#90c963', '#78b150'], fels: ['#b0a28c', '#9f927e', '#c0b39b'], weg: '#dfc995' },
    gras: '#7fbb52', wasser: { flach: '#8fe0ea', tief: '#3f9fd0', schaum: '#f2fcff' }, wetter: 'pollen',
  },
  feld: {
    himmel: { oben: '#2f8be6', unten: '#dff1fa' }, nebel: ['#dcecf0', 62, 200], wolken: '#ffffff',
    licht: { sonne: '#ffe9b8', staerke: 1.65, himmel: '#fff3cf', boden: '#8f9a55', rund: 1.15, richtung: [0.6, 0.8, 0.35] },
    boden: { wiese: ['#94c24e', '#a6cf58', '#86b647'], fels: ['#b3a48e', '#a19280', '#c4b69c'], weg: '#ddb978', kante: '#b6da62' },
    gras: '#93c44c', wasser: { flach: '#8fe3e6', tief: '#3da4cf', schaum: '#f4fdff' }, wetter: 'pollen',
  },
  garten: {
    himmel: { oben: '#55b4e8', unten: '#eefadf' }, nebel: ['#dff2d4', 50, 160], wolken: '#ffffff',
    licht: { sonne: '#fff4cf', staerke: 1.5, himmel: '#f3ffe4', boden: '#6f8a4c', rund: 1.25, richtung: [0.4, 1, 0.5] },
    boden: { felsArt: 'mauer', wiese: ['#74ad48', '#82bd52', '#669d40'], fels: ['#9a7350', '#8a6443', '#ab845c'], weg: '#a97b50', kante: '#a6d463' },
    gras: '#6fae46', wasser: { flach: '#8ce6df', tief: '#2f9fb8', schaum: '#f2fffd' }, wetter: 'blaetter',
  },
  riff: {
    himmel: { oben: '#1c6fae', unten: '#1f8fbf' }, nebel: ['#2b96c8', 16, 84], wolken: null,
    licht: { sonne: '#fff6dc', staerke: 1.35, himmel: '#d4f4ff', boden: '#7a8fb8', rund: 1.75, richtung: [0.2, 1, 0.2] },
    boden: { felsArt: 'schicht', wiese: ['#e2d3a0', '#ecdfb0', '#d4c492'], felsAb: 0.62, fels: ['#6474bb', '#7563ad', '#5688bd'], weg: '#f3e8c2', kante: '#efe2b4' },
    gras: '#3fae8a', wasser: { flach: '#8fe6f0', tief: '#2a7fc0', schaum: '#ffffff' }, wetter: 'blasen',
  },
  dschungel: {
    himmel: { oben: '#2f93e0', unten: '#e6f8e4' }, nebel: ['#cdebd8', 46, 165], wolken: '#ffffff',
    licht: { sonne: '#ffedb4', staerke: 1.75, himmel: '#f2ffe0', boden: '#7d9a5a', rund: 1.4, richtung: [0.5, 0.95, 0.3] },
    boden: { felsArt: 'schicht', wiese: ['#5cab48', '#6cbc50', '#4f9c42'], fels: ['#a89a7c', '#93876c', '#beb08e'], weg: '#d8b878', kante: '#86cc5c' },
    gras: '#5cb04a', wasser: { flach: '#7fe0c8', tief: '#2b9a92', schaum: '#f3fff8' }, wetter: 'blaetter',
  },
  pirat: {
    himmel: { oben: '#2f9fe8', unten: '#fff0d4' }, nebel: ['#d6f1f2', 70, 210], wolken: '#ffffff',
    licht: { sonne: '#fff0c4', staerke: 1.65, himmel: '#eafcff', boden: '#c9a96a', rund: 1.2, richtung: [0.55, 0.85, -0.3] },
    boden: { felsArt: 'schicht', wiese: ['#ecd79a', '#f3e2ae', '#e2ca8b'], fels: ['#a98f73', '#97806a', '#bba486'], weg: '#d8bb80', kante: '#8fc25a' },
    gras: '#8fc25a', wasser: { flach: '#7ff0e4', tief: '#1f9fc4', schaum: '#ffffff' }, wetter: null,
  },
  wald: {
    himmel: { oben: '#2b3f72', unten: '#8fa7b8' }, nebel: ['#6f8ca0', 26, 105], wolken: null,
    licht: { sonne: '#cfe0ff', staerke: 0.95, himmel: '#a9c4e8', boden: '#3f5a48', rund: 1.35, richtung: [-0.4, 0.9, 0.35] },
    boden: { wiese: ['#4b7f52', '#568c58', '#40704a'], fels: ['#6d6a72', '#5d5a66', '#7c7a80'], weg: '#a58f6a', kante: '#639a5e' },
    gras: '#4f8a55', wasser: { flach: '#8fd6e8', tief: '#2f6f9f', schaum: '#eaf8ff' }, wetter: 'gluehwuermchen',
  },
  alm: {
    himmel: { oben: '#5a9fe0', unten: '#f0f7ff' }, nebel: ['#e4f0fa', 45, 165], wolken: '#ffffff',
    licht: { sonne: '#fff3dc', staerke: 1.35, himmel: '#eaf4ff', boden: '#a9bcd6', rund: 1.3, richtung: [0.5, 0.85, 0.4] },
    boden: { felsArt: 'schicht', wiese: ['#f3f8fd', '#ffffff', '#e6eff8'], fels: ['#8f98a8', '#7e8798', '#a2abb9'], weg: '#cfd9e6', kante: '#ffffff', felsAb: 1.05 },
    gras: null, wasser: { flach: '#bfeaf6', tief: '#6fb4d8', schaum: '#ffffff' }, wetter: 'schnee',
  },
  stadt: {
    himmel: { oben: '#1c1548', unten: '#7a3f9a' }, nebel: ['#4a2c78', 34, 140], wolken: null,
    licht: { sonne: '#d9c4ff', staerke: 1.0, himmel: '#a99bff', boden: '#3d6a7a', rund: 1.45, richtung: [0.4, 0.9, 0.5] },
    boden: { felsArt: 'schicht', wiese: ['#4d5a7a', '#56648a', '#445070'], fels: ['#3f4a68', '#36405c', '#4a5678'], weg: '#6b78a8', kante: '#5f6f98' },
    gras: null, wasser: { flach: '#6ff0e8', tief: '#2a6fc0', schaum: '#eaffff' }, wetter: 'neon',
  },
};
