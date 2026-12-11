// Profile page HTML, shared by the public page and the editor's live preview.
// Pure functions: (profile identity, design, journal entries) -> HTML string.
import { esc, hq } from '../utils.js';
import { typeLabel } from '../views/ui.js';
import { cssVars, SECTIONS } from './design.js';

/* ── Shared bits ─────────────────────────────────────────────── */
const STAR = '<svg viewBox="-2.5 -2.5 29 29" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';
const mini = (v) => `<span class="mini-stars" style="--v:${+v}" role="img" aria-label="${(+v).toLocaleString('fr-FR')} sur 5"><span>${STAR.repeat(5)}</span><span class="fg">${STAR.repeat(5)}</span></span>`;
const href = (i) => `#/m/${esc(i.type || i.media_type)}/${esc(String(i.id ?? i.media_id))}`;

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


const badgeIcon = (k, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BADGE_ICON[k]}</svg>`;
export const badgeHtml = ([k, label, why, tier, c]) => `
  <li class="pf-badge" style="--c:${c}"><i>${badgeIcon(k)}</i><span><b>${esc(label)}</b><small>${esc(why)}</small></span><em class="t-${tier}">${TIERS[tier]}</em></li>`;

/* ── Small pieces ─────────────────────────────────────────────── */
const I = (d, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const HEART = '<path d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z" fill="currentColor" stroke="none"/>';
const sub = (i) => esc([typeLabel(i.type || i.media_type), i.year].filter(Boolean).join(', '));
const poster = (src, alt = '', size = 'w342') => (src ? `<img src="${esc(hq(src, size))}" alt="${esc(alt)}" loading="lazy">` : '<span class="pf-noposter" aria-hidden="true"></span>');
const NOW = { watching: 'En cours', reading: 'En lecture', playing: 'En jeu', listening: 'En écoute' };
const ago = (iso) => {
  const d = Math.floor((Date.now() - new Date(iso)) / 864e5);
  return d <= 0 ? 'aujourd’hui' : d === 1 ? 'hier' : d < 30 ? `il y a ${d} jours` : new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' });
};

export function avatarHtml(p, size = 112) {
  const name = p.display_name || p.username || '?';
  return `<span class="pf-av" style="--s:${size}px">${p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="">` : `<span>${esc(name[0].toUpperCase())}</span>`}</span>`;
}

// Framing of the header image: kept as numbers, the image itself is never cut
export const heroStyle = (h) => `object-position:${h.x}% ${h.y}%;transform:scale(${h.zoom / 100});transform-origin:${h.x}% ${h.y}%`;

// "Artist - Song (Official Video) [HD]" reads as "Artist - Song"
const songTitle = (t = '') => t.replace(/\s*[([](?:official|clip|audio|lyrics?|paroles|video|vid[ée]o|hd|4k)[^)\]]*[)\]]/gi, '').trim();

/* ── Header ───────────────────────────────────────────────────── */
function music(m) {
  if (!m) return '';
  if (m.yt) return `
    <figure class="pf-music">
      <div class="pf-yt" data-yt="${esc(m.yt)}">
        <button type="button" class="pf-yt-cover" aria-label="Écouter ${esc(m.title || 'la musique du profil')}">
          <img src="https://i.ytimg.com/vi/${esc(m.yt)}/maxresdefault.jpg" alt="" loading="lazy">
          <span class="pf-yt-play">${I('<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>', 18)}</span>
          <span class="pf-yt-t">${I('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>', 14)}<b>${esc(songTitle(m.title) || 'Musique du profil')}</b></span></button>
      </div>
    </figure>`;
  return `
    <div class="pf-music pf-dz">
      ${m.cover ? `<img src="${esc(m.cover)}" alt="">` : ''}
      <span class="pf-dz-t"><b>${esc(m.title)}</b><small>${esc(m.artist)}, extrait de 30 s</small><span class="pf-dz-bar"><i></i></span></span>
      <button type="button" class="pf-dz-play" aria-label="Lecture ou pause">${I('<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>', 18)}</button>
    </div>`;
}

