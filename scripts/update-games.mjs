// Builds data/games.json from Steam (no key needed). Run daily by .github/workflows/games.yml.
// Steam has no CORS, so the site reads this snapshot instead of calling Steam from the browser.
import { readFile, writeFile, mkdir } from 'node:fs/promises';

const CDN = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
const sleep = (ms) => new Promise(r => setTimeout(r, ms));
const get = async (url) => { const r = await fetch(url, { headers: { 'User-Agent': 'rewind-site/1.0' } }); return r.ok ? r.json() : null; };
const exists = async (url) => (await fetch(url, { method: 'HEAD' }).catch(() => null))?.ok;

// Steam store search (JSON, no key): the app id sits in each item's image URL
const search = async (q, count = 40) => {
  const j = await get(`https://store.steampowered.com/search/results/?json=1&count=${count}&cc=FR&l=french&${q}`);
  return [...new Set((j?.items || []).map(i => +(i.logo.match(/\/apps\/(\d+)\//)?.[1] || 0)).filter(Boolean))];
};

const charts = await get('https://api.steampowered.com/ISteamChartsService/GetMostPlayedGames/v1/');
const featured = await get('https://store.steampowered.com/api/featuredcategories?cc=FR&l=french');

const lists = {
  mostPlayed: (charts?.response?.ranks || []).slice(0, 50).map(r => r.appid),
  topSellers: await search('filter=topsellers'),
  newReleases: (featured?.new_releases?.items || []).map(i => i.id),
  popularNew: await search('filter=popularnew'),
  specials: await search('filter=topsellers&specials=1'),
  comingSoon: await search('filter=popularcomingsoon', 30),
  rpg: await search('filter=topsellers&tags=122', 60),
  action: await search('filter=topsellers&tags=19', 60),
  strategy: await search('filter=topsellers&tags=9', 60),
  simulation: await search('filter=topsellers&tags=599', 60),
  horror: await search('filter=topsellers&tags=1667', 60),
  coop: await search('filter=topsellers&tags=3843', 60),
  free: await search('filter=topsellers&maxprice=free', 60),
};

// Genre shelves skip the games already at the top of the charts, so shelves don't repeat each other
const headline = new Set([...lists.mostPlayed.slice(0, 20), ...lists.topSellers.slice(0, 15), ...lists.popularNew.slice(0, 15)]);
for (const k of ['rpg', 'action', 'strategy', 'simulation', 'horror', 'coop', 'free']) lists[k] = lists[k].filter(id => !headline.has(id));

// Reuse yesterday's details: only new games hit appdetails (Steam allows ~200 calls / 5 min)
const prev = JSON.parse(await readFile('data/games.json', 'utf8').catch(() => '{}'));
const details = Object.fromEntries(Object.values(prev).filter(Array.isArray).flat().map(g => [g.id, g]));
// Sexual content descriptors (3: adult only, 4: frequent nudity) stay off the shelves
const ADULT = new Set([3, 4]);
const skip = new Set();

for (const id of new Set(Object.values(lists).flat())) {
  if (details[id] || skip.has(id)) continue;
  const d = (await get(`https://store.steampowered.com/api/appdetails?appids=${id}&l=french&cc=FR`))?.[id]?.data;
  await sleep(1600);
  if (!d || d.type !== 'game' || (d.content_descriptors?.ids || []).some(x => ADULT.has(x))) { skip.add(id); continue; }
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
for (const [k, ids] of Object.entries(lists)) out[k] = ids.map(id => details[String(id)] || details[id]).filter(Boolean);
await mkdir('data', { recursive: true });
await writeFile('data/games.json', JSON.stringify(out));
console.log(Object.fromEntries(Object.entries(out).map(([k, v]) => [k, Array.isArray(v) ? v.length : v])));
