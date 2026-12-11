import { TMDB_KEY } from '../config.js';

const BASE = 'https://api.themoviedb.org/3';
const IMG = 'https://image.tmdb.org/t/p/w780';
const IMG_BIG = 'https://image.tmdb.org/t/p/original';
const IMG_FACE = 'https://image.tmdb.org/t/p/h632';
const IMG_LOGO = 'https://image.tmdb.org/t/p/w500';
const LANG = 'language=fr-FR&region=FR';

// TMDB's default backdrop is sometimes a small, upscaled frame: pick the sharpest one,
// textless first, then best voted. Below 1280px wide nothing is good enough for a hero.
function sharpest(list = []) {
  const big = list.filter(b => b.width >= 1920);
  const pool = big.length ? big : list.filter(b => b.width >= 1280);
  const best = pool.sort((a, b) => (!!a.iso_639_1 - !!b.iso_639_1) || (b.vote_average - a.vote_average) || (b.width - a.width))[0];
  return best ? IMG_BIG + best.file_path : '';
}
// null: not a TMDB title (keep its own artwork); '': too blurry for a hero
export async function bestBackdrop(type, id) {
  if (!['film', 'series', 'anime'].includes(type)) return null;
  const d = await tmdb(`/${type === 'film' ? 'movie' : 'tv'}/${id}/images?include_image_language=null,fr,en`);
  return sharpest(d?.backdrops);
}

export function hasKey() { return TMDB_KEY && !TMDB_KEY.startsWith('YOUR'); }

// ponytail: in-memory cache per page load, enough to make back/forward instant
const cache = new Map();
async function tmdb(path) {
  if (!hasKey()) return null;
  const sep = path.includes('?') ? '&' : '?';
  const url = `${BASE}${path}${sep}api_key=${TMDB_KEY}&${LANG}`;
  if (!cache.has(url)) {
    cache.set(url, fetch(url).then(r => r.ok ? r.json() : null).catch(() => null));
  }
  return cache.get(url);
}

// Named shelves. kind 'tv' items are typed 'series' (or 'anime' via hint).
const LISTS = {
  'trending':        ['/trending/all/day', null],
  'trending-film':   ['/trending/movie/week', 'film'],
  'trending-series': ['/trending/tv/week', 'series'],
  'now-playing':     ['/movie/now_playing', 'film'],
  'upcoming':        ['/movie/upcoming', 'film'],
  'top-film':        ['/movie/top_rated', 'film'],
  'popular-film':    ['/movie/popular', 'film'],
  'top-series':      ['/tv/top_rated', 'series'],
  'popular-series':  ['/tv/popular', 'series'],
  'on-air':          ['/tv/on_the_air', 'series'],
  'popular-anime':   ['/discover/tv?with_genres=16&with_origin_country=JP&sort_by=popularity.desc', 'anime'],
  'top-anime':       ['/discover/tv?with_genres=16&with_origin_country=JP&sort_by=vote_average.desc&vote_count.gte=300', 'anime'],
  'airing-anime':    ['/discover/tv?with_genres=16&with_origin_country=JP&sort_by=popularity.desc&air_date.gte={today}', 'anime'],
  'anime-film':      ['/discover/movie?with_genres=16&with_origin_country=JP&sort_by=popularity.desc', 'film'],
};

// Shelves that rotate every day (same pick for everyone on a given day)
export const dayIndex = () => Math.floor(Date.now() / 864e5);
export const GENRES = [[28, 'Action'], [35, 'Comédie'], [27, 'Horreur'], [878, 'Science-fiction'], [53, 'Thriller'],
  [10749, 'Romance'], [16, 'Animation'], [18, 'Drame'], [14, 'Fantastique'], [80, 'Policier'], [12, 'Aventure'], [99, 'Documentaire']];
