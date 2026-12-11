// Profile design: one JSON document per profile (draft + published copies in
// public.profile_designs). This module owns its shape: defaults, presets,
// normalisation of anything read from the database, and the CSS it maps to.
// Server-side checks live in public.valid_profile_design().

export const SCENES = [
  ['none', 'Sobre'], ['salle', 'Salle obscure'], ['neon', 'Néon'], ['synth', 'Coucher de soleil'],
  ['aurore', 'Aurore boréale'], ['sakura', 'Sakura'], ['ocean', 'Abysses'], ['noir', 'Film noir'], ['cosmos', 'Cosmos'],
];
export const FRAMES = [['none', 'Aucun'], ['ring', 'Anneau'], ['neon', 'Néon'], ['sparkle', 'Étincelles'], ['film', 'Pellicule'], ['vinyl', 'Vinyle'], ['polaroid', 'Polaroid']];
export const SHAPES = [['circle', 'Rond'], ['squircle', 'Arrondi'], ['square', 'Carré']];
export const FONTS = [['default', 'Classique'], ['serif', 'Élégante'], ['mono', 'Machine'], ['hand', 'Manuscrite'], ['arcade', 'Arcade'], ['impact', 'Affiche']];
export const NAME_FX = [['none', 'Aucun'], ['gradient', 'Dégradé'], ['chrome', 'Chrome'], ['neon', 'Néon'], ['rainbow', 'Arc-en-ciel'], ['outline', 'Contour'], ['glitch', 'Glitch']];
export const PARTICLES = [['none', 'Aucune'], ['stars', 'Étoiles'], ['meteors', 'Étoiles filantes'], ['fireflies', 'Lucioles'], ['snow', 'Neige'], ['petals', 'Pétales'], ['embers', 'Braises'], ['bubbles', 'Bulles']];
export const SIZES = [['sm', 'Petit'], ['md', 'Large'], ['tall', 'Haut'], ['lg', 'Grand'], ['xl', 'Bandeau']];
export const BG_MODES = [['solid', 'Uni'], ['gradient', 'Dégradé'], ['image', 'Image'], ['scene', 'Animé']];
export const BANNER_MODES = [['scene', 'Ambiance'], ['image', 'Image'], ['gradient', 'Dégradé'], ['solid', 'Uni']];
export const WIDGET_STYLES = [['glass', 'Verre'], ['solid', 'Plein'], ['outline', 'Contour'], ['bare', 'Sans fond']];
export const DECO_SPOTS = [['tr', 'En haut à droite'], ['br', 'En bas à droite'], ['tl', 'En haut à gauche'], ['bl', 'En bas à gauche']];

export const COLOR_KEYS = [
  ['primary', 'Principale'], ['secondary', 'Secondaire'], ['accent', 'Accentuation'],
  ['text', 'Texte'], ['card', 'Cartes'], ['border', 'Bordures'],
];

