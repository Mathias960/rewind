const BASE = 'https://api.jikan.moe/v4';

async function get(path) {
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(), 6000);
  const r = await fetch(BASE + path, { signal: ctrl.signal }).catch(() => null);
  if (!r?.ok) return null;
  return r.json().catch(() => null);
}

export async function searchAnime(query) {
  const data = await get(`/anime?q=${encodeURIComponent(query)}&limit=20&sfw=true`);
  return (data?.data || []).map(normalise);
}

export async function topAnime() {
  const data = await get('/top/anime?limit=20&filter=bypopularity');
  return (data?.data || []).map(normalise);
}

export async function fetchAnime(id) {
  const data = await get(`/anime/${id}`);
  const a = data?.data;
  if (!a) return null;
  return {
    title: a.title_english || a.title,
    year: a.year || a.aired?.from?.slice(0, 4),
    poster: a.images?.jpg?.large_image_url || a.images?.jpg?.image_url || '',
    backdrop: a.images?.jpg?.large_image_url || '',
    overview: a.synopsis,
    genre: a.genres?.slice(0, 2).map(g => g.name).join(', '),
    runtime: a.duration || '',
    rating: a.score,
    episodes: a.episodes,
  };
}

function normalise(a) {
  return {
    id: a.mal_id,
    type: 'anime',
    title: a.title_english || a.title,
    year: a.year || a.aired?.from?.slice(0, 4) || '',
    poster: a.images?.jpg?.image_url || '',
  };
}
