import { TMDB_KEY } from '../config.js';

const BASE = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/w300';
const IMG_BIG = 'https://image.tmdb.org/t/p/w1280';

export function hasKey() { return TMDB_KEY && !TMDB_KEY.startsWith('YOUR'); }

async function tmdb(path) {
  if (!hasKey()) return null;
  const sep = path.includes('?') ? '&' : '?';
  const r = await fetch(`${BASE}${path}${sep}api_key=${TMDB_KEY}`).catch(() => null);
  if (!r?.ok) return null;
  return r.json();
}

export async function trending() {
  const data = await tmdb('/trending/all/week?language=en-US');
  return (data?.results || []).map(item => normalise(item));
}

export async function popular(type) {
  if (type === 'anime') {
    const data = await tmdb('/discover/tv?with_genres=16&with_origin_country=JP&sort_by=popularity.desc&language=en-US');
    return (data?.results || []).map(item => normalise(item, 'anime'));
  }
  const endpoint = type === 'film' ? 'movie' : 'tv';
  const data = await tmdb(`/${endpoint}/popular?language=en-US`);
  return (data?.results || []).map(item => normalise(item, type));
}

export async function search(query, type = '') {
  const endpoint = type === 'film' ? 'movie' : type === 'series' ? 'tv' : type === 'anime' ? 'tv' : 'multi';
  const data = await tmdb(`/search/${endpoint}?query=${encodeURIComponent(query)}&include_adult=false`);
  if (!data?.results) return [];
  return data.results.slice(0, 12).map(item => normalise(item, type));
}

export async function fetchMedia(type, id) {
  if (type === 'game') return fetchGame(id);
  if (type === 'book') return fetchBook(id);
  if (type === 'music') return null;

  const endpoint = (type === 'film') ? 'movie' : 'tv';
  const data = await tmdb(`/${endpoint}/${id}?append_to_response=genres`);
  if (!data) return null;

  return {
    title: data.title || data.name,
    year: (data.release_date || data.first_air_date || '').slice(0, 4),
    poster: data.poster_path ? IMG + data.poster_path : '',
    backdrop: data.backdrop_path ? IMG_BIG + data.backdrop_path : '',
    overview: data.overview,
    genre: data.genres?.slice(0, 2).map(g => g.name).join(', '),
    runtime: data.runtime ? `${data.runtime}m` : (data.episode_run_time?.[0] ? `${data.episode_run_time[0]}m/ep` : ''),
  };
}

async function fetchGame(id) {
  const { RAWG_KEY } = await import('../config.js');
  const r = await fetch(`https://api.rawg.io/api/games/${id}?key=${RAWG_KEY}`);
  if (!r.ok) return null;
  const data = await r.json();
  return {
    title: data.name,
    year: data.released?.slice(0, 4),
    poster: data.background_image || '',
    backdrop: data.background_image || '',
    overview: data.description_raw?.slice(0, 500),
    genre: data.genres?.slice(0, 2).map(g => g.name).join(', '),
    runtime: '',
  };
}

export async function fetchBook(id) {
  const r = await fetch(`https://openlibrary.org/works/${id}.json`);
  if (!r.ok) return null;
  const data = await r.json();
  return {
    title: data.title,
    year: data.first_publish_date || '',
    poster: data.covers?.[0] ? `https://covers.openlibrary.org/b/id/${data.covers[0]}-M.jpg` : '',
    backdrop: '',
    overview: typeof data.description === 'string' ? data.description : data.description?.value,
    genre: '',
    runtime: '',
  };
}

function normalise(item, hint) {
  const isMovie = !!item.release_date || hint === 'film';
  const type = hint || (isMovie ? 'film' : 'series');
  return {
    id: item.id,
    type,
    title: item.title || item.name,
    year: (item.release_date || item.first_air_date || '').slice(0, 4),
    poster: item.poster_path ? IMG + item.poster_path : '',
  };
}