/* ── Widgets ─────────────────────────────────────────────────── */
export const KINDS = [['', 'Tout'], ['film', 'Films'], ['series', 'Séries'], ['anime', 'Anime'], ['book', 'Livres'], ['music', 'Musique'], ['game', 'Jeux']];
const FAV_TITLE = { '': 'Mes coups de cœur', film: 'Mes films préférés', series: 'Mes séries préférées', anime: 'Mes animés préférés', book: 'Mes livres préférés', music: 'Mes albums préférés', game: 'Mes jeux préférés' };
export const WIDGETS = {
  about:     { label: 'À propos de moi', hint: 'Ta bio, tes pronoms, ta date d’arrivée.', size: 'md', variants: [] },
  favorites: { label: 'Mes préférés', hint: 'Films, séries, animés, livres, albums ou jeux.', size: 'lg', variants: [['fan', 'Éventail'], ['coverflow', 'Coverflow'], ['marquee', 'Défilant'], ['grid', 'Grille']], max: 12 },
  top5:      { label: 'Mon top 5', hint: 'Cinq titres, classés.', size: 'xl', variants: [['podium', 'Podium'], ['list', 'Liste']], max: 5 },
  quote:     { label: 'Citation', hint: 'Une réplique ou une phrase qui te ressemble.', size: 'md', variants: [] },
  gallery:   { label: 'Galerie', hint: 'Jusqu’à 9 images à toi.', size: 'lg', variants: [['grid', 'Mosaïque'], ['strip', 'Bandeau']], max: 9 },
  socials:   { label: 'Réseaux sociaux', hint: 'Tes liens, reconnus automatiquement.', size: 'sm', variants: [] },
  stats:     { label: 'Statistiques', hint: 'Calculées depuis ton journal.', size: 'lg', variants: [['full', 'Complet'], ['cards', 'Chiffres seuls']] },
  activity:  { label: 'Activité récente', hint: 'Les derniers titres ajoutés à ton journal.', size: 'xl', variants: [['row', 'Affiches'], ['list', 'Liste']] },
  reviews:   { label: 'Derniers avis', hint: 'Tes derniers avis écrits.', size: 'md', variants: [] },
};
const DEFAULT_TITLE = { about: 'À propos de moi', top5: 'Mon top 5', quote: 'Citation', gallery: 'Galerie', socials: 'Réseaux', stats: 'Statistiques', activity: 'Activité récente', reviews: 'Derniers avis' };
export const favTitle = (kind) => FAV_TITLE[kind] || FAV_TITLE[''];

let seq = 0;
export const newId = () => `w${Date.now().toString(36)}${(seq++).toString(36)}`;

export function makeWidget(type, extra = {}) {
  const meta = WIDGETS[type];
  return {
    id: newId(), type, on: true, visible: 'public',
    title: type === 'favorites' ? favTitle(extra.data?.kind || '') : DEFAULT_TITLE[type],
    desc: '', size: meta.size, style: type === 'favorites' ? 'bare' : 'glass', variant: meta.variants[0]?.[0] || '',
    data: type === 'favorites' ? { kind: '', items: [] } : type === 'top5' ? { items: [] } : type === 'quote' ? { text: '', author: '' }
      : type === 'gallery' ? { images: [] } : type === 'activity' || type === 'reviews' ? { count: 6 } : {},
    ...extra,
  };
}

