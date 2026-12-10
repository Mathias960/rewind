import { searchFilms as wikiSearchFilms, fetchFilm as wikiFetchFilm } from './wikipedia.js';
import { trending, popular, search as tmdbSearch, fetchMedia as tmdbFetchMedia, hasKey } from './tmdb.js';
import { searchSeries, popularSeries, fetchSeries } from './tvmaze.js';
import { searchAnime, topAnime, fetchAnime } from './jikan.js';
import { searchMusic, fetchMusic } from './musicbrainz.js';
import { fetchBook } from './tmdb.js';
import { games, searchGames, fetchGame } from './games.js';
import { albums, searchAlbums, fetchAlbum } from './deezer.js';

// OpenLibrary search
export async function searchBooks(query) {
  const r = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=12&fields=key,title,first_publish_year,cover_i,author_name`).catch(() => null);
  if (!r?.ok) return [];
  const data = await r.json().catch(() => null);
  return (data?.docs || []).filter(d => d.cover_i).map(d => ({
    id: d.key.replace('/works/', ''),
    type: 'book',
    title: d.title,
    year: String(d.first_publish_year || ''),
    poster: `https://covers.openlibrary.org/b/id/${d.cover_i}-M.jpg`,
  }));
}

export async function search(query, type = '') {
  if (!query || query.length < 2) return [];
  switch (type) {
    case 'film':   return hasKey() ? tmdbSearch(query, 'film') : wikiSearchFilms(query);
    case 'series': return hasKey() ? tmdbSearch(query, 'series') : searchSeries(query);
    case 'anime':  return hasKey() ? tmdbSearch(query, 'anime') : searchAnime(query);
    case 'book':   return searchBooks(query);
    case 'music':  return searchAlbums(query);
    case 'game':   return searchGames(query);
    default: {
      if (hasKey()) return tmdbSearch(query);
      const [films, series, anime] = await Promise.all([
        hasKey() ? tmdbSearch(query, 'film') : wikiSearchFilms(query),
        searchSeries(query),
        searchAnime(query),
      ]);
      return [...films.slice(0, 6), ...series.slice(0, 6), ...anime.slice(0, 6)];
    }
  }
}

export async function catalog(type = '') {
  switch (type) {
    case 'film':   return hasKey() ? popular('film') : wikiSearchFilms('popular');
    case 'series': return hasKey() ? popular('series') : popularSeries();
    case 'anime':  return hasKey() ? popular('anime') : topAnime();
    case 'book': {
      const r = await fetch('https://openlibrary.org/trending/daily.json?limit=20').catch(() => null);
      if (!r?.ok) return [];
      const data = await r.json().catch(() => null);
      return (data?.works || []).filter(w => w.cover_id).map(w => ({
        id: w.key.replace('/works/', ''),
        type: 'book',
        title: w.title,
        year: String(w.first_publish_year || ''),
        poster: `https://covers.openlibrary.org/b/id/${w.cover_id}-M.jpg`,
      }));
    }
    case 'music': return albums('chart');
    case 'game':  return games('new');
    default: return hasKey() ? trending() : (async () => {
      const [anime, series] = await Promise.all([topAnime(), popularSeries()]);
      return [...anime.slice(0, 10), ...series.slice(0, 10)];
    })();
  }
}

export async function fetchMedia(type, id) {
  switch (type) {
    case 'film':   return hasKey() ? tmdbFetchMedia('film', id) : wikiFetchFilm(id);
    case 'series': return hasKey() ? tmdbFetchMedia('series', id) : fetchSeries(id);
    case 'anime':  return hasKey() ? tmdbFetchMedia('anime', id) : fetchAnime(id);
    case 'book':   return fetchBook(id);
    case 'music':  return /^\d+$/.test(id) ? fetchAlbum(id) : fetchMusic(id);
    case 'game':   return fetchGame(id);
    default: return null;
  }
}

// OpenLibrary shelves: daily/weekly trending or a subject
export async function books(kind = 'daily') {
  const url = kind.startsWith('subject:')
    ? `https://openlibrary.org/subjects/${encodeURIComponent(kind.slice(8))}.json?limit=30&sort=rating`
    : `https://openlibrary.org/trending/${kind}.json?limit=30`;
  const r = await fetch(url).catch(() => null);
  const data = r?.ok ? await r.json().catch(() => null) : null;
  return (data?.works || []).filter(w => w.cover_id || w.cover_i).map(w => ({
    id: w.key.replace('/works/', ''),
    type: 'book',
    title: w.title,
    year: String(w.first_publish_year || ''),
    sub: (w.authors?.[0]?.name || w.author_name?.[0] || ''),
    poster: `https://covers.openlibrary.org/b/id/${w.cover_id || w.cover_i}-L.jpg`,
  }));
}
