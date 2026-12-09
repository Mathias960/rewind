import { trending, popular, hasKey } from '../api/tmdb.js';
import { esc } from '../router.js';

const TABS = [
  { id: '', label: 'Trending' },
  { id: 'film', label: 'Films' },
  { id: 'series', label: 'Series' },
  { id: 'anime', label: 'Anime' },
];

export async function renderCatalog(type = '') {
  if (!hasKey()) {
    return `
    <div class="catalog-wrap">
      <div class="no-key-banner">
        <h3>TMDB API key required</h3>
        <p>Add your free key to <code>js/config.js</code> → <code>TMDB_KEY</code>.<br>
        Get one at <a href="https://www.themoviedb.org/signup" target="_blank">themoviedb.org/signup</a> → Settings → API.</p>
      </div>
    </div>`;
  }

  const items = type ? await popular(type) : await trending();

  return `
  <div class="catalog-wrap">
    <div class="catalog-header">
      <h2 class="catalog-title">${type ? TABS.find(t => t.id === type)?.label : 'Trending'}</h2>
      <div class="type-tabs">
        ${TABS.map(t => `<button class="type-tab${type === t.id ? ' active' : ''}" data-type="${t.id}">${t.label}</button>`).join('')}
      </div>
    </div>
    <div class="catalog-grid">
      ${items.map(item => `
        <a href="#/m/${esc(item.type)}/${esc(String(item.id))}" class="search-card">
          <div class="poster-wrap">
            ${item.poster
              ? `<img src="${esc(item.poster)}" alt="" loading="lazy">`
              : `<div class="no-poster">◎</div>`}
          </div>
          <div class="card-info">
            <b>${esc(item.title)}</b>
            <span>${[item.year, esc(item.type)].filter(Boolean).join(' · ')}</span>
          </div>
        </a>`).join('')}
    </div>
  </div>`;
}
