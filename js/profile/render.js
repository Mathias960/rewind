// Profile page HTML, shared by the public page and the editor's live preview.
// Pure functions: (profile identity, design, journal entries) -> HTML string.
import { esc, hq } from '../utils.js';
import { typeLabel } from '../views/ui.js';
import { cssVars, fxClasses, WIDGETS, KINDS, stickerSvg } from './design.js';

/* ── Shared bits ─────────────────────────────────────────────── */
const STAR = '<svg viewBox="-2.5 -2.5 29 29" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';
const mini = (v) => `<span class="mini-stars" style="--v:${+v}" role="img" aria-label="${(+v).toLocaleString('fr-FR')} sur 5"><span>${STAR.repeat(5)}</span><span class="fg">${STAR.repeat(5)}</span></span>`;
const sceneHtml = (k) => `<div class="scene scene-${k}" aria-hidden="true"><i></i><i></i><i></i></div>`;
const href = (i) => `#/m/${esc(i.type || i.media_type)}/${esc(String(i.id ?? i.media_id))}`;
const date = (iso) => new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });

const PLATFORMS = [
  [/instagram\.com$/, 'Instagram', '#e1306c'], [/(^|\.)x\.com$|twitter\.com$/, 'X', '#e7e7e7'],
  [/tiktok\.com$/, 'TikTok', '#25f4ee'], [/youtube\.com$|youtu\.be$/, 'YouTube', '#ff0033'],
  [/twitch\.tv$/, 'Twitch', '#9146ff'], [/letterboxd\.com$/, 'Letterboxd', '#00e054'],
  [/discord\.(gg|com)$/, 'Discord', '#5865f2'], [/steamcommunity\.com$/, 'Steam', '#66c0f4'],
  [/anilist\.co$/, 'AniList', '#02a9ff'], [/myanimelist\.net$/, 'MyAnimeList', '#2e51a2'],
  [/spotify\.com$/, 'Spotify', '#1ed760'], [/github\.com$/, 'GitHub', '#e7e7e7'],
];
export function safeUrl(u) {
  if (!u) return '';
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; }
}
export function linkInfo(u) {
  const url = safeUrl(u);
  if (!url) return null;
  const { hostname, pathname } = new URL(url);
  const host = hostname.replace(/^www\./, '');
  const [, name = 'Lien', color = '#9d9e93'] = PLATFORMS.find(([re]) => re.test(host)) || [];
  const handle = pathname.split('/').filter(Boolean).pop() || host;
  return { url, name, color, handle: decodeURIComponent(handle).slice(0, 32) };
}

