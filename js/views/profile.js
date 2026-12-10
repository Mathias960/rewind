import { currentUser } from '../auth.js';
import { esc, hq } from '../utils.js';
import { typeLabel } from './ui.js';

/* ── Look options. Stored in profiles.style (jsonb) and whitelisted here,
      so a value only ever reaches the page as one of these class names. ── */
const SCENES = [
  ['none', 'Sobre', '#e8173c'], ['salle', 'Salle obscure', '#e8173c'], ['neon', 'Néon', '#ff2bd6'],
  ['synth', 'Coucher de soleil', '#ff7a59'], ['aurore', 'Aurore boréale', '#3ddc97'], ['sakura', 'Sakura', '#ff8fb1'],
  ['ocean', 'Abysses', '#38bdf8'], ['noir', 'Film noir', '#e9e9e2'], ['cosmos', 'Cosmos', '#a78bfa'],
];
const FRAMES = [
  ['none', 'Aucun'], ['ring', 'Anneau'], ['neon', 'Néon'], ['sparkle', 'Étincelles'],
  ['film', 'Pellicule'], ['vinyl', 'Vinyle'], ['polaroid', 'Polaroid'],
];
const FONTS = [
  ['default', 'Classique'], ['serif', 'Élégante'], ['mono', 'Machine'],
  ['hand', 'Manuscrite'], ['arcade', 'Arcade'], ['impact', 'Affiche'],
];
const NAME_FX = [
  ['none', 'Aucun'], ['gradient', 'Dégradé'], ['chrome', 'Chrome'], ['neon', 'Néon'],
  ['rainbow', 'Arc-en-ciel'], ['outline', 'Contour'], ['glitch', 'Glitch'],
];
const ACCENTS = ['#e8173c', '#ff7a59', '#f5b82e', '#3ddc97', '#22d3ee', '#38bdf8', '#a78bfa', '#ff2bd6', '#ff8fb1', '#e9e9e2'];
const STATUS_EMOJI = ['🎬', '🍿', '📺', '🎮', '📚', '🎧', '🌙', '🔥'];
const pick = (list, v) => (list.some(([k]) => k === v) ? v : list[0][0]);
const hex = (v, d) => (/^#[0-9a-f]{6}$/i.test(v || '') ? v : d);

function look(p) {
  const s = p.style || {};
  return {
    scene: pick(SCENES, s.scene),
    frame: pick(FRAMES, s.frame),
    fx: pick(NAME_FX, s.fx ?? p.name_effect),
    font: pick(FONTS, s.font ?? p.name_font),
  };
}
const accentOf = (p) => hex(p.theme_primary, SCENES.find(([k]) => k === look(p).scene)[2]);
// Text on accent-coloured buttons: dark on light accents (yellow, white), white otherwise
const onAccent = (c) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(c.slice(i, i + 2), 16)); return r * .299 + g * .587 + b * .114 > 160 ? '#0b0b07' : '#fff'; };
const vars = (p) => { const a = accentOf(p); return `--accent:${a};--accent3:${a};--on:${onAccent(a)}`; };

const PLATFORMS = [
  [/instagram\.com$/, 'Instagram', '#e1306c'], [/(^|\.)x\.com$|twitter\.com$/, 'X', '#e7e7e7'],
  [/tiktok\.com$/, 'TikTok', '#25f4ee'], [/youtube\.com$|youtu\.be$/, 'YouTube', '#ff0033'],
  [/twitch\.tv$/, 'Twitch', '#9146ff'], [/letterboxd\.com$/, 'Letterboxd', '#00e054'],
  [/discord\.(gg|com)$/, 'Discord', '#5865f2'], [/steamcommunity\.com$/, 'Steam', '#66c0f4'],
  [/anilist\.co$/, 'AniList', '#02a9ff'], [/myanimelist\.net$/, 'MyAnimeList', '#2e51a2'],
  [/spotify\.com$/, 'Spotify', '#1ed760'], [/github\.com$/, 'GitHub', '#e7e7e7'],
];
function linkInfo(u) {
  const url = safeUrl(u);
  if (!url) return null;
  const { hostname, pathname } = new URL(url);
  const host = hostname.replace(/^www\./, '');
  const [, name = 'Lien', color = '#9d9e93'] = PLATFORMS.find(([re]) => re.test(host)) || [];
  const handle = pathname.split('/').filter(Boolean).pop() || host;
  return { url, name, color, handle: decodeURIComponent(handle).slice(0, 32) };
}