export const genreOfDay = () => GENRES[dayIndex() % GENRES.length];
LISTS['genre-day'] = [`/discover/movie?with_genres=${genreOfDay()[0]}&sort_by=popularity.desc&vote_count.gte=200&page=${(dayIndex() % 4) + 1}`, 'film'];
LISTS['gems'] = [`/movie/top_rated?page=${(dayIndex() % 25) + 2}`, 'film'];
LISTS['gems-series'] = [`/tv/top_rated?page=${(dayIndex() % 15) + 2}`, 'series'];
LISTS['korean'] = ['/discover/tv?with_origin_country=KR&sort_by=popularity.desc&vote_count.gte=50', 'series'];
LISTS['french'] = ['/discover/movie?with_origin_country=FR&sort_by=popularity.desc&primary_release_date.gte={year}-01-01', 'film'];
const MOVIE_GENRE = (g, min = 300) => [`/discover/movie?with_genres=${g}&sort_by=popularity.desc&vote_count.gte=${min}`, 'film'];
const TV_GENRE = (g, min = 100) => [`/discover/tv?with_genres=${g}&without_genres=16,10762,10763,10764,10767&sort_by=vote_count.desc&vote_count.gte=${min}`, 'series'];
Object.assign(LISTS, {
  'film-action': MOVIE_GENRE(28), 'film-sf': MOVIE_GENRE(878), 'film-horror': MOVIE_GENRE(27), 'film-comedy': MOVIE_GENRE(35),
  'film-thriller': MOVIE_GENRE(53), 'film-animation': MOVIE_GENRE(16), 'film-romance': MOVIE_GENRE(10749),
  'film-docu': MOVIE_GENRE(99, 100),
  'film-90s': ['/discover/movie?sort_by=vote_count.desc&primary_release_date.gte=1990-01-01&primary_release_date.lte=1999-12-31', 'film'],
  'film-2000s': ['/discover/movie?sort_by=vote_count.desc&primary_release_date.gte=2000-01-01&primary_release_date.lte=2009-12-31', 'film'],
  'film-classics': ['/discover/movie?sort_by=vote_average.desc&vote_count.gte=1500&primary_release_date.lte=1979-12-31', 'film'],
  'series-crime': TV_GENRE(80), 'series-sf': TV_GENRE(10765), 'series-comedy': TV_GENRE(35), 'series-drama': TV_GENRE(18),
  'series-docu': TV_GENRE(99, 20), 'series-fr': ['/discover/tv?with_origin_country=FR&sort_by=vote_count.desc', 'series'],
  'series-mini': ['/discover/tv?with_type=2&sort_by=popularity.desc&vote_count.gte=100', 'series'],
  'anime-action': ['/discover/tv?with_genres=16,10759&with_origin_country=JP&sort_by=vote_count.desc', 'anime'],
  'anime-classics': ['/discover/tv?with_genres=16&with_origin_country=JP&sort_by=vote_count.desc&first_air_date.lte=2009-12-31', 'anime'],
});
LISTS['anime-new'] = ['/discover/tv?with_genres=16&with_origin_country=JP&sort_by=first_air_date.desc&first_air_date.lte={today}&vote_count.gte=5', 'anime'];

export async function list(name) {
  const [raw, hint] = LISTS[name];
  const path = raw.replace('{today}', new Date().toISOString().slice(0, 10)).replace('{year}', new Date().getFullYear() - 1);
  // Two pages (40 titles) per shelf unless the list already picks its own page
  const pages = await Promise.all(path.includes('page=') ? [tmdb(path)] : [tmdb(path), tmdb(path + (path.includes('?') ? '&' : '?') + 'page=2')]);
  const seen = new Set();
  return pages.flatMap(d => d?.results || [])
    .filter(i => i.media_type !== 'person' && i.poster_path && !seen.has(i.id) && seen.add(i.id))
    .map(i => normalise(i, hint));
}

// Kept for the older callers in api/index.js
export const trending = () => list('trending');
export const popular = (type) => list({ film: 'popular-film', series: 'popular-series', anime: 'popular-anime' }[type]);