/* ── Badges, earned from the journal ──────────────────────────── */
// [key, label, why, tier, colour]; tier drives the effects (common < rare < epic < legendary)
export const TIERS = { common: 'Commun', rare: 'Rare', epic: 'Épique', legendary: 'Légendaire' };
const TIER_RANK = { legendary: 0, epic: 1, rare: 2, common: 3 };
export function badges(p, list) {
  const n = (t) => list.filter(e => e.media_type === t).length;
  const out = [];
  const add = (ok, ...b) => ok && out.push(b);
  add(new Date(p.created_at) < new Date('2027-01-01'), 'early', 'Pionnier', 'Inscrit avant 2027', 'legendary', '#ffb627');
  add(list.length >= 100, 'century', 'Centurion', '100 titres au journal', 'legendary', '#ff5e3a');
  add(n('film') >= 50, 'cinephile', 'Cinéphile', '50 films notés', 'epic', '#e8173c');
  add(n('series') >= 20, 'binge', 'Binge-watcher', '20 séries notées', 'epic', '#a855f7');
  add(n('anime') >= 20, 'otaku', 'Otaku', '20 anime notés', 'epic', '#f472b6');
  add(n('book') >= 10, 'reader', 'Rat de bibliothèque', '10 livres notés', 'epic', '#22c55e');
  add(stats(list).streak >= 7, 'marathon', 'Marathonien', '7 jours d’affilée au journal', 'epic', '#fb923c');
  add(list.filter(e => e.review).length >= 10, 'critic', 'Critique', '10 avis écrits', 'rare', '#38bdf8');
  add(list.filter(e => e.liked).length >= 10, 'heart', 'Grand cœur', '10 coups de cœur', 'rare', '#ff4d6d');
  add(n('game') >= 10, 'gamer', 'Manette d’or', '10 jeux notés', 'rare', '#84cc16');
  add(n('music') >= 10, 'music', 'Mélomane', '10 albums notés', 'rare', '#f59e0b');
  add(new Set(list.map(e => e.media_type)).size >= 4, 'explorer', 'Touche-à-tout', '4 types de médias au journal', 'rare', '#14b8a6');
  add(list.length >= 1, 'first', 'Premier pas', 'A noté son premier titre', 'common', '#94a3b8');
  return out.sort((a, b) => TIER_RANK[a[3]] - TIER_RANK[b[3]]);
}
export const BADGE_ICON = {
  early: '<path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/>',
  century: '<path d="M3 8l4 4 5-7 5 7 4-4-2 11H5z"/><path d="M5 19h14"/>',
  first: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  critic: '<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>',
  cinephile: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 6l2 4M12 6l2 4M17 6l2 4"/>',
  binge: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8M10 9l4 2-4 2z"/>',
  otaku: '<path d="M12 3l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L3 10l6-1z"/>',
  reader: '<path d="M4 5h7v15H4zM13 5h7v15h-7z"/>',
  heart: '<path d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z"/>',
  marathon: '<path d="M12 22c4 0 7-3 7-7 0-5-5-7-4-12-3 2-6 5-6 9-1-1-2-2-2-4-2 2-2 4-2 7 0 4 3 7 7 7z"/>',
  gamer: '<path d="M6 8h12a4 4 0 0 1 4 4v1a3 3 0 0 1-5.4 1.8L15 13H9l-1.6 1.8A3 3 0 0 1 2 13v-1a4 4 0 0 1 4-4z"/><path d="M7 10v3M5.5 11.5h3M16 11h.01M18 12h.01"/>',
  music: '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>',
  explorer: '<circle cx="12" cy="12" r="9"/><path d="M15.5 8.5l-2 5-5 2 2-5z"/>',
};
const badgeSvg = (k, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BADGE_ICON[k]}</svg>`;
export const badgeHtml = ([k, label, why, tier, c], n = 0) => `
  <li class="pp-badge pb-${tier}" tabindex="0" aria-label="${esc(label)}, ${TIERS[tier]} : ${esc(why)}" style="--c:${c};--n:${n}">
    <span class="pb-gem"><span class="pb-ring"></span><span class="pb-face">${badgeSvg(k, 18)}</span></span>
    <span class="tip"><span class="tip-gem pb-gem"><span class="pb-ring"></span><span class="pb-face">${badgeSvg(k, 26)}</span></span><span><b>${esc(label)}</b><em>${TIERS[tier]}</em><small>${esc(why)}</small></span></span>
  </li>`;

/* ── Stats from the journal ──────────────────────────────────── */
/* ── Stats from the journal ──────────────────────────────────── */
const SPLIT = [['film', 'Films', '#ff5c78'], ['series', 'Séries', '#a78bfa'], ['anime', 'Anime', '#f472b6'], ['book', 'Livres', '#fb923c'], ['music', 'Albums', '#38bdf8'], ['game', 'Jeux', '#3ddc97']];
export function stats(list) {
  const rated = list.filter(e => e.rating);
  const hist = Array.from({ length: 10 }, (_, k) => rated.filter(e => Math.round(+e.rating * 2) === k + 1).length);
  // longest run of consecutive days with at least one entry
  const days = [...new Set(list.map(e => (e.watched_on || e.created_at || '').slice(0, 10)).filter(Boolean))].sort();
  let streak = days.length ? 1 : 0, run = 1;
  for (let k = 1; k < days.length; k++) {
    run = (new Date(days[k]) - new Date(days[k - 1])) / 864e5 === 1 ? run + 1 : 1;
    streak = Math.max(streak, run);
  }
  return {
    total: list.length,
    avg: rated.length ? rated.reduce((s, e) => s + +e.rating, 0) / rated.length : 0,
    rated: rated.length,
    reviews: list.filter(e => e.review).length,
    likes: list.filter(e => e.liked).length,
    hist, streak,
    split: SPLIT.map(([t, l, c]) => [t, l, list.filter(e => e.media_type === t).length, c]).filter(([, , n]) => n),
  };
}

/* ── Header pieces ────────────────────────────────────────────── */
export function avatarHtml(p, d, src) {
  const name = p.display_name || p.username || '?';
  const img = src ?? p.avatar_url;
  const a = d.avatar;
  return `
    <div class="av pp-av frame-${a.frame} shape-${a.shape} av-${a.size}">
      <div class="av-in">${img ? `<img src="${esc(img)}" alt="">` : `<span>${esc(name[0].toUpperCase())}</span>`}</div>
      ${a.deco ? `<span class="pp-deco pp-deco-${a.decoSpot}" aria-hidden="true">${stickerSvg(a.deco)}</span>` : ''}
    </div>`;
}

function bgHtml(d) {
  const b = d.bg;
  return `
    <div class="pp-bg" aria-hidden="true"><div class="pp-bg-in pp-bg-${b.mode}">
      ${b.mode === 'image' && b.image ? `<img src="${esc(hq(b.image, 'original'))}" alt="">` : ''}
      ${b.mode === 'scene' ? sceneHtml(b.scene) : ''}
      ${b.mode === 'image' || b.mode === 'scene' ? '<i class="pp-dim"></i>' : ''}
      ${d.fx.glow ? '<i class="pp-aurora"></i><i class="pp-aurora pp-aurora-2"></i><i class="pp-aurora pp-aurora-3"></i>' : ''}
      ${d.fx.grain ? '<i class="pp-grain-l"></i>' : ''}
      <i class="pp-vignette"></i>
    </div>
    ${d.fx.particles !== 'none' ? '<canvas class="pp-canvas"></canvas>' : ''}</div>`;
}

function bannerHtml(d) {
  const b = d.banner;
  const art = b.mode === 'image' && b.image ? `<img class="pp-b-img" src="${esc(hq(b.image, 'original'))}" alt="">`
    : b.mode === 'gradient' ? '<i class="pp-b-grad"></i>'
    : b.mode === 'solid' ? '<i class="pp-b-solid"></i>'
    : sceneHtml(b.scene);
  return `<div class="pp-banner pp-bh-${b.height}">${art}<i class="pp-b-ov"></i><i class="pp-b-fade"></i></div>`;
}

/* ── Widgets ──────────────────────────────────────────────────── */
const sub = (i) => esc([typeLabel(i.type || i.media_type), i.year].filter(Boolean).join(', '));
// Poster with an "ambilight": a blurred copy glows behind it
const glowPoster = (src, alt = '', size = 'w780') => src
  ? `<span class="pw-glow"><img class="pw-glow-bg" src="${esc(hq(src, 'w342'))}" alt="" aria-hidden="true"><img class="pw-glow-img" src="${esc(hq(src, size))}" alt="${esc(alt)}" loading="lazy"></span>`
  : '<span class="pw-noposter"></span>';

/* ── Poster mosaic: fills its tile, whatever the tile's size ──────
   Tiles have fixed shapes (sm 1×1, md 2×1, tall 1×2, lg 2×2, xl 4×1), so the number of
   2:3 posters that fit is known: pick the densest grid that the items can fill. With
   fewer items, posters sit in a row over a blurred copy of the first one. */
const TILE_RATIO = { sm: 1.28, md: 2.6, tall: .62, lg: 1.28, xl: 5.2 };
function mosaic(items, size, { rank = false, span = null } = {}) {
  const A = span ? span.w / (span.h * .9) : TILE_RATIO[size] || 1.28;
  let best = null;
  for (let r = 1; r <= 3; r++) {
    const c = Math.max(1, Math.round(A * r / .667));
    if (c * r <= items.length) best = { c, r };
  }
  const cell = (i, k) => `
    <a class="pw-tile" href="${href(i)}" title="${esc(i.title)}" style="--k:${k}">
      ${i.poster ? `<img src="${esc(hq(i.poster))}" alt="${esc(i.title)}" loading="lazy">` : '<span class="pw-noposter"></span>'}
      ${rank ? `<span class="pw-rank-badge">${k + 1}</span>` : ''}
      <span class="pw-tile-t"><b>${esc(i.title)}</b>${i.rating ? mini(i.rating) : `<small>${sub(i)}</small>`}</span>
    </a>`;
  if (!best || rank) {
    const bg = items[0]?.backdrop || items[0]?.poster;
    return `<div class="pw-shelf" style="--n:${items.length}">
      ${bg ? `<img class="pw-shelf-bg" src="${esc(hq(bg, 'w780'))}" alt="" aria-hidden="true">` : ''}
      <div class="pw-shelf-row">${items.map(cell).join('')}</div></div>`;
  }
  return `<div class="pw-mosaic" style="--c:${best.c};--r:${best.r}">${items.slice(0, best.c * best.r).map(cell).join('')}</div>`;
}
const WICON = {
  about: '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>',
  favorites: '<path d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z"/>',
  top5: '<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/>',
  quote: '<path d="M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6"/>',
  gallery: '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>',
  socials: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
  stats: '<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>',
  activity: '<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>',
  reviews: '<path d="M4 5h16v11H8l-4 4z"/>',
};
const BLEED = (w) => (w.type === 'favorites' && (w.variant === 'grid' || !w.variant)) || w.type === 'gallery' || (w.type === 'activity' && w.variant !== 'list') || (w.type === 'top5' && w.variant !== 'list');

const W = {
  about(w, { p }) {
    const facts = [p.pronouns && ['Pronoms', p.pronouns], w.data.since !== false && ['Membre depuis', date(p.created_at || Date.now())]].filter(Boolean);
    if (!p.bio) return '';
    return `${p.bio ? `<p class="pw-bio">${esc(p.bio)}</p>` : ''}
      ${facts.length ? `<dl class="pw-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}`;
  },
  favorites(w, { span }) {
    const items = w.data.items;
    if (items.length && (w.variant === 'grid' || !w.variant)) return mosaic(items, w.size, { span });
    if (!items.length) return '';
    if (w.variant === 'fan' || w.variant === 'coverflow') {
      const list = items.slice(0, w.variant === 'fan' ? 5 : 9);
      const mid = (list.length - 1) / 2;
      return `<div class="pw-${w.variant}" style="--n:${list.length}">${list.map((i, k) => `
        <a class="pw-card" href="${href(i)}" style="--k:${k};--d:${k - mid};--ad:${Math.abs(k - mid)}" title="${esc(i.title)}">
          ${glowPoster(i.poster, i.title)}<span class="pw-shine" aria-hidden="true"></span>
          <span class="pw-card-t"><b>${esc(i.title)}</b><small>${sub(i)}</small></span>
        </a>`).join('')}</div>`;
    }
    if (w.variant === 'marquee') {
      const row = items.map(i => `<a class="pw-mq-item" href="${href(i)}" title="${esc(i.title)}">${i.poster ? `<img src="${esc(hq(i.poster, 'w342'))}" alt="${esc(i.title)}" loading="lazy">` : '<span class="pw-noposter"></span>'}</a>`).join('');
      return `<div class="pw-marquee" style="--n:${items.length}"><div class="pw-mq-track">${row}${row.replaceAll('class="pw-mq-item"', 'class="pw-mq-item" aria-hidden="true" tabindex="-1"')}</div></div>`;
    }
    return `<div class="pw-posters pw-grid">${items.map(i => `
      <a class="pw-poster" href="${href(i)}">${i.poster ? `<img src="${esc(hq(i.poster))}" alt="" loading="lazy">` : '<span class="pw-noposter"></span>'}
        <span class="pw-poster-t"><b>${esc(i.title)}</b><small>${sub(i)}</small></span></a>`).join('')}</div>`;
  },
  top5(w) {
    const items = w.data.items;
    if (!items.length) return '';
    if (w.variant === 'list') {
      return `<ol class="pw-rank">${items.map((i, k) => `
        <li style="--k:${k}"><a href="${href(i)}"><b class="pw-rank-n">${k + 1}</b>
          ${i.poster ? `<img src="${esc(hq(i.poster, 'w342'))}" alt="" loading="lazy">` : '<span class="pw-noposter"></span>'}
          <span><b>${esc(i.title)}</b><small>${sub(i)}</small></span></a></li>`).join('')}</ol>`;
    }
    if (items.length) return mosaic(items, w.size, { rank: true });
    return `<ol class="pw-podium">${items.map((i, k) => `
      <li style="--k:${k}"><a href="${href(i)}" title="${esc(i.title)}">
        ${k === 0 ? glowPoster(i.poster, i.title) : i.poster ? `<img src="${esc(hq(i.poster))}" alt="${esc(i.title)}" loading="lazy">` : '<span class="pw-noposter"></span>'}
        <span class="pw-podium-n" aria-hidden="true">${k + 1}</span>
      </a><b>${esc(i.title)}</b></li>`).join('')}</ol>`;
  },
  quote(w) {
    if (!w.data.text) return '';
    return `<figure class="pw-quote"><span class="pw-quote-mark" aria-hidden="true">“</span><blockquote>${esc(w.data.text)}</blockquote>${w.data.author ? `<figcaption>${esc(w.data.author)}</figcaption>` : ''}</figure>`;
  },
  gallery(w) {
    if (!w.data.images.length) return '';
    return `<div class="pw-gallery pw-g-${w.variant}" style="--n:${w.data.images.length};--rows:${Math.min(3, Math.ceil(w.data.images.length / 3))}">${w.data.images.map(u => `
      <a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="" loading="lazy"></a>`).join('')}</div>`;
  },
  socials(w, { p }) {
    const links = (p.links || []).map(linkInfo).filter(Boolean);
    if (!links.length) return '';
    return `<ul class="pw-links">${links.map(l => `
      <li><a href="${esc(l.url)}" target="_blank" rel="noopener nofollow ugc" style="--c:${l.color}">
        <i aria-hidden="true">${esc(l.name[0])}</i>
        <span><b>${esc(l.name)}</b>${esc(l.handle)}</span>
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>
      </a></li>`).join('')}</ul>`;
  },
  stats(w, { list }) {
    const s = stats(list);
    const fr = (v, d = 0) => (+v).toFixed(d).replace('.', ',');
    const STAR = '<svg viewBox="0 0 24 24"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';
    // activity calendar: the last 22 weeks, one cell per day (GitHub style)
    const WEEKS = 22, day = (x) => (x.watched_on || x.created_at || '').slice(0, 10);
    const count = {};
    list.forEach(e => { const k = day(e); if (k) count[k] = (count[k] || 0) + 1; });
    const today = new Date(); today.setHours(12, 0, 0, 0);
    const start = new Date(today); start.setDate(start.getDate() - ((start.getDay() + 6) % 7) - (WEEKS - 1) * 7);
    const peak = Math.max(1, ...Object.values(count));
    const recent = list.filter(e => (today - new Date(day(e))) / 864e5 <= 30).length;
    let cells = '', months = '', lastM = -1;
    for (let k = 0; k < WEEKS * 7; k++) {
      const d = new Date(start); d.setDate(start.getDate() + k);
      const key = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
      const n = d > today ? -1 : (count[key] || 0);
      const lvl = n <= 0 ? n : Math.min(4, Math.ceil(n / peak * 4));
      cells += `<i class="l${lvl}" style="--k:${k}"${n > 0 ? ` title="${n} titre${n > 1 ? 's' : ''} le ${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}"` : ''}></i>`;
      if (k % 7 === 0 && d.getMonth() !== lastM) { months += `<span style="grid-column:${k / 7 + 1}">${d.toLocaleDateString('fr-FR', { month: 'short' }).replace('.', '')}</span>`; lastM = d.getMonth(); }
    }
    const top = `
      <div class="st-top">
        <div class="st-hero"><b data-to="${s.total}">${s.total}</b><span>titre${s.total > 1 ? 's' : ''} au journal</span>${recent ? `<em>+${recent} ces 30 derniers jours</em>` : ''}</div>
        <div class="st-rate"><b data-to="${s.avg ? +s.avg.toFixed(1) : 0}" data-dec="1">${fr(s.avg, 1)}</b>
          <span class="st-stars" style="--r:${(s.avg / 5 * 100).toFixed(1)}%" aria-label="${fr(s.avg, 1)} sur 5"><span>${STAR.repeat(5)}</span><span>${STAR.repeat(5)}</span></span>
          <small>moyenne sur ${s.rated} note${s.rated > 1 ? 's' : ''}</small></div>
      </div>
      <div class="st-heat" style="--w:${WEEKS}" aria-label="Activité des 22 dernières semaines">
        <div class="st-months">${months}</div>
        <div class="st-cells">${cells}</div>
        <p class="st-legend"><span>Moins</span><i class="l0"></i><i class="l1"></i><i class="l2"></i><i class="l3"></i><i class="l4"></i><span>Plus</span></p>
      </div>`;
    if (w.variant === 'cards' || !s.total) return `<div class="st">${top}</div>`;
    const hp = Math.max(1, ...s.hist);
    return `<div class="st">${top}
      <div class="st-split">
        <div class="st-bar">${s.split.map(([, l, n, c], k) => `<i style="--c:${c};flex:${n};--k:${k}" title="${l} : ${n}"></i>`).join('')}</div>
        <ul>${s.split.map(([, l, n, c]) => `<li style="--c:${c}"><i></i>${l}<b>${n}</b></li>`).join('')}</ul>
      </div>
      <div class="st-foot">
        <div class="st-hist" aria-label="Répartition des notes">
          <span class="st-hist-s">${STAR}</span>
          <div>${s.hist.map((n, k) => `<i class="${n === hp && n ? 'is-peak' : ''}" style="--h:${n / hp};--k:${k}" title="${n} × ${fr((k + 1) / 2, k % 2 ? 0 : 1)} ★"></i>`).join('')}</div>
          <span class="st-hist-s">${STAR.repeat(5)}</span>
        </div>
        <ul class="st-chips">
          <li><b data-to="${s.reviews}">${s.reviews}</b> avis</li>
          <li><b data-to="${s.likes}">${s.likes}</b> coup${s.likes > 1 ? 's' : ''} de cœur</li>
          ${s.streak > 1 ? `<li class="st-fire"><b data-to="${s.streak}">${s.streak}</b> jours d’affilée</li>` : ''}
        </ul>
      </div></div>`;
  },
  activity(w, { list, span }) {
    const items = list.slice(0, w.data.count);
    if (!items.length) return '';
    if (w.variant === 'list') {
      return `<ul class="pw-acts">${items.map((e, k) => `
        <li style="--k:${k}"><a href="${href(e)}">${e.media_poster ? `<img src="${esc(hq(e.media_poster, 'w342'))}" alt="" loading="lazy">` : '<span class="pw-noposter"></span>'}
          <span><b>${esc(e.media_title)}</b><small>${esc(typeLabel(e.media_type))}</small></span>
          ${e.rating ? mini(e.rating) : ''}</a></li>`).join('')}</ul>`;
    }
    return mosaic(items.map(e => ({ id: e.media_id, type: e.media_type, title: e.media_title, poster: e.media_poster, rating: e.rating })), w.size, { span });
    return `<div class="pw-posters pw-row">${items.map((e, k) => `
      <a class="pw-poster" href="${href(e)}" style="--k:${k}">
        ${e.media_poster ? `<img src="${esc(hq(e.media_poster))}" alt="" loading="lazy">` : '<span class="pw-noposter"></span>'}
        <span class="pw-poster-t"><b>${esc(e.media_title)}</b>${e.rating ? mini(e.rating) : `<small>${esc(typeLabel(e.media_type))}</small>`}</span>
      </a>`).join('')}</div>`;
  },
  reviews(w, { list }) {
    const items = list.filter(e => e.review).slice(0, w.data.count);
    if (!items.length) return '';
    return `<ul class="pw-reviews">${items.map(e => `
      <li>
        <a class="pw-rv-poster" href="${href(e)}">${e.media_poster ? `<img src="${esc(hq(e.media_poster, 'w342'))}" alt="" loading="lazy">` : '<span class="pw-noposter"></span>'}</a>
        <div>
          <p class="pw-rv-head"><a href="${href(e)}"><b>${esc(e.media_title)}</b></a>${e.rating ? mini(e.rating) : ''}</p>
          <p class="pw-rv-text${e.spoiler ? ' is-spoiler' : ''}">${esc(e.review)}</p>
          ${e.spoiler ? '<button type="button" class="rv-reveal">Contient des spoilers. Afficher</button>' : ''}
        </div>
      </li>`).join('')}</ul>`;
  },
};

