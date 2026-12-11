// Settings panels of the profile editor. Each panel renders its controls from the
// current state; plain controls carry data-k="design.x.y" / "identity.x" and are bound
// generically by the editor. Panels with richer behaviour add a bind() of their own.
import { esc, hq } from '../utils.js';
import { typeLabel } from '../views/ui.js';
import {
  SCENES, FRAMES, SHAPES, FONTS, NAME_FX, PARTICLES, BG_MODES, BANNER_MODES, WIDGET_STYLES, DECO_SPOTS,
  COLOR_KEYS, KINDS, WIDGETS, THEMES, SIZES, PALETTES, CURSORS, SCREENS, STICKERS, STICKER_CATS, stickerSvg, makeWidget, favTitle, applyTheme, derive, hexToHsl, hslToHex,
} from './design.js';
import { avatarHtml, badges, badgeHtml, TIERS } from './render.js';
import { checkFile, resized, upload } from './store.js';
import { cropImage } from './crop.js';

/* ── Control builders ─────────────────────────────────────────── */
const at = (o, path) => path.split('.').reduce((x, k) => x?.[k], o);
const sceneArt = (k) => `<div class="scene scene-${k}" aria-hidden="true"><i></i><i></i><i></i></div>`;

const tiles = (S, path, opts, art, cls = '') => `
  <div class="pe-tiles ${cls}" role="radiogroup">
    ${opts.map(([k, l]) => `<label class="pe-tile"><input type="radio" name="${path}" data-k="${path}" value="${k}"${String(at(S, path)) === String(k) ? ' checked' : ''}>
      <span class="pe-tile-art">${art(k)}</span><span class="pe-tile-name">${esc(l)}</span></label>`).join('')}
  </div>`;
const seg = (S, path, opts, label) => `
  <div class="pe-field"><span class="pe-label">${label}</span>
    <div class="pe-seg" role="radiogroup" aria-label="${esc(label)}">
      ${opts.map(([k, l]) => `<label><input type="radio" name="${path}" data-k="${path}" value="${k}"${String(at(S, path)) === String(k) ? ' checked' : ''}><span>${esc(l)}</span></label>`).join('')}
    </div></div>`;
const range = (S, path, label, min, max, unit = '', step = 1) => `
  <label class="pe-range"><span class="pe-label">${label}<output>${at(S, path)}${unit}</output></span>
    <input type="range" data-k="${path}" data-unit="${unit}" min="${min}" max="${max}" step="${step}" value="${at(S, path)}"></label>`;
// A colour row: the swatch opens an inline picker (see bindColor)
const color = (S, path, label) => `
  <div class="pe-cl" data-color="${path}" style="--c:${at(S, path)}">
    <button type="button" class="pe-cl-btn" aria-expanded="false"><i aria-hidden="true"></i><span><b>${label}</b><code>${at(S, path).toUpperCase()}</code></span>
      <svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><path d="M6 9l6 6 6-6"/></svg></button>
  </div>`;
const toggle = (S, path, label, hint = '') => `
  <label class="pe-toggle"><input type="checkbox" data-k="${path}"${at(S, path) ? ' checked' : ''}><i class="pe-sw" aria-hidden="true"></i>
    <span><b>${label}</b>${hint ? `<small>${hint}</small>` : ''}</span></label>`;
const text = (S, path, label, max, ph = '', area = false) => `
  <label class="pe-field"><span class="pe-label">${label}<small data-count-for="${path}">${(at(S, path) || '').length}/${max}</small></span>
    ${area ? `<textarea data-k="${path}" maxlength="${max}" rows="4" placeholder="${esc(ph)}">${esc(at(S, path) || '')}</textarea>`
      : `<input type="text" data-k="${path}" maxlength="${max}" value="${esc(at(S, path) || '')}" placeholder="${esc(ph)}">`}</label>`;
const h = (t, sub = '') => `<h3 class="pe-h">${t}${sub ? `<small>${sub}</small>` : ''}</h3>`;
// A titled block of controls
const grp = (t, sub, body) => `<section class="pe-grp">${h(t, sub)}${body}</section>`;

// widget type: [svg path, colour]
const WMETA = {
  about: ['<circle cx="12" cy="8" r="4"/><path d="M4 21c1.5-4 4.5-6 8-6s6.5 2 8 6"/>', '#60a5fa'],
  favorites: ['<path d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z"/>', '#f472b6'],
  top5: ['<path d="M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0z"/><path d="M17 5h3v2a3 3 0 0 1-3 3M7 5H4v2a3 3 0 0 0 3 3"/>', '#fbbf24'],
  quote: ['<path d="M7 7h4v4c0 3-2 5-4 6M15 7h4v4c0 3-2 5-4 6"/>', '#a78bfa'],
  gallery: ['<rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/>', '#34d399'],
  socials: ['<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>', '#38bdf8'],
  stats: ['<path d="M4 20V10M10 20V4M16 20v-7M22 20H2"/>', '#fb923c'],
  activity: ['<circle cx="12" cy="12" r="9"/><path d="M12 7v5l3 2"/>', '#4ade80'],
  reviews: ['<path d="M4 5h16v11H8l-4 4z"/><path d="M8 9h8M8 12h5"/>', '#f87171'],
};
const wicon = (k) => `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${WMETA[k][0]}</svg>`;
const THEME_MOOD = {
  default: 'Le noir et rouge de Rewind', midnight: 'Ciel étoilé, filantes', sakura: 'Rose tendre, pétales', cyberpunk: 'Néons jaunes et cyan',
  anime: 'Coucher de soleil pop', gothic: 'Sombre et grain de film', neon: 'Salle d’arcade', minimal: 'Rien de trop',
  glass: 'Verre dépoli, aurore', sunset: 'Orange chaud', ocean: 'Abysses et bulles', cherry: 'Cerisier en fleur',
};
export const PANEL_HINT = {
  identity: 'Ton nom, ton pseudo, ta bio et tes liens.', appearance: 'Le style de ton nom et la forme de ta page.',
  banner: 'Le haut de ta carte de profil.', avatar: 'Ta photo, sa forme et son cadre.', colors: 'Une couleur suffit, le reste s’accorde.',
  decorations: 'Un sticker sur ton avatar et tes badges.', widgets: 'Les blocs de ta page : ajoute, règle, masque.',
  sections: 'L’ordre et la taille des blocs.', music: 'Un son d’ambiance et un écran d’entrée.', themes: 'Un look complet en un clic.', effects: 'Particules, lumière et mouvement.',
};