/* ── Badges, earned from activity ─────────────────────────────── */
function badges(p, list) {
  const n = (t) => list.filter(e => e.media_type === t).length;
  const out = [];
  if (new Date(p.created_at) < new Date('2027-01-01')) out.push(['early', 'Pionnier', 'Inscrit avant 2027']);
  if (list.length >= 1) out.push(['first', 'Premier pas', 'A noté son premier titre']);
  if (list.filter(e => e.review).length >= 10) out.push(['critic', 'Critique', '10 avis écrits']);
  if (n('film') >= 50) out.push(['cinephile', 'Cinéphile', '50 films notés']);
  if (n('series') >= 20) out.push(['binge', 'Binge-watcher', '20 séries notées']);
  if (n('anime') >= 20) out.push(['otaku', 'Otaku', '20 anime notés']);
  if (n('book') >= 10) out.push(['reader', 'Rat de bibliothèque', '10 livres notés']);
  return out;
}
const BADGE_ICON = {
  early: '<path d="M12 2l2.9 6.3 6.9.7-5.2 4.6 1.5 6.8L12 17l-6.1 3.4 1.5-6.8L2.2 9l6.9-.7z"/>',
  first: '<path d="M5 21V4h11l-2 4 2 4H5"/>',
  critic: '<path d="M4 5h16v11H8l-4 4z"/>',
  cinephile: '<rect x="3" y="6" width="18" height="13" rx="2"/><path d="M3 10h18M7 6l2 4M12 6l2 4M17 6l2 4"/>',
  binge: '<rect x="3" y="5" width="18" height="12" rx="2"/><path d="M8 21h8"/>',
  otaku: '<path d="M12 3l3 6 6 1-4.5 4 1 6-5.5-3-5.5 3 1-6L3 10l6-1z"/>',
  reader: '<path d="M4 5h7v15H4zM13 5h7v15h-7z"/>',
};

/* ── Pieces shared by the page and the editor's live stage ───── */
const sceneHtml = (k) => `<div class="scene scene-${k}" aria-hidden="true"><i></i><i></i><i></i></div>`;

function avatarHtml(p, src, frame = look(p).frame) {
  const name = p.display_name || p.username || '?';
  const img = src || p.avatar_url;
  return `
    <div class="av frame-${frame}">
      <div class="av-in">${img ? `<img src="${esc(img)}" alt="">` : `<span>${esc(name[0].toUpperCase())}</span>`}</div>
    </div>`;
}

function heroHtml(p, { avatar = '', banner = '' } = {}) {
  const L = look(p);
  const name = p.display_name || p.username;
  const since = new Date(p.created_at || Date.now()).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
  const img = banner || (p.banner_url ? hq(p.banner_url, 'original') : '');
  return `
    <section class="ph pf-top">
      ${sceneHtml(L.scene)}
      ${img ? `<img class="ph-img" src="${esc(img)}" alt="">` : ''}
      <div class="ph-shade" aria-hidden="true"></div>
      <div class="ph-id">
        ${avatarHtml(p, avatar)}
        <div class="ph-text">
          ${p.status_text ? `<p class="pf-bubble">${p.status_emoji ? `<span>${esc(p.status_emoji)}</span>` : ''}${esc(p.status_text)}</p>` : ''}
          <h1 class="pf-giant font-${L.font} nfx-${L.fx}">${esc(name)}</h1>
          <p class="pf-sub">
            <span>@${esc(p.username)}</span>
            ${p.pronouns ? `<span>${esc(p.pronouns)}</span>` : ''}
            <span>Membre depuis le ${esc(since)}</span>
          </p>
        </div>
      </div>
    </section>`;
}

