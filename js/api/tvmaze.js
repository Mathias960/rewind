const BASE = 'https://api.tvmaze.com';

async function get(path) {
  const ctrl = new AbortController();
  setTimeout(() => ctrl.abort(), 6000);
  const r = await fetch(BASE + path, { signal: ctrl.signal }).catch(() => null);
  if (!r?.ok) return null;
  return r.json().catch(() => null);
}

export async function searchSeries(query) {
  const data = await get(`/search/shows?q=${encodeURIComponent(query)}`);
  return (data || []).map(({ show: s }) => normalise(s));
}

export async function popularSeries() {
  const data = await get('/shows?page=0');
  return (data || []).slice(0, 20).map(s => normalise(s));
}

export async function fetchSeries(id) {
  const data = await get(`/shows/${id}?embed=cast`);
  if (!data) return null;
  return {
    title: data.name,
    year: data.premiered?.slice(0, 4),
    poster: data.image?.original || data.image?.medium || '',
    backdrop: data.image?.original || '',
    overview: stripTags(data.summary || ''),
    genre: data.genres?.slice(0, 2).join(', '),
    runtime: data.averageRuntime ? `${data.averageRuntime}m/ep` : '',
    rating: data.rating?.average,
  };
}

function normalise(s) {
  return {
    id: s.id,
    type: 'series',
    title: s.name,
    year: s.premiered?.slice(0, 4) || '',
    poster: s.image?.medium || s.image?.original || '',
  };
}

function stripTags(html) {
  return html.replace(/<[^>]*>/g, '');
}
