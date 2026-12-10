// Profile page HTML, shared by the public page and the editor's live preview.
// Pure functions: (profile identity, design, journal entries) -> HTML string.
import { esc, hq } from '../utils.js';
import { typeLabel } from '../views/ui.js';
import { cssVars, fxClasses, WIDGETS, KINDS } from './design.js';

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
export function badges(p, list) {
  const n = (t) => list.filter(e => e.media_type === t).length;
  const out = [];
  if (new Date(p.created_at) < new Date('2027-01-01')) out.push(['early', 'Pionnier', 'Inscrit avant 2027']);
  if (list.length >= 1) out.push(['first', 'Premier pas', 'A noté son premier titre']);
  if (list.filter(e => e.review).length >= 10) out.push(['critic', 'Critique', '10 avis écrits']);
  if (n('film') >= 50) out.push(['cinephile', 'Cinéphile', '50 films notés']);
  if (n('series') >= 20) out.push(['binge', 'Binge-watcher', '20 séries notées']);
  if (n('anime') >= 20) out.push(['otaku', 'Otaku', '20 anime notés']);
  if (n('book') >= 10) out.push(['reader', 'Rat de bibliothèque', '10 livres notés']);
  if (list.filter(e => e.liked).length >= 10) out.push(['heart', 'Grand cœur', '10 coups de cœur']);
  return out;
}
export const BADGE_ICON = {
  early: '<path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/>',
  first: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  critic: '<path d="M4 5h16v11H8l-4 4z"/>',
  cinephile: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 6l2 4M12 6l2 4M17 6l2 4"/>',
  binge: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>',
  otaku: '<path d="M12 3l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L3 10l6-1z"/>',
  reader: '<path d="M4 5h7v15H4zM13 5h7v15h-7z"/>',
  heart: '<path d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z"/>',
};
const badgeSvg = (k, s = 16) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BADGE_ICON[k]}</svg>`;

/* ── Stats from the journal ──────────────────────────────────── */
export function stats(list) {
  const rated = list.filter(e => e.rating);
  const by = (t) => list.filter(e => e.media_type === t).length;
  return {
    total: list.length,
    avg: rated.length ? rated.reduce((s, e) => s + +e.rating, 0) / rated.length : 0,
    reviews: list.filter(e => e.review).length,
    likes: list.filter(e => e.liked).length,
    split: [['film', 'Films'], ['series', 'Séries'], ['anime', 'Anime'], ['book', 'Livres'], ['music', 'Albums'], ['game', 'Jeux']]
      .map(([t, l]) => [t, l, by(t)]).filter(([, , c]) => c),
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
      ${a.deco ? `<span class="pp-deco pp-deco-${a.deco ? a.decoSpot : ''}" aria-hidden="true">${esc(a.deco)}</span>` : ''}
    </div>`;
}

function bgHtml(d) {
  const b = d.bg;
  return `
    <div class="pp-bg" aria-hidden="true"><div class="pp-bg-in pp-bg-${b.mode}">
      ${b.mode === 'image' && b.image ? `<img src="${esc(hq(b.image, 'original'))}" alt="">` : ''}
      ${b.mode === 'scene' ? sceneHtml(b.scene) : ''}
      ${b.mode === 'image' || b.mode === 'scene' ? '<i class="pp-dim"></i>' : ''}
      ${d.fx.particles !== 'none' ? '<i class="pp-particles"></i><i class="pp-particles pp-particles-2"></i>' : ''}
      ${d.fx.glow ? '<i class="pp-orb"></i><i class="pp-orb pp-orb-2"></i>' : ''}
    </div></div>`;
}

function bannerHtml(d) {
  const b = d.banner;
  const art = b.mode === 'image' && b.image ? `<img class="pp-b-img" src="${esc(hq(b.image, 'original'))}" alt="">`
    : b.mode === 'gradient' ? '<i class="pp-b-grad"></i>'
    : b.mode === 'solid' ? '<i class="pp-b-solid"></i>'
    : sceneHtml(b.scene);
  return `<header class="pp-banner pp-bh-${b.height}">${art}<i class="pp-b-ov"></i><i class="pp-b-fade"></i></header>`;
}

/* ── Widgets ──────────────────────────────────────────────────── */
const posterCard = (i, extra = '') => `
  <a class="pw-poster" href="${href(i)}" ${extra}>
    ${i.poster ? `<img src="${esc(hq(i.poster))}" alt="" loading="lazy">` : '<span class="pw-noposter"></span>'}
    <span class="pw-poster-t"><b>${esc(i.title)}</b><small>${esc([typeLabel(i.type), i.year].filter(Boolean).join(', '))}</small></span>
  </a>`;