/* ── Image picking shared by banner, background, avatar, gallery ─ */
function pickFile(accept) {
  return new Promise((res) => {
    const i = Object.assign(document.createElement('input'), { type: 'file', accept });
    i.onchange = () => res(i.files[0] || null);
    i.click();
  });
}
async function imageFlow(api, { gif = false, crop = null, maxW = 2560, kind }) {
  const file = await pickFile(gif ? 'image/png,image/jpeg,image/webp,image/gif' : 'image/png,image/jpeg,image/webp');
  if (!file) return null;
  const bad = checkFile(file, { gif });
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
  ['appearance', 'Apparence', '<path d="M4 7h16M4 12h10M4 17h7"/>'],
  ['banner', 'Bannière', '<rect x="3" y="5" width="18" height="10" rx="2"/><path d="M3 19h18"/>'],
  ['avatar', 'Avatar', '<rect x="4" y="4" width="16" height="16" rx="5"/><circle cx="12" cy="10" r="3"/><path d="M7 18c1-2 3-3 5-3s4 1 5 3"/>'],
  ['colors', 'Couleurs', '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 0 0 18c1.5 0 2-1 2-2s-1-2 0-3 3 0 4-1 3-2 3-4A9 9 0 0 0 12 3z"/>'],
  ['decorations', 'Décorations', '<path d="M12 3l2.4 5 5.6.8-4 3.9 1 5.5L12 15.6 7 18.2l1-5.5-4-3.9 5.6-.8z"/>'],
  ['widgets', 'Widgets', '<rect x="3" y="3" width="8" height="8" rx="2"/><rect x="13" y="3" width="8" height="8" rx="2"/><rect x="3" y="13" width="8" height="8" rx="2"/><path d="M17 13v8M13 17h8"/>'],
  ['sections', 'Sections', '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>'],
  ['music', 'Musique et entrée', '<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>'],
  ['themes', 'Thèmes', '<path d="M4 20l4-1 11-11a2.1 2.1 0 0 0-3-3L5 16z"/><path d="M14 6l3 3"/>'],
  ['effects', 'Effets avancés', '<path d="M12 2v4M12 18v4M4.9 4.9l2.8 2.8M16.3 16.3l2.8 2.8M2 12h4M18 12h4M4.9 19.1l2.8-2.8M16.3 7.7l2.8-2.8"/>'],
];

