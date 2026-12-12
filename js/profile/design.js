// Profile design: one JSON document per profile (draft + published copies in
// public.profile_designs). This module owns its shape: defaults, normalisation of
// anything read from the database (older designs included), and the CSS it maps to.
// Server-side checks live in public.valid_profile_design().

export const KINDS = [['', 'Tout'], ['film', 'Films'], ['series', 'Séries'], ['anime', 'Anime'], ['book', 'Livres'], ['music', 'Musique'], ['game', 'Jeux']];

// Four looks. The accent comes from the header image (or the user's pick).
export const THEMES = [
  ['nuit', 'Nuit', 'Le noir de Rewind', { bg: '#09090b', surface: '#131316', line: '#252529', text: '#ededef', muted: '#93939b' }],
  ['encre', 'Encre', 'Bleu nuit, très froid', { bg: '#07090d', surface: '#0f131a', line: '#1c2330', text: '#e6ebf2', muted: '#8a94a6' }],
  ['salle', 'Salle', 'Velours rouge sombre', { bg: '#110808', surface: '#1b0f0f', line: '#33191a', text: '#f3e9e4', muted: '#a8918c' }],
  ['papier', 'Papier', 'Clair, comme un carnet', { bg: '#f2f2ee', surface: '#ffffff', line: '#e0e0d8', text: '#17170f', muted: '#66665c' }],
];
export const ACCENTS = ['#e8173c', '#ff6b4a', '#f5b82e', '#3ddc97', '#22d3ee', '#3b82f6', '#8b7bff', '#f472b6', '#ededef'];

// Sections of the page, in the user's order. Side ones go in the right column.
export const SECTIONS = {
  now:       { label: 'En ce moment', hint: 'Ce que tu regardes, lis, écoutes ou joues.' },
  favorites: { label: 'Favoris', hint: 'Jusqu’à 8 titres, en grandes affiches.', max: 8 },
  top5:      { label: 'Top 5', hint: 'Cinq titres, classés.', max: 5 },
  journal:   { label: 'Journal', hint: 'Tes derniers titres, mois par mois.' },
  reviews:   { label: 'Avis', hint: 'Tes derniers avis écrits.' },
  gallery:   { label: 'Galerie', hint: 'Jusqu’à 9 images à toi.', max: 9 },
  stats:     { label: 'Statistiques', hint: 'Calculées depuis ton journal.', side: true },
  badges:    { label: 'Badges', hint: 'Gagnés en remplissant ton journal.', side: true },
  quote:     { label: 'Citation', hint: 'Une réplique qui te ressemble.', side: true },
};
// The "card" layout: one glass card over a full-screen background, like a bio-link page.
// Each option: [value, label]. The first one is the default.
export const CARD = {
  bgType: [['hero', 'Image d’en-tête'], ['image', 'Mon image'], ['video', 'Ma vidéo'], ['color', 'Couleur']],
  nameFx: [['none', 'Aucun'], ['glow', 'Lueur'], ['rainbow', 'Arc-en-ciel'], ['shine', 'Reflet'], ['sparkle', 'Étincelles'], ['typewriter', 'Machine à écrire'], ['glitch', 'Glitch']],
  ring: [['glow', 'Lueur'], ['none', 'Aucun'], ['orbit', 'Orbite'], ['halo', 'Halo'], ['pulse', 'Pulsation']],
  particles: [['none', 'Aucune'], ['stars', 'Étoiles'], ['snow', 'Neige'], ['rain', 'Pluie'], ['embers', 'Braises'], ['petals', 'Pétales'], ['fireflies', 'Lucioles']],
  cursor: [['none', 'Normal'], ['trail', 'Traînée'], ['sparkle', 'Étincelles'], ['ring', 'Anneau']],
  font: [['geist', 'Geist'], ['serif', 'Instrument Serif'], ['grotesk', 'Space Grotesk'], ['mono', 'JetBrains Mono'], ['pixel', 'Pixel']],
  shape: [['circle', 'Rond'], ['squircle', 'Arrondi'], ['square', 'Carré']],
};
const ORDER = ['now', 'favorites', 'top5', 'journal', 'reviews', 'gallery', 'stats', 'badges', 'quote'];

