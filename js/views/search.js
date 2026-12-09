export function renderSearch() {
  const urlType = new URLSearchParams(location.hash.split('?')[1] || '').get('type') || '';
  return `
  <div class="search-wrap">
    <div class="search-header">
      <h2>Search</h2>
      <div class="type-tabs">
        ${['','film','series','anime','book','music'].map(t => `
          <button class="type-tab${urlType === t ? ' active' : ''}" data-type="${t}" data-search-type-btn="${t}">${t || 'All'}</button>`).join('')}
        <input type="hidden" id="searchTypeFilter" data-search-type value="${urlType}">
      </div>
    </div>
    <div class="search-box-wrap">
      <input id="searchInput" class="search-input" type="search" placeholder="Search for a film, series, game…" autofocus value="">
    </div>
    <div id="searchResults" class="search-results"></div>
  </div>`;
}
