// Builds data/games.json from Steam (no key needed). Run daily by .github/workflows/games.yml.
// Steam has no CORS, so the site reads this snapshot instead of calling Steam from the browser.
import { writeFile, mkdir } from 'node:fs/promises';

const CDN = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const get = async (url) => { const r = await fetch(url, { headers: { 'User-Agent': 'rewind-site/1.0' } }); return r.ok ? r.json() : null; };
const exists = async (url) => (await fetch(url, { method: 'HEAD' }).catch(() => null))?.ok;

const charts = await get('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/');
const featured = await get('https://store.steampowered.com/api/featuredcategories?cc=FR&l=french');

const lists = {
  mostPlayed: (charts?.response?.ranks || []).slice(0, 40).map(r => r.appid),
  topSellers: (featured?.top_sellers?.items || []).map(i => i.id),
  newReleases: (featured?.new_releases?.items || []).map(i => i.id),
  comingSoon: (featured?.coming_soon?.items || []).map(i => i.id),
};

const details = {};
for (const id of new Set(Object.values(lists).flat())) {
  const d = (await get(`https://store.steampowered.com/api/appdetails?appids=${id}&l=french&cc=FR`))?.[id]?.data;
  await sleep(350);
  if (!d || d.type !== 'game') continue;
  const portrait = `${CDN}/${id}/library_600x900_2x.jpg`;
  const hero = `${CDN}/${id}/library_hero.jpg`;
  details[id] = {
    id: String(id),
    type: 'game',
    title: d.name,
    year: (d.release_date?.date || '').match(/\d{4}/)?.[0] || '',
    date: d.release_date?.date || '',
    poster: (await exists(portrait)) ? portrait : d.header_image,
    backdrop: (await exists(hero)) ? hero : (d.background_raw || d.header_image),
    overview: (d.short_description || '').replace(/&quot;/g, '"').replace(/&amp;/g, '&').replace(/<[^>]+>/g, ''),
    genres: (d.genres || []).map(g => g.description).slice(0, 3),
    director: (d.developers || []).slice(0, 2),
    score: d.metacritic?.score ? d.metacritic.score / 10 : null,
    free: !!d.is_free,
    steamUrl: `https://store.steampowered.com/app/${id}`,
  };
}

const out = { updated: new Date().toISOString() };
for (const [k, ids] of Object.entries(lists)) out[k] = ids.map(id => details[id]).filter(Boolean);
await mkdir('data', { recursive: true });
await writeFile('data/games.json', JSON.stringify(out));
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Array.isArray(v) ? v.length : v])));