const EMPTY = {
  about: 'Écris ta bio dans Identité.', favorites: 'Ajoute des titres dans les réglages de ce widget.', top5: 'Choisis tes 5 titres dans les réglages de ce widget.',
  quote: 'Écris ta citation dans les réglages de ce widget.', gallery: 'Ajoute des images dans les réglages de ce widget.', socials: 'Ajoute tes liens dans Identité.',
  stats: '', activity: 'Note des titres : ils apparaîtront ici.', reviews: 'Écris un avis sur une fiche : il apparaîtra ici.',
};

/* ── Packing: no holes in the bento ───────────────────────────────
   Replays CSS grid's dense auto-placement on 4 columns, then lets each tile grow
   right, then down, into cells nobody uses. The browser, given the grown spans,
   lands every tile on the same cells. */
const SPAN = { sm: [1, 1], md: [2, 1], tall: [1, 2], lg: [2, 2], xl: [4, 1] };
export function pack(sizes, cols = 4) {
  const used = [];
  const free = (r, c, w, h) => { for (let y = r; y < r + h; y++) for (let x = c; x < c + w; x++) if (x >= cols || used[y]?.[x] !== undefined) return false; return true; };
  const mark = (r, c, w, h, k) => { for (let y = r; y < r + h; y++) { used[y] ??= []; for (let x = c; x < c + w; x++) used[y][x] = k; } };
  const out = sizes.map((sz, k) => {
    const [w, h] = SPAN[sz] || [1, 1];
    for (let r = 0; ; r++) for (let c = 0; c + w <= cols; c++) if (free(r, c, w, h)) { mark(r, c, w, h, k); return { r, c, w, h }; }
  });
  const rows = used.length;
  out.forEach((t, k) => {
    while (t.c + t.w < cols && [...Array(t.h)].every((_, y) => used[t.r + y]?.[t.c + t.w] === undefined)) { mark(t.r, t.c + t.w, 1, t.h, k); t.w++; }
    while (t.r + t.h < rows && [...Array(t.w)].every((_, x) => used[t.r + t.h]?.[t.c + x] === undefined)) { mark(t.r + t.h, t.c, t.w, 1, k); t.h++; }
  });
  return out;
}

