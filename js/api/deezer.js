// Deezer has no CORS headers but supports JSONP, which works from a static site.
let n = 0;
const cache = new Map();
function jsonp(path) {
  if (cache.has(path)) return cache.get(path);
  const p = new Promise((resolve) => {
    const cb = `__dz${Date.now()}_${n++}`;
    const s = document.createElement('script');
    const done = (v) => { delete window[cb]; s.remove(); clearTimeout(t); resolve(v); };
    const t = setTimeout(() => done(null), 8000);
    window[cb] = (data) => done(data?.error ? null : data);
    s.src = `https://api.deezer.com${path}${path.includes('?') ? '&' : '?'}output=jsonp&callback=${cb}`;
    s.onerror = () => done(null);
    document.head.append(s);
  });
  cache.set(path, p);
  return p;
}

const album = (a) => ({
  id: String(a.id),
  type: 'music',
  title: a.title,
  year: (a.release_date || '').slice(0, 4),
  poster: a.cover_xl || a.cover_big || '',
  backdrop: '',
  sub: a.artist?.name || '',
  score: null,
});

// Deezer genre ids: each genre chart is its own top albums
const GENRE = { rap: 116, pop: 132, fr: 52, rnb: 165, electro: 106, rock: 152 };
export async function albums(kind = 'chart') {
  const path = kind === 'releases' ? '/editorial/0/releases?limit=40'
    : kind === 'selection' ? '/editorial/0/selection'
    : `/chart/${GENRE[kind] ?? 0}/albums?limit=40`;
  const data = await jsonp(path);
  return (data?.data || []).filter(a => a.cover_xl).map(album);
}

// Top tracks of the day, for the numbered chart on the music page
export async function topTracks(limit = 50) {
  const data = await jsonp(`/chart/0/tracks?limit=${limit}`);
  return (data?.data || []).map(t => ({
    id: String(t.id), title: t.title, artist: t.artist?.name || '', cover: t.album?.cover_medium || '',
    href: t.album?.id ? `#/m/music/${t.album.id}` : '',
  }));
}

export async function searchAlbums(q) {
  const data = await jsonp(`/search/album?q=${encodeURIComponent(q)}&limit=18`);
  return (data?.data || []).filter(a => a.cover_xl).map(album);
}

export async function fetchAlbum(id) {
  if (!/^\d+$/.test(id)) return null;
  const a = await jsonp(`/album/${id}`);
  if (!a?.id) return null;
  const mins = Math.round((a.duration || 0) / 60);
  return {
    title: a.title,
    original: a.artist?.name || '',
    year: (a.release_date || '').slice(0, 4),
    poster: a.cover_xl || '',
    backdrop: a.artist?.picture_xl || '',
    overview: '',
    tracks: (a.tracks?.data || []).map(t => ({ id: String(t.id), title: t.title, artist: t.artist?.name || a.artist?.name || '', duration: t.duration || 0,
      preview: t.preview || '', cover: a.cover_medium || '', href: `#/m/music/${a.id}` })),
    genres: (a.genres?.data || []).map(g => g.name).slice(0, 3),
    director: a.artist?.name ? [a.artist.name] : [],
    runtime: mins ? `${a.nb_tracks} titres, ${mins} min` : '',
    deezerUrl: a.link,
  };
}

// Tracks, for the profile music: the 30 s preview URL is signed and expires, so only the id is stored
export async function searchTracks(q) {
  const data = await jsonp(`/search/track?q=${encodeURIComponent(q)}&limit=10`);
  return (data?.data || []).filter(t => t.preview).map(t => ({
    id: String(t.id), title: t.title, artist: t.artist?.name || '', cover: t.album?.cover_medium || '',
  }));
}
export async function trackPreview(id) {
  if (!/^\d+$/.test(id)) return '';
  const t = await jsonp(`/track/${id}?fresh=${Math.floor(Date.now() / 6e5)}`);
  return t?.preview || '';
}
