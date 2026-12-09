// Films via Wikipedia — no key needed
const API = 'https://en.wikipedia.org/w/api.php';
const REST = 'https://en.wikipedia.org/api/rest_v1';

function fetchWithTimeout(url, ms = 5000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal }).then(r => { clearTimeout(id); return r; }).catch(() => null);
}

async function wikiSearch(query) {
  const url = `${API}?action=query&list=search&srsearch=${encodeURIComponent(query)}&srprop=snippet&srlimit=15&format=json&origin=*`;
  const r = await fetchWithTimeout(url);
  if (!r?.ok) return [];
  const data = await r.json().catch(() => null);
  return data?.query?.search || [];
}

async function wikiSummary(title) {
  const r = await fetchWithTimeout(`${REST}/page/summary/${encodeURIComponent(title)}`);
  if (!r?.ok) return null;
  return r.json().catch(() => null);
}

// Browse recent films via Wikipedia categories — always returns real results
export async function trendingFilms() {
  // Fetch recent films from 2024 and 2025 categories in parallel
  const [a, b] = await Promise.all([
    categoryFilms('2025_films', 10),
    categoryFilms('2024_films', 10),
  ]);
  const combined = [...a, ...b];
  // Fetch summaries to get thumbnails
  const summaries = await Promise.all(combined.map(t => wikiSummary(t)));
  return summaries
    .filter(s => s && s.thumbnail && s.type === 'standard')
    .map(s => ({
      id: encodeURIComponent(s.title),
      type: 'film',
      title: cleanTitle(s.title),
      year: extractYear(s.extract || ''),
      poster: s.thumbnail.source.replace(/\/\d+px-/, '/300px-'),
    }))
    .slice(0, 20);
}

async function categoryFilms(cat, limit = 12) {
  const url = `${API}?action=query&list=categorymembers&cmtitle=Category:${cat}&cmlimit=${limit}&cmsort=timestamp&cmdir=desc&cmnamespace=0&format=json&origin=*`;
  const r = await fetchWithTimeout(url);
  if (!r?.ok) return [];
  const data = await r.json().catch(() => null);
  return (data?.query?.categorymembers || []).map(p => p.title);
}

export async function searchFilms(query) {
  const results = await wikiSearch(query + ' film');
  const summaries = await Promise.all(
    results.slice(0, 12).map(r => wikiSummary(r.title))
  );
  return summaries
    .filter(s => s && s.thumbnail && s.type === 'standard')
    .map(s => ({
      id: encodeURIComponent(s.title),
      type: 'film',
      title: cleanTitle(s.title),
      year: extractYear(s.extract || ''),
      poster: s.thumbnail?.source?.replace(/\/\d+px-/, '/300px-') || '',
    }))
    .slice(0, 12);
}

export async function fetchFilm(encodedTitle) {
  const title = decodeURIComponent(encodedTitle);
  const s = await wikiSummary(title);
  if (!s) return null;
  return {
    title: cleanTitle(s.title),
    year: extractYear(s.extract || ''),
    poster: s.thumbnail?.source?.replace(/\/\d+px-/, '/500px-') || '',
    backdrop: s.originalimage?.source || s.thumbnail?.source || '',
    overview: s.extract,
    genre: '',
    runtime: '',
  };
}

function cleanTitle(t) {
  return t.replace(/\s*\(\d{4}\s+film\)|\s*\(film\)|\s*\(movie\)/gi, '').trim();
}

function extractYear(text) {
  const m = text.match(/\b(19[5-9]\d|20[012]\d)\b/);
  return m ? m[1] : '';
}