function widgetHtml(w, ctx, k, body, span) {
  const title = w.title || (w.type === 'favorites' ? KINDS.find(([x]) => x === w.data.kind)?.[1] : WIDGETS[w.type].label);
  return `
    <section class="pw pw-t-${w.type} pw-${w.size} pw-st-${w.style} pw-v-${w.variant || 'x'}${body && BLEED(w) ? ' pw-bleed' : ''}${w.visible === 'private' ? ' is-private' : ''}${ctx.selected === w.id ? ' is-selected' : ''}" data-wid="${esc(w.id)}" style="--i:${k};--cs:${span.w};--rs:${span.h}">
      ${title || w.desc ? `<header class="pw-head"><svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WICON[w.type]}</svg><h2>${esc(title)}</h2>${w.desc ? `<p>${esc(w.desc)}</p>` : ''}</header>` : ''}
      <div class="pw-body">${body || `<p class="pw-empty">${esc(EMPTY[w.type])}</p>`}</div>
      ${w.visible === 'private' ? '<span class="pw-lock" title="Visible seulement par toi">Privé</span>' : ''}
    </section>`;
}

/* ── Identity card (Discord-like) ──────────────────────────────── */
const SPARKS = Array.from({ length: 7 }, (_, k) => `<i class="nsp" style="--x:${[8, 92, 30, 70, 50, 18, 84][k]}%;--y:${[10, 18, 88, 80, -8, 60, 52][k]}%;--d:${k * .45}s"></i>`).join('');
const CAL = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="5" width="18" height="16" rx="3"/><path d="M3 10h18M8 3v4M16 3v4"/></svg>';
const FILM = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';
const EYE = '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
const playerHtml = (m) => `
  <div class="pp-player" style="--cover:url('${esc(m.cover)}')">
    ${m.cover ? `<img src="${esc(m.cover)}" alt="">` : '<span class="pp-pl-nocover"></span>'}
    <div class="pp-pl-main">
      <div class="pp-pl-meta"><b>${esc(m.title)}</b><small>${esc(m.artist)}</small></div>
      <div class="pp-pl-bar"><i></i></div>
      <div class="pp-pl-time"><span data-cur>0:00</span><span>0:30</span></div>
    </div>
    <button type="button" class="pp-pl-play" aria-label="Lecture ou pause">
      <svg class="i-play" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l13-7.5z"/></svg>
      <svg class="i-pause" viewBox="0 0 24 24" width="18" height="18" fill="currentColor" aria-hidden="true"><rect x="6" y="4.5" width="4" height="15" rx="1"/><rect x="14" y="4.5" width="4" height="15" rx="1"/></svg>
      <span class="pp-pl-eq" aria-hidden="true"><i></i><i></i><i></i></span></button>
    <label class="pp-pl-vol" title="Volume"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7"/></svg>
      <input type="range" min="0" max="100" value="${m.volume}" aria-label="Volume"></label>
  </div>`;

