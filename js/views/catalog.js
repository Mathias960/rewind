import { list, genreOfDay } from '../api/tmdb.js';
import { catalog } from '../api/index.js';
import { esc } from '../utils.js';
import { hero, rail, card } from './ui.js';

const PAGES = {
  film: {
    hero: 'popular-film', kicker: 'Film populaire',
    rails: [
      ['Top 10 des films cette semaine', 'list:trending-film', { top10: true }],
      [`Le genre du jour : ${genreOfDay()[1]}`, 'list:genre-day', { sub: 'Un nouveau genre chaque jour' }],
      ['En ce moment au cinéma', 'list:now-playing'],
      ['Pépites du jour', 'list:gems', { sub: 'Une sélection différente chaque jour' }],
      ['Cinéma français récent', 'list:french'],
      ['Bientôt en salle', 'list:upcoming', { showDate: true }],
      ['Les mieux notés de tous les temps', 'list:top-film', { sub: 'Moyenne des votes TMDB, plus de 300 votes' }],
      ['Action', 'list:film-action'],
      ['Science-fiction', 'list:film-sf'],
      ['Comédies', 'list:film-comedy'],
      ['Thrillers', 'list:film-thriller'],
      ['Horreur', 'list:film-horror'],
      ['Romance', 'list:film-romance'],
      ['Animation', 'list:film-animation'],
      ['Documentaires', 'list:film-docu'],
      ['Les classiques', 'list:film-classics', { sub: 'Avant 1980, les mieux notés' }],
      ['Les années 90', 'list:film-90s'],
      ['Les années 2000', 'list:film-2000s'],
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
      ['Pépites du jour', 'list:gems-series', { sub: 'Une sélection différente chaque jour' }],
      ['Séries coréennes', 'list:korean'],
      ['Séries françaises', 'list:series-fr'],
      ['Polar et crime', 'list:series-crime'],
      ['Science-fiction et fantastique', 'list:series-sf'],
      ['Drames', 'list:series-drama'],
      ['Comédies', 'list:series-comedy'],
      ['Mini-séries', 'list:series-mini', { sub: 'Une seule saison, une histoire complète' }],
      ['Documentaires', 'list:series-docu'],
      ['Les mieux notées de tous les temps', 'list:top-series', { sub: 'Moyenne des votes TMDB' }],
      ['Les plus populaires', 'list:popular-series'],
    ],
  },
  anime: {
    hero: 'popular-anime', kicker: 'Anime populaire',
    rails: [
      ['Top 10 des anime', 'list:popular-anime', { top10: true }],
      ['En cours de diffusion', 'list:airing-anime'],
      ['Tout juste sortis', 'list:anime-new'],
      ['Les mieux notés', 'list:top-anime', { sub: 'Plus de 300 votes sur TMDB' }],
      ['Action et aventure', 'list:anime-action'],
      ['Les classiques', 'list:anime-classics', { sub: 'Avant 2010' }],
      ['Films d’animation japonais', 'list:anime-film'],
    ],
  },
  game: {
    hero: 'games:sellers', kicker: 'Meilleure vente Steam',
    rails: [
      ['Top 10 des jeux les plus joués', 'games:top', { top10: true, sub: 'Joueurs connectés sur Steam, mis à jour chaque jour' }],
      ['Meilleures ventes', 'games:sellers'],
      ['Nouveautés populaires', 'games:popularNew'],
      ['En promotion', 'games:specials'],
      ['Jeux de rôle', 'games:rpg'],
      ['Action', 'games:action'],
      ['Stratégie', 'games:strategy'],
      ['Simulation', 'games:simulation'],
      ['Horreur', 'games:horror'],
      ['À jouer entre amis', 'games:coop', { sub: 'Coopération en ligne' }],
      ['Gratuits', 'games:free'],
      ['Bientôt disponibles', 'games:soon'],
      ['Encore plus joués', 'games:top-rest'],
    ],
  },
  music: {
    title: ['Musique', 'Les albums qui tournent en ce moment'],
    rails: [
      ['Top 10 des albums', 'music:chart', { top10: true }],
      ['Nouveautés', 'music:releases'],
      ['Rap', 'music:rap'],
    ],
  },
  book: {
    title: ['Livres', 'Ce que tout le monde lit en ce moment'],
    rails: [
      ['Top 10 du jour', 'books:daily', { top10: true }],
      ['Tendances de la semaine', 'books:weekly'],
      ['Fantasy', 'books:subject:fantasy'],
      ['Manga', 'books:subject:manga'],
      ['Science-fiction', 'books:subject:science_fiction'],
      ['Polars et thrillers', 'books:subject:thrillers'],
      ['Romance', 'books:subject:romance'],
      ['Littérature française', 'books:subject:french_literature'],
      ['Les classiques', 'books:subject:classics'],
      ['Horreur', 'books:subject:horror'],
      ['Romans historiques', 'books:subject:historical_fiction'],
      ['Romans graphiques', 'books:subject:graphic_novels'],
      ['Young adult', 'books:subject:young_adult_fiction'],
      ['Biographies', 'books:subject:biography'],
      ['Les plus lus de l’année', 'books:yearly'],
    ],
  },
};

const SIMPLE = {};

export async function renderCatalog(type = 'film') {
  const page = PAGES[type];
  if (page?.title) {
    return `
    <div class="page-head page-head-bleed">
      <h1 class="page-title">${esc(page.title[0])}</h1>
      <p class="page-sub">${esc(page.title[1])}</p>
    </div>
    <div class="shelves shelves-flat">${page.rails.map(([t, src, o]) => rail(t, src, o)).join('')}</div>`;
  }
  if (page) {
    const items = page.hero.startsWith('games:') ? await (await import('../api/games.js')).games(page.hero.slice(6)) : await list(page.hero);
    return `
    ${await hero(items, page.kicker)}
    <div class="shelves">${page.rails.map(([t, src, o]) => rail(t, src, o)).join('')}</div>`;
  }

  const [title, sub] = SIMPLE[type] || ['Catalogue', ''];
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