export const RENDER = {
  identity: (S) => `
    ${text(S, 'identity.display_name', 'Nom affiché', 40, S.identity.username)}
    <label class="pe-field"><span class="pe-label">Pseudo <small id="userCheck"></small></span>
      <div class="pe-prefix"><span>@</span><input type="text" data-k="identity.username" maxlength="24" value="${esc(S.identity.username)}" spellcheck="false" autocomplete="off" pattern="[a-z0-9_]{2,24}"></div>
      <small class="fine">Lettres minuscules, chiffres et _. C’est l’adresse de ton profil.</small></label>
    ${text(S, 'design.tagline', 'Petite phrase', 120, 'Une phrase qui te résume')}
    ${text(S, 'identity.pronouns', 'Pronoms', 30, 'il/lui, elle/elle…')}
    <div class="pe-field"><span class="pe-label">Statut</span>
      <div class="pe-status">
        <button type="button" class="pe-emoji" data-emoji-for="identity.status_emoji" aria-label="Choisir un emoji">${esc(S.identity.status_emoji || '🙂')}</button>
        <input type="text" data-k="identity.status_text" maxlength="80" value="${esc(S.identity.status_text || '')}" placeholder="En train de regarder…" aria-label="Texte du statut">
      </div></div>
    ${text(S, 'identity.bio', 'Biographie', 300, 'Ce que tu aimes regarder, lire, écouter, jouer…', true)}
    <div class="pe-field"><span class="pe-label">Liens <small>Instagram, TikTok, X, YouTube, Letterboxd, AniList…</small></span>
      <div class="pe-links">${[0, 1, 2, 3, 4, 5].map(i => `<input type="url" data-k="identity.links.${i}" maxlength="120" value="${esc(S.identity.links[i] || '')}" placeholder="https://" aria-label="Lien ${i + 1}">`).join('')}</div></div>
    ${h('Couleurs du nom')}
    <div class="pe-colors">${color(S, 'design.colors.name', 'Nom affiché')}${color(S, 'design.colors.handle', 'Pseudo')}</div>`,

  appearance: (S) => {
    const name = esc(S.identity.display_name || S.identity.username);
    const st = `style="--accent:${S.design.colors.accent};color:${S.design.colors.name}"`;
    return `
    ${grp('Police du nom', 'avec ton effet actuel', tiles(S, 'design.name.font', FONTS, (k) => `<b class="font-${k} nfx-${S.design.name.effect}" ${st} data-name>${name}</b>`, 'pe-names'))}
    ${grp('Effet du nom', 'avec ta police actuelle', tiles(S, 'design.name.effect', NAME_FX, (k) => `<b class="font-${S.design.name.font} nfx-${k}" ${st} data-name>${name}</b>`, 'pe-names'))}
    ${grp('Mise en page', '', `<div class="pe-tiles pe-tiles-layout" role="radiogroup" aria-label="Disposition">
      ${[[0, 'Centré'], [2, 'Carte à côté'], [1, 'Carte en haut']].map(([k, l]) => `<label class="pe-tile"><input type="radio" name="design.layout.columns" data-k="design.layout.columns" value="${k}"${S.design.layout.columns === k ? ' checked' : ''}>
        <span class="pe-tile-art pe-lay pe-lay-${k}"><i></i><i></i><i></i><i></i></span><span class="pe-tile-name">${l}</span></label>`).join('')}
    </div>${seg(S, 'design.layout.width', [['normal', 'Normale'], ['wide', 'Large']], 'Largeur de page')}`)}
    ${grp('Cartes et widgets', 'leur matière', `
      ${range(S, 'design.surface.opacity', 'Opacité', 0, 100, '%')}
      ${range(S, 'design.surface.blur', 'Flou d’arrière-plan', 0, 40, 'px')}
      ${range(S, 'design.surface.radius', 'Arrondi', 0, 32, 'px')}
      ${range(S, 'design.surface.shadow', 'Ombres', 0, 100, '%')}`)}`;
  },

  banner: (S, ctx) => {
    const b = S.design.banner;
    const backs = ctx.backdrops(S);
    const modeArt = (k) => k === 'scene' ? sceneArt(b.scene)
      : k === 'image' ? (b.image ? `<img src="${esc(b.image)}" alt="">` : `<svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="3" y="4" width="18" height="16" rx="3"/><circle cx="9" cy="10" r="2"/><path d="M21 16l-5-5-9 9"/></svg>`)
      : k === 'gradient' ? `<span class="pe-fill" style="background:linear-gradient(${b.angle}deg, ${b.from}, ${b.to})"></span>`
      : `<span class="pe-fill" style="background:${b.solid}"></span>`;
    const tints = ['#000000', '#ffffff', S.design.colors.primary, S.design.colors.accent, '#e8173c', '#7c3aed', '#0ea5e9', '#f59e0b'];
    return `
    ${grp('Fond de la bannière', '', tiles(S, 'design.banner.mode', BANNER_MODES, modeArt, 'pe-tiles-4'))}
    ${b.mode === 'scene' ? grp('Ambiance', 'animée', tiles(S, 'design.banner.scene', SCENES, sceneArt, 'pe-tiles-scene')) : ''}
    ${b.mode === 'image' ? grp('Image', 'JPG, PNG, WebP ou GIF', `
      <div class="pe-row"><button type="button" class="pp-btn pp-btn-main" data-act="banner-upload">${b.image ? 'Changer l’image' : 'Envoyer une image'}</button>${b.image ? '<button type="button" class="pp-btn" data-act="banner-clear">Retirer</button>' : ''}</div>
      ${backs.length ? `<p class="fine">Ou une affiche de tes widgets :</p>
        <div class="pe-backs">${backs.map(u => `<button type="button" class="pe-back${u === b.image ? ' on' : ''}" data-back="${esc(u)}"><img src="${esc(hq(u, 'w780'))}" alt=""></button>`).join('')}</div>` : ''}
      ${b.image ? `${range(S, 'design.banner.x', 'Position horizontale', 0, 100, '%')}${range(S, 'design.banner.y', 'Position verticale', 0, 100, '%')}${range(S, 'design.banner.zoom', 'Zoom', 100, 250, '%')}` : ''}`) : ''}
    ${b.mode === 'gradient' ? grp('Dégradé', '', `<div class="pe-gradbar" style="background:linear-gradient(90deg, ${b.from}, ${b.to})"></div><div class="pe-cls">${color(S, 'design.banner.from', 'Départ')}${color(S, 'design.banner.to', 'Arrivée')}</div>${range(S, 'design.banner.angle', 'Angle', 0, 360, '°')}`) : ''}
    ${b.mode === 'solid' ? grp('Couleur', '', `<div class="pe-cls">${color(S, 'design.banner.solid', 'Fond')}</div>`) : ''}
    ${grp('Teinte', 'un voile de couleur par-dessus', `
      <div class="pe-tints">
        <button type="button" class="pe-tint pe-tint-none${b.overlayAlpha ? '' : ' on'}" data-tint="" aria-label="Aucune teinte"></button>
        ${tints.map(c => `<button type="button" class="pe-tint${b.overlayAlpha && b.overlay.toLowerCase() === c.toLowerCase() ? ' on' : ''}" data-tint="${c}" style="--c:${c}" aria-label="Teinte ${c}"></button>`).join('')}
      </div>
      ${b.overlayAlpha ? `${range(S, 'design.banner.overlayAlpha', 'Intensité', 0, 90, '%')}<div class="pe-cls">${color(S, 'design.banner.overlay', 'Couleur exacte')}</div>` : ''}`)}
    ${grp('Hauteur', '', tiles(S, 'design.banner.height', [['sm', 'Basse'], ['md', 'Moyenne'], ['lg', 'Haute']], (k) => `<span class="pe-hgt pe-hgt-${k}"><i></i><b></b></span>`, 'pe-tiles-3'))}`;
  },

  avatar: (S, ctx) => {
    const me = ctx.identityView(S);
    const mini = (av) => `<span class="pe-mini-av">${avatarHtml(me, { ...S.design, avatar: { ...S.design.avatar, deco: '', ...av } })}</span>`;
    return `
    <div class="pe-av-card">${avatarHtml(me, S.design)}
      <div><b>Ta photo</b><small>Tu pourras zoomer et la placer avant de l’envoyer. GIF accepté.</small>
        <div class="pe-row"><button type="button" class="pp-btn pp-btn-main" data-act="avatar-upload">${S.identity.avatar_url ? 'Changer' : 'Envoyer une photo'}</button>${S.identity.avatar_url ? '<button type="button" class="pp-btn" data-act="avatar-clear">Retirer</button>' : ''}</div></div></div>
    ${grp('Forme', '', tiles(S, 'design.avatar.shape', SHAPES, (k) => mini({ shape: k, frame: 'none' }), 'pe-tiles-av pe-tiles-3'))}
    ${grp('Taille', 'dans ta carte', tiles(S, 'design.avatar.size', [['md', 'Moyen'], ['lg', 'Grand']], (k) => `<span class="pe-avsz pe-avsz-${k}"><i></i><b></b><b></b></span>`, 'pe-tiles-2'))}
    ${grp('Cadre', '', tiles(S, 'design.avatar.frame', FRAMES, (k) => mini({ frame: k }), 'pe-tiles-av'))}`;
  },

  colors: (S) => {
    const bg = S.design.bg;
    return `
    ${h('Palettes', 'un clic, tout s’accorde')}
    <div class="pe-pals">${PALETTES.map(([l, hex]) => { const d = derive(hex); return `
      <button type="button" class="pe-pal${S.design.colors.primary === hex ? ' on' : ''}" data-pal="${hex}" title="${l}" style="--a:${hex};--b:${d.colors.secondary};--c:${d.colors.card};--d:${d.bg.from}">
        <i></i><span>${l}</span></button>`; }).join('')}</div>
    ${h('Ta couleur')}
    <div class="pe-cl pe-cl-main is-open" data-color="design.colors.primary" style="--c:${S.design.colors.primary}"></div>
    ${toggle(S, 'design.autoColors', 'Accorder toute la palette', 'Cartes, bordures, texte et fond suivent ta couleur.')}
    <details class="pe-more"${S.design.autoColors ? '' : ' open'}><summary>Régler chaque couleur</summary>
      <div class="pe-cls">${COLOR_KEYS.filter(([k]) => k !== 'primary').map(([k, l]) => color(S, `design.colors.${k}`, l)).join('')}
        ${color(S, 'design.colors.name', 'Nom affiché')}${color(S, 'design.colors.handle', 'Pseudo')}</div>
    </details>
    ${h('Fond de la page')}
    <div class="pe-tiles pe-tiles-bg" role="radiogroup" aria-label="Type de fond">
      ${BG_MODES.map(([k, l]) => `<label class="pe-tile"><input type="radio" name="design.bg.mode" data-k="design.bg.mode" value="${k}"${bg.mode === k ? ' checked' : ''}>
        <span class="pe-tile-art pe-bgm-${k}" style="--s:${bg.solid};--f:${bg.from};--t:${bg.to};--g:${bg.angle}deg">${k === 'scene' ? sceneArt(bg.scene === 'none' ? 'cosmos' : bg.scene) : k === 'image' && bg.image ? `<img src="${esc(bg.image)}" alt="">` : ''}</span><span class="pe-tile-name">${l}</span></label>`).join('')}
    </div>
    ${bg.mode === 'solid' ? `<div class="pe-cls">${color(S, 'design.bg.solid', 'Couleur du fond')}</div>` : ''}
    ${bg.mode === 'gradient' ? `<div class="pe-gradbar" style="background:linear-gradient(90deg, ${bg.from}, ${bg.to})"></div>
      <div class="pe-cls">${color(S, 'design.bg.from', 'Départ')}${color(S, 'design.bg.to', 'Arrivée')}</div>${range(S, 'design.bg.angle', 'Angle', 0, 360, '°')}` : ''}
    ${bg.mode === 'image' ? `<div class="pe-row"><button type="button" class="pp-btn" data-act="bg-upload">${bg.image ? 'Changer l’image' : 'Envoyer une image'}</button>${bg.image ? '<button type="button" class="pp-btn" data-act="bg-clear">Retirer</button>' : ''}</div>${range(S, 'design.bg.dim', 'Assombrir', 0, 90, '%')}` : ''}
    ${bg.mode === 'scene' ? `${tiles(S, 'design.bg.scene', SCENES, sceneArt, 'pe-tiles-scene')}${range(S, 'design.bg.dim', 'Assombrir', 0, 90, '%')}` : ''}`;
  },

  decorations: (S, ctx) => {
    const earned = badges(ctx.profile, ctx.list);
    const av = S.design.avatar;
    return `
    ${grp('Sticker d’avatar', 'posé sur ta photo', `
      <div class="pe-deco">
        <div class="pe-deco-av">${avatarHtml(ctx.identityView(S), S.design)}
          ${av.deco ? DECO_SPOTS.map(([k, l]) => `<label class="pe-spot pe-spot-${k}" title="${l}"><input type="radio" name="design.avatar.decoSpot" data-k="design.avatar.decoSpot" value="${k}"${av.decoSpot === k ? ' checked' : ''}><i></i><span class="sr-only">${l}</span></label>`).join('') : ''}</div>
        <div class="pe-deco-side"><b>${av.deco ? 'Clique un rond pour la déplacer' : 'Choisis un sticker'}</b>
          ${av.deco ? '<div class="pe-row"><button type="button" class="pp-btn" data-act="deco-clear">Retirer</button></div>' : ''}</div>
      </div>
      ${STICKER_CATS.map(([cat, keys]) => `<p class="pe-cat">${cat}</p><div class="pe-quick pe-stickers">${keys.map(k => `<button type="button" class="${av.deco === k ? 'on' : ''}" data-set="design.avatar.deco" data-v="${k}" title="${STICKERS.find(x => x[0] === k)[1]}" aria-label="${STICKERS.find(x => x[0] === k)[1]}">${stickerSvg(k)}</button>`).join('')}</div>`).join('')}`)}
    ${grp('Badges', earned.length ? 'clique pour afficher ou masquer' : '', earned.length ? `<div class="pe-bdgs">${earned.map((b) => { const [k, l, why, tier] = b; return `
      <label class="pe-bdg"><input type="checkbox" data-badge="${k}"${S.design.badges.hidden.includes(k) ? '' : ' checked'}>
        <ul class="pp-badges">${badgeHtml(b)}</ul><b>${esc(l)}</b><em class="t-${tier}">${TIERS[tier]}</em><small>${esc(why)}</small></label>`; }).join('')}</div>`
      : '<p class="pe-empty">Tu n’as pas encore de badge. Note ton premier titre pour gagner « Premier pas ».</p>')}`;
  },

  widgets: (S, ctx) => {
    const w = S.design.widgets.find(x => x.id === ctx.selected);
    if (w) return widgetEditor(S, w, ctx);
    const ws = S.design.widgets;
    return `
    ${grp('Sur ton profil', ws.length ? 'clique un bloc pour le régler' : '', ws.length ? `
      <div class="pe-map">${ws.map(x => `<button type="button" class="pe-map-b pe-map-${x.size}${x.on ? '' : ' is-off'}" data-select="${esc(x.id)}" style="--c:${WMETA[x.type][1]}">
        <i>${wicon(x.type)}</i><b>${esc(x.title || WIDGETS[x.type].label)}</b>${x.on ? '' : '<small>masqué</small>'}${x.visible === 'private' ? '<small>privé</small>' : ''}</button>`).join('')}</div>
      <p class="fine">Les blocs sont rangés comme sur ta page. L’ordre et la taille se changent aussi dans Sections.</p>`
      : '<p class="pe-empty">Ton profil n’a pas encore de widget. Ajoute-en un ci-dessous.</p>')}
    ${grp('Ajouter un widget', `${ws.length}/24`, `<div class="pe-lib">${Object.entries(WIDGETS).map(([k, m]) => {
      const n = ws.filter(x => x.type === k).length;
      return `<button type="button" class="pe-lib-item" data-add="${k}" style="--c:${WMETA[k][1]}"><i>${wicon(k)}</i>
        <span><b>${esc(m.label)}${n ? `<em>déjà ${n}</em>` : ''}</b><small>${esc(m.hint)}</small></span><span class="pe-lib-plus" aria-hidden="true">+</span></button>`; }).join('')}</div>`)}`;
  },

  sections: (S) => `
    ${h('Disposition')}
    ${h('Ordre des sections', 'fais glisser pour réorganiser')}
    ${S.design.widgets.length ? `<ol class="pe-sort" id="sortList">${S.design.widgets.map((w, i) => `
      <li class="pe-sort-item${w.on ? '' : ' is-off'}" data-i="${i}">
        <span class="pe-grip" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor"><circle cx="9" cy="6" r="1.6"/><circle cx="15" cy="6" r="1.6"/><circle cx="9" cy="12" r="1.6"/><circle cx="15" cy="12" r="1.6"/><circle cx="9" cy="18" r="1.6"/><circle cx="15" cy="18" r="1.6"/></svg></span>
        <input type="text" data-k="design.widgets.${i}.title" maxlength="60" value="${esc(w.title)}" placeholder="${esc(WIDGETS[w.type].label)}" aria-label="Titre de la section">
        <div class="pe-sort-tools">
          <button type="button" class="pe-mini pe-size" data-size="${i}" title="Taille : ${SIZES.find(([k]) => k === w.size)[1]}. Cliquer pour changer" aria-label="Taille : ${SIZES.find(([k]) => k === w.size)[1]}"><i class="pe-sz pe-sz-${w.size}"></i></button>
          <button type="button" class="pe-mini" data-move="${i}" data-dir="-1" aria-label="Monter"${i ? '' : ' disabled'}>↑</button>
          <button type="button" class="pe-mini" data-move="${i}" data-dir="1" aria-label="Descendre"${i < S.design.widgets.length - 1 ? '' : ' disabled'}>↓</button>
          <label class="pe-toggle pe-toggle-sm" title="Afficher"><input type="checkbox" data-k="design.widgets.${i}.on"${w.on ? ' checked' : ''}><i class="pe-sw" aria-hidden="true"></i><span class="sr-only">Afficher</span></label>
        </div>
      </li>`).join('')}</ol>` : '<p class="pe-empty">Ajoute des widgets pour organiser tes sections.</p>'}`,

  music: (S) => {
    const m = S.design.music;
    return `
    ${grp('Musique du profil', 'extrait de 30 s, en boucle', `
      ${m ? `<div class="pe-track on">${m.cover ? `<img src="${esc(m.cover)}" alt="">` : '<span></span>'}<span><b>${esc(m.title)}</b><small>${esc(m.artist)}</small></span>
        <button type="button" class="pp-btn" data-act="music-clear">Retirer</button></div>
        ${range(S, 'design.music.volume', 'Volume de départ', 0, 100, '%')}` : '<p class="fine">Aucune musique. Cherche un morceau, les visiteurs l’entendront en arrivant.</p>'}
      <div class="pe-search"><input type="search" id="trackQuery" placeholder="Chercher un morceau ou un artiste" autocomplete="off" aria-label="Chercher un morceau"><ul id="trackResults"></ul></div>`)}
    ${grp('Écran d’entrée', 'avant d’ouvrir le profil', `
      ${toggle(S, 'design.enter.on', 'Cliquer pour entrer', 'Un écran flouté s’affiche d’abord. Le clic lance la musique et l’animation d’entrée.')}
      ${S.design.enter.on ? text(S, 'design.enter.text', 'Texte affiché', 40, 'cliquer pour entrer') : ''}
      <div class="pe-enter-demo" style="--a:${S.design.colors.accent}"><span>${esc(S.design.enter.on ? S.design.enter.text : 'désactivé')}</span></div>`)}
    ${grp('Onglet du navigateur', '', toggle(S, 'design.fx.title', 'Titre animé', 'Ton nom s’écrit et s’efface dans l’onglet.'))}`;
  },

  themes: (S) => `
    <p class="fine">Un thème change les couleurs, les surfaces, le fond et les effets. Tes textes, ton avatar, ta bannière et tes widgets restent, et Ctrl+Z annule.</p>
    <div class="pe-themes">${THEMES.map(([k, l, t]) => `
      <button type="button" class="pe-theme${S.design.theme === k ? ' on' : ''}" data-theme="${k}" style="--a:${t.colors.primary};--b:${t.bg.mode === 'gradient' ? t.bg.from : t.bg.solid};--b2:${t.bg.to || t.bg.solid};--c:${t.colors.card};--x:${t.colors.accent};--t:${t.colors.text}">
        <span class="pe-theme-art">${sceneArt(t.banner.scene)}<i class="t-card"><i class="t-av"></i><i class="t-l1"></i><i class="t-l2"></i></i><i class="t-w1"></i><i class="t-w2"></i><i class="t-w3"></i></span>
        <span class="pe-theme-meta"><b>${esc(l)}</b><small>${THEME_MOOD[k] || ''}</small></span></button>`).join('')}</div>`,

  effects: (S) => `
    ${h('Particules', 'elles fuient ta souris')}
    <div class="pe-tiles pe-tiles-pt" role="radiogroup" aria-label="Particules">
      ${PARTICLES.map(([k, l]) => `<label class="pe-tile"><input type="radio" name="design.fx.particles" data-k="design.fx.particles" value="${k}"${S.design.fx.particles === k ? ' checked' : ''}>
        <span class="pe-tile-art pe-pt-art">${k === 'none' ? '<span class="pe-pt-none">Aucune</span>' : `<canvas data-pt="${k}"></canvas>`}</span><span class="pe-tile-name">${l}</span></label>`).join('')}
    </div>
    ${S.design.fx.particles !== 'none' ? `${range(S, 'design.fx.density', 'Quantité', 10, 100, '%')}${toggle(S, 'design.fx.mouse', 'Réagir à la souris', 'Les particules s’écartent sur ton passage.')}` : ''}
    ${h('Effets', 'survole pour voir')}
    <div class="pe-fx">${[
      ['spotlight', 'Projecteur', 'Un halo suit ta souris sur les cartes.'],
      ['beam', 'Bordure animée', 'Un trait de lumière fait le tour de tes cartes.'],
      ['tilt', 'Inclinaison 3D', 'Les cartes s’inclinent sous la souris.'],
      ['glow', 'Aurore', 'Des voiles de couleur dérivent derrière la page.'],
      ['intro', 'Entrée animée', 'Le profil apparaît en cascade à l’ouverture.'],
      ['typing', 'Texte tapé', 'Ta petite phrase s’écrit lettre par lettre.'],
      ['glowBorders', 'Liseré néon', 'Bordures et halo de ta couleur.'],
      ['grain', 'Grain de film', 'Une texture argentique très légère.'],
      ['depth', 'Profondeur', 'Ombres en couches sous les widgets.'],
      ['hover', 'Soulèvement', 'Les widgets montent au survol.'],
    ].map(([k, l, d]) => `
      <label class="pe-fx-tile${S.design.fx[k] ? ' on' : ''}">
        <input type="checkbox" data-k="design.fx.${k}"${S.design.fx[k] ? ' checked' : ''}>
        <span class="pe-fx-demo demo-${k}" aria-hidden="true"><i></i><i></i></span>
        <span class="pe-fx-txt"><b>${l}</b><small>${d}</small></span><i class="pe-sw" aria-hidden="true"></i>
      </label>`).join('')}</div>
    ${grp('Curseur', 'une traînée derrière la souris', `<div class="pe-tiles pe-tiles-3 pe-tiles-cur" role="radiogroup" aria-label="Curseur">
      ${CURSORS.map(([k, l]) => `<label class="pe-tile"><input type="radio" name="design.fx.cursor" data-k="design.fx.cursor" value="${k}"${S.design.fx.cursor === k ? ' checked' : ''}>
        <span class="pe-tile-art pe-pt-art pe-cur-art">${k === 'none' ? '<span class="pe-pt-none">Normal</span>' : `<canvas data-cur="${k}"></canvas>`}</span><span class="pe-tile-name">${l}</span></label>`).join('')}
    </div>`)}
    ${grp('Filtre d’écran', 'par-dessus toute la page', tiles(S, 'design.fx.screen', SCREENS, (k) => `<span class="pe-scr pe-scr-${k}"><i></i></span>`, 'pe-tiles-3'))}
    ${grp('Lueurs', '', `
      ${toggle(S, 'design.fx.glowName', 'Nom lumineux', 'Ton nom brille de ta couleur.')}
      ${toggle(S, 'design.fx.glowBadges', 'Badges lumineux')}
      ${toggle(S, 'design.fx.glowSocials', 'Réseaux lumineux')}
      ${toggle(S, 'design.fx.mono', 'Icônes monochromes', 'Réseaux en blanc au lieu de leurs couleurs.')}`)}
    ${grp('Compteur', '', toggle(S, 'design.fx.views', 'Afficher les vues', 'Le nombre de visites de ton profil, sous ton nom. Tes propres visites ne comptent pas.'))}
    ${toggle(S, 'design.fx.motion', 'Animations', 'Coupe toutes les animations du profil. Elles le sont toujours si ton système demande moins d’animations.')}`,
};