function cardHtml(ctx, bs) {
  const { p, d, list, isMe, preview } = ctx;
  const name = p.display_name || p.username;
  const on = (t) => d.widgets.some(w => w.on && w.type === t);
  const links = on('socials') ? [] : (p.links || []).map(linkInfo).filter(Boolean);
  const s = stats(list);
  return `
  <aside class="pp-card" style="--i:0">
    ${bannerHtml(d)}
    <div class="pp-card-body">
      <div class="pp-card-top">
        ${avatarHtml(p, d, ctx.avatarSrc)}
        ${p.status_text ? `<p class="pp-status"><span class="pp-status-in">${p.status_emoji ? `<span>${esc(p.status_emoji)}</span>` : ''}${esc(p.status_text)}</span></p>` : ''}
      </div>
      <h1 class="pp-name font-${d.name.font} nfx-${d.name.effect}" data-text="${esc(name)}">${esc(name)}${d.name.effect === 'sparkle' ? SPARKS : ''}</h1>
      <p class="pp-handle"><span>@${esc(p.username)}</span>${p.pronouns ? `<span>${esc(p.pronouns)}</span>` : ''}</p>
      ${d.tagline ? `<p class="pp-tagline" data-text="${esc(d.tagline)}">${esc(d.tagline)}</p>` : ''}
      ${bs.length ? `<ul class="pp-badges">${bs.map(badgeHtml).join('')}</ul>` : ''}

      ${!on('about') && p.bio ? `<div class="pp-card-sec"><h3>À propos de moi</h3><p class="pp-bio">${esc(p.bio)}</p></div>` : ''}
      <ul class="pp-facts">
        <li>${CAL}<span>Membre depuis ${new Date(p.created_at || Date.now()).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' })}</span></li>
        <li>${FILM}<span><b data-to="${s.total}">${s.total}</b> titre${s.total > 1 ? 's' : ''} au journal${s.avg ? `, <b>${s.avg.toLocaleString('fr-FR', { maximumFractionDigits: 1 })}</b> de moyenne` : ''}</span></li>
        ${d.fx.views && p.views != null ? `<li class="pp-views"${p.id && !isMe && !preview ? ` data-pid="${esc(p.id)}"` : ''}>${EYE}<span><b>${(+p.views).toLocaleString('fr-FR')}</b> vue${p.views > 1 ? 's' : ''}</span></li>` : ''}
      </ul>
      ${links.length ? `<ul class="pp-socials">${links.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener nofollow ugc" style="--c:${l.color}" title="${esc(l.name)} : ${esc(l.handle)}"><i aria-hidden="true">${esc(l.name[0])}</i><span class="sr-only">${esc(l.name)}</span></a></li>`).join('')}</ul>` : ''}
      ${d.music ? playerHtml(d.music) : ''}
      ${isMe && !preview ? `
      <div class="pp-actions">
        <button type="button" class="pp-btn pp-btn-main" id="editProfileBtn">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/></svg>Personnaliser</button>
        <button type="button" class="pp-btn" id="signOutBtn" aria-label="Se déconnecter" title="Se déconnecter">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg></button>
      </div>` : ''}
    </div>
  </aside>`;
}

/* ── Whole page ───────────────────────────────────────────────── */
// ctx: { p: identity, d: design, list: entries, isMe, preview, selected, avatarSrc }
export function pageHtml(ctx) {
  const { d, list, isMe, preview, p } = ctx;
  const bs = badges(p, list).filter(([k]) => !d.badges.hidden.includes(k));
  const shown = d.widgets.filter(w => w.on).map(w => ({ w, body: W[w.type](w, { ...ctx, span: null }) })).filter(x => x.body || preview);
  const spans = pack(shown.map(x => x.w.size));
  // media tiles size their poster grid from the tile they finally got
  const widgets = shown.map(({ w, body }, k) => {
    const sp = spans[k];
    if (body && (w.type === 'favorites' || w.type === 'activity')) body = W[w.type](w, { ...ctx, span: sp });
    return widgetHtml(w, ctx, k + 1, body, sp);
  }).join('');
  return `
  <div class="pp-wrap${preview ? ' pp-preview' : ''}">
  ${d.enter.on && !preview ? `<button type="button" class="pp-enter"><span>${esc(d.enter.text)}</span></button>` : ''}
  <div class="pp ${fxClasses(d)}${d.fx.intro && !preview ? ' pp-intro' : ''}${d.enter.on && !preview ? ' pp-gated' : ''}" style="${cssVars(d)}">
    ${bgHtml(d)}
    ${d.fx.screen !== 'none' ? '<div class="pp-screen" aria-hidden="true"></div>' : ''}
    ${d.fx.cursor !== 'none' ? '<canvas class="pp-cursor" aria-hidden="true"></canvas>' : ''}
    <div class="pp-layout">
      ${cardHtml(ctx, bs)}
      <div class="pp-main"><div class="pp-grid">${widgets || (preview || isMe ? '<p class="pp-nowidget">Ton profil n’a pas encore de widget. Ajoute-en dans Personnaliser, onglet Widgets.</p>' : '')}</div></div>
    </div>
  </div>
  </div>`;
}