/* ── Page ─────────────────────────────────────────────────────── */
export async function renderProfile(username) {
  ensureFonts();
  const { data: profile } = await window.supabase.from('profiles').select('*').eq('username', username).maybeSingle();
  if (!profile) return `<div class="error-wrap"><h1>Utilisateur introuvable</h1><a class="btn-main" href="#/home">Retour à l’accueil</a></div>`;

  const { data: entries } = await window.supabase.from('entries').select('*')
    .eq('user_id', profile.id).order('created_at', { ascending: false });
  const list = entries || [];
  const isMe = currentUser?.id === profile.id;
  const favs = profile.favorites || [];
  const rated = list.filter(e => e.rating);
  const avg = rated.length ? (rated.reduce((s, e) => s + +e.rating, 0) / rated.length).toFixed(1) : '–';
  const count = (t) => list.filter(e => e.media_type === t).length;
  const bs = badges(profile, list);
  const links = (profile.links || []).map(linkInfo).filter(Boolean);
  const split = [['film', 'Films'], ['series', 'Séries'], ['anime', 'Anime'], ['book', 'Livres'], ['music', 'Albums'], ['game', 'Jeux']]
    .map(([t, l]) => [t, l, count(t)]).filter(([, , c]) => c);
  const tilt = [-7, -2.5, 2.5, 7];

  return `
  <div class="pf pf-scene-${look(profile).scene}" style="${vars(profile)}">
    <div class="pf-aura" aria-hidden="true"><i></i><i></i></div>
    ${heroHtml(profile)}

    <div class="pf-layout">
      <aside class="pf-side">
        <div class="glass">
          ${bs.length ? `<h3>Badges</h3><ul class="pc-badges pc-badges-lg">${bs.map(([k, label, why]) => `
            <li class="badge badge-${k}" tabindex="0" aria-label="${esc(label)} : ${esc(why)}">
              <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${BADGE_ICON[k]}</svg>
              <span class="tip"><b>${esc(label)}</b>${esc(why)}</span>
            </li>`).join('')}</ul>` : ''}
          <h3>À propos de moi</h3>
          <p class="pc-bio">${profile.bio ? esc(profile.bio) : `<span class="muted">${isMe ? 'Raconte ce que tu aimes regarder, lire ou écouter.' : 'Pas encore de bio.'}</span>`}</p>
          ${links.length ? `<h3>Liens</h3><ul class="pc-links">${links.map(l => `
            <li><a href="${esc(l.url)}" target="_blank" rel="noopener nofollow ugc">
              <i style="background:${l.color}" aria-hidden="true">${esc(l.name[0])}</i>
              <span><b>${esc(l.name)}</b>${esc(l.handle)}</span>
            </a></li>`).join('')}</ul>` : ''}
          ${isMe ? `
          <div class="pc-actions">
            <button type="button" class="btn-main" id="editProfileBtn">Personnaliser</button>
            <button type="button" class="btn-ghost" id="signOutBtn" aria-label="Se déconnecter">
              <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/></svg>
            </button>
          </div>` : ''}
        </div>
      </aside>

      <div class="pf-main">
        <section class="pf-stats">
          <div class="pf-stat-big"><dd>${list.length}</dd><dt>titres dans le journal</dt></div>
          <div class="pf-stat-big"><dd>${avg}</dd><dt>note moyenne sur 5</dt></div>
          <div class="pf-stat-big"><dd>${list.filter(e => e.review).length}</dd><dt>avis écrits</dt></div>
          ${split.length ? `
          <div class="pf-split">
            <div class="pf-split-bar">${split.map(([t, , c]) => `<i class="sp-${t}" style="flex:${c}"></i>`).join('')}</div>
            <ul>${split.map(([t, l, c]) => `<li><i class="sp-${t}"></i>${l}<b>${c}</b></li>`).join('')}</ul>
          </div>` : ''}
        </section>

        ${favs.length || isMe ? `
        <section class="pf-section">
          <h2 class="rail-title">Vitrine</h2>
          <div class="pf-favs">
            ${tilt.map((r, i) => favs[i] ? `
              <a class="fan" href="#/m/${esc(favs[i].type)}/${esc(String(favs[i].id))}" data-tilt style="--r:${r}deg">
                <img src="${esc(hq(favs[i].poster, 'w780'))}" alt="${esc(favs[i].title)}" loading="lazy">
                <span class="fan-shine" aria-hidden="true"></span>
              </a>` : `
              <div class="fan fan-empty" style="--r:${r}deg">${isMe ? '<button type="button" data-open-edit="showcase">+ Ajouter</button>' : ''}</div>`).join('')}
          </div>
        </section>` : ''}

        <section class="pf-section">
          <h2 class="rail-title">Derniers titres notés</h2>
          ${list.length ? `
          <div class="grid">
            ${list.slice(0, 30).map(e => `
            <a href="#/m/${esc(e.media_type)}/${esc(e.media_id)}" class="card" data-type="${esc(e.media_type)}">
              <div class="card-poster">
                ${e.media_poster ? `<img src="${esc(hq(e.media_poster))}" alt="" loading="lazy">` : '<div class="no-poster"></div>'}
                ${e.rating ? `<span class="score score-${e.rating >= 4 ? 'hi' : e.rating >= 3 ? 'mid' : 'lo'}"><svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>${e.rating}</span>` : ''}
              </div>
              <div class="card-text"><b>${esc(e.media_title)}</b><span>${esc(typeLabel(e.media_type))}</span></div>
            </a>`).join('')}
          </div>` : `<p class="muted">${isMe ? 'Ouvre la fiche d’un film et donne ta note : il apparaîtra ici.' : 'Aucun titre noté pour l’instant.'}</p>`}
        </section>
      </div>
    </div>

    ${isMe ? editor(profile) : ''}
    ${isMe ? `<script type="application/json" id="pfData">${JSON.stringify({ profile }).replace(/</g, '\\u003c')}</script>` : ''}
  </div>`;
}

