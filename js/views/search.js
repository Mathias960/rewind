import { esc } from '../utils.js';

const TYPES = [['', 'Tout'], ['film', 'Films'], ['series', 'Séries'], ['anime', 'Anime'], ['book', 'Livres'], ['music', 'Musique']];

export function renderSearch() {
  const params = new URLSearchParams(location.hash.split('?')[1] || '');
  const raw = params.get('type') || '';
  const urlType = TYPES.some(([t]) => t === raw) ? raw : '';
  return `
  <div class="search-wrap">
    <div class="page-head">
      <h1 class="page-title">Rechercher</h1>
      <p class="page-sub">Films, séries, anime, livres et albums.</p>
    </div>
    <div class="search-box-wrap">
      <svg class="search-icon" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input id="searchInput" class="search-input" type="search" placeholder="Un titre, par exemple Dune" autocomplete="off" aria-label="Titre à rechercher" value="${esc(params.get('q') || '')}">
    </div>
    <div class="type-tabs" role="group" aria-label="Catégorie">
      ${TYPES.map(([t, l]) => `<button type="button" class="type-tab${urlType === t ? ' active' : ''}" data-search-type-btn="${t}" aria-pressed="${urlType === t}">${l}</button>`).join('')}
      <input type="hidden" id="searchTypeFilter" value="${urlType}">
    </div>
    <div id="searchResults" class="grid" aria-live="polite"></div>
  </div>`;
}
