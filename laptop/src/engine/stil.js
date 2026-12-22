// Welcher Look läuft: Diese Schalter gelten für die ganze Seite und stehen beim Laden fest.
// ?klassisch=1 zeigt den alten Look (Stand 13.12.2026) zum Vergleichen: ohne Wind, Gras, Laub, Partikel, Bloom und neue Deko.
// ?q=low schaltet Schatten und Post-Processing ab, Wind und Partikel bleiben (sie kosten wenig), das Gras wird dünner.
const params = new URLSearchParams(location.search);
const klassisch = params.get('klassisch') === '1', low = params.get('q') === 'low';

export const STIL = {
  klassisch, low,
  schick: !klassisch,             // neuer Look an
  nachbild: !klassisch && !low,   // Bloom und Tiefenunschärfe (engine/nachbild.js)
};