const W = {
  about(w, { p }) {
    const facts = [p.pronouns && ['Pronoms', p.pronouns], w.data.since !== false && ['Membre depuis', date(p.created_at || Date.now())]].filter(Boolean);
    if (!p.bio && !facts.length) return '';
    return `${p.bio ? `<p class="pw-bio">${esc(p.bio)}</p>` : ''}
      ${facts.length ? `<dl class="pw-facts">${facts.map(([k, v]) => `<div><dt>${esc(k)}</dt><dd>${esc(v)}</dd></div>`).join('')}</dl>` : ''}`;
  },
  favorites(w) {
    const items = w.data.items;
    if (!items.length) return '';
    if (w.variant === 'fan') {
      const n = Math.min(items.length, 6);
      return `<div class="pw-fan">${items.slice(0, 6).map((i, k) => `
        <a class="fan" href="${href(i)}" style="--r:${(k - (n - 1) / 2) * 5}deg" data-tilt>
          ${i.poster ? `<img src="${esc(hq(i.poster))}" alt="${esc(i.title)}" loading="lazy">` : ''}<span class="fan-shine" aria-hidden="true"></span></a>`).join('')}</div>`;
    }
    return `<div class="pw-posters pw-${w.variant}">${items.map(i => posterCard(i)).join('')}</div>`;
  },
  top5(w) {
    const items = w.data.items;
    if (!items.length) return '';
    if (w.variant === 'list') {
      return `<ol class="pw-rank">${items.map((i, k) => `
        <li><a href="${href(i)}"><b class="pw-rank-n">${k + 1}</b>
          ${i.poster ? `<img src="${esc(hq(i.poster, 'w342'))}" alt="" loading="lazy">` : '<span class="pw-noposter"></span>'}
          <span><b>${esc(i.title)}</b><small>${esc([typeLabel(i.type), i.year].filter(Boolean).join(', '))}</small></span></a></li>`).join('')}</ol>`;
    }
    return `<ol class="pw-podium">${items.map((i, k) => `
      <li style="--k:${k}"><a href="${href(i)}">
        <span class="pw-podium-n" aria-hidden="true">${k + 1}</span>
        ${i.poster ? `<img src="${esc(hq(i.poster))}" alt="${esc(i.title)}" loading="lazy">` : '<span class="pw-noposter"></span>'}
      </a><b>${esc(i.title)}</b></li>`).join('')}</ol>`;
  },
  quote(w) {
    if (!w.data.text) return '';
    return `<figure class="pw-quote"><blockquote>${esc(w.data.text)}</blockquote>${w.data.author ? `<figcaption>${esc(w.data.author)}</figcaption>` : ''}</figure>`;
  },
  gallery(w) {
    if (!w.data.images.length) return '';
    return `<div class="pw-gallery pw-g-${w.variant}">${w.data.images.map(u => `
      <a href="${esc(u)}" target="_blank" rel="noopener"><img src="${esc(u)}" alt="" loading="lazy"></a>`).join('')}</div>`;
  },
  socials(w, { p }) {
    const links = (p.links || []).map(linkInfo).filter(Boolean);
    if (!links.length) return '';
    return `<ul class="pw-links">${links.map(l => `
      <li><a href="${esc(l.url)}" target="_blank" rel="noopener nofollow ugc">
        <i style="--c:${l.color}" aria-hidden="true">${esc(l.name[0])}</i>
        <span><b>${esc(l.name)}</b>${esc(l.handle)}</span>
        <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M7 17L17 7M9 7h8v8"/></svg>
      </a></li>`).join('')}</ul>`;
  },
  stats(w, { list }) {
    const s = stats(list);
    const cards = `<div class="pw-stats">
      <div><b data-count="${s.total}">${s.total}</b><span>titres</span></div>
      <div><b>${s.avg ? s.avg.toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '–'}</b><span>note moyenne</span></div>
      <div><b data-count="${s.reviews}">${s.reviews}</b><span>avis</span></div>
      <div><b data-count="${s.likes}">${s.likes}</b><span>coups de cœur</span></div>
    </div>`;
    if (w.variant !== 'bars' || !s.split.length) return cards;
    return `${cards}
      <div class="pw-split">
        <div class="pf-split-bar">${s.split.map(([t, , c]) => `<i class="sp-${t}" style="flex:${c}"></i>`).join('')}</div>
        <ul>${s.split.map(([t, l, c]) => `<li><i class="sp-${t}"></i>${l}<b>${c}</b></li>`).join('')}</ul>
      </div>`;
  },
  activity(w, { list }) {
    const items = list.slice(0, w.data.count);
    if (!items.length) return '';
    if (w.variant === 'list') {
      return `<ul class="pw-acts">${items.map(e => `
        <li><a href="${href(e)}">${e.media_poster ? `<img src="${esc(hq(e.media_poster, 'w342'))}" alt="" loading="lazy">` : '<span class="pw-noposter"></span>'}
          <span><b>${esc(e.media_title)}</b><small>${esc(typeLabel(e.media_type))}</small></span>
          ${e.rating ? mini(e.rating) : ''}</a></li>`).join('')}</ul>`;
    }
    return `<div class="pw-posters pw-row">${items.map(e => `
      <a class="pw-poster" href="${href(e)}">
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

function widgetHtml(w, ctx, k) {
  const body = W[w.type](w, ctx);
  if (!body && !ctx.preview) return '';
  const title = w.title || (w.type === 'favorites' ? KINDS.find(([x]) => x === w.data.kind)?.[1] : WIDGETS[w.type].label);
  return `
    <section class="pw pw-t-${w.type} pw-${w.size} pw-st-${w.style}${w.visible === 'private' ? ' is-private' : ''}${ctx.selected === w.id ? ' is-selected' : ''}" data-wid="${esc(w.id)}" style="--i:${k}">
      ${title || w.desc ? `<header class="pw-head"><h2>${esc(title)}</h2>${w.desc ? `<p>${esc(w.desc)}</p>` : ''}</header>` : ''}
      <div class="pw-body">${body || `<p class="pw-empty">${esc(EMPTY[w.type])}</p>`}</div>
      ${w.visible === 'private' ? '<span class="pw-lock" title="Visible seulement par toi">Privé</span>' : ''}
    </section>`;
}

/* ── Whole page ───────────────────────────────────────────────── */
// ctx: { p: identity, d: design, list: entries, isMe, preview, selected, avatarSrc }
export function pageHtml(ctx) {
  const { p, d, list, isMe, preview } = ctx;
  const name = p.display_name || p.username;
  const bs = badges(p, list).filter(([k]) => !d.badges.hidden.includes(k));
  const widgets = d.widgets.filter(w => w.on).map((w, k) => widgetHtml(w, ctx, k)).join('');
  return `
  <div class="pp-wrap${preview ? ' pp-preview' : ''}">
  <div class="pp ${fxClasses(d)}" style="${cssVars(d)}">
    ${bgHtml(d)}
    ${bannerHtml(d)}
    <section class="pp-id">
      ${avatarHtml(p, d, ctx.avatarSrc)}
      <div class="pp-id-text">
        ${p.status_text ? `<p class="pp-status">${p.status_emoji ? `<span>${esc(p.status_emoji)}</span>` : ''}${esc(p.status_text)}</p>` : ''}
        <h1 class="pp-name font-${d.name.font} nfx-${d.name.effect}">${esc(name)}</h1>
        <p class="pp-handle"><span>@${esc(p.username)}</span>${p.pronouns ? `<span>${esc(p.pronouns)}</span>` : ''}</p>
        ${d.tagline ? `<p class="pp-tagline">${esc(d.tagline)}</p>` : ''}
        ${bs.length ? `<ul class="pp-badges">${bs.map(([k, label, why]) => `
          <li class="pp-badge pb-${k}" tabindex="0" aria-label="${esc(label)} : ${esc(why)}">${badgeSvg(k)}<span class="tip"><b>${esc(label)}</b>${esc(why)}</span></li>`).join('')}</ul>` : ''}
      </div>
      ${isMe && !preview ? `
      <div class="pp-actions">
        <button type="button" class="pp-btn pp-btn-main" id="editProfileBtn">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/></svg>Personnaliser</button>
        <button type="button" class="pp-btn" id="signOutBtn" aria-label="Se déconnecter">
          <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg></button>
      </div>` : ''}
    </section>
    <div class="pp-grid">${widgets || (preview || isMe ? '<p class="pp-nowidget">Ton profil n’a pas encore de widget. Ajoute-en dans Personnaliser, onglet Widgets.</p>' : '')}</div>
  </div>
  </div>`;
}
