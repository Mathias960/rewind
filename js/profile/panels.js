// Settings panels of the profile editor. Each panel renders its controls from the
// current state; plain controls carry data-k="design.x.y" / "identity.x" and are bound
// generically by the editor. Panels with richer behaviour add a bind() of their own.
import { esc, hq } from '../utils.js';
import { typeLabel } from '../views/ui.js';
import { THEMES, ACCENTS, SECTIONS, KINDS, CARD, accentFrom, hexToHsl, hslToHex } from './design.js';
import { avatarHtml, badges, badgeHtml, heroStyle } from './render.js';
import { checkFile, resized, upload, uploadVideo } from './store.js';
import { cropImage } from './crop.js';

/* ── Control builders ─────────────────────────────────────────── */
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
const I = (d, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const range = (S, path, label, min, max, unit = '') => `
  <label class="pe-range"><span class="pe-label">${label}<output>${at(S, path)}${unit}</output></span>
    <input type="range" data-k="${path}" data-unit="${unit}" min="${min}" max="${max}" value="${at(S, path)}"></label>`;
const toggle = (S, path, label, hint = '') => `
  <label class="pe-toggle"><input type="checkbox" data-k="${path}"${at(S, path) ? ' checked' : ''}><i class="pe-sw" aria-hidden="true"></i>
    <span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span></label>`;
const text = (S, path, label, max, ph = '', area = false) => `
  <label class="pe-field"><span class="pe-label">${label}<small data-count-for="${path}">${(at(S, path) || '').length}/${max}</small></span>
    ${area ? `<textarea data-k="${path}" maxlength="${max}" rows="4" placeholder="${esc(ph)}">${esc(at(S, path) || '')}</textarea>`
      : `<input type="text" data-k="${path}" maxlength="${max}" value="${esc(at(S, path) || '')}" placeholder="${esc(ph)}">`}</label>`;
const chips = (S, path, opts) => `<div class="pe-chips" role="radiogroup">${opts.map(([v, l]) => `<label class="pe-chip"><input type="radio" name="${path}" data-k="${path}" value="${v}"${at(S, path) === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}</div>`;
const h = (t, sub = '') => `<h3 class="pe-h">${t}${sub ? `<small>${sub}</small>` : ''}</h3>`;
const grp = (t, sub, body) => `<section class="pe-grp">${h(t, sub)}${body}</section>`;
const search = (id, ph) => `<div class="pe-search"><input type="search" id="${id}" placeholder="${esc(ph)}" autocomplete="off" aria-label="${esc(ph)}"><ul id="${id}Results"></ul></div>`;

export const PANEL_HINT = {
  identity: 'Ta photo, ton nom, ta bio et tes liens.',
  hero: 'La grande image en haut de ton profil. Sa couleur devient celle de ta page.',
  look: 'Le fond de la page et ta couleur.',
  sections: 'Ce que montre ta page, et dans quel ordre.',
  music: 'Un extrait de 30 secondes.',
  card: 'Une carte en verre sur un fond plein écran, avec effets, musique, j’aime et commentaires.',
};

/* ── Image picking ───────────────────────────────────────────── */
function pickFile(accept) {
  return new Promise((res) => {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept });
    i.onchange = () => res(i.files[0] || null);
    i.click();
  });
}
async function imageFlow(api, { crop = null, maxW = 2560, kind }) {
  const file = await pickFile('image/png,image/jpeg,image/webp');
  if (!file) return null;
  const bad = checkFile(file);
  if (bad) { api.toast(bad, 'err'); return null; }
  try {
    const blob = crop ? await cropImage(file, crop) : await resized(file, maxW);
    if (!blob) return null;
    api.busy(true, 'Envoi de l’image…');
    return await upload(api.userId, blob, kind);
  } catch (e) { api.toast(e.message || 'Cette image ne peut pas être utilisée.', 'err'); return null; }
  finally { api.busy(false); }
}

/* ── Panels ───────────────────────────────────────────────────── */
export const PANELS = [
  ['identity', 'Identité', '<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>'],
  ['hero', 'En-tête', '<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>'],
  ['look', 'Couleurs', '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 3 0 4-1 3-2 3-4A9 9 0 0 0 12 3z"/>'],
  ['sections', 'Sections', '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>'],
  ['music', 'Musique', '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'],
  ['card', 'Carte', '<rect x="5" y="3" width="14" height="18" rx="3"/><circle cx="12" cy="9" r="2.5"/><path d="M9 15h6M10 18h4"/>'],
];

// Images the user already has: backdrops of their favourites and top 5
const ownBackdrops = (d) => [...new Map([...d.favorites.items, ...d.top5.items].filter(i => i.backdrop).map(i => [i.backdrop, i])).values()].slice(0, 12);

export const RENDER = {
  card: (S) => {
    const c = S.design.card, on = S.design.layout === 'card';
    return `
    <div class="pe-layouts" role="radiogroup" aria-label="Mise en page">
      <label class="pe-lay"><input type="radio" name="design.layout" data-k="design.layout" value="page"${on ? '' : ' checked'}><span class="pe-lay-art pe-lay-page" aria-hidden="true"><i></i><i></i><i></i></span><b>Page</b><small>Bannière, onglets, journal</small></label>
      <label class="pe-lay"><input type="radio" name="design.layout" data-k="design.layout" value="card"${on ? ' checked' : ''}><span class="pe-lay-art pe-lay-card" aria-hidden="true"><i></i></span><b>Carte</b><small>Fond plein écran, carte en verre</small></label>
    </div>
    ${on ? `
    ${grp('Fond', '', `${chips(S, 'design.card.bgType', CARD.bgType)}
      ${c.bgType === 'image' ? `<div class="pe-row"><button type="button" class="pp-btn pp-btn-main" data-act="card-bg-image">${c.bg ? 'Changer l’image' : 'Envoyer une image'}</button></div><p class="fine">JPG, PNG, WebP ou GIF animé (2 Mo).</p>` : ''}
      ${c.bgType === 'video' ? `<div class="pe-row"><button type="button" class="pp-btn pp-btn-main" data-act="card-bg-video">${c.bg ? 'Changer la vidéo' : 'Envoyer une vidéo'}</button></div><p class="fine">MP4 ou WebM, 15 Mo au plus. Elle tourne en boucle, sans le son.</p>` : ''}
      ${c.bgType === 'hero' ? '<p class="fine">L’image choisie dans En-tête.</p>' : ''}
      ${c.bgType === 'color' ? `<div class="pe-cl" data-color="design.card.bgColor" style="--c:${c.bgColor}"><button type="button" class="pe-cl-btn" aria-expanded="false"><i aria-hidden="true"></i><span><b>Couleur du fond</b><code>${c.bgColor.toUpperCase()}</code></span>${I('<path d="M6 9l6 6 6-6"/>', 14)}</button></div>` : ''}
      ${range(S, 'design.card.blur', 'Flou', 0, 30, ' px')}${range(S, 'design.card.dim', 'Assombrir', 0, 90, ' %')}${range(S, 'design.card.zoom', 'Zoom', 0, 30, ' %')}`)}
    ${grp('Carte', '', `${range(S, 'design.card.glass', 'Opacité', 0, 100, ' %')}${range(S, 'design.card.glassBlur', 'Effet verre', 0, 40, ' px')}${range(S, 'design.card.radius', 'Arrondi', 0, 48, ' px')}
      ${toggle(S, 'design.card.glow', 'Lueur de ta couleur')}${toggle(S, 'design.card.border', 'Contour lumineux')}${toggle(S, 'design.card.tilt', 'Inclinaison 3D', 'La carte suit la souris.')}`)}
    ${grp('Photo', '', `<span class="pe-label">Contour</span>${chips(S, 'design.card.ring', CARD.ring)}<span class="pe-label">Forme</span>${chips(S, 'design.card.shape', CARD.shape)}`)}
    ${grp('Nom', '', `<span class="pe-label">Effet</span>${chips(S, 'design.card.nameFx', CARD.nameFx)}<span class="pe-label">Police</span>${chips(S, 'design.card.font', CARD.font)}`)}
    ${grp('Effets', '', `<span class="pe-label">Particules</span>${chips(S, 'design.card.particles', CARD.particles)}<span class="pe-label">Curseur</span>${chips(S, 'design.card.cursor', CARD.cursor)}
      ${toggle(S, 'design.card.titleFx', 'Titre animé dans l’onglet', 'Ton @pseudo s’écrit dans l’onglet du navigateur.')}`)}
    ${grp('Musique', 'Choisie dans l’onglet Musique', `${range(S, 'design.card.volume', 'Volume de départ', 0, 100, ' %')}<p class="fine">Elle démarre à l’arrivée ; si le navigateur bloque le son, au premier clic.</p>`)}
    ${grp('Visiteurs', '', `${toggle(S, 'design.card.showBadges', 'Afficher mes badges')}${toggle(S, 'design.card.likes', 'J’aime et je n’aime pas')}${toggle(S, 'design.card.comments', 'Commentaires', 'Tu peux supprimer ceux laissés sur ton profil.')}`)}` : '<p class="fine">Passe en Carte pour voir les options : fond vidéo, particules, effets de nom, curseur, commentaires…</p>'}`;
  },

  identity: (S, ctx) => `
    <div class="pe-av-card">${avatarHtml(ctx.identityView(S), 72)}
      <div><b>Ta photo</b><small>Tu pourras la recadrer avant l’envoi.</small>
        <div class="pe-row"><button type="button" class="pp-btn pp-btn-main" data-act="avatar-upload">${S.identity.avatar_url ? 'Changer' : 'Envoyer une photo'}</button>${S.identity.avatar_url ? '<button type="button" class="pp-btn" data-act="avatar-recrop">Recadrer</button><button type="button" class="pp-btn" data-act="avatar-clear">Retirer</button>' : ''}</div></div></div>
    ${text(S, 'identity.display_name', 'Nom affiché', 40, S.identity.username)}
    <label class="pe-field"><span class="pe-label">Pseudo <small id="userCheck"></small></span>
      <div class="pe-prefix"><span>@</span><input type="text" data-k="identity.username" maxlength="24" value="${esc(S.identity.username)}" spellcheck="false" autocomplete="off" pattern="[a-z0-9_]{2,24}"></div>
      <small class="fine">Lettres minuscules, chiffres et _. C’est l’adresse de ton profil.</small></label>
    ${text(S, 'design.tagline', 'Petite phrase', 120, 'Une phrase qui te résume')}
    ${text(S, 'identity.bio', 'Biographie', 300, 'Ce que tu aimes regarder, lire, écouter, jouer…', true)}
    ${text(S, 'identity.pronouns', 'Pronoms', 30, 'il/lui, elle/elle…')}
    <label class="pe-field"><span class="pe-label">Statut</span>
      <input type="text" data-k="identity.status_text" maxlength="80" value="${esc(S.identity.status_text || '')}" placeholder="En train de regarder…"></label>
    <div class="pe-field"><span class="pe-label">Liens <small>Instagram, X, YouTube, Letterboxd, AniList…</small></span>
      <div class="pe-links">${[0, 1, 2, 3, 4, 5].map(i => `<input type="url" data-k="identity.links.${i}" maxlength="120" value="${esc(S.identity.links[i] || '')}" placeholder="https://" aria-label="Lien ${i + 1}">`).join('')}</div></div>
    ${toggle(S, 'design.views', 'Afficher le nombre de vues', 'Tes propres visites ne comptent pas.')}`,

  hero: (S) => {
    const hr = S.design.hero;
    const own = ownBackdrops(S.design);
    return `
    <div class="pe-hero-now${hr.image ? ' pe-hero-drag' : ''}"${hr.image ? ' tabindex="0" role="application" aria-label="Cadrage de la bannière : fais glisser, ou utilise les flèches"' : ''}>${hr.image ? `<img src="${esc(hq(hr.image, 'w1280'))}" alt="" draggable="false" style="${heroStyle(hr)}">` : '<span>Pas d’image : un fond uni de ta couleur.</span>'}</div>
    ${hr.image ? `<p class="fine">Fais glisser l’image pour la cadrer. Le cadre montre la bannière telle qu’elle apparaît sur un ordinateur.</p>
      ${range(S, 'design.hero.zoom', 'Zoom', 100, 300, '%')}
      <div class="pe-row"><button type="button" class="pp-btn" data-act="hero-center">Recentrer</button><button type="button" class="pp-btn" data-act="hero-clear">Retirer l’image</button></div>` : ''}
    ${own.length ? grp('Depuis tes favoris', '', `<div class="pe-backs">${own.map(i => `<button type="button" class="pe-back${i.backdrop === hr.image ? ' on' : ''}" data-hero="${esc(i.backdrop)}" data-title="${esc(i.title)}" title="${esc(i.title)}"><img src="${esc(hq(i.backdrop, 'w300'))}" alt="${esc(i.title)}"></button>`).join('')}</div>`) : ''}
    ${grp('Chercher un film ou une série', '', `${search('heroQuery', 'Dune, Arcane, Your Name…')}`)}
    ${grp('Ta propre image', 'JPG, PNG ou WebP', `<div class="pe-row"><button type="button" class="pp-btn" data-act="hero-upload">Envoyer une image</button></div>`)}`;
  },

  look: (S) => `
    ${grp('Fond', '', `<div class="pe-themes2">${THEMES.map(([k, l, mood, t]) => `
      <label class="pe-th2"><input type="radio" name="design.theme" data-k="design.theme" value="${k}"${S.design.theme === k ? ' checked' : ''}>
        <span class="pe-th2-art" style="--b:${t.bg};--s:${t.surface};--t:${t.text};--m:${t.muted};--a:${S.design.colors.accent}"><i></i><i></i><i></i></span>
        <span class="pe-th2-t"><b>${l}</b><small>${mood}</small></span></label>`).join('')}</div>`)}
    ${grp('Couleur', '', `
      ${toggle(S, 'design.autoAccent', 'Prendre la couleur de l’image d’en-tête', 'Change à chaque nouvelle image.')}
      <div class="pe-accents">${ACCENTS.map(c => `<button type="button" class="pe-acc${S.design.colors.accent === c ? ' on' : ''}" data-accent="${c}" style="--c:${c}" aria-label="Couleur ${c}"></button>`).join('')}</div>
      <div class="pe-cl" data-color="design.colors.accent" style="--c:${S.design.colors.accent}">
        <button type="button" class="pe-cl-btn" aria-expanded="false"><i aria-hidden="true"></i><span><b>Couleur exacte</b><code>${S.design.colors.accent.toUpperCase()}</code></span>
          ${I('<path d="M6 9l6 6 6-6"/>', 14)}</button></div>`)}`,

  sections: (S, ctx) => {
    const key = ctx.selected;
    if (key && SECTIONS[key]) return sectionEditor(S, key, ctx);
    const list = S.design.sections;
    return `
    <ol class="pe-sort" id="sortList">${list.map((s, i) => `
      <li class="pe-sort-item${s.on ? '' : ' is-off'}" data-i="${i}">
        <span class="pe-grip" aria-hidden="true">${I('<circle cx="9" cy="6" r="1"/><circle cx="15" cy="6" r="1"/><circle cx="9" cy="12" r="1"/><circle cx="15" cy="12" r="1"/><circle cx="9" cy="18" r="1"/><circle cx="15" cy="18" r="1"/>', 16)}</span>
        <button type="button" class="pe-sort-name" data-select="${s.key}"><b>${SECTIONS[s.key].label}</b><small>${SECTIONS[s.key].side ? 'Colonne de droite' : 'Colonne principale'}</small></button>
        <div class="pe-sort-tools">
          <button type="button" class="pe-mini" data-move="${i}" data-dir="-1" aria-label="Monter"${i ? '' : ' disabled'}>${I('<path d="M6 15l6-6 6 6"/>', 14)}</button>
          <button type="button" class="pe-mini" data-move="${i}" data-dir="1" aria-label="Descendre"${i < list.length - 1 ? '' : ' disabled'}>${I('<path d="M6 9l6 6 6-6"/>', 14)}</button>
          <label class="pe-toggle pe-toggle-sm" title="Afficher"><input type="checkbox" data-k="design.sections.${i}.on"${s.on ? ' checked' : ''}><i class="pe-sw" aria-hidden="true"></i><span class="sr-only">Afficher ${SECTIONS[s.key].label}</span></label>
        </div>
      </li>`).join('')}</ol>
    <p class="fine">Clique une section pour la remplir. Une section vide n’apparaît pas pour tes visiteurs.</p>`;
  },

  music: (S) => {
    const m = S.design.music;
    return `
    ${m?.id ? `<div class="pe-track on">${m.cover ? `<img src="${esc(m.cover)}" alt="">` : '<span></span>'}<span><b>${esc(m.title)}</b><small>${esc(m.artist)}, extrait de 30 secondes</small></span>
      <button type="button" class="pp-btn" data-act="music-clear">Retirer</button></div>` : ''}
    ${grp(m ? 'Changer de morceau' : 'Ajouter un morceau', '', `${search('trackQuery', 'Titre ou artiste')}
      <p class="fine">Tes visiteurs écoutent un extrait de 30 secondes, avec le lecteur du site.</p>`)}`;
  },
};

/* ── One section's content ───────────────────────────────────── */
function sectionEditor(S, key, ctx) {
  const d = S.design;
  const i = d.sections.findIndex(s => s.key === key);
  const meta = SECTIONS[key];
  const back = `<button type="button" class="pe-back-link" data-select="">${I('<path d="M15 6l-6 6 6 6"/>', 14)} Toutes les sections</button>
    <div class="pe-w-head"><span><b>${meta.label}</b><small>${meta.hint}</small></span></div>
    ${toggle(S, `design.sections.${i}.on`, 'Afficher cette section')}`;
  if (key === 'favorites' || key === 'top5') {
    const items = d[key].items;
    return `${back}
      ${h(key === 'top5' ? 'Ton classement' : 'Tes titres', `${items.length}/${meta.max}`)}
      <ol class="pe-items">${items.map((it, k) => `
        <li>${it.poster ? `<img src="${esc(hq(it.poster, 'w185'))}" alt="">` : '<span class="pf-noposter"></span>'}
          <span><b>${esc(it.title)}</b><small>${esc(it.line ?? [typeLabel(it.type), it.year].filter(Boolean).join(', '))}</small></span>
          <button type="button" class="pe-mini" data-item-move="${k}" aria-label="Monter"${k ? '' : ' disabled'}>${I('<path d="M6 15l6-6 6 6"/>', 14)}</button>
          <button type="button" class="pe-mini" data-item-rm="${k}" aria-label="Retirer ${esc(it.title)}">${I('<path d="M6 6l12 12M18 6L6 18"/>', 14)}</button></li>`).join('')}</ol>
      ${items.length < meta.max ? `<div class="pe-kinds" role="radiogroup" aria-label="Type">${KINDS.map(([k, l]) => `<button type="button" data-kind="${k}" aria-pressed="${(lastKind === k)}">${l}</button>`).join('')}</div>
        ${search('itemQuery', 'Chercher un titre à ajouter')}` : ''}`;
  }
  if (key === 'quote') return `${back}${text(S, 'design.quote.text', 'Citation', 400, 'Une réplique, une phrase…', true)}${text(S, 'design.quote.author', 'Auteur ou œuvre', 80, 'Facultatif')}`;
  if (key === 'gallery') return `${back}${h('Images', `${d.gallery.images.length}/9`)}
    <div class="pe-gal">${d.gallery.images.map((u, k) => `<span><img src="${esc(u)}" alt=""><button type="button" class="pe-mini" data-gal-rm="${k}" aria-label="Retirer l’image">${I('<path d="M6 6l12 12M18 6L6 18"/>', 14)}</button></span>`).join('')}
      ${d.gallery.images.length < 9 ? '<button type="button" class="pe-gal-add" data-act="gal-add">Ajouter</button>' : ''}</div>`;
  if (key === 'badges') {
    const earned = badges(ctx.profile, ctx.list);
    return `${back}${earned.length ? `<p class="fine">Décoche ceux que tu ne veux pas montrer.</p><div class="pe-bdgs2">${earned.map(b => `
      <label class="pe-bdg2"><input type="checkbox" data-badge="${b[0]}"${d.badges.hidden.includes(b[0]) ? '' : ' checked'}><ul class="pf-badges">${badgeHtml(b)}</ul></label>`).join('')}</div>`
      : '<p class="pe-empty">Pas encore de badge. Note ton premier titre pour gagner « Premier pas ».</p>'}`;
  }
  return `${back}<p class="fine">Cette section se remplit toute seule depuis ton journal.</p>`;
}

/* ── Behaviour beyond plain data-k controls ───────────────────── */
let lastKind = '';
export function bindPanel(id, el, api) {
  const S = api.state;
  const act = (name, fn) => el.querySelectorAll(`[data-act="${name}"]`).forEach(b => b.onclick = fn);

  act('avatar-upload', async () => {
    const u = await imageFlow(api, { crop: { aspect: 1, out: 1024, title: 'Recadrer ta photo', round: true }, kind: 'avatar' });
    if (u) api.set('identity.avatar_url', u, { panel: true });
  });
  act('avatar-clear', () => api.set('identity.avatar_url', '', { panel: true }));
  // re-crop the current photo without picking a file again
  act('avatar-recrop', async () => {
    try {
      const r = await fetch(S.identity.avatar_url, { mode: 'cors' });
      if (!r.ok) throw new Error();
      const blob = await cropImage(await r.blob(), { aspect: 1, out: 1024, title: 'Recadrer ta photo', round: true });
      if (!blob) return;
      api.busy(true, 'Envoi de l’image…');
      api.set('identity.avatar_url', await upload(api.userId, blob, 'avatar'), { panel: true });
    } catch (e) { api.toast(e?.message || 'Cette photo ne peut pas être recadrée. Envoie-la à nouveau.', 'err'); }
    finally { api.busy(false); }
  });
  if (id === 'hero') bindHeroFrame(el, api);
  act('hero-center', () => api.mutate(d => { d.hero.x = 50; d.hero.y = 50; d.hero.zoom = 100; }));
  if (id === 'identity') bindUsername(el, api);

  // header image; the accent follows it when asked
  const setHero = async (image, title = '') => {
    api.mutate(d => { d.hero.image = image; d.hero.title = title; });
    if (image && api.state.design.autoAccent) {
      const c = await accentFrom(hq(image, 'w300'));
      if (c) api.patch(d => { d.colors.accent = c; }, '');
    }
  };
  el.querySelectorAll('[data-hero]').forEach(b => b.onclick = () => setHero(b.dataset.hero, b.dataset.title));
  act('hero-clear', () => setHero(''));
  act('hero-upload', async () => { const u = await imageFlow(api, { maxW: 2560, kind: 'banner' }); if (u) setHero(u); });
  bindSearch(el, '#heroQuery', async (q) => {
    const { search: find } = await import('../api/index.js');
    return (await find(q, '')).filter(x => x.backdrop).slice(0, 8);
  }, (it) => `<img class="pe-wide" src="${esc(hq(it.backdrop, 'w300'))}" alt="">`, (it) => setHero(it.backdrop, it.title));

  el.querySelectorAll('[data-accent]').forEach(b => b.onclick = () => api.mutate(d => { d.colors.accent = b.dataset.accent; d.autoAccent = false; }));
  el.querySelectorAll('[data-color]').forEach(row => bindColor(row, api));
  const auto = el.querySelector('[data-k="design.autoAccent"]');
  if (auto) auto.addEventListener('change', () => { if (auto.checked && S.design.hero.image) setHero(S.design.hero.image, S.design.hero.title); });

  // sections
  el.querySelectorAll('[data-select]').forEach(b => b.onclick = () => api.select(b.dataset.select || null));
  el.querySelectorAll('[data-move]').forEach(b => b.onclick = () => api.mutate(d => {
    const k = +b.dataset.move, j = k + +b.dataset.dir;
    [d.sections[k], d.sections[j]] = [d.sections[j], d.sections[k]];
  }));
  if (id === 'sections') bindSort(el, api);
  const key = api.selected;
  if (key === 'favorites' || key === 'top5') bindItems(el, api, key);
  el.querySelectorAll('[data-gal-rm]').forEach(b => b.onclick = () => api.mutate(d => { d.gallery.images.splice(+b.dataset.galRm, 1); }));
  act('gal-add', async () => { const u = await imageFlow(api, { maxW: 1600, kind: 'gallery' }); if (u) api.mutate(d => { d.gallery.images.push(u); }); });
  el.querySelectorAll('[data-badge]').forEach(c => c.onchange = () => {
    const hidden = new Set(S.design.badges.hidden);
    c.checked ? hidden.delete(c.dataset.badge) : hidden.add(c.dataset.badge);
    api.set('design.badges.hidden', [...hidden]);
  });

  // card background
  act('card-bg-image', async () => {
    const file = await pickFile('image/png,image/jpeg,image/webp,image/gif');
    if (!file) return;
    const bad = checkFile(file, { gif: true });
    if (bad) return api.toast(bad, 'err');
    try { api.busy(true, 'Envoi de l’image…'); const u = await upload(api.userId, await resized(file, 2560), 'cardbg'); api.set('design.card.bg', u, { panel: true }); }
    catch (e) { api.toast(e.message || 'Cette image ne peut pas être utilisée.', 'err'); }
    finally { api.busy(false); }
  });
  act('card-bg-video', async () => {
    const file = await pickFile('video/mp4,video/webm');
    if (!file) return;
    try { api.busy(true, 'Envoi de la vidéo…'); api.set('design.card.bg', await uploadVideo(api.userId, file), { panel: true }); }
    catch (e) { api.toast(e.message, 'err'); }
    finally { api.busy(false); }
  });
  const bgType = el.querySelectorAll('[data-k="design.card.bgType"]');
  bgType.forEach(r => r.addEventListener('change', () => api.set('design.card.bg', '', { panel: true })));

  // music
  act('music-clear', () => api.mutate(d => { d.music = null; }));
  bindSearch(el, '#trackQuery', async (q) => {
    const { searchTracks } = await import('../api/deezer.js');
    return (await searchTracks(q)).map(t => ({ ...t, line: t.artist }));
  }, (t) => t.cover ? `<img src="${esc(t.cover)}" alt="">` : '<span></span>',
  (t) => { api.mutate(d => { d.music = { id: t.id, title: t.title, artist: t.artist, cover: t.cover }; }); api.toast(`« ${t.title} » sera sur ton profil.`); });
}

// Banner framing: drag the image inside a frame shaped like the real banner
function bindHeroFrame(el, api) {
  const box = el.querySelector('.pe-hero-drag');
  if (!box) return;
  const img = box.querySelector('img');
  const show = () => { img.style.cssText = heroStyle(api.state.design.hero); };
  el.querySelector('[data-k="design.hero.zoom"]')?.addEventListener('input', () => requestAnimationFrame(show)); // after the editor stores the value
  let start = null;
  box.addEventListener('pointerdown', (e) => {
    const h = api.state.design.hero;
    start = { x: e.clientX, y: e.clientY, hx: h.x, hy: h.y };
    box.setPointerCapture(e.pointerId); box.classList.add('is-dragging');
  });
  box.addEventListener('pointermove', (e) => {
    if (!start) return;
    // moving the image right shows more of its left side: the position goes down
    const k = 100 / (api.state.design.hero.zoom / 100);
    const x = Math.round(Math.min(100, Math.max(0, start.hx - (e.clientX - start.x) / box.clientWidth * k)));
    const y = Math.round(Math.min(100, Math.max(0, start.hy - (e.clientY - start.y) / box.clientHeight * k * .5)));
    api.patch(d => { d.hero.x = x; d.hero.y = y; }, 'hero-frame');
    show();
  });
  const end = () => { start = null; box.classList.remove('is-dragging'); };
  box.addEventListener('pointerup', end); box.addEventListener('pointercancel', end);
  box.addEventListener('keydown', (e) => {
    const m = { ArrowLeft: [-2, 0], ArrowRight: [2, 0], ArrowUp: [0, -2], ArrowDown: [0, 2] }[e.key];
    if (!m) return;
    e.preventDefault();
    api.patch(d => { d.hero.x = Math.min(100, Math.max(0, d.hero.x + m[0])); d.hero.y = Math.min(100, Math.max(0, d.hero.y + m[1])); }, 'hero-frame');
    show();
  });
}

// A search box whose results are buttons
function bindSearch(el, sel, find, art, pick) {
  const q = el.querySelector(sel);
  if (!q) return;
  const res = el.querySelector(`${sel}Results`);
  let t;
  q.addEventListener('keydown', (e) => e.stopPropagation());
  q.oninput = (e) => {
    e.stopPropagation(); clearTimeout(t);
    if (q.value.trim().length < 2) { res.innerHTML = ''; return; }
    t = setTimeout(async () => {
      const v = q.value.trim();
      const items = await find(v);
      if (q.value.trim() !== v) return;
      res.innerHTML = items.map((it, k) => `<li><button type="button" data-pick="${k}">${art(it)}<span><b>${esc(it.title)}</b><small>${esc(it.line ?? [typeLabel(it.type), it.year].filter(Boolean).join(', '))}</small></span></button></li>`).join('')
        || '<li class="pe-empty">Aucun résultat.</li>';
      res.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => pick(items[+b.dataset.pick]));
    }, 280);
  };
}

let lastQuery = { key: '', q: '' };
function bindItems(el, api, key) {
  el.querySelectorAll('[data-item-rm]').forEach(b => b.onclick = () => api.mutate(d => { d[key].items.splice(+b.dataset.itemRm, 1); }));
  el.querySelectorAll('[data-item-move]').forEach(b => b.onclick = () => api.mutate(d => {
    const a = d[key].items, k = +b.dataset.itemMove;
    [a[k - 1], a[k]] = [a[k], a[k - 1]];
  }));
  el.querySelectorAll('[data-kind]').forEach(b => b.onclick = () => {
    lastKind = b.dataset.kind;
    el.querySelectorAll('[data-kind]').forEach(x => x.setAttribute('aria-pressed', x === b));
    el.querySelector('#itemQuery')?.dispatchEvent(new Event('input'));
  });
  bindSearch(el, '#itemQuery', async (q) => {
    lastQuery = { key, q };
    const { search: find } = await import('../api/index.js');
    return (await find(q, lastKind)).filter(x => x.poster).slice(0, 8);
  }, (it) => `<img src="${esc(hq(it.poster, 'w185'))}" alt="">`, (it) => {
    if (api.state.design[key].items.some(x => x.type === it.type && String(x.id) === String(it.id))) return api.toast('Ce titre est déjà dans la liste.');
    api.mutate(d => { d[key].items.push({ id: String(it.id), type: it.type, title: it.title, year: it.year || '', poster: it.poster, backdrop: it.backdrop || '' }); });
  });
  // adding a title redraws the panel: keep the search and its results
  const q = el.querySelector('#itemQuery');
  if (q && lastQuery.key === key && lastQuery.q) { q.value = lastQuery.q; q.dispatchEvent(new Event('input')); q.focus({ focusVisible: false }); }
}

// Drag & drop with pointer events (mouse and touch); arrows for keyboard users.
function bindSort(el, api) {
  const list = el.querySelector('#sortList');
  if (!list) return;
  list.querySelectorAll('.pe-grip').forEach(grip => {
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const item = grip.closest('li');
      const rect = item.getBoundingClientRect();
      const ghost = item.cloneNode(true);
      ghost.className += ' is-ghost';
      Object.assign(ghost.style, { width: `${rect.width}px`, left: `${rect.left}px`, top: `${rect.top}px` });
      document.querySelector('.pe')?.append(ghost);
      item.classList.add('is-dragging');
      const dy0 = e.clientY - rect.top;
      const move = (ev) => {
        ghost.style.top = `${ev.clientY - dy0}px`;
        const over = [...list.children].find(li => { if (li === item) return false; const r = li.getBoundingClientRect(); return ev.clientY > r.top && ev.clientY < r.bottom; });
        if (over) { const r = over.getBoundingClientRect(); list.insertBefore(item, ev.clientY < r.top + r.height / 2 ? over : over.nextSibling); }
      };
      const up = () => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        ghost.remove(); item.classList.remove('is-dragging');
        const order = [...list.children].map(li => +li.dataset.i);
        if (order.some((v, k) => v !== k)) api.mutate(d => { d.sections = order.map(k => d.sections[k]); });
        else api.renderPanel();
      };
      document.addEventListener('pointermove', move);
      document.addEventListener('pointerup', up);
    });
  });
}

function bindUsername(el, api) {
  const input = el.querySelector('[data-k="identity.username"]');
  const out = el.querySelector('#userCheck');
  let t;
  input.addEventListener('input', () => {
    const v = input.value.toLowerCase().replace(/[^a-z0-9_]/g, '');
    if (v !== input.value) { input.value = v; input.dispatchEvent(new Event('input')); return; }
    clearTimeout(t);
    out.textContent = ''; out.className = '';
    if (v === api.original.username) return;
    if (v.length < 2) { out.textContent = 'trop court'; out.className = 'is-bad'; return; }
    t = setTimeout(async () => {
      const { usernameFree } = await import('./store.js');
      const free = await usernameFree(v, api.userId);
      if (input.value !== v) return;
      out.textContent = free ? 'disponible' : 'déjà pris';
      out.className = free ? 'is-ok' : 'is-bad';
    }, 350);
  });
}

/* ── Colour picker: saturation/brightness square, hue strip, hex field ─ */
function hsvToHex(h, sv, v) {
  const l = v * (1 - sv / 2), s = l === 0 || l === 1 ? 0 : (v - l) / Math.min(l, 1 - l);
  return hslToHex(h, s * 100, l * 100);
}
function hexToHsv(hex) {
  const [h, s, l] = hexToHsl(hex).map((x, i) => (i ? x / 100 : x));
  const v = l + s * Math.min(l, 1 - l);
  return [h, v ? 2 * (1 - l / v) : 0, v];
}
function bindColor(row, api) {
  const path = row.dataset.color;
  const get = () => path.split('.').reduce((o, k) => o[k], api.state);
  const btn = row.querySelector('.pe-cl-btn');
  const open = () => {
    let [h, sv, v] = hexToHsv(get());
    const box = document.createElement('div');
    box.className = 'pe-pick';
    box.innerHTML = `
      <div class="pe-pick-sv" tabindex="0" role="slider" aria-label="Saturation et luminosité"><i></i></div>
      <input type="range" class="pe-pick-h" min="0" max="359" value="${Math.round(h)}" aria-label="Teinte">
      <div class="pe-pick-row"><span class="pe-pick-now"></span><input type="text" class="pe-pick-hex" maxlength="7" spellcheck="false" aria-label="Code couleur"></div>`;
    row.append(box);
    const area = box.querySelector('.pe-pick-sv'), dot = area.querySelector('i'), hue = box.querySelector('.pe-pick-h'), hex = box.querySelector('.pe-pick-hex'), now = box.querySelector('.pe-pick-now');
    const paint = (fromHex) => {
      const c = hsvToHex(h, sv, v);
      area.style.setProperty('--h', h);
      dot.style.left = `${sv * 100}%`; dot.style.top = `${(1 - v) * 100}%`;
      now.style.background = c; row.style.setProperty('--c', c);
      if (!fromHex) hex.value = c.toUpperCase();
      row.querySelector('code').textContent = c.toUpperCase();
      return c;
    };
    const commit = () => { const c = paint(); api.patch(d => { d.colors.accent = c; d.autoAccent = false; }, path); };
    const fromPtr = (e) => {
      const r = area.getBoundingClientRect();
      sv = Math.min(1, Math.max(0, (e.clientX - r.left) / r.width));
      v = 1 - Math.min(1, Math.max(0, (e.clientY - r.top) / r.height));
      commit();
    };
    area.addEventListener('pointerdown', (e) => { area.setPointerCapture(e.pointerId); fromPtr(e); area.onpointermove = fromPtr; });
    area.addEventListener('pointerup', () => { area.onpointermove = null; });
    area.addEventListener('keydown', (e) => {
      const m = { ArrowLeft: [-.03, 0], ArrowRight: [.03, 0], ArrowUp: [0, .03], ArrowDown: [0, -.03] }[e.key];
      if (!m) return;
      e.preventDefault(); sv = Math.min(1, Math.max(0, sv + m[0])); v = Math.min(1, Math.max(0, v + m[1])); commit();
    });
    hue.addEventListener('input', (e) => { e.stopPropagation(); h = +hue.value; commit(); });
    hex.addEventListener('input', (e) => {
      e.stopPropagation();
      const val = hex.value.trim().replace(/^#?/, '#');
      if (!/^#[0-9a-f]{6}$/i.test(val)) return;
      [h, sv, v] = hexToHsv(val.toLowerCase()); hue.value = Math.round(h); paint(true); commit();
    });
    paint();
  };
  btn.onclick = () => {
    const box = row.querySelector('.pe-pick');
    if (box) { box.remove(); btn.setAttribute('aria-expanded', 'false'); } else { open(); btn.setAttribute('aria-expanded', 'true'); }
  };
}