/* ── Themes: they change look, never content ─────────────────── */
const T = (colors, rest) => ({ colors, ...rest });
export const THEMES = [
  ['default', 'Default Dark', T({ primary: '#e8173c', secondary: '#3b0a14', accent: '#e8173c', text: '#ebebe1', card: '#16160f', border: '#2e2f26' },
    { bg: { mode: 'solid', solid: '#0b0b07' }, banner: { scene: 'salle' }, surface: { opacity: 78, blur: 14, radius: 16, shadow: 40 }, fx: { particles: 'none', glow: false, glowBorders: false, spotlight: true, beam: false }, name: { effect: 'none' } })],
  ['midnight', 'Midnight', T({ primary: '#6366f1', secondary: '#0f172a', accent: '#818cf8', text: '#e2e8f0', card: '#0f1629', border: '#1f2a44' },
    { bg: { mode: 'gradient', from: '#0b1020', to: '#04060c', angle: 180 }, banner: { scene: 'cosmos' }, surface: { opacity: 70, blur: 18, radius: 18, shadow: 50 }, fx: { particles: 'meteors', glow: true, glowBorders: false, spotlight: true, beam: true }, name: { effect: 'gradient' } })],
  ['sakura', 'Sakura', T({ primary: '#ff8fb1', secondary: '#4a1a4a', accent: '#ff8fb1', text: '#fdf2f8', card: '#26101f', border: '#4d2343' },
    { bg: { mode: 'gradient', from: '#1c0b1f', to: '#0b050c', angle: 180 }, banner: { scene: 'sakura' }, surface: { opacity: 66, blur: 20, radius: 22, shadow: 35 }, fx: { particles: 'petals', glow: true, glowBorders: false, spotlight: true, beam: false }, name: { effect: 'gradient' } })],
  ['cyberpunk', 'Cyberpunk', T({ primary: '#fcee0a', secondary: '#00f0ff', accent: '#fcee0a', text: '#e6f7ff', card: '#0d0d12', border: '#3a3a10' },
    { bg: { mode: 'solid', solid: '#07070b' }, banner: { scene: 'neon' }, surface: { opacity: 92, blur: 0, radius: 4, shadow: 60 }, fx: { particles: 'none', glow: true, glowBorders: true, spotlight: true, beam: true, grain: true }, name: { effect: 'glitch' } })],
  ['anime', 'Anime', T({ primary: '#ff6b9d', secondary: '#7c5cff', accent: '#7c5cff', text: '#f5f3ff', card: '#1a1530', border: '#3a2f66' },
    { bg: { mode: 'gradient', from: '#151030', to: '#0a0814', angle: 160 }, banner: { scene: 'synth' }, surface: { opacity: 72, blur: 16, radius: 20, shadow: 45 }, fx: { particles: 'stars', glow: true, glowBorders: false, spotlight: true, beam: true }, name: { effect: 'rainbow' } })],
  ['gothic', 'Gothic', T({ primary: '#9f1239', secondary: '#1a0006', accent: '#be123c', text: '#e7e2dc', card: '#120a0b', border: '#3a1519' },
    { bg: { mode: 'solid', solid: '#060304' }, banner: { scene: 'noir' }, surface: { opacity: 88, blur: 6, radius: 6, shadow: 70 }, fx: { particles: 'embers', glow: false, glowBorders: false, spotlight: true, beam: false, grain: true }, name: { effect: 'none', font: 'serif' } })],
  ['neon', 'Neon', T({ primary: '#ff2bd6', secondary: '#22d3ee', accent: '#22d3ee', text: '#f0f9ff', card: '#0b0618', border: '#3b1660' },
    { bg: { mode: 'gradient', from: '#0d0420', to: '#05020c', angle: 180 }, banner: { scene: 'neon' }, surface: { opacity: 74, blur: 14, radius: 14, shadow: 50 }, fx: { particles: 'fireflies', glow: true, glowBorders: true, spotlight: true, beam: true }, name: { effect: 'neon' } })],
  ['minimal', 'Minimal', T({ primary: '#e9e9e2', secondary: '#2b2b27', accent: '#e9e9e2', text: '#e9e9e2', card: '#121210', border: '#262622' },
    { bg: { mode: 'solid', solid: '#0b0b0a' }, banner: { scene: 'none' }, surface: { opacity: 100, blur: 0, radius: 10, shadow: 0 }, fx: { particles: 'none', glow: false, glowBorders: false, spotlight: false, beam: false, grain: false }, name: { effect: 'none' } })],
  ['glass', 'Glass', T({ primary: '#a5b4fc', secondary: '#0ea5e9', accent: '#a5b4fc', text: '#f8fafc', card: '#ffffff', border: '#ffffff' },
    { bg: { mode: 'gradient', from: '#1e1b4b', to: '#0c4a6e', angle: 135 }, banner: { scene: 'aurore' }, surface: { opacity: 8, blur: 28, radius: 24, shadow: 45 }, fx: { particles: 'fireflies', glow: true, glowBorders: false, spotlight: true, beam: false }, name: { effect: 'chrome' } })],
  ['sunset', 'Sunset', T({ primary: '#ff7a59', secondary: '#a3245f', accent: '#ffb86b', text: '#fff7ed', card: '#1f0f1a', border: '#4a1d33' },
    { bg: { mode: 'gradient', from: '#1a0b1e', to: '#0c0610', angle: 180 }, banner: { scene: 'synth' }, surface: { opacity: 74, blur: 16, radius: 18, shadow: 45 }, fx: { particles: 'embers', glow: true, glowBorders: false, spotlight: true, beam: false }, name: { effect: 'gradient' } })],
  ['ocean', 'Ocean', T({ primary: '#38bdf8', secondary: '#0c4a6e', accent: '#38bdf8', text: '#e0f2fe', card: '#071c2c', border: '#123a55' },
    { bg: { mode: 'gradient', from: '#06263d', to: '#020b14', angle: 180 }, banner: { scene: 'ocean' }, surface: { opacity: 70, blur: 18, radius: 18, shadow: 45 }, fx: { particles: 'bubbles', glow: false, glowBorders: false, spotlight: true, beam: false }, name: { effect: 'gradient' } })],
  ['cherry', 'Cherry Blossom', T({ primary: '#f43f5e', secondary: '#fda4af', accent: '#fb7185', text: '#fff1f2', card: '#241016', border: '#4c1d2a' },
    { bg: { mode: 'gradient', from: '#2a0f18', to: '#0d0508', angle: 200 }, banner: { scene: 'sakura' }, surface: { opacity: 76, blur: 14, radius: 20, shadow: 40 }, fx: { particles: 'petals', glow: false, glowBorders: false, spotlight: true, beam: false }, name: { effect: 'none', font: 'hand' } })],
];

