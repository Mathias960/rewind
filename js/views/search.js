export function renderSearch() {
  const urlType = new URLSearchParams(location.hash.split('?')[1] || '').get('type') || '';
  return `
  <div class="search-wrap">
    <div class="search-header">
      <h2>Search</h2>
      <div class="type-tabs">
        ${['','film','series','anime','game','book','music'].map(t => `
          <button class="type-tab${urlType === t ? ' active' : ''}" data-type="${t}">${t || 'All'}</button>`).join('')}
      </div>
    </div>
    <div class="search-box-wrap">
      <input id="searchInput" class="search-input" type="search" placeholder="Search for a film, series, game…" autofocus value="">
    </div>
    <div id="searchResults" class="search-results"></div>
  </div>`;
}
