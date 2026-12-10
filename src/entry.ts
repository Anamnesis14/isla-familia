/** Keep the current game intact while we build the terrain-first master plan. */
const view = new URLSearchParams(window.location.search).get('view');
if (view === 'terrain') {
  void import('./island-terrain').then(({ startTerrainPreview }) => startTerrainPreview());
} else {
  void import('./main');
}