/* ── Defaults ─────────────────────────────────────────────────── */
export function defaults() {
  return {
    v: 1,
    theme: 'default',
    colors: { primary: '#e8173c', secondary: '#3b0a14', accent: '#e8173c', text: '#ebebe1', card: '#16160f', border: '#2e2f26', name: '#ffffff', handle: '#9d9e93' },
    name: { font: 'default', effect: 'none' },
    tagline: '',
    bg: { mode: 'solid', solid: '#0b0b07', from: '#14140f', to: '#0b0b07', angle: 180, image: '', scene: 'none', dim: 55 },
    banner: { mode: 'scene', scene: 'salle', image: '', x: 50, y: 40, zoom: 100, overlay: '#000000', overlayAlpha: 0, from: '#e8173c', to: '#0b0b07', angle: 135, solid: '#1d1d17', height: 'md' },
    avatar: { frame: 'none', shape: 'circle', size: 'lg', deco: '', decoSpot: 'tr' },
    surface: { opacity: 78, blur: 14, radius: 16, shadow: 40 },
    fx: { particles: 'none', density: 60, mouse: true, glow: false, depth: true, glowBorders: false, motion: true, hover: true,
      spotlight: true, beam: false, tilt: true, grain: false, typing: true, intro: true },
    layout: { columns: 2, width: 'normal', align: 'left' },
    autoColors: true,
    badges: { hidden: [] },
    widgets: [],
  };
}

/* ── Normalisation: never trust what comes back from storage ──── */
const HEX = /^#[0-9a-f]{6}$/i;
const IMG = /^https:\/\/(mlyvhtsnwxerobosdyuy\.supabase\.co\/storage\/v1\/object\/public\/avatars\/|image\.tmdb\.org\/t\/p\/|cdn\.cloudflare\.steamstatic\.com\/)/;
const POSTER = /^https:\/\/(mlyvhtsnwxerobosdyuy\.supabase\.co\/storage\/v1\/object\/public\/avatars\/|image\.tmdb\.org\/t\/p\/|[a-z0-9.-]*steamstatic\.com\/|covers\.openlibrary\.org\/|[a-z0-9-]+\.dzcdn\.net\/|cdn\.myanimelist\.net\/|static\.tvmaze\.com\/|upload\.wikimedia\.org\/|coverartarchive\.org\/|[a-z0-9-]+\.archive\.org\/)/;
const one = (list, v, d = list[0][0]) => (list.some(([k]) => k === v) ? v : d);
const num = (v, lo, hi, d) => (Number.isFinite(+v) ? Math.min(hi, Math.max(lo, Math.round(+v))) : d);
const str = (v, max) => (typeof v === 'string' ? v.slice(0, max) : '');
const col = (v, d) => (HEX.test(v || '') ? v.toLowerCase() : d);
const img = (v) => (typeof v === 'string' && IMG.test(v) ? v : '');
const bool = (v, d) => (typeof v === 'boolean' ? v : d);