export function defaults() {
  return {
    v: 1, look: 2,
    theme: 'nuit',
    colors: { accent: '#e8173c' },
    autoAccent: true,
    hero: { image: '', title: '', x: 50, y: 35, zoom: 100 },
    tagline: '',
    music: null,
    views: true,
    sections: ORDER.map(key => ({ key, on: true })),
    favorites: { items: [] },
    top5: { items: [] },
    quote: { text: '', author: '' },
    gallery: { images: [] },
    badges: { hidden: [] },
    layout: 'page',
    card: cardDefaults(),
  };
}
export function cardDefaults() {
  return {
    bgType: 'hero', bg: '', bgColor: '#101014', blur: 0, dim: 35, zoom: 0,
    glass: 35, glassBlur: 18, radius: 28, glow: true, tilt: true, border: true,
    nameFx: 'glow', ring: 'glow', particles: 'none', cursor: 'none', font: 'geist', shape: 'circle',
    showBadges: true, likes: true, comments: false, titleFx: true, volume: 40,
  };
}

/* ── Normalisation: never trust what comes back from storage ──── */
const HEX = /^#[0-9a-f]{6}$/i;
const UPLOAD = /^https:\/\/mlyvhtsnwxerobosdyuy\.supabase\.co\/storage\/v1\/object\/public\/avatars\/[^\s"']+$/;
export const POSTER = /^https:\/\/(mlyvhtsnwxerobosdyuy\.supabase\.co\/storage\/v1\/object\/public\/avatars\/|image\.tmdb\.org\/t\/p\/|[a-z0-9.-]*steamstatic\.com\/|covers\.openlibrary\.org\/|[a-z0-9-]+\.dzcdn\.net\/|cdn\.myanimelist\.net\/|static\.tvmaze\.com\/|upload\.wikimedia\.org\/|coverartarchive\.org\/|[a-z0-9-]+\.archive\.org\/)[^\s"']*$/;
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : d);
const bool = (v, d) => (typeof v === 'boolean' ? v : d);

export function item(i) {
  if (!i || typeof i !== 'object' || !KINDS.some(([k]) => k && k === i.type)) return null;
  return { id: str(String(i.id ?? ''), 80), type: i.type, title: str(i.title, 160), year: str(String(i.year ?? ''), 4),
    poster: POSTER.test(i.poster || '') ? i.poster : '', backdrop: POSTER.test(i.backdrop || '') ? i.backdrop : '' };
}
const items = (a, max) => (Array.isArray(a) ? a.map(item).filter(Boolean).slice(0, max) : []);

function music(m) {
  if (!m || typeof m !== 'object') return null;
  // a Deezer track (30 s preview); YouTube videos are no longer shown
  if (/^\d{1,15}$/.test(String(m.id || ''))) return { id: String(m.id), title: str(m.title, 80), artist: str(m.artist, 80),
    cover: /^https:\/\/[a-z0-9-]+\.dzcdn\.net\/[^\s"']+$/.test(m.cover || '') ? m.cover : '' };
  return null;
}

export function normalise(raw) {
  const r = raw && typeof raw === 'object' ? raw : {};
  if (r.look !== 2) return upgrade(r);
  const d = defaults();
  const known = new Set();
  const sections = (Array.isArray(r.sections) ? r.sections : [])
    .filter(s => s && SECTIONS[s.key] && !known.has(s.key) && known.add(s.key))
    .map(s => ({ key: s.key, on: bool(s.on, true) }));
  ORDER.forEach(key => { if (!known.has(key)) sections.push({ key, on: true }); }); // empty ones stay hidden from visitors
  return {
    v: 1, look: 2,
    theme: THEMES.some(([k]) => k === r.theme) ? r.theme : 'nuit',
    colors: { accent: HEX.test(r.colors?.accent || '') ? r.colors.accent.toLowerCase() : d.colors.accent },
    autoAccent: bool(r.autoAccent, true),
    hero: { image: POSTER.test(r.hero?.image || '') ? r.hero.image : '', title: str(r.hero?.title, 160),
      x: num(r.hero?.x, 0, 100, 50), y: num(r.hero?.y, 0, 100, 35), zoom: num(r.hero?.zoom, 100, 300, 100) },
    tagline: str(r.tagline, 120),
    music: music(r.music),
    views: bool(r.views, true),
    sections,
    favorites: { items: items(r.favorites?.items, SECTIONS.favorites.max) },
    top5: { items: items(r.top5?.items, 5) },
    quote: { text: str(r.quote?.text, 400), author: str(r.quote?.author, 80) },
    gallery: { images: (Array.isArray(r.gallery?.images) ? r.gallery.images : []).filter(u => typeof u === 'string' && UPLOAD.test(u)).slice(0, 9) },
    badges: { hidden: Array.isArray(r.badges?.hidden) ? r.badges.hidden.filter(x => typeof x === 'string').slice(0, 20) : [] },
    layout: r.layout === 'card' ? 'card' : 'page',
    card: card(r.card),
  };
}

const VIDEO = /^https:\/\/mlyvhtsnwxerobosdyuy\.supabase\.co\/storage\/v1\/object\/public\/media\/[^\s"']+\.(mp4|webm)$/;
const pick = (v, key) => (CARD[key].some(([k]) => k === v) ? v : CARD[key][0][0]);
function card(raw) {
  const c = raw && typeof raw === 'object' ? raw : {}, d = cardDefaults();
  const bgType = pick(c.bgType, 'bgType');
  const bg = bgType === 'video' ? (VIDEO.test(c.bg || '') ? c.bg : '') : bgType === 'image' ? (UPLOAD.test(c.bg || '') || POSTER.test(c.bg || '') ? c.bg : '') : '';
  return {
    bgType, bg, bgColor: HEX.test(c.bgColor || '') ? c.bgColor.toLowerCase() : d.bgColor,
    blur: num(c.blur, 0, 30, d.blur), dim: num(c.dim, 0, 90, d.dim), zoom: num(c.zoom, 0, 30, d.zoom),
    glass: num(c.glass, 0, 100, d.glass), glassBlur: num(c.glassBlur, 0, 40, d.glassBlur), radius: num(c.radius, 0, 48, d.radius),
    glow: bool(c.glow, d.glow), tilt: bool(c.tilt, d.tilt), border: bool(c.border, d.border),
    nameFx: pick(c.nameFx, 'nameFx'), ring: pick(c.ring, 'ring'), particles: pick(c.particles, 'particles'),
    cursor: pick(c.cursor, 'cursor'), font: pick(c.font, 'font'), shape: pick(c.shape, 'shape'),
    showBadges: bool(c.showBadges, d.showBadges), likes: bool(c.likes, d.likes), comments: bool(c.comments, d.comments),
    titleFx: bool(c.titleFx, d.titleFx), volume: num(c.volume, 0, 100, d.volume),
  };
}

/* Designs made with the old editor (widgets, effects…): keep the content, drop the effects. */
function upgrade(r) {
  const ws = Array.isArray(r.widgets) ? r.widgets.filter(w => w && typeof w === 'object') : [];
  const first = (t) => ws.find(w => w.type === t);
  const order = [{ key: 'now', on: true }];
  const push = (key, on) => { if (!order.some(s => s.key === key)) order.push({ key, on }); };
  ws.forEach(w => {
    const key = { favorites: 'favorites', top5: 'top5', activity: 'journal', reviews: 'reviews', gallery: 'gallery', stats: 'stats', quote: 'quote' }[w.type];
    if (key) push(key, w.on !== false);
  });
  push('badges', true);
  const favs = first('favorites')?.data?.items || [];
  const heroImg = (POSTER.test(r.banner?.image || '') && r.banner.image) || items(favs, 12).find(i => i.backdrop)?.backdrop || '';
  return normalise({
    look: 2,
    colors: { accent: r.colors?.accent || r.colors?.primary },
    autoAccent: false,
    hero: { image: heroImg, x: r.banner?.x, y: r.banner?.y ?? 35, zoom: r.banner?.zoom },
    tagline: r.tagline,
    music: r.music,
    views: r.fx?.views,
    sections: order,
    favorites: { items: favs },
    top5: { items: first('top5')?.data?.items },
    quote: first('quote')?.data,
    gallery: first('gallery')?.data,
    badges: r.badges,
  });
}

/* Profiles created before the designer: rebuild from their old columns */
export function fromLegacy(p) {
  return normalise({
    look: 2,
    colors: { accent: p.theme_primary },
    autoAccent: false,
    favorites: { items: p.favorites || [] },
    hero: { image: items(p.favorites, 8).find(i => i.backdrop)?.backdrop || (POSTER.test(p.banner_url || '') ? p.banner_url : '') },
  });
}

/* Published copy: no identity draft (identity lives in profiles). */
export function publicCopy(design) {
  const d = structuredClone(design);
  delete d.identity;
  return d;
}

/* ── CSS custom properties ────────────────────────────────────── */
const lum = (h) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114; };
export function cssVars(d) {
  const t = THEMES.find(([k]) => k === d.theme)[3];
  const a = d.colors.accent;
  return [`--bg:${t.bg}`, `--sf:${t.surface}`, `--ln:${t.line}`, `--tx:${t.text}`, `--mu:${t.muted}`,
    `--ac:${a}`, `--on-ac:${lum(a) > 160 ? '#09090b' : '#ffffff'}`].join(';');
}

/* ── Colour helpers (picker, accent from an image) ────────────── */
export function hexToHsl(hex) {
  const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255);
  const mx = Math.max(r, g, b), mn = Math.min(r, g, b), l = (mx + mn) / 2, d = mx - mn;
  let h = 0, s = 0;
  if (d) {
    s = d / (1 - Math.abs(2 * l - 1));
    h = mx === r ? ((g - b) / d) % 6 : mx === g ? (b - r) / d + 2 : (r - g) / d + 4;
    h = (h * 60 + 360) % 360;
  }
  return [h, s * 100, l * 100];
}
export function hslToHex(h, s, l) {
  s /= 100; l /= 100;
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => Math.round(255 * (l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1))))).toString(16).padStart(2, '0');
  return `#${f(0)}${f(8)}${f(4)}`;
}