/* ── Studio: full-screen editor, live stage on the left ────────── */
const tile = (name, k, cur, art, label) => `
  <label class="tile"><input type="radio" name="${name}" value="${k}"${k === cur ? ' checked' : ''}>
    <span class="tile-art">${art}</span><span class="tile-name">${label}</span></label>`;

function editor(p) {
  const L = look(p);
  const name = esc(p.display_name || p.username);
  const links = [...(p.links || []), '', '', '', '', '', ''].slice(0, 6);
  const acc = hex(p.theme_primary, '');
  return `
  <dialog class="studio" id="editDlg" aria-labelledby="editTitle" data-lenis-prevent>
    <form id="profileForm" class="studio-form" novalidate>
      <div class="stage" aria-label="Aperçu en direct">
        <div class="stage-frame" id="stage"></div>
        <p class="stage-note">Aperçu en direct de ton profil</p>
      </div>

      <div class="panel">
        <header class="panel-head">
          <h2 id="editTitle">Personnaliser</h2>
          <button type="button" class="sheet-x" data-close aria-label="Fermer">✕</button>
        </header>
        <nav class="panel-tabs" role="tablist">
          ${[['scene', 'Ambiance'], ['avatar', 'Avatar'], ['name', 'Pseudo'], ['identity', 'Infos'], ['showcase', 'Vitrine']]
            .map(([k, l], i) => `<button type="button" role="tab" class="${i ? '' : 'on'}" aria-selected="${!i}" data-tab="${k}">${l}</button>`).join('')}
        </nav>

        <div class="panel-body">
          <section data-panel="scene">
            <h3 class="ed-h">Ambiance</h3>
            <p class="fine">Le décor de ton profil, en haut de la page et dans le fond.</p>
            <div class="tiles tiles-scene">${SCENES.map(([k, l]) => tile('scene', k, L.scene, sceneHtml(k), l)).join('')}</div>

            <h3 class="ed-h">Couleur d’accent</h3>
            <input type="hidden" name="accent" value="${acc}">
            <div class="swatches" id="swatches">
              <button type="button" class="sw sw-auto${acc ? '' : ' on'}" data-c="" aria-label="Couleur de l’ambiance">Auto</button>
              ${ACCENTS.map(c => `<button type="button" class="sw${c === acc ? ' on' : ''}" data-c="${c}" style="--c:${c}" aria-label="Couleur ${c}"></button>`).join('')}
              <label class="sw sw-custom${acc && !ACCENTS.includes(acc) ? ' on' : ''}" aria-label="Couleur libre"><input type="color" id="accentPick" value="${acc || '#e8173c'}"></label>
            </div>

            <h3 class="ed-h">Image en haut du profil <span class="fine">remplace le décor de l’ambiance</span></h3>
            <div class="ed-inline">
              <label class="btn-ghost btn-sm-h">Envoyer une image<input type="file" id="bannerFile" accept="image/png,image/jpeg,image/webp" hidden></label>
            </div>
            <div class="banner-pick" id="bannerPick"></div>
          </section>

          <section data-panel="avatar" hidden>
            <h3 class="ed-h">Photo</h3>
            <div class="ed-inline">
              <label class="btn-ghost btn-sm-h">Changer la photo<input type="file" id="avatarFile" accept="image/png,image/jpeg,image/webp" hidden></label>
              <button type="button" class="link-btn" id="avatarRemove">Retirer</button>
            </div>
            <h3 class="ed-h">Cadre</h3>
            <div class="tiles tiles-frame">${FRAMES.map(([k, l]) => tile('frame', k, L.frame, `<span class="tile-av" data-frame="${k}"></span>`, l)).join('')}</div>
          </section>

          <section data-panel="name" hidden>
            <label class="field">Nom affiché<input name="display_name" maxlength="40" value="${esc(p.display_name || '')}" placeholder="${esc(p.username)}"></label>
            <h3 class="ed-h">Police</h3>
            <div class="tiles tiles-text">${FONTS.map(([k, l]) => tile('font', k, L.font, `<b class="font-${k}" data-name>${name}</b>`, l)).join('')}</div>
            <h3 class="ed-h">Effet</h3>
            <div class="tiles tiles-text">${NAME_FX.map(([k, l]) => tile('fx', k, L.fx, `<b class="nfx-${k}" data-name>${name}</b>`, l)).join('')}</div>
          </section>

          <section data-panel="identity" hidden>
            <label class="field">Pronoms<input name="pronouns" maxlength="30" value="${esc(p.pronouns || '')}" placeholder="il/lui, elle/elle…"></label>
            <div class="field">Statut
              <div class="status-row">
                <button type="button" class="emoji-btn" id="emojiBtn" aria-label="Choisir un emoji" aria-expanded="false">${esc(p.status_emoji || '🙂')}</button>
                <input type="hidden" name="status_emoji" value="${esc(p.status_emoji || '')}">
                <input name="status_text" maxlength="80" value="${esc(p.status_text || '')}" placeholder="En train de regarder…" aria-label="Texte du statut">
              </div>
              <div class="emoji-pop" id="emojiPop" hidden data-lenis-prevent></div>
              <div class="emoji-quick">${STATUS_EMOJI.map(e => `<button type="button" data-emoji="${e}" aria-label="Choisir ${e}">${e}</button>`).join('')}
                <button type="button" class="link-btn" data-emoji="">Sans emoji</button></div>
            </div>
            <label class="field">À propos de moi<textarea name="bio" rows="4" maxlength="300">${esc(p.bio || '')}</textarea><small class="count" data-count="bio"></small></label>
            <div class="field">Liens <span class="fine">Instagram, TikTok, X, YouTube, Letterboxd, AniList…</span>
              <div class="links-ed">${links.map((l, i) => `<input name="link${i}" type="url" maxlength="120" value="${esc(l)}" placeholder="https://" aria-label="Lien ${i + 1}">`).join('')}</div>
            </div>
          </section>

          <section data-panel="showcase" hidden>
            <h3 class="ed-h">Vitrine <span class="fine">jusqu’à 4 titres</span></h3>
            <ul class="fav-pick" id="favList"></ul>
            <div class="fav-search">
              <input type="search" id="favQuery" placeholder="Ajouter un film, une série, un livre…" autocomplete="off" aria-label="Chercher un titre">
              <ul class="fav-results" id="favResults"></ul>
            </div>
          </section>
        </div>

        <footer class="sheet-foot">
          <p class="form-msg" id="profileMsg" role="status"></p>
          <button type="button" class="btn-ghost" data-close>Annuler</button>
          <button type="submit" class="btn-main">Enregistrer</button>
        </footer>
      </div>
    </form>
  </dialog>`;
}