function item(i) {
  if (!i || typeof i !== 'object' || !KINDS.some(([k]) => k && k === i.type)) return null;
  return { id: str(String(i.id ?? ''), 80), type: i.type, title: str(i.title, 160), year: str(String(i.year ?? ''), 4),
    poster: POSTER.test(i.poster || '') ? i.poster : '', backdrop: IMG.test(i.backdrop || '') ? i.backdrop : '' };
}

function widget(w) {
  if (!w || !WIDGETS[w.type]) return null;
  const meta = WIDGETS[w.type];
  const d = w.data || {};
  const data = w.type === 'favorites' ? { kind: one(KINDS, d.kind, ''), items: (d.items || []).map(item).filter(Boolean).slice(0, meta.max) }
    : w.type === 'top5' ? { items: (d.items || []).map(item).filter(Boolean).slice(0, 5) }
    : w.type === 'quote' ? { text: str(d.text, 400), author: str(d.author, 80) }
    : w.type === 'gallery' ? { images: (d.images || []).filter(u => typeof u === 'string' && IMG.test(u)).slice(0, 9) }
    : w.type === 'activity' || w.type === 'reviews' ? { count: num(d.count, 3, 12, 6) }
    : w.type === 'stats' ? {} : w.type === 'about' ? { since: bool(d.since, true) } : {};
  return {
    id: /^[a-z0-9]{2,24}$/i.test(w.id || '') ? w.id : newId(), type: w.type, on: bool(w.on, true),
    visible: w.visible === 'private' ? 'private' : 'public',
    title: str(w.title, 60), desc: str(w.desc, 160),
    size: SIZES.some(([k]) => k === w.size) ? w.size : w.size === 'half' ? 'md' : w.size === 'full' ? 'xl' : meta.size, style: one(WIDGET_STYLES, w.style),
    variant: meta.variants.length ? one(meta.variants, w.variant) : '', data,
  };
}