/* ── One widget's settings ────────────────────────────────────── */
function widgetEditor(S, w, ctx) {
  const i = S.design.widgets.indexOf(w);
  const p = `design.widgets.${i}`;
  const meta = WIDGETS[w.type];
  const items = w.data.items || [];
  return `
    <button type="button" class="pe-back-link" data-select="">← Tous les widgets</button>
    <div class="pe-w-head" style="--c:${WMETA[w.type][1]}"><i>${wicon(w.type)}</i><span><b>${esc(w.title || meta.label)}</b><small>${esc(meta.hint)}</small></span></div>
    ${text(S, `${p}.title`, 'Titre', 60, meta.label)}
    ${text(S, `${p}.desc`, 'Description', 160, 'Une ligne sous le titre (facultatif)')}
    ${seg(S, `${p}.visible`, [['public', 'Tout le monde'], ['private', 'Moi seulement']], 'Visibilité')}
    ${grp('Taille dans la grille', SIZES.find(([k]) => k === w.size)[1], tiles(S, `${p}.size`, SIZES, (k) => `<span class="pe-szart pe-szart-${k}">${'<i></i>'.repeat(8)}</span>`, 'pe-tiles-5'))}
    ${grp('Apparence', '', tiles(S, `${p}.style`, WIDGET_STYLES, (k) => `<span class="pe-stl pe-stl-${k}"><i></i><i></i></span>`, 'pe-tiles-4'))}
    ${meta.variants.length ? seg(S, `${p}.variant`, meta.variants, 'Présentation') : ''}
    ${toggle(S, `${p}.on`, 'Afficher ce widget')}

    ${w.type === 'favorites' || w.type === 'top5' ? `
      ${w.type === 'favorites' ? seg(S, `${p}.data.kind`, KINDS, 'Catégorie') : ''}
      ${h(w.type === 'top5' ? 'Ton classement' : 'Titres', `${items.length}/${meta.max}`)}
      <ol class="pe-items">${items.map((it, k) => `
        <li>${it.poster ? `<img src="${esc(hq(it.poster, 'w342'))}" alt="">` : '<span class="pw-noposter"></span>'}
          <span><b>${esc(it.title)}</b><small>${esc([typeLabel(it.type), it.year].filter(Boolean).join(', '))}</small></span>
          <button type="button" class="pe-mini" data-item-move="${k}" data-dir="-1" aria-label="Monter"${k ? '' : ' disabled'}>↑</button>
          <button type="button" class="pe-mini" data-item-rm="${k}" aria-label="Retirer ${esc(it.title)}">✕</button></li>`).join('')}</ol>
      ${items.length < meta.max ? `<div class="pe-search"><input type="search" id="itemQuery" placeholder="Chercher un titre à ajouter" autocomplete="off" aria-label="Chercher un titre"><ul id="itemResults"></ul></div>` : ''}` : ''}

    ${w.type === 'quote' ? `${text(S, `${p}.data.text`, 'Citation', 400, '« … »', true)}${text(S, `${p}.data.author`, 'Auteur ou œuvre', 80, 'Facultatif')}` : ''}
    ${w.type === 'gallery' ? `
      ${h('Images', `${w.data.images.length}/9`)}
      <div class="pe-gal">${w.data.images.map((u, k) => `<span><img src="${esc(u)}" alt=""><button type="button" class="pe-mini" data-gal-rm="${k}" aria-label="Retirer l’image">✕</button></span>`).join('')}
        ${w.data.images.length < 9 ? '<button type="button" class="pe-gal-add" data-act="gal-add">+ Ajouter</button>' : ''}</div>` : ''}
    ${w.type === 'activity' || w.type === 'reviews' ? range(S, `${p}.data.count`, 'Nombre d’éléments', 3, 12) : ''}
    ${w.type === 'about' ? toggle(S, `${p}.data.since`, 'Afficher la date d’arrivée') : ''}
    ${w.type === 'socials' ? '<p class="fine">Les liens se règlent dans Identité.</p>' : ''}
    ${w.type === 'stats' ? '<p class="fine">Calculées en direct depuis ton journal.</p>' : ''}

    <div class="pe-danger"><button type="button" class="pp-btn" data-act="w-dup">Dupliquer</button><button type="button" class="pp-btn pp-btn-danger" data-act="w-del">Supprimer ce widget</button></div>`;
}

