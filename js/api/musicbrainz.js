const BASE = 'https://musicbrainz.org/ws/2';
const COVER = 'https://coverartarchive.org/release-group';
const UA = 'Rewind/1.0 (https://mathias960.github.io/rewind/)';

async function get(path) {
  const r = await fetch(`${BASE}${path}&fmt=json`, {
    headers: { 'User-Agent': UA }
  }).catch(() => null);
  if (!r?.ok) return null;
  return r.json();
}

export async function searchMusic(query) {
  const data = await get(`/release-group?query=${encodeURIComponent(query)}&limit=20&type=album`);
  return (data?.['release-groups'] || []).map(normalise);
}

export async function fetchMusic(id) {
  const [data, art] = await Promise.all([
    get(`/release-group/${id}?inc=artist-credits+genres`),
    fetch(`${COVER}/${id}/front-250`, { headers: { 'User-Agent': UA } })
      .then(r => r.ok ? r.url : '').catch(() => ''),
  ]);
  if (!data) return null;
  return {
    title: data.title,
    year: data['first-release-date']?.slice(0, 4),
    poster: art || '',
    backdrop: art || '',
    overview: `${data['artist-credit']?.[0]?.artist?.name || ''} — ${data['primary-type'] || 'Album'}`,
    genre: data.genres?.slice(0, 2).map(g => g.name).join(', '),
    runtime: '',
  };
}

async function coverUrl(mbid) {
  const r = await fetch(`${COVER}/${mbid}/front-250`, {
    headers: { 'User-Agent': UA }
  }).catch(() => null);
  return r?.ok ? r.url : '';
}

function normalise(rg) {
  return {
    id: rg.id,
    type: 'music',
    title: rg.title,
    year: rg['first-release-date']?.slice(0, 4) || '',
    poster: '',
    mbid: rg.id,
  };
}