export function bindProfile(view, rerender) {
  view.querySelector('#signOutBtn')?.addEventListener('click', async () => {
    const { signOut } = await import('../auth.js');
    await signOut();
  });

  const dlg = view.querySelector('#editDlg');
  if (!dlg) return;
  const { profile } = JSON.parse(view.querySelector('#pfData').textContent);
  const form = dlg.querySelector('#profileForm');
  const msg = dlg.querySelector('#profileMsg');
  const stage = dlg.querySelector('#stage');
  const panel = dlg.querySelector('.panel');
  const state = { favs: [...(profile.favorites || [])], banner: profile.banner_url || '', avatar: profile.avatar_url || '' };
  const blobs = { avatar: null, banner: null };
  const urls = { avatar: '', banner: '' };

  const setTab = (name) => {
    dlg.querySelectorAll('[data-tab]').forEach(t => { const on = t.dataset.tab === name; t.classList.toggle('on', on); t.setAttribute('aria-selected', on); });
    dlg.querySelectorAll('[data-panel]').forEach(p => { p.hidden = p.dataset.panel !== name; });
  };
  dlg.querySelectorAll('[data-tab]').forEach(t => t.onclick = () => setTab(t.dataset.tab));
  const open = (tab = 'scene') => { setTab(tab); draw(); dlg.showModal(); };
  view.querySelector('#editProfileBtn').onclick = () => open();
  view.querySelectorAll('[data-open-edit]').forEach(b => b.onclick = () => open(b.dataset.openEdit));
  dlg.querySelectorAll('[data-close]').forEach(b => b.onclick = () => dlg.close());

  const draft = () => {
    const f = new FormData(form);
    const g = (k) => (f.get(k) || '').toString().trim();
    return {
      ...profile,
      display_name: g('display_name') || null,
      pronouns: g('pronouns') || null,
      status_emoji: g('status_emoji') || null,
      status_text: g('status_text') || null,
      bio: g('bio') || null,
      links: [0, 1, 2, 3, 4, 5].map(i => g(`link${i}`)).filter(Boolean),
      banner_url: state.banner || null,
      avatar_url: state.avatar || null,
      theme_primary: hex(g('accent'), null),
      theme_accent: null,
      style: { scene: g('scene'), frame: g('frame'), fx: g('fx'), font: g('font') },
      favorites: state.favs,
    };
  };

  function draw() {
    const d = draft();
    const av = state.avatar === 'upload' ? urls.avatar : '';
    stage.setAttribute('style', vars(d));
    stage.className = `stage-frame pf-scene-${look(d).scene}`;
    stage.innerHTML = heroHtml(d, { avatar: av, banner: state.banner === 'upload' ? urls.banner : '' });
    panel.setAttribute('style', vars(d));
    dlg.querySelectorAll('[data-frame]').forEach(el => { el.innerHTML = avatarHtml(d, av, el.dataset.frame); });
    dlg.querySelectorAll('[data-name]').forEach(el => { el.textContent = d.display_name || d.username; });
    dlg.querySelector('[data-count=bio]').textContent = `${form.bio.value.length}/300`;
  }
  form.addEventListener('input', draw);
  form.addEventListener('change', draw);

  // Accent colour: "Auto" follows the ambiance
  const swatches = dlg.querySelector('#swatches');
  const setAccent = (c, custom = false) => {
    form.accent.value = c;
    swatches.querySelectorAll('.sw').forEach(s => s.classList.toggle('on', custom ? s.classList.contains('sw-custom') : s.dataset.c === c));
    draw();
  };
  swatches.querySelectorAll('[data-c]').forEach(b => b.onclick = () => setAccent(b.dataset.c));
  dlg.querySelector('#accentPick').oninput = (e) => { e.stopPropagation(); setAccent(e.target.value, true); };

  const emojiBtn = dlg.querySelector('#emojiBtn');
  const pop = dlg.querySelector('#emojiPop');
  const setEmoji = (e) => { form.status_emoji.value = e; emojiBtn.textContent = e || '🙂'; draw(); };
  dlg.querySelectorAll('[data-emoji]').forEach(b => b.onclick = () => setEmoji(b.dataset.emoji));
  // Full emoji library with French search ("papillon" → 🦋), loaded on first open
  emojiBtn.onclick = async () => {
    const show = pop.hidden;
    pop.hidden = !show;
    emojiBtn.setAttribute('aria-expanded', show);
    if (!show || pop.firstChild) return;
    pop.textContent = 'Chargement des emojis…';
    const V = 'https://cdn.jsdelivr.net/npm/emoji-picker-element@1.30.0';
    const [{ Picker }, { default: fr }] = await Promise.all([import(`${V}/index.js`), import(`${V}/i18n/fr.js`)]);
    const picker = new Picker({ locale: 'fr', i18n: fr, dataSource: 'https://cdn.jsdelivr.net/npm/emoji-picker-element-data@1/fr/emojibase/data.json' });
    picker.classList.add('dark');
    picker.addEventListener('emoji-click', (e) => { setEmoji(e.detail.unicode); pop.hidden = true; emojiBtn.setAttribute('aria-expanded', 'false'); });
    pop.textContent = '';
    pop.append(picker);
  };

  // Images are cropped in the browser at generous sizes so they stay sharp on large screens
  const crop = async (file, w, h, quality = 0.95) => {
    const bmp = await createImageBitmap(file);
    const cover = Math.max(w / bmp.width, h / bmp.height); // source scale that fills w×h
    const k = Math.min(1, 1 / cover); // never upscale a small picture
    const cw = Math.round(w * k), ch = Math.round(h * k);
    const sw = w / cover, sh = h / cover;
    const c = Object.assign(document.createElement('canvas'), { width: cw, height: ch });
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(bmp, (bmp.width - sw) / 2, (bmp.height - sh) / 2, sw, sh, 0, 0, cw, ch);
    return new Promise(res => c.toBlob(res, 'image/webp', quality));
  };
  // The storage bucket accepts 2 MB per file
  const fit = async (file, w, h) => {
    for (const [k, q] of [[1, 0.95], [1, 0.88], [0.8, 0.88]]) {
      const b = await crop(file, w * k, h * k, q);
      if (b.size < 2e6) return b;
    }
    return crop(file, w * 0.6, h * 0.6, 0.85);
  };
  dlg.querySelector('#avatarFile').onchange = async (e) => {
    if (!e.target.files[0]) return;
    try { blobs.avatar = await fit(e.target.files[0], 1024, 1024); urls.avatar = URL.createObjectURL(blobs.avatar); state.avatar = 'upload'; draw(); }
    catch { setMsg('Cette image ne peut pas être lue. Essaie un JPG ou un PNG.'); }
  };
  dlg.querySelector('#avatarRemove').onclick = () => { state.avatar = ''; blobs.avatar = null; draw(); };
  dlg.querySelector('#bannerFile').onchange = async (e) => {
    if (!e.target.files[0]) return;
    try { blobs.banner = await fit(e.target.files[0], 2560, 1080); urls.banner = URL.createObjectURL(blobs.banner); state.banner = 'upload'; drawBanners(); }
    catch { setMsg('Cette image ne peut pas être lue. Essaie un JPG ou un PNG.'); }
  };

  const bannerPick = dlg.querySelector('#bannerPick');
  function drawBanners() {
    const backs = state.favs.filter(f => f.backdrop);
    bannerPick.innerHTML = `
      <label class="bp"><input type="radio" name="bp" value=""${!state.banner ? ' checked' : ''}><span class="bp-none">Aucune image</span></label>
      ${blobs.banner ? `<label class="bp"><input type="radio" name="bp" value="upload"${state.banner === 'upload' ? ' checked' : ''}><img src="${esc(urls.banner)}" alt="Image envoyée"></label>` : ''}
      ${profile.banner_url && !backs.some(f => f.backdrop === profile.banner_url) ? `<label class="bp"><input type="radio" name="bp" value="${esc(profile.banner_url)}"${state.banner === profile.banner_url ? ' checked' : ''}><img src="${esc(hq(profile.banner_url, 'w780'))}" alt="Image actuelle"></label>` : ''}
      ${backs.map(f => `<label class="bp"><input type="radio" name="bp" value="${esc(f.backdrop)}"${state.banner === f.backdrop ? ' checked' : ''}><img src="${esc(hq(f.backdrop, 'w780'))}" alt="${esc(f.title)}"></label>`).join('')}`;
    bannerPick.querySelectorAll('input').forEach(r => r.onchange = (e) => { e.stopPropagation(); state.banner = r.value; draw(); });
    draw();
  }

  const favList = dlg.querySelector('#favList');
  function drawFavs() {
    favList.innerHTML = state.favs.map((f, i) => `
      <li><img src="${esc(hq(f.poster, 'w342'))}" alt=""><span>${esc(f.title)}</span>
      <button type="button" data-rm="${i}" aria-label="Retirer ${esc(f.title)}">✕</button></li>`).join('')
      || '<li class="fine">Ta vitrine est vide.</li>';
    favList.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { state.favs.splice(+b.dataset.rm, 1); drawFavs(); });
    drawBanners();
  }
  drawFavs();

  const q = dlg.querySelector('#favQuery');
  const results = dlg.querySelector('#favResults');
  let timer;
  q.oninput = (e) => {
    e.stopPropagation();
    clearTimeout(timer);
    if (q.value.trim().length < 2) { results.innerHTML = ''; return; }
    timer = setTimeout(async () => {
      const { search } = await import('../api/index.js');
      const items = (await search(q.value.trim())).filter(i => i.poster).slice(0, 6);
      results.innerHTML = items.map((it, i) => `
        <li><button type="button" data-i="${i}"><img src="${esc(hq(it.poster, 'w342'))}" alt="">
        <span>${esc(it.title)}<small>${esc([typeLabel(it.type), it.year].filter(Boolean).join(', '))}</small></span></button></li>`).join('')
        || '<li class="fine">Aucun résultat.</li>';
      results.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        if (state.favs.length >= 4) return setMsg('Ta vitrine est pleine. Retire un titre pour en ajouter un autre.');
        const it = items[+b.dataset.i];
        if (!state.favs.some(f => f.type === it.type && String(f.id) === String(it.id))) {
          state.favs.push({ id: it.id, type: it.type, title: it.title, year: it.year, poster: it.poster, backdrop: it.backdrop || '', score: it.score });
        }
        q.value = ''; results.innerHTML = ''; setMsg(''); drawFavs();
      });
    }, 300);
  };

  function setMsg(t) { msg.textContent = t; msg.className = 'form-msg err'; }

  const upload = async (kind) => {
    const path = `${currentUser.id}/${kind}-${Date.now()}.webp`;
    const { error } = await window.supabase.storage.from('avatars').upload(path, blobs[kind], { contentType: 'image/webp' });
    if (error) throw new Error(`${kind === 'avatar' ? 'La photo' : 'L’image'} n’a pas pu être envoyée : ${error.message}`);
    return window.supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
  };

  form.onsubmit = async (e) => {
    e.preventDefault();
    const d = draft();
    const bad = d.links.find(l => !safeUrl(l));
    if (bad) { setTab('identity'); return setMsg(`Ce lien n’est pas valide : ${bad}. Il doit commencer par https://`); }
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Enregistrement…';
    try {
      if (state.avatar === 'upload') d.avatar_url = await upload('avatar');
      if (state.banner === 'upload') d.banner_url = await upload('banner');
      const patch = {};
      for (const k of ['display_name', 'pronouns', 'status_emoji', 'status_text', 'bio', 'links', 'banner_url',
        'avatar_url', 'theme_primary', 'theme_accent', 'style', 'favorites']) patch[k] = d[k];
      patch.links = patch.links.map(safeUrl);
      const { error } = await window.supabase.from('profiles').update(patch).eq('id', currentUser.id);
      if (error) throw error;
      dlg.close();
      window.dispatchEvent(new Event('profile-updated'));
      rerender();
    } catch (err) {
      setMsg(err.message);
      btn.disabled = false; btn.textContent = 'Enregistrer';
    }
  };
}

function safeUrl(u) {
  if (!u) return '';
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; }
}

let fontsLoaded = false;
function ensureFonts() {
  if (fontsLoaded) return;
  fontsLoaded = true;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Space+Mono:wght@700&family=Caveat:wght@700&family=Press+Start+2P&family=Anton&display=swap';
  document.head.append(l);
}