/* ── Behaviour beyond plain data-k controls ───────────────────── */
export function bindPanel(id, el, api) {
  const S = api.state;
  // quick-set buttons (decoration emoji)
  el.querySelectorAll('[data-set]').forEach(b => b.onclick = () => api.set(b.dataset.set, b.dataset.v, { panel: true }));
  el.querySelectorAll('[data-emoji-for]').forEach(b => b.onclick = async () => {
    const e = await api.pickEmoji(b);
    if (e !== null) api.set(b.dataset.emojiFor, e, { panel: true });
  });
  const act = (name, fn) => el.querySelectorAll(`[data-act="${name}"]`).forEach(b => b.onclick = fn);

  act('banner-upload', async () => { const u = await imageFlow(api, { gif: true, maxW: 2560, kind: 'banner' }); if (u) api.set('design.banner.image', u, { panel: true }); });
  act('banner-clear', () => api.set('design.banner.image', '', { panel: true }));
  el.querySelectorAll('[data-back]').forEach(b => b.onclick = () => api.set('design.banner.image', b.dataset.back, { panel: true }));
  act('bg-upload', async () => { const u = await imageFlow(api, { gif: true, maxW: 2560, kind: 'background' }); if (u) api.set('design.bg.image', u, { panel: true }); });
  act('bg-clear', () => api.set('design.bg.image', '', { panel: true }));
  act('avatar-upload', async () => {
    const u = await imageFlow(api, { crop: { aspect: 1, out: 1024, title: 'Recadrer ta photo', round: S.design.avatar.shape === 'circle' }, kind: 'avatar' });
    if (u) api.set('identity.avatar_url', u, { panel: true });
  });
  act('avatar-clear', () => api.set('identity.avatar_url', '', { panel: true }));
  act('deco-clear', () => api.set('design.avatar.deco', '', { panel: true }));

  el.querySelectorAll('[data-tint]').forEach(b => b.onclick = () => api.mutate(d => {
    if (!b.dataset.tint) { d.banner.overlayAlpha = 0; return; }
    d.banner.overlay = b.dataset.tint;
    if (!d.banner.overlayAlpha) d.banner.overlayAlpha = 35;
  }));
  el.querySelectorAll('[data-badge]').forEach(c => c.onchange = () => {
    const hidden = new Set(S.design.badges.hidden);
    c.checked ? hidden.delete(c.dataset.badge) : hidden.add(c.dataset.badge);
    api.set('design.badges.hidden', [...hidden]);
  });

  el.querySelectorAll('[data-theme]').forEach(b => b.onclick = () => {
    api.replaceDesign(applyTheme(S.design, b.dataset.theme));
    api.toast(`Thème « ${THEMES.find(([k]) => k === b.dataset.theme)[1]} » appliqué. Ctrl+Z pour revenir.`);
  });

  // widgets library / selection
  el.querySelectorAll('[data-add]').forEach(b => b.onclick = () => {
    const w = makeWidget(b.dataset.add);
    api.mutate(d => { d.widgets.push(w); }, { select: w.id });
  });
  el.querySelectorAll('[data-select]').forEach(b => b.onclick = () => api.select(b.dataset.select || null));

  const wi = S.design.widgets.findIndex(x => x.id === api.selected);
  if (id === 'widgets' && wi >= 0) bindWidget(el, api, wi);
  if (id === 'sections') bindSort(el, api);
  if (id === 'identity') bindUsername(el, api);
  el.querySelectorAll('[data-color]').forEach(row => bindColor(row, api));
  el.querySelectorAll('[data-pal]').forEach(b => b.onclick = () => api.mutate(d => {
    const x = derive(b.dataset.pal);
    Object.assign(d.colors, x.colors); Object.assign(d.bg, x.bg); d.autoColors = true; d.theme = 'custom';
  }));
  if (id === 'effects') import('./fx.js').then(({ particles, demoTrail }) => {
    el.querySelectorAll('canvas[data-pt]').forEach(c => particles(c, c.dataset.pt, { density: 45, color: api.state.design.colors.accent, mouse: true }));
    el.querySelectorAll('canvas[data-cur]').forEach(c => demoTrail(c, c.dataset.cur, api.state.design.colors.accent));
  });
  if (id === 'music') bindMusic(el, api);
}

