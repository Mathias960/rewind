import { list } from '../api/tmdb.js';
import { catalog } from '../api/index.js';
import { esc } from '../utils.js';
import { hero, rail, card } from './ui.js';

const PAGES = {
  film: {
    hero: 'popular-film', kicker: 'Film populaire',
    rails: [
      ['Top 10 des films cette semaine', 'list:trending-film', { top10: true }],
      ['En ce moment au cinéma', 'list:now-playing'],
      ['Bientôt en salle', 'list:upcoming', { showDate: true }],
      ['Les mieux notés de tous les temps', 'list:top-film', { sub: 'Moyenne des votes TMDB, plus de 300 votes' }],
      ['Oscar du meilleur film', 'award:oscar', { sub: 'Les derniers lauréats, du plus récent au plus ancien' }],
      ['Palme d’or', 'award:palme', { sub: 'Les derniers films primés à Cannes' }],
      ['Les plus populaires', 'list:popular-film'],
    ],
  },
  series: {
    hero: 'trending-series', kicker: 'Série du moment',
    rails: [
      ['Top 10 des séries cette semaine', 'list:trending-series', { top10: true }],
      ['Nouveaux épisodes cette semaine', 'list:on-air'],
      ['Les mieux notées de tous les temps', 'list:top-series', { sub: 'Moyenne des votes TMDB' }],
      ['Les plus populaires', 'list:popular-series'],
    ],
  },
  anime: {
    hero: 'popular-anime', kicker: 'Anime populaire',
    rails: [
      ['Top 10 des anime', 'list:popular-anime', { top10: true }],
      ['En cours de diffusion', 'list:airing-anime'],
      ['Les mieux notés', 'list:top-anime', { sub: 'Plus de 300 votes sur TMDB' }],
      ['Films d’animation japonais', 'list:anime-film'],
    ],
  },
};

const SIMPLE = { book: ['Livres', 'Les livres les plus consultés aujourd’hui sur OpenLibrary'], music: ['Musique', 'Des albums à découvrir'] };

export async function renderCatalog(type = 'film') {
  const page = PAGES[type];
  if (page) {
    const items = await list(page.hero);
    return `
    ${hero(items, page.kicker)}
    <div class="shelves">${page.rails.map(([t, src, o]) => rail(t, src, o)).join('')}</div>`;
  }

  const [title, sub] = SIMPLE[type] || SIMPLE.book;
  const items = await catalog(type);
  return `
  <div class="page-head">
    <h1 class="page-title">${esc(title)}</h1>
    <p class="page-sub">${esc(sub)}</p>
  </div>
  ${items.length
    ? `<div class="grid">${items.map(i => card(i)).join('')}</div>`
    : `<p class="muted">Impossible de charger la liste pour l’instant. Réessaie dans un moment.</p>`}`;
}
