// Games: a daily Steam snapshot (data/games.json, built by scripts/update-games.mjs)
// for the shelves; Wikidata for search and for games outside the snapshot.
const STEAM = 'https://cdn.cloudflare.steamstatic.com/steam/apps';
let snap;
const snapshot = () => (snap ??= fetch('data/games.json').then(r => r.ok ? r.json() : {}).catch(() => ({})));

const KIND = { new: 'newReleases', top: 'mostPlayed', sellers: 'topSellers', soon: 'comingSoon' };
export async function games(kind = 'top') {
  const s = await snapshot();
  if (kind === 'top-rest') return (s.mostPlayed || []).slice(10);
  return s[KIND[kind] || kind] || [];
}

async function sparql(q) {
  const r = await fetch(`https://query.wikidata.org/sparql?format=json&query=${encodeURIComponent(q)}`).catch(() => null);
  return r?.ok ? (await r.json()).results.bindings : [];
}

export async function searchGames(query) {
  const r = await fetch(`https://www.wikidata.org/w/api.php?action=wbsearchentities&format=json&origin=*&language=fr&uselang=fr&type=item&limit=20&search=${encodeURIComponent(query)}`).catch(() => null);
  const ids = (r?.ok ? (await r.json()).search || [] : []).map(s => `wd:${s.id}`);
  if (!ids.length) return [];
  const rows = await sparql(`SELECT ?gLabel (SAMPLE(?s) AS ?steam) (MIN(?d) AS ?first) WHERE {
    VALUES ?g { ${ids.join(' ')} } ?g wdt:P1733 ?s. OPTIONAL { ?g wdt:P577 ?d }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en,mul". } } GROUP BY ?gLabel`);
  return rows.map(b => ({
    id: b.steam.value, type: 'game', title: b.gLabel.value, year: (b.first?.value || '').slice(0, 4),
    poster: `${STEAM}/${b.steam.value}/library_600x900_2x.jpg`, backdrop: `${STEAM}/${b.steam.value}/library_hero.jpg`, score: null,
  }));
}

export async function fetchGame(appid) {
  if (!/^\d+$/.test(appid)) return null;
  const s = await snapshot();
  const known = Object.values(s).flat().find(g => g?.id === appid);
  if (known) return known;
  const [row] = await sparql(`SELECT ?gLabel (MIN(?d) AS ?first) (SAMPLE(?art) AS ?wiki) WHERE {
    ?g wdt:P1733 "${appid}". OPTIONAL { ?g wdt:P577 ?d }
    OPTIONAL { ?art schema:about ?g; schema:isPartOf <https://fr.wikipedia.org/> }
    SERVICE wikibase:label { bd:serviceParam wikibase:language "fr,en,mul". } } GROUP BY ?gLabel`);
  if (!row) return null;
  let overview = '';
  if (row.wiki) {
    const r = await fetch(`https://fr.wikipedia.org/api/rest_v1/page/summary/${row.wiki.value.split('/wiki/')[1]}`).catch(() => null);
    overview = r?.ok ? (await r.json()).extract || '' : '';
  }
  return {
    title: row.gLabel.value, year: (row.first?.value || '').slice(0, 4), overview,
    poster: `${STEAM}/${appid}/library_600x900_2x.jpg`, backdrop: `${STEAM}/${appid}/library_hero.jpg`,
    genres: [], director: [], runtime: '', steamUrl: `https://store.steampowered.com/app/${appid}`,
  };
}