function hero(ctx, s) {
  const { p, d, isMe, preview } = ctx;
  const name = p.display_name || p.username;
  const links = (p.links || []).map(linkInfo).filter(Boolean);
  const img = d.hero.image;
  const counts = [
    [s.total, s.total > 1 ? 'titres' : 'titre'],
    [s.reviews, 'avis'],
    s.avg ? [s.avg.toLocaleString('fr-FR', { maximumFractionDigits: 1 }), 'de moyenne'] : null,
    d.views && p.views != null ? [(+p.views).toLocaleString('fr-FR'), +p.views > 1 ? 'vues' : 'vue', true] : null,
  ].filter(Boolean);
  return `
  <header class="pf-hero${img ? '' : ' pf-hero-plain'}">
    <div class="pf-banner" data-edit="hero" aria-hidden="true">
      ${img ? `<img src="${esc(hq(img, 'original'))}" alt="" style="${heroStyle(d.hero)}" fetchpriority="high">` : ''}
      ${img && d.hero.title ? `<p class="pf-credit">${esc(d.hero.title)}</p>` : ''}
    </div>
    ${isMe && !preview ? `
    <div class="pf-actions">
      <button type="button" class="pf-btn pf-btn-main" id="editProfileBtn">${I('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>')}Personnaliser</button>
      <button type="button" class="pf-btn pf-btn-icon" id="signOutBtn" aria-label="Se déconnecter" title="Se déconnecter">${I('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>')}</button>
    </div>` : ''}
    <div class="pf-id pf-wrap">
      <div class="pf-who" data-edit="identity">
        ${avatarHtml(p, 128)}
        <h1 class="pf-name">${esc(name)}</h1>
        <p class="pf-handle"><span>@${esc(p.username)}</span>${p.pronouns ? `<span>${esc(p.pronouns)}</span>` : ''}${p.status_text ? `<span class="pf-status">${p.status_emoji ? `${esc(p.status_emoji)} ` : ''}${esc(p.status_text)}</span>` : ''}</p>
        ${d.tagline ? `<p class="pf-tag">${esc(d.tagline)}</p>` : ''}
        ${p.bio ? `<p class="pf-bio">${esc(p.bio)}</p>` : ''}
        ${links.length ? `<ul class="pf-links">${links.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener nofollow ugc" style="--c:${l.color}"><i aria-hidden="true"></i>${esc(l.name)}</a></li>`).join('')}</ul>` : ''}
      </div>
      <div class="pf-aside">
        <dl class="pf-counts">${counts.map(([n, l, v]) => `<div${v ? ` class="pf-views"${p.id && !isMe && !preview ? ` data-pid="${esc(p.id)}"` : ''}` : ''}><dt>${l}</dt><dd>${n}</dd></div>`).join('')}</dl>
        ${music(d.music)}
      </div>
    </div>
  </header>`;
}

/* ── Sections ─────────────────────────────────────────────────── */
const S = {
  now({ list }) {
    const items = list.filter(e => NOW[e.status]).slice(0, 4);
    if (!items.length) return '';
    return `<ul class="pf-now">${items.map(e => `
      <li><a href="${href(e)}">${poster(e.media_poster, e.media_title)}
        <span><em>${NOW[e.status]}</em><b>${esc(e.media_title)}</b><small>${esc(typeLabel(e.media_type))}, depuis ${ago(e.watched_on || e.created_at)}</small></span></a></li>`).join('')}</ul>`;
  },
  favorites({ d }) {
    const items = d.favorites.items;
    if (!items.length) return '';
    return `<ul class="pf-posters">${items.map(i => `
      <li><a href="${href(i)}" title="${esc(i.title)}">${poster(i.poster, i.title, 'w500')}<span><b>${esc(i.title)}</b><small>${sub(i)}</small></span></a></li>`).join('')}</ul>`;
  },
  top5({ d }) {
    const items = d.top5.items;
    if (!items.length) return '';
    return `<ol class="pf-top">${items.map((i, k) => `
      <li><a href="${href(i)}"><span class="pf-rank">${k + 1}</span>${poster(i.poster, '', 'w185')}<span><b>${esc(i.title)}</b><small>${sub(i)}</small></span></a></li>`).join('')}</ol>`;
  },
  journal({ list }) {
    const items = list.slice(0, 12);
    if (!items.length) return '';
    const months = [];
    items.forEach(e => {
      const day = new Date(e.watched_on || e.created_at);
      const m = day.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
      if (months.at(-1)?.[0] !== m) months.push([m, []]);
      months.at(-1)[1].push([day, e]);
    });
    return months.map(([m, es]) => `
      <div class="pf-month"><h3>${esc(m[0].toUpperCase() + m.slice(1))}</h3>
        <ul class="pf-log">${es.map(([day, e]) => `
          <li><a href="${href(e)}"><time>${day.getDate()}</time>${poster(e.media_poster, '', 'w92')}
            <span class="pf-log-t"><b>${esc(e.media_title)}</b><small>${esc(typeLabel(e.media_type))}</small></span>
            <span class="pf-log-r">${e.liked ? `<i class="pf-heart" title="Coup de cœur">${I(HEART, 14)}</i>` : ''}${e.rating ? mini(e.rating) : ''}</span></a></li>`).join('')}</ul></div>`).join('');
  },
  reviews({ list }) {
    const items = list.filter(e => e.review).slice(0, 4);
    if (!items.length) return '';
    return `<ul class="pf-reviews">${items.map(e => `
      <li><a class="pf-rv-poster" href="${href(e)}">${poster(e.media_poster, e.media_title)}</a>
        <div><p class="pf-rv-head"><a href="${href(e)}">${esc(e.media_title)}</a>${e.rating ? mini(e.rating) : ''}</p>
          <p class="pf-rv-text${e.spoiler ? ' is-spoiler' : ''}">${esc(e.review)}</p>
          ${e.spoiler ? '<button type="button" class="rv-reveal">Contient des spoilers. Afficher</button>' : ''}</div></li>`).join('')}</ul>`;
  },
  gallery({ d }) {
    const im = d.gallery.images;
    if (!im.length) return '';
    return `<div class="pf-gallery" style="--n:${Math.min(im.length, 3)}">${im.map(u => `<a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="" loading="lazy"></a>`).join('')}</div>`;
  },
  stats({ list }) {
    const s = stats(list);
    if (!s.total) return '';
    const maxH = Math.max(1, ...s.hist);
    return `
      <dl class="pf-nums">
        <div><dt>Titres</dt><dd>${s.total}</dd></div>
        <div><dt>Moyenne</dt><dd>${s.avg ? s.avg.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '–'}</dd></div>
        <div><dt>Avis</dt><dd>${s.reviews}</dd></div>
        <div><dt>Coups de cœur</dt><dd>${s.likes}</dd></div>
      </dl>
      <div class="pf-split" role="img" aria-label="${esc(s.split.map(([, l, n]) => `${l} : ${n}`).join(', '))}">${s.split.map(([, , n, c]) => `<i style="flex:${n};background:${c}"></i>`).join('')}</div>
      <ul class="pf-split-l">${s.split.map(([, l, n, c]) => `<li style="--c:${c}">${l}<b>${n}</b></li>`).join('')}</ul>
      ${s.rated ? `<div class="pf-hist" role="img" aria-label="Répartition des notes, de une demi-étoile à cinq étoiles">${s.hist.map((n, k) => `<i style="--h:${n / maxH}" title="${((k + 1) / 2).toLocaleString('fr-FR')} étoile${k ? 's' : ''} : ${n}"></i>`).join('')}</div>
      <p class="pf-hist-l"><span>½</span><span>★★★★★</span></p>` : ''}`;
  },
  badges({ bs }) {
    return bs.length ? `<ul class="pf-badges">${bs.map(badgeHtml).join('')}</ul>` : '';
  },
  quote({ d }) {
    if (!d.quote.text) return '';
    return `<figure class="pf-quote"><blockquote>${esc(d.quote.text)}</blockquote>${d.quote.author ? `<figcaption>${esc(d.quote.author)}</figcaption>` : ''}</figure>`;
  },
};
const EMPTY = {
  now: 'Rien en cours. Marque un titre « En cours » dans ton journal pour qu’il apparaisse ici.',
  favorites: 'Choisis tes favoris dans Personnaliser, Sections.', top5: 'Classe tes cinq titres dans Personnaliser, Sections.',
  journal: 'Ton journal est vide. Note un premier titre pour le remplir.', reviews: 'Tu n’as pas encore écrit d’avis.',
  gallery: 'Ajoute des images dans Personnaliser, Sections.', stats: 'Les statistiques apparaîtront avec ton premier titre.',
  badges: 'Note ton premier titre pour gagner « Premier pas ».', quote: 'Écris ta citation dans Personnaliser, Sections.',
};
const COUNT = { favorites: (c) => c.d.favorites.items.length, journal: (c) => c.list.length, reviews: (c) => c.list.filter(e => e.review).length, badges: (c) => c.bs.length };

function section({ key }, ctx) {
  const body = S[key](ctx);
  if (!body && !ctx.preview) return '';
  const n = COUNT[key]?.(ctx);
  return `
    <section class="pf-sec pf-sec-${key}${ctx.selected === key ? ' is-selected' : ''}" data-sec="${key}">
      <h2>${SECTIONS[key].label}${n ? `<small>${n}</small>` : ''}</h2>
      ${body || `<p class="pf-empty">${EMPTY[key]}</p>`}
    </section>`;
}

/* ── Whole page ───────────────────────────────────────────────── */
// ctx: { p: identity, d: design, list: entries, isMe, preview, selected }
export function pageHtml(ctx) {
  const { d, p, list } = ctx;
  const c = { ...ctx, bs: badges(p, list).filter(([k]) => !d.badges.hidden.includes(k)) };
  const on = d.sections.filter(s => s.on);
  const main = on.filter(s => !SECTIONS[s.key].side).map(s => section(s, c)).join('');
  const side = on.filter(s => SECTIONS[s.key].side).map(s => section(s, c)).join('');
  return `
  <div class="pf pf-t-${d.theme}${ctx.preview ? ' pf-preview' : ''}" style="${cssVars(d)}">
    ${hero(ctx, stats(list))}
    <div class="pf-body pf-wrap${side ? '' : ' pf-noside'}">
      <div class="pf-main">${main}</div>
      ${side ? `<aside class="pf-side">${side}</aside>` : ''}
    </div>
  </div>`;
}