function bindMusic(el, api) {
  el.querySelectorAll('[data-act="music-clear"]').forEach(b => b.onclick = () => api.mutate(d => { d.music = null; }));
  const q = el.querySelector('#trackQuery'), res = el.querySelector('#trackResults');
  let t;
  q.addEventListener('keydown', (e) => e.stopPropagation());
  q.oninput = (e) => {
    e.stopPropagation(); clearTimeout(t);
    if (q.value.trim().length < 2) { res.innerHTML = ''; return; }
    t = setTimeout(async () => {
      const { searchTracks } = await import('../api/deezer.js');
      const items = await searchTracks(q.value.trim());
      res.innerHTML = items.map((it, k) => `<li><button type="button" data-pick="${k}">${it.cover ? `<img src="${esc(it.cover)}" alt="">` : ''}<span><b>${esc(it.title)}</b><small>${esc(it.artist)}</small></span></button></li>`).join('')
        || '<li class="pe-empty">Aucun résultat.</li>';
      res.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
        const it = items[+b.dataset.pick];
        api.mutate(d => { d.music = { id: it.id, title: it.title.slice(0, 80), artist: it.artist.slice(0, 80), cover: it.cover, volume: d.music?.volume ?? 40 }; });
        api.toast(`« ${it.title} » sera joué sur ton profil.`);
      });
    }, 300);
  };
}

