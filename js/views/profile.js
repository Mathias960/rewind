import { currentUser } from '../auth.js';
import { esc, hq } from '../utils.js';
import { card, typeLabel } from './ui.js';

export const ACCENTS = [
  ['#e8173c', 'Rouge'], ['#fb923c', 'Orange'], ['#f5b82e', 'Ambre'], ['#3ddc97', 'Vert'],
  ['#38bdf8', 'Bleu'], ['#8b5cf6', 'Violet'], ['#f472b6', 'Rose'], ['#ebebea', 'Blanc'],
];
const LIGHT = new Set(['#f5b82e', '#3ddc97', '#ebebea', '#38bdf8', '#fb923c']);
const accentVars = (a) => `--accent:${a};--accent3:${a};--on-accent:${LIGHT.has(a) ? '#0b0b07' : '#fff'}`;

export async function renderProfile(username) {
  const { data: profile } = await window.supabase.from('profiles').select('*').eq('username', username).maybeSingle();
  if (!profile) return `<div class="error-wrap"><h1>Utilisateur introuvable</h1><a class="btn-main" href="#/home">Retour à l’accueil</a></div>`;

  const { data: entries } = await window.supabase.from('entries').select('*')
    .eq('user_id', profile.id).order('created_at', { ascending: false });

  const list = entries || [];
  const isMe = currentUser?.id === profile.id;
  const accent = profile.accent || '#e8173c';
  const name = profile.display_name || profile.username;
  const favs = profile.favorites || [];
  const rated = list.filter(e => e.rating);
  const avg = rated.length ? (rated.reduce((s, e) => s + +e.rating, 0) / rated.length).toFixed(1) : '–';
  const count = (t) => list.filter(e => e.media_type === t).length;
  const since = new Date(profile.created_at).toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  const site = safeUrl(profile.website);

  return `
  <div class="pf" style="${accentVars(accent)}">
    <div class="pf-banner">
      ${profile.banner_url ? `<img src="${esc(hq(profile.banner_url, 'original'))}" alt="">` : ''}
    </div>

    <div class="pf-wrap">
      <header class="pf-head">
        <div class="pf-avatar">
          ${profile.avatar_url ? `<img src="${esc(profile.avatar_url)}" alt="">` : `<span>${esc(name[0].toUpperCase())}</span>`}
        </div>
        <div class="pf-id">
          <h1 class="pf-name">${esc(name)}<span class="pf-handle">@${esc(profile.username)}</span></h1>
          <p class="pf-meta">
            ${profile.location ? `<span>${icon('pin')}${esc(profile.location)}</span>` : ''}
            ${site ? `<a href="${esc(site)}" target="_blank" rel="noopener nofollow ugc">${icon('link')}${esc(site.replace(/^https?:\/\/(www\.)?/, '').replace(/\/$/, ''))}</a>` : ''}
            <span>${icon('cal')}Membre depuis ${esc(since)}</span>
          </p>
          ${profile.bio ? `<p class="pf-bio">${esc(profile.bio)}</p>` : isMe ? `<p class="pf-bio pf-bio-empty">Ajoute une bio pour dire ce que tu aimes regarder.</p>` : ''}
        </div>
        ${isMe ? `
        <div class="pf-actions">
          <button type="button" class="btn-main" id="editProfileBtn">${icon('edit')}Personnaliser</button>
          <button type="button" class="btn-ghost" id="signOutBtn">Se déconnecter</button>
        </div>` : ''}
      </header>

      <dl class="pf-stats">
        <div><dt>Titres</dt><dd>${list.length}</dd></div>
        <div><dt>Films</dt><dd>${count('film')}</dd></div>
        <div><dt>Séries</dt><dd>${count('series')}</dd></div>
        <div><dt>Anime</dt><dd>${count('anime')}</dd></div>
        <div><dt>Livres</dt><dd>${count('book')}</dd></div>
        <div><dt>Note moyenne</dt><dd>${avg}${rated.length ? '<small>/5</small>' : ''}</dd></div>
      </dl>

      <section class="pf-section">
        <h2 class="rail-title">Favoris</h2>
        <div class="pf-favs">
          ${[0, 1, 2, 3].map(i => favs[i] ? card(favs[i]) : `
            <div class="fav-empty">${isMe ? '<button type="button" data-open-edit>+ Ajouter</button>' : ''}</div>`).join('')}
        </div>
      </section>

      <section class="pf-section">
        <h2 class="rail-title">Derniers titres notés</h2>
        ${list.length ? `
        <div class="grid">
          ${list.slice(0, 30).map(e => `
          <a href="#/m/${esc(e.media_type)}/${esc(e.media_id)}" class="card">
            <div class="card-poster">
              ${e.media_poster ? `<img src="${esc(hq(e.media_poster))}" alt="" loading="lazy">` : '<div class="no-poster"></div>'}
            </div>
            <div class="card-text">
              <b>${esc(e.media_title)}</b>
              <span>${e.rating ? `<span class="pf-stars">${'★'.repeat(Math.round(e.rating))}</span>` : esc(typeLabel(e.media_type))}</span>
            </div>
          </a>`).join('')}
        </div>` : `<p class="muted">${isMe ? 'Ouvre la fiche d’un film et donne ta note : il apparaîtra ici.' : 'Aucun titre noté pour l’instant.'}</p>`}
      </section>
    </div>

    ${isMe ? editDialog(profile, accent) : ''}
  </div>`;
}