export function normalise(raw) {
  const d = defaults();
  const r = raw && typeof raw === 'object' ? raw : {};
  const c = r.colors || {};
  return {
    v: 1,
    theme: THEMES.some(([k]) => k === r.theme) ? r.theme : 'custom',
    colors: Object.fromEntries(Object.entries(d.colors).map(([k, def]) => [k, col(c[k], def)])),
    name: { font: one(FONTS, r.name?.font), effect: one(NAME_FX, r.name?.effect) },
    tagline: str(r.tagline, 120),
    bg: { mode: one(BG_MODES, r.bg?.mode, d.bg.mode), solid: col(r.bg?.solid, d.bg.solid), from: col(r.bg?.from, d.bg.from), to: col(r.bg?.to, d.bg.to),
      angle: num(r.bg?.angle, 0, 360, 180), image: img(r.bg?.image), scene: one(SCENES, r.bg?.scene), dim: num(r.bg?.dim, 0, 90, 55) },
    banner: { mode: one(BANNER_MODES, r.banner?.mode), scene: one(SCENES, r.banner?.scene, d.banner.scene), image: img(r.banner?.image),
      x: num(r.banner?.x, 0, 100, 50), y: num(r.banner?.y, 0, 100, 40), zoom: num(r.banner?.zoom, 100, 250, 100),
      overlay: col(r.banner?.overlay, '#000000'), overlayAlpha: num(r.banner?.overlayAlpha, 0, 90, 0),
      from: col(r.banner?.from, d.banner.from), to: col(r.banner?.to, d.banner.to), angle: num(r.banner?.angle, 0, 360, 135),
      solid: col(r.banner?.solid, d.banner.solid), height: one([['sm'], ['md'], ['lg']], r.banner?.height, 'md') },
    avatar: { frame: one(FRAMES, r.avatar?.frame), shape: one(SHAPES, r.avatar?.shape), size: r.avatar?.size === 'md' ? 'md' : 'lg',
      deco: str(r.avatar?.deco, 16), decoSpot: one(DECO_SPOTS, r.avatar?.decoSpot) },
    surface: { opacity: num(r.surface?.opacity, 0, 100, d.surface.opacity), blur: num(r.surface?.blur, 0, 40, d.surface.blur),
      radius: num(r.surface?.radius, 0, 32, d.surface.radius), shadow: num(r.surface?.shadow, 0, 100, d.surface.shadow) },
    fx: { particles: one(PARTICLES, r.fx?.particles), density: num(r.fx?.density, 10, 100, 60), mouse: bool(r.fx?.mouse, true),
      glow: bool(r.fx?.glow, false), depth: bool(r.fx?.depth, true), glowBorders: bool(r.fx?.glowBorders, false),
      motion: bool(r.fx?.motion, true), hover: bool(r.fx?.hover, true), spotlight: bool(r.fx?.spotlight, true), beam: bool(r.fx?.beam, false),
      tilt: bool(r.fx?.tilt, true), grain: bool(r.fx?.grain, false), typing: bool(r.fx?.typing, true), intro: bool(r.fx?.intro, true) },
    layout: { columns: r.layout?.columns === 1 ? 1 : 2, width: r.layout?.width === 'wide' ? 'wide' : 'normal', align: r.layout?.align === 'center' ? 'center' : 'left' },
    autoColors: bool(r.autoColors, false),
    badges: { hidden: Array.isArray(r.badges?.hidden) ? r.badges.hidden.filter(x => typeof x === 'string').slice(0, 20) : [] },
    widgets: Array.isArray(r.widgets) ? r.widgets.map(widget).filter(Boolean).slice(0, 24) : [],
  };
}

/* Profiles created before the designer: rebuild a design from their old columns */
const LEGACY_SCENE = { none: 'none', salle: 'salle', neon: 'neon', synth: 'synth', aurore: 'aurore', sakura: 'sakura', ocean: 'ocean', noir: 'noir', cosmos: 'cosmos' };
export function fromLegacy(p) {
  const d = defaults();
  const s = p.style || {};
  if (s.scene) d.banner.scene = LEGACY_SCENE[s.scene] || 'salle';
  if (p.banner_url) { d.banner.mode = 'image'; d.banner.image = img(p.banner_url); }
  if (HEX.test(p.theme_primary || '')) { d.colors.primary = d.colors.accent = p.theme_primary.toLowerCase(); }
  d.avatar.frame = one(FRAMES, s.frame);
  d.name = { font: one(FONTS, s.font ?? p.name_font), effect: one(NAME_FX, s.fx ?? p.name_effect) };
  const favs = (p.favorites || []).map(item).filter(Boolean);
  d.widgets = [
    makeWidget('about'),
    makeWidget('stats'),
    ...(favs.length ? [makeWidget('favorites', { variant: 'fan', style: 'bare', title: 'Ma vitrine', data: { kind: '', items: favs } })] : []),
    ...((p.links || []).length ? [makeWidget('socials')] : []),
    makeWidget('activity'),
    makeWidget('reviews'),
  ];
  return normalise(d);
}

/* Apply a theme to the look only; content, identity, banner image and widgets stay. */
export function applyTheme(design, id) {
  const t = THEMES.find(([k]) => k === id)?.[2];
  if (!t) return design;
  const d = structuredClone(design);
  d.theme = id;
  d.colors = { ...d.colors, ...t.colors };
  d.bg = { ...d.bg, ...t.bg };
  if (d.banner.mode !== 'image') d.banner.mode = 'scene';
  d.banner.scene = t.banner.scene;
  d.surface = { ...d.surface, ...t.surface };
  d.fx = { ...d.fx, ...t.fx };
  d.name = { ...d.name, ...t.name };
  return normalise(d);
}