// Award winners come from Wikidata (TMDB has no awards data), then TMDB for posters.
const AWARDS = { oscar: 'Q102427', palme: 'Q179808' };
export async function awardWinners(award, limit = 18) {
  const key = `rewind-award2-${award}`;
  let ids = JSON.parse(sessionStorage.getItem(key) || 'null');
  if (!ids) {
    const q = `SELECT ?tmdb (MIN(?d) AS ?date) WHERE { ?f wdt:P166 wd:${AWARDS[award]}; wdt:P4947 ?tmdb. OPTIONAL { ?f wdt:P577 ?d } } GROUP BY ?tmdb ORDER BY DESC(?date) LIMIT ${limit}`;
    const r = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`).catch(() => null);
    const json = r?.ok ? await r.json().catch(() => null) : null;
    ids = (json?.results?.bindings || []).map(b => b.tmdb.value);
    if (ids.length) sessionStorage.setItem(key, JSON.stringify(ids));
  }
  const films = await Promise.all(ids.map(id => tmdb(`/movie/${id}`)));
  return films.filter(f => f?.poster_path).map(f => normalise(f, 'film'));
}

export async function search(query, type = '') {
  const endpoint = type === 'film' ? 'movie' : type === 'series' || type === 'anime' ? 'tv' : 'multi';
  const data = await tmdb(`/search/${endpoint}?query=${encodeURIComponent(query)}&include_adult=false`);
  if (!data?.results) return [];
  return data.results.filter(i => i.media_type !== 'person').slice(0, 18).map(item => normalise(item, type || undefined));
}

export async function fetchMedia(type, id) {
  if (type === 'game') return fetchGame(id);
  if (type === 'book') return fetchBook(id);
  if (type === 'music') return null;

  const endpoint = type === 'film' ? 'movie' : 'tv';
  const data = await tmdb(`/${endpoint}/${id}?append_to_response=credits,videos,recommendations,watch/providers,release_dates,content_ratings,images&include_video_language=fr,en&include_image_language=null,fr,en`);
  if (!data) return null;

  const crew = data.credits?.crew || [];
  const director = endpoint === 'movie'
    ? crew.filter(c => c.job === 'Director').map(c => c.name)
    : (data.created_by || []).map(c => c.name);
  const video = (data.videos?.results || []).find(v => v.site === 'YouTube' && v.type === 'Trailer')
             || (data.videos?.results || []).find(v => v.site === 'YouTube');
  const fr = data['watch/providers']?.results?.FR;
  const providers = [...(fr?.flatrate || []), ...(fr?.free || [])]
    .filter((p, i, a) => a.findIndex(x => x.provider_id === p.provider_id) === i)
    .map(p => ({ name: p.provider_name, logo: IMG_LOGO + p.logo_path }));

  return {
    title: data.title || data.name,
    original: (data.original_title || data.original_name) !== (data.title || data.name) ? (data.original_title || data.original_name) : '',
    tagline: data.tagline,
    year: (data.release_date || data.first_air_date || '').slice(0, 4),
    poster: data.poster_path ? IMG + data.poster_path : '',
    backdrop: sharpest(data.images?.backdrops) || (data.backdrop_path ? IMG_BIG + data.backdrop_path : ''),
    overview: data.overview,
    genres: (data.genres || []).map(g => g.name),
    genre: (data.genres || []).slice(0, 2).map(g => g.name).join(', '),
    runtime: data.runtime ? fmtRuntime(data.runtime)
      : data.number_of_seasons ? `${data.number_of_seasons} saison${data.number_of_seasons > 1 ? 's' : ''}` : '',
    score: data.vote_count >= 20 ? data.vote_average : null,
    votes: data.vote_count,
    director,
    // Most famous first: TMDB popularity among the top-billed 20
    cast: (data.credits?.cast || []).slice(0, 20).sort((x, y) => (y.popularity || 0) - (x.popularity || 0)).slice(0, 16).map(c => ({
      name: c.name, role: c.character, photo: c.profile_path ? IMG_FACE + c.profile_path : '',
    })),
    trailer: video?.key || '',
    providers,
    providersLink: fr?.link || '',
    recommendations: (data.recommendations?.results || []).filter(r => r.poster_path).slice(0, 16)
      .map(r => normalise(r, type === 'anime' ? 'anime' : type)),
  };
}

function fmtRuntime(m) { return m >= 60 ? `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')}` : `${m} min`; }

async function fetchGame(id) {
  const { RAWG_KEY } = await import('../config.js');
  const r = await fetch(`https://api.rawg.io/api/games/${id}?key=${RAWG_KEY}`).catch(() => null);
  if (!r?.ok) return null;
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
  const r = await fetch(`https://openlibrary.org/works/${id}.json`).catch(() => null);
  if (!r?.ok) return null;
  const data = await r.json();
  return {
    title: data.title,
    year: data.first_publish_date || '',
    poster: data.covers?.[0] ? `https://covers.openlibrary.org/b/id/${data.covers[0]}-L.jpg` : '',
    backdrop: '',
    overview: typeof data.description === 'string' ? data.description : data.description?.value,
    genre: '',
    runtime: '',
  };
}

function normalise(item, hint) {
  const isMovie = item.media_type === 'movie' || (!item.media_type && !!item.title);
  let type = hint || (isMovie ? 'film' : 'series');
  if (type === 'anime' && isMovie) type = 'film';
  return {
    id: item.id,
    type,
    title: item.title || item.name,
    year: (item.release_date || item.first_air_date || '').slice(0, 4),
    date: item.release_date || item.first_air_date || '',
    poster: item.poster_path ? IMG + item.poster_path : '',
    backdrop: item.backdrop_path ? IMG_BIG + item.backdrop_path : '',
    overview: item.overview || '',
    score: item.vote_count >= 20 ? item.vote_average : null,
  };
}

/* ── Advanced search: TMDB discover with filters ─────────────── */
export async function genreList(kind) {
  const d = await tmdb(`/genre/${kind === 'film' ? 'movie' : 'tv'}/list`);
  return (d?.genres || []).filter(g => !(kind === 'anime' && g.id === 16)).map(g => [g.id, g.name]);
}

const DECADES = { d2020: [2020, 2029], d2010: [2010, 2019], d2000: [2000, 2009], d1990: [1990, 1999], d1980: [1980, 1989], old: [1900, 1979] };
export async function discover(kind, { genre = '', decade = '', min = '', sort = 'pop', country = '', page = 1 } = {}) {
  const movie = kind === 'film';
  const dateKey = movie ? 'primary_release_date' : 'first_air_date';
  const p = new URLSearchParams({ page, include_adult: 'false' });
  const genres = [kind === 'anime' ? 16 : '', genre].filter(Boolean).join(',');
  if (genres) p.set('with_genres', genres);
  if (kind === 'anime') p.set('with_original_language', 'ja');
  if (country) p.set('with_origin_country', country);
  const [from, to] = DECADES[decade] || [];
  if (from) { p.set(`${dateKey}.gte`, `${from}-01-01`); p.set(`${dateKey}.lte`, `${to}-12-31`); }
  if (min) p.set('vote_average.gte', min);
  p.set('vote_count.gte', min || sort === 'top' ? '200' : '20');
  p.set('sort_by', { pop: 'popularity.desc', top: 'vote_average.desc', new: `${dateKey}.desc`, old: `${dateKey}.asc` }[sort] || 'popularity.desc');
  if (sort === 'new' && !to) p.set(`${dateKey}.lte`, new Date().toISOString().slice(0, 10));
  const d = await tmdb(`/discover/${movie ? 'movie' : 'tv'}?${p}`);
  return {
    items: (d?.results || []).map(i => normalise(i, kind)).filter(i => i.poster),
    total: d?.total_results || 0,
    pages: Math.min(d?.total_pages || 0, 500),
  };
}