function editDialog(p, accent) {
  const favs = p.favorites || [];
  return `
  <dialog class="sheet" id="editDlg" aria-labelledby="editTitle">
    <form id="profileForm" class="sheet-form">
      <header class="sheet-head">
        <h2 id="editTitle">Personnaliser le profil</h2>
        <button type="button" class="sheet-x" data-close aria-label="Fermer">✕</button>
      </header>

      <div class="sheet-body">
        <div class="ed-row ed-avatar">
          <div class="pf-avatar pf-avatar-sm" id="avatarPreview">
            ${p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="">` : `<span>${esc((p.display_name || p.username)[0].toUpperCase())}</span>`}
          </div>
          <div>
            <label class="btn-ghost btn-sm-h">Changer la photo<input type="file" id="avatarFile" accept="image/png,image/jpeg,image/webp" hidden></label>
            <p class="fine">JPG, PNG ou WebP. L’image est recadrée en carré.</p>
          </div>
        </div>

        <fieldset class="ed-row">
          <legend>Couleur du profil</legend>
          <div class="swatches">
            ${ACCENTS.map(([c, l]) => `<label class="swatch" title="${l}"><input type="radio" name="accent" value="${c}"${c === accent ? ' checked' : ''}><span style="background:${c}"></span><b class="sr-only">${l}</b></label>`).join('')}
          </div>
        </fieldset>

        <div class="ed-grid">
          <label class="field">Nom affiché<input name="display_name" maxlength="40" value="${esc(p.display_name || '')}"></label>
          <label class="field">Lieu<input name="location" maxlength="40" placeholder="Paris" value="${esc(p.location || '')}"></label>
        </div>
        <label class="field">Site ou réseau<input name="website" type="url" maxlength="120" placeholder="https://instagram.com/toi" value="${esc(p.website || '')}"></label>
        <label class="field">Bio<textarea name="bio" rows="3" maxlength="300">${esc(p.bio || '')}</textarea></label>

        <fieldset class="ed-row">
          <legend>Favoris <span class="fine">jusqu’à 4</span></legend>
          <ul class="fav-pick" id="favList"></ul>
          <div class="fav-search">
            <input type="search" id="favQuery" placeholder="Ajouter un film ou une série" autocomplete="off" aria-label="Chercher un favori">
            <ul class="fav-results" id="favResults"></ul>
          </div>
        </fieldset>

        <fieldset class="ed-row">
          <legend>Bannière <span class="fine">tirée de tes favoris</span></legend>
          <div class="banner-pick" id="bannerPick"></div>
        </fieldset>
      </div>

      <footer class="sheet-foot">
        <p class="form-msg" id="profileMsg" role="status"></p>
        <button type="button" class="btn-ghost" data-close>Annuler</button>
        <button type="submit" class="btn-main">Enregistrer</button>
      </footer>
    </form>
    <script type="application/json" id="favData">${JSON.stringify({ favs, banner: p.banner_url || '' }).replace(/</g, '\\u003c')}</script>
  </dialog>`;
}

export function bindProfile(view, rerender) {
  view.querySelector('#signOutBtn')?.addEventListener('click', async () => {
    const { signOut } = await import('../auth.js');
    await signOut();
  });

  const dlg = view.querySelector('#editDlg');
  if (!dlg) return;
  const form = dlg.querySelector('#profileForm');
  const msg = dlg.querySelector('#profileMsg');
  const state = JSON.parse(dlg.querySelector('#favData').textContent);
  let avatarBlob = null;

  const open = () => dlg.showModal();
  view.querySelector('#editProfileBtn').onclick = open;
  view.querySelectorAll('[data-open-edit]').forEach(b => b.onclick = open);
  dlg.querySelectorAll('[data-close]').forEach(b => b.onclick = () => dlg.close());
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });

  // Live accent preview on the page behind the sheet
  form.querySelectorAll('input[name=accent]').forEach(r => r.onchange = () => {
    const pf = view.querySelector('.pf');
    pf.style.setProperty('--accent', r.value); pf.style.setProperty('--accent3', r.value);
  });

  // Avatar: crop to a 400px square in the browser before upload
  dlg.querySelector('#avatarFile').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      const bmp = await createImageBitmap(file);
      const s = Math.min(bmp.width, bmp.height);
      const c = Object.assign(document.createElement('canvas'), { width: 400, height: 400 });
      c.getContext('2d').drawImage(bmp, (bmp.width - s) / 2, (bmp.height - s) / 2, s, s, 0, 0, 400, 400);
      avatarBlob = await new Promise(r => c.toBlob(r, 'image/webp', 0.9));
      dlg.querySelector('#avatarPreview').innerHTML = `<img src="${URL.createObjectURL(avatarBlob)}" alt="">`;
    } catch { setMsg('Cette image ne peut pas être lue. Essaie un JPG ou un PNG.'); }
  };

  // Favourites + banner pickers
  const favList = dlg.querySelector('#favList');
  const bannerPick = dlg.querySelector('#bannerPick');
  const drawFavs = () => {
    favList.innerHTML = state.favs.map((f, i) => `
      <li><img src="${esc(hq(f.poster, 'w185'))}" alt=""><span>${esc(f.title)}</span>
      <button type="button" data-rm="${i}" aria-label="Retirer ${esc(f.title)}">✕</button></li>`).join('')
      || '<li class="fine">Aucun favori pour l’instant.</li>';
    favList.querySelectorAll('[data-rm]').forEach(b => b.onclick = () => { state.favs.splice(+b.dataset.rm, 1); drawFavs(); });
    const backs = state.favs.filter(f => f.backdrop);
    if (state.banner && !backs.some(f => f.backdrop === state.banner)) state.banner = '';
    bannerPick.innerHTML = `
      <label class="bp"><input type="radio" name="banner" value=""${!state.banner ? ' checked' : ''}><span class="bp-none">Couleur unie</span></label>
      ${backs.map(f => `<label class="bp"><input type="radio" name="banner" value="${esc(f.backdrop)}"${state.banner === f.backdrop ? ' checked' : ''}><img src="${esc(hq(f.backdrop, 'w300'))}" alt="${esc(f.title)}"></label>`).join('')}`;
    bannerPick.querySelectorAll('input').forEach(r => r.onchange = () => { state.banner = r.value; });
  };
  drawFavs();

  const q = dlg.querySelector('#favQuery');
  const results = dlg.querySelector('#favResults');
  let timer;
  q.oninput = () => {
    clearTimeout(timer);
    if (q.value.trim().length < 2) { results.innerHTML = ''; return; }
    timer = setTimeout(async () => {
      const { search } = await import('../api/index.js');
      const items = (await search(q.value.trim())).filter(i => i.poster).slice(0, 6);
      results.innerHTML = items.map((it, i) => `
        <li><button type="button" data-i="${i}"><img src="${esc(hq(it.poster, 'w92'))}" alt="">
        <span>${esc(it.title)}<small>${esc([typeLabel(it.type), it.year].filter(Boolean).join(', '))}</small></span></button></li>`).join('')
        || '<li class="fine">Aucun résultat.</li>';
      results.querySelectorAll('[data-i]').forEach(b => b.onclick = () => {
        if (state.favs.length >= 4) return setMsg('Tu as déjà 4 favoris. Retires-en un pour en ajouter un autre.');
        const it = items[+b.dataset.i];
        if (!state.favs.some(f => f.type === it.type && String(f.id) === String(it.id))) {
          state.favs.push({ id: it.id, type: it.type, title: it.title, year: it.year, poster: it.poster, backdrop: it.backdrop || '', score: it.score });
          if (!state.banner && it.backdrop) state.banner = it.backdrop;
        }
        q.value = ''; results.innerHTML = ''; setMsg(''); drawFavs();
      });
    }, 300);
  };

  function setMsg(t) { msg.textContent = t; msg.className = 'form-msg err'; }

  form.onsubmit = async (e) => {
    e.preventDefault();
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Enregistrement…';
    const f = new FormData(form);
    const patch = {
      display_name: f.get('display_name').trim() || null,
      bio: f.get('bio').trim() || null,
      location: f.get('location').trim() || null,
      website: safeUrl(f.get('website').trim()) || null,
      accent: f.get('accent'),
      favorites: state.favs,
      banner_url: state.banner || null,
    };
    if (f.get('website').trim() && !patch.website) {
      btn.disabled = false; btn.textContent = 'Enregistrer';
      return setMsg('Le lien doit commencer par https://');
    }
    if (avatarBlob) {
      const path = `${currentUser.id}/avatar-${Date.now()}.webp`;
      const { error } = await window.supabase.storage.from('avatars').upload(path, avatarBlob, { contentType: 'image/webp' });
      if (error) { btn.disabled = false; btn.textContent = 'Enregistrer'; return setMsg(`La photo n’a pas pu être envoyée : ${error.message}`); }
      patch.avatar_url = window.supabase.storage.from('avatars').getPublicUrl(path).data.publicUrl;
    }
    const { error } = await window.supabase.from('profiles').update(patch).eq('id', currentUser.id);
    if (error) { btn.disabled = false; btn.textContent = 'Enregistrer'; return setMsg(error.message); }
    dlg.close();
    rerender();
  };
}

function safeUrl(u) {
  if (!u) return '';
  try { const x = new URL(u); return /^https?:$/.test(x.protocol) ? x.href : ''; } catch { return ''; }
}

function icon(n) {
  const p = {
    pin: '<path d="M12 21s-7-6.2-7-11a7 7 0 0 1 14 0c0 4.8-7 11-7 11z"/><circle cx="12" cy="10" r="2.5"/>',
    link: '<path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1"/><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1"/>',
    cal: '<rect x="4" y="5" width="16" height="15" rx="2"/><path d="M4 10h16M9 3v4M15 3v4"/>',
    edit: '<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13.5 6.5l4 4"/>',
  }[n];
  return `<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${p}</svg>`;
}
