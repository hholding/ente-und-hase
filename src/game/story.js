// Liest Anfangs- und Schlusstext aus content/story.md (Abschnitte "## Anfang" und "## Schluss").
export function leseStory(markdown) {
  const abschnitte = [];
  let aktuell = null;
  for (const zeile of String(markdown || '').split(/\r?\n/)) {
    const titel = zeile.match(/^#{1,6}\s*(.+?)\s*#*$/);
    if (titel) {
      aktuell = { titel: titel[1].toLowerCase(), zeilen: [] };
      abschnitte.push(aktuell);
    } else if (aktuell) {
      aktuell.zeilen.push(zeile);
    } else if (zeile.trim()) {
      aktuell = { titel: '', zeilen: [zeile] };
      abschnitte.push(aktuell);
    }
  }
  const text = (a) => a.zeilen.join('\n').replace(/[*_`]/g, '').replace(/\n{3,}/g, '\n\n').trim();
  const mitText = abschnitte.filter((a) => text(a));
  const finde = (...worte) => {
    const a = mitText.find((x) => worte.some((w) => x.titel.includes(w)));
    return a ? text(a) : '';
  };
  // Fehlen die Überschriften, nehmen wir den ersten und den letzten Abschnitt.
  return {
    anfang: finde('anfang', 'beginn', 'einleitung') || (mitText[0] ? text(mitText[0]) : ''),
    schluss: finde('schluss', 'ende') || (mitText.length > 1 ? text(mitText[mitText.length - 1]) : ''),
  };
}