let lastSearch = { id: '', q: '' };
function bindWidget(el, api, i) {
  const w = () => api.state.design.widgets[i];
  // favorites: keep the default title in step with the category
  el.querySelectorAll(`[data-k="design.widgets.${i}.data.kind"]`).forEach(r => r.addEventListener('change', () => {
    const cur = w();
    if (!cur.title || KINDS.some(([k]) => favTitle(k) === cur.title)) api.set(`design.widgets.${i}.title`, favTitle(r.value), { panel: true });
  }));
  el.querySelectorAll('[data-item-rm]').forEach(b => b.onclick = () => api.mutate(d => { d.widgets[i].data.items.splice(+b.dataset.itemRm, 1); }));
  el.querySelectorAll('[data-item-move]').forEach(b => b.onclick = () => api.mutate(d => {
    const a = d.widgets[i].data.items, k = +b.dataset.itemMove;
    [a[k - 1], a[k]] = [a[k], a[k - 1]];
  }));
  el.querySelectorAll('[data-gal-rm]').forEach(b => b.onclick = () => api.mutate(d => { d.widgets[i].data.images.splice(+b.dataset.galRm, 1); }));
  el.querySelectorAll('[data-act="gal-add"]').forEach(b => b.onclick = async () => {
    const u = await imageFlow(api, { maxW: 1600, kind: 'gallery' });
    if (u) api.mutate(d => { d.widgets[i].data.images.push(u); });
  });
  el.querySelectorAll('[data-act="w-del"]').forEach(b => b.onclick = async () => {
    const ok = await api.ask({ title: 'Supprimer ce widget ?', text: 'Tu pourras encore annuler avec Ctrl+Z tant que tu n’as pas fermé l’éditeur.', actions: [['cancel', 'Garder'], ['ok', 'Supprimer', 'danger']] });
    if (ok === 'ok') api.mutate(d => { d.widgets.splice(i, 1); }, { select: null });
  });
  el.querySelectorAll('[data-act="w-dup"]').forEach(b => b.onclick = () => {
    if (api.state.design.widgets.length >= 24) return api.toast('24 widgets au maximum.', 'err');
    const copy = { ...structuredClone(w()), id: makeWidget(w().type).id };
    api.mutate(d => { d.widgets.splice(i + 1, 0, copy); }, { select: copy.id });
  });

  const q = el.querySelector('#itemQuery');
  if (!q) return;
  const res = el.querySelector('#itemResults');
  let t;
  const run = (delay) => {
    clearTimeout(t);
    lastSearch = { id: w().id, q: q.value };
    if (q.value.trim().length < 2) { res.innerHTML = ''; return; }
    t = setTimeout(async () => {
      const { search } = await import('../api/index.js');
      const kind = w().type === 'favorites' ? w().data.kind : '';
      const items = (await search(q.value.trim(), kind)).filter(x => x.poster).slice(0, 8);
      res.innerHTML = items.map((it, k) => `<li><button type="button" data-pick="${k}"><img src="${esc(hq(it.poster, 'w342'))}" alt=""><span><b>${esc(it.title)}</b><small>${esc([typeLabel(it.type), it.year].filter(Boolean).join(', '))}</small></span></button></li>`).join('')
        || '<li class="pe-empty">Aucun résultat.</li>';
      res.querySelectorAll('[data-pick]').forEach(b => b.onclick = () => {
        const it = items[+b.dataset.pick];
        const list = w().data.items;
        if (list.some(x => x.type === it.type && String(x.id) === String(it.id))) return api.toast('Ce titre est déjà dans la liste.');
        api.mutate(d => { d.widgets[i].data.items.push({ id: String(it.id), type: it.type, title: it.title, year: it.year || '', poster: it.poster, backdrop: it.backdrop || '' }); });
      });
    }, delay);
  };
  q.oninput = (e) => { e.stopPropagation(); run(280); };
  q.addEventListener('keydown', (e) => e.stopPropagation());
  // Adding a title re-renders the panel: keep the search and its results
  if (lastSearch.id === w().id && lastSearch.q) { q.value = lastSearch.q; run(0); q.focus({ focusVisible: false }); }
}

