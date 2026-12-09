import { catalog } from '../api/index.js';
import { esc } from '../router.js';

const TABS = [
  { id: '', label: 'Trending' },
  { id: 'film', label: 'Films' },
  { id: 'series', label: 'Series' },
  { id: 'anime', label: 'Anime' },
  { id: 'book', label: 'Books' },
  { id: 'music', label: 'Music' },
];

export async function renderCatalog(type = '') {
  const items = await catalog(type);
  const label = TABS.find(t => t.id === type)?.label || 'Trending';

  return `
  <div class="catalog-wrap">
    <div class="catalog-header">
      <h2 class="catalog-title">${label}</h2>
      <div class="type-tabs">
        ${TABS.map(t => `<button class="type-tab${type === t.id ? ' active' : ''}" data-type="${t.id}">${t.label}</button>`).join('')}
      </div>
    </div>
    ${items.length ? `
    <div class="catalog-grid">
      ${items.map(item => posterCard(item)).join('')}
    </div>` : `<div class="empty-feed"><p class="empty-title">Nothing found</p><p class="empty-sub">Try a different category.</p></div>`}
  </div>`;
}

function posterCard(item) {
  return `
  <a href="#/m/${esc(item.type)}/${esc(String(item.id))}" class="search-card">
    <div class="poster-wrap">
      ${item.poster
        ? `<img src="${esc(item.poster)}" alt="" loading="lazy" onerror="this.parentElement.innerHTML='<div class=\\"no-poster\\">◎</div>'">`
        : `<div class="no-poster">◎</div>`}
    </div>
    <div class="card-info">
      <b>${esc(item.title)}</b>
      <span>${[item.year, esc(item.type)].filter(Boolean).join(' · ')}</span>
    </div>
  </a>`;
}
