import { searchFilms, fetchFilm, trendingFilms } from './wikipedia.js';
import { searchSeries, popularSeries, fetchSeries } from './tvmaze.js';
import { searchAnime, topAnime, fetchAnime } from './jikan.js';
import { searchMusic, fetchMusic } from './musicbrainz.js';
import { fetchBook } from './tmdb.js';

// OpenLibrary search
export async function searchBooks(query) {
  const r = await fetch(`https://openlibrary.org/search.json?q=${encodeURIComponent(query)}&limit=12&fields=key,title,first_publish_year,cover_i,author_name`).catch(() => null);
  if (!r?.ok) return [];
  const data = await r.json();
  return (data.docs || []).filter(d => d.cover_i).map(d => ({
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
    case 'film':   return searchFilms(query);
    case 'series': return searchSeries(query);
    case 'anime':  return searchAnime(query);
    case 'book':   return searchBooks(query);
    case 'music':  return searchMusic(query);
    default: {
      // All types in parallel, merge
      const [films, series, anime] = await Promise.all([
        searchFilms(query),
        searchSeries(query),
        searchAnime(query),
      ]);
      return [...films.slice(0, 6), ...series.slice(0, 6), ...anime.slice(0, 6)];
    }
  }
}

export async function catalog(type = '') {
  switch (type) {
    case 'film':   return trendingFilms();
    case 'series': return popularSeries();
    case 'anime':  return topAnime();
    case 'book': {
      const r = await fetch('https://openlibrary.org/trending/daily.json?limit=20').catch(() => null);
      if (!r?.ok) return [];
      const data = await r.json();
      return (data.works || []).filter(w => w.cover_id).map(w => ({
        id: w.key.replace('/works/', ''),
        type: 'book',
        title: w.title,
        year: String(w.first_publish_year || ''),
        poster: `https://covers.openlibrary.org/b/id/${w.cover_id}-M.jpg`,
      }));
    }
    case 'music': {
      const data = await searchMusic('best album');
      return data;
    }
    default: {
      // Trending: mix anime + series
      const [anime, series] = await Promise.all([topAnime(), popularSeries()]);
      return [...anime.slice(0, 10), ...series.slice(0, 10)];
    }
  }
}

export async function fetchMedia(type, id) {
  switch (type) {
    case 'film':   return fetchFilm(id);
    case 'series': return fetchSeries(id);
    case 'anime':  return fetchAnime(id);
    case 'book':   return fetchBook('book', id);
    case 'music':  return fetchMusic(id);
    default: return null;
  }
}
