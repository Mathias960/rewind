// Films via Wikipedia — no key needed
const API = 'https://en.wikipedia.org/w/api.php';
const REST = 'https://en.wikipedia.org/api/rest_v1/page/summary';

function fetchWithTimeout(url, ms = 5000) {
  const ctrl = new AbortController();
  const id = setTimeout(() => ctrl.abort(), ms);
  return fetch(url, { signal: ctrl.signal }).then(r => { clearTimeout(id); return r; }).catch(() => null);
}

async function wikiSearch(query, extra = '') {
  const url = `${API}?action=query&list=search&srsearch=${encodeURIComponent(query + ' ' + extra)}&srprop=snippet&srlimit=12&format=json&origin=*`;
  const r = await fetchWithTimeout(url);
  if (!r?.ok) return [];
  const data = await r.json().catch(() => null);
  return data?.query?.search || [];
}

async function wikiSummary(title) {
  const r = await fetchWithTimeout(`${REST}/${encodeURIComponent(title)}`);
  if (!r?.ok) return null;
  return r.json().catch(() => null);
}

export async function searchFilms(query) {
  const results = await wikiSearch(query, 'film');
  const summaries = await Promise.all(
    results.slice(0, 10).map(r => wikiSummary(r.title))
  );
  return summaries
    .filter(s => s && s.thumbnail)
    .map(s => ({
      id: encodeURIComponent(s.title),
      type: 'film',
      title: s.title,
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
    title: s.title,
    year: extractYear(s.extract || ''),
    poster: s.thumbnail?.source?.replace(/\/\d+px-/, '/500px-') || '',
    backdrop: s.originalimage?.source || s.thumbnail?.source || '',
    overview: s.extract,
    genre: '',
    runtime: '',
  };
}

function extractYear(text) {
  const m = text.match(/\b(19[5-9]\d|20[012]\d)\b/);
  return m ? m[1] : '';
}
