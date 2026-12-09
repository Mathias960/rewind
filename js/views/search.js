const VALID_TYPES = ['', 'film', 'series', 'anime', 'book', 'music'];

export function renderSearch() {
  const raw = new URLSearchParams(location.hash.split('?')[1] || '').get('type') || '';
  const urlType = VALID_TYPES.includes(raw) ? raw : '';
  return `
  <div class="search-wrap">
    <div class="search-header">
      <h2>Discover</h2>
      <p class="search-sub">Films, series, anime, books &amp; music</p>
      <div class="type-tabs">
        ${['','film','series','anime','book','music'].map(t => `
          <button class="type-tab${urlType === t ? ' active' : ''}" data-type="${t}" data-search-type-btn="${t}">${t || 'All'}</button>`).join('')}
        <input type="hidden" id="searchTypeFilter" value="${urlType}">
      </div>
    </div>
    <div class="search-box-wrap">
      <svg class="search-icon" xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" stroke-width="2">
        <path stroke-linecap="round" stroke-linejoin="round" d="M21 21l-6-6m2-5a7 7 0 11-14 0 7 7 0 0114 0z"/>
      </svg>
      <input id="searchInput" class="search-input" type="text" placeholder="Films, series, anime, books, music…" autocomplete="off">
    </div>
    <div id="searchResults" class="search-results"></div>
  </div>`;
}
