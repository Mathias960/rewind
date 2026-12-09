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

// Trending: Wikipedia most-read articles of the day, filtered for films
export async function trendingFilms() {
  const now = new Date();
  const y = now.getUTCFullYear();
  const m = String(now.getUTCMonth() + 1).padStart(2, '0');
  const d = String(now.getUTCDate()).padStart(2, '0');
  const r = await fetchWithTimeout(`${REST}/feed/featured/${y}/${m}/${d}`);
  if (!r?.ok) return [];
  const data = await r.json().catch(() => null);
  const articles = data?.mostread?.articles || [];
  return articles
    .filter(a => a.thumbnail && /\bfilm\b|\bmovie\b|\bcinema\b/i.test(a.description || ''))
    .slice(0, 12)
    .map(a => ({
      id: encodeURIComponent(a.title),
      type: 'film',
      title: cleanTitle(a.title),
      year: extractYear(a.extract || ''),
      poster: a.thumbnail?.source?.replace(/\/\d+px-/, '/300px-') || '',
    }));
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