// The most present vivid hue of an image, at a lightness that reads on a dark page.
// Needs CORS on the image (TMDB and Supabase storage send it); null otherwise.
export async function accentFrom(url) {
  try {
    // a URL of its own: the browser may hold a copy fetched without CORS by an <img>
    const r = await fetch(`${url}${url.includes('?') ? '&' : '?'}rv-colour`, { mode: 'cors' });
    const img = await createImageBitmap(await r.blob());
    const c = Object.assign(document.createElement('canvas'), { width: 48, height: 27 });
    const x = c.getContext('2d', { willReadFrequently: true });
    x.drawImage(img, 0, 0, c.width, c.height);
    const px = x.getImageData(0, 0, c.width, c.height).data;
    const bins = new Map();
    for (let i = 0; i < px.length; i += 4) {
      const [h, s, l] = hexToHsl(`#${[0, 1, 2].map(k => px[i + k].toString(16).padStart(2, '0')).join('')}`);
      if (s < 12 || l < 10 || l > 90) continue;
      const b = bins.get(Math.round(h / 15)) || { w: 0, h: 0, s: 0, n: 0 };
      b.w += s; b.h += h * s; b.s += s; b.n++;
      bins.set(Math.round(h / 15), b);
    }
    const best = [...bins.values()].sort((a, b) => b.w - a.w)[0];
    if (!best) return null;
    return hslToHex(best.h / best.w, Math.min(88, Math.max(55, best.s / best.n)), 60);
  } catch { return null; }
}