// Drag & drop with pointer events (works with mouse and touch); arrows for keyboard users.
function bindSort(el, api) {
  el.querySelectorAll('[data-move]').forEach(b => b.onclick = () => api.mutate(d => {
    const k = +b.dataset.move, j = k + +b.dataset.dir;
    [d.widgets[k], d.widgets[j]] = [d.widgets[j], d.widgets[k]];
  }));
  el.querySelectorAll('[data-size]').forEach(b => b.onclick = () => api.mutate(d => {
    const w = d.widgets[+b.dataset.size];
    w.size = SIZES[(SIZES.findIndex(([k]) => k === w.size) + 1) % SIZES.length][0];
  }));
  const list = el.querySelector('#sortList');
  if (!list) return;
  list.querySelectorAll('.pe-grip').forEach(grip => {
    grip.addEventListener('pointerdown', (e) => {
      e.preventDefault();
      const item = grip.closest('li');
      const from = +item.dataset.i;
      const rect = item.getBoundingClientRect();
      const ghost = item.cloneNode(true);
      ghost.className += ' is-ghost';
      Object.assign(ghost.style, { width: `${rect.width}px`, left: `${rect.left}px`, top: `${rect.top}px` });
      document.querySelector('.pe')?.append(ghost);
      item.classList.add('is-dragging');
      const dy0 = e.clientY - rect.top;
      const move = (ev) => {
        ghost.style.top = `${ev.clientY - dy0}px`;
        const over = [...list.children].find(li => li !== item && (() => { const r = li.getBoundingClientRect(); return ev.clientY > r.top && ev.clientY < r.bottom; })());
        if (over) {
          const r = over.getBoundingClientRect();
          list.insertBefore(item, ev.clientY < r.top + r.height / 2 ? over : over.nextSibling);
        }
      };
      const up = () => {
        document.removeEventListener('pointermove', move);
        document.removeEventListener('pointerup', up);
        ghost.remove(); item.classList.remove('is-dragging');
        const order = [...list.children].map(li => +li.dataset.i);
        if (order.some((v, k) => v !== k)) api.mutate(d => { d.widgets = order.map(k => d.widgets[k]); });
        else if (from >= 0) api.renderPanel();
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
const SUGGEST = ['#ffffff', '#e8173c', '#ff6b6b', '#fb923c', '#f5b82e', '#a3e635', '#34d399', '#22d3ee', '#3b82f6', '#6366f1', '#a78bfa', '#f472b6', '#0b0b07'];
function bindColor(row, api) {
  const path = row.dataset.color;
  const get = () => path.split('.').reduce((o, k) => o[k], api.state);
  const main = row.classList.contains('pe-cl-main');
  const btn = row.querySelector('.pe-cl-btn');
  let box = null;
  const open = () => {
    let [h, sv, v] = hexToHsv(get());
    box = document.createElement('div');
    box.className = 'pe-pick';
    box.innerHTML = `
      <div class="pe-pick-sv" tabindex="0" role="slider" aria-label="Saturation et luminosité"><i></i></div>
      <input type="range" class="pe-pick-h" min="0" max="359" value="${Math.round(h)}" aria-label="Teinte">
      <div class="pe-pick-row"><span class="pe-pick-now"></span><input type="text" class="pe-pick-hex" maxlength="7" spellcheck="false" aria-label="Code couleur"></div>
      <div class="pe-pick-sw">${SUGGEST.map(c => `<button type="button" style="--c:${c}" data-c="${c}" aria-label="${c}"></button>`).join('')}</div>`;
    row.append(box);
    const area = box.querySelector('.pe-pick-sv'), dot = area.querySelector('i'), hue = box.querySelector('.pe-pick-h'), hex = box.querySelector('.pe-pick-hex'), now = box.querySelector('.pe-pick-now');
    const paint = (fromHex) => {
      const c = hsvToHex(h, sv, v);
      area.style.setProperty('--h', h);
      dot.style.left = `${sv * 100}%`; dot.style.top = `${(1 - v) * 100}%`;
      now.style.background = c; row.style.setProperty('--c', c);
      if (!fromHex) hex.value = c.toUpperCase();
      row.querySelector('code') && (row.querySelector('code').textContent = c.toUpperCase());
      return c;
    };
    const commit = () => {
      const c = paint();
      if (main && api.state.design.autoColors) {
        const x = derive(c);
        api.patch((d) => { Object.assign(d.colors, x.colors); Object.assign(d.bg, x.bg); }, path);
      } else api.set(path, c);
    };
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
    box.querySelectorAll('[data-c]').forEach(b => b.onclick = () => { [h, sv, v] = hexToHsv(b.dataset.c); hue.value = Math.round(h); commit(); });
    paint();
  };
  if (main) { open(); return; }
  btn.onclick = () => {
    const isOpen = !!row.querySelector('.pe-pick');
    row.closest('.pe-panel')?.querySelectorAll('.pe-cl:not(.pe-cl-main) .pe-pick').forEach(b => { b.parentElement.querySelector('.pe-cl-btn').setAttribute('aria-expanded', 'false'); b.remove(); });
    box = null;
    if (!isOpen) { open(); btn.setAttribute('aria-expanded', 'true'); }
  };
}
