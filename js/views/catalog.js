import { catalog } from '../api/index.js';
import { esc } from '../utils.js';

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
  const featured = items[0];
  const rest = items.slice(1);

  return `
  <div class="catalog-wrap">
    <div class="catalog-header">
      <h2 class="catalog-title">${label}</h2>
      <div class="type-tabs">
        ${TABS.map(t => `<button class="type-tab${type === t.id ? ' active' : ''}" data-type="${t.id}">${t.label}</button>`).join('')}
      </div>
    </div>

    ${featured?.poster ? `
    <a href="#/m/${esc(featured.type)}/${esc(String(featured.id))}" class="catalog-featured"
       style="background-image:url('${esc(featured.poster.replace('/w300/', '/w780/'))}')">
      <div class="catalog-featured-info">
        <span class="catalog-featured-label">${esc(featured.type)}</span>
        <div class="catalog-featured-title">${esc(featured.title)}</div>
        <div class="catalog-featured-meta">${featured.year || ''}</div>
        <span class="catalog-featured-btn">View →</span>
      </div>
    </a>` : ''}

    ${rest.length ? `
    <div class="catalog-grid">
      ${rest.map(item => posterCard(item)).join('')}
    </div>` : items.length && !featured?.poster ? `
    <div class="catalog-grid">
      ${items.map(item => posterCard(item)).join('')}
    </div>` : `<div class="empty-feed"><p class="empty-title">Nothing found</p><p class="empty-sub">Try a different category.</p></div>`}
  </div>`;
}

function posterCard(item) {
  return `
  <a href="#/m/${esc(item.type)}/${esc(String(item.id))}" class="search-card">
    <div class="poster-wrap">
      ${item.poster ? `<img src="${esc(item.poster)}" alt="" loading="lazy">` : `<div class="no-poster">◎</div>`}
      <span class="card-type">${esc(item.type)}</span>
    </div>
    <div class="card-info">
      <b>${esc(item.title)}</b>
      <span>${[item.year, esc(item.type)].filter(Boolean).join(' · ')}</span>
    </div>
  </a>`;
}