/* Published copy: no private widget, no identity draft (identity lives in profiles). */
export function publicCopy(design) {
  const d = structuredClone(design);
  delete d.identity;
  d.widgets = d.widgets.filter(w => w.visible !== 'private');
  return d;
}

/* ── CSS custom properties for a design ────────────────────────── */
const lum = (h) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114; };
export function cssVars(d) {
  const c = d.colors;
  return [
    `--accent:${c.accent}`, `--accent3:${c.accent}`, `--on:${lum(c.accent) > 160 ? '#0b0b07' : '#fff'}`,
    `--pp-primary:${c.primary}`, `--pp-secondary:${c.secondary}`, `--pp-accent:${c.accent}`,
    `--pp-text:${c.text}`, `--pp-card:${c.card}`, `--pp-border:${c.border}`, `--pp-name:${c.name}`, `--pp-handle:${c.handle}`,
    `--pp-alpha:${d.surface.opacity}%`, `--pp-blur:${d.surface.blur}px`, `--pp-radius:${d.surface.radius}px`, `--pp-shadow:${d.surface.shadow / 100}`,
    `--pp-bg-solid:${d.bg.solid}`, `--pp-bg-from:${d.bg.from}`, `--pp-bg-to:${d.bg.to}`, `--pp-bg-angle:${d.bg.angle}deg`, `--pp-bg-dim:${d.bg.dim / 100}`,
    `--pp-b-x:${d.banner.x}%`, `--pp-b-y:${d.banner.y}%`, `--pp-b-zoom:${d.banner.zoom / 100}`,
    `--pp-b-overlay:${d.banner.overlay}`, `--pp-b-alpha:${d.banner.overlayAlpha / 100}`,
    `--pp-b-from:${d.banner.from}`, `--pp-b-to:${d.banner.to}`, `--pp-b-angle:${d.banner.angle}deg`, `--pp-b-solid:${d.banner.solid}`,
  ].join(';');
}

export const fxClasses = (d) => [
  `pp-fx-${d.fx.particles}`, d.fx.glow && 'pp-glow', d.fx.depth && 'pp-depth', d.fx.glowBorders && 'pp-glowb',
  !d.fx.motion && 'pp-still', d.fx.hover && 'pp-hover', d.fx.spotlight && 'pp-spot', d.fx.beam && 'pp-beam', d.fx.grain && 'pp-grain', `pp-w-${d.layout.width}`, `pp-cols-${d.layout.columns}`, `pp-align-${d.layout.align}`,
].filter(Boolean).join(' ');

/* ── Colour helpers: one main colour can drive the whole palette ─ */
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
// Build a coherent dark palette (cards, borders, text, background) from one colour
export function derive(hex) {
  const [h, s] = hexToHsl(hex);
  const ss = Math.min(s, 70);
  return {
    colors: { primary: hex, accent: hex, secondary: hslToHex((h + 330) % 360, Math.min(s, 80), 30), text: hslToHex(h, 20, 93),
      card: hslToHex(h, ss * .45, 9), border: hslToHex(h, ss * .5, 20), name: '#ffffff', handle: hslToHex(h, 12, 64) },
    bg: { solid: hslToHex(h, ss * .4, 5), from: hslToHex(h, ss * .55, 11), to: hslToHex(h, ss * .3, 4) },
  };
}
export const PALETTES = [
  ['Rewind', '#e8173c'], ['Lilas', '#a78bfa'], ['Menthe', '#34d399'], ['Lagon', '#22d3ee'], ['Azur', '#3b82f6'], ['Rose', '#f472b6'],
  ['Mandarine', '#fb923c'], ['Or', '#f5b82e'], ['Cerise', '#e11d48'], ['Acide', '#a3e635'], ['Indigo', '#6366f1'], ['Corail', '#ff6b6b'],
];
