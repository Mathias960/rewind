import { currentUser } from '../auth.js';
import { fetchMedia } from '../api/index.js';
import { esc, hq } from '../utils.js';
import { rail, scoreTier, typeLabel } from './ui.js';

const STATUS_OPTIONS = {
  film:   [['watched','Vu'],['watching','En cours'],['want','À voir'],['dropped','Abandonné']],
  series: [['watching','En cours'],['watched','Terminée'],['want','À voir'],['dropped','Abandonnée']],
  anime:  [['watching','En cours'],['watched','Terminé'],['want','À voir'],['dropped','Abandonné']],
  game:   [['played','Joué'],['playing','En cours'],['want','À jouer'],['dropped','Abandonné']],
  book:   [['read','Lu'],['reading','En cours'],['want','À lire'],['dropped','Abandonné']],
  music:  [['listened','Écouté'],['listening','En cours'],['want','À écouter']],
};

export async function renderMedia(type, id) {
  const [media, { data: entry }, rows] = await Promise.all([
    fetchMedia(type, id),
    currentUser
      ? window.supabase.from('entries').select('*').eq('user_id', currentUser.id).eq('media_type', type).eq('media_id', id).maybeSingle()
      : { data: null },
    communityRows(type, id),
  ]);
  if (!media) return `<div class="error-wrap"><h1>Fiche introuvable</h1><p class="muted">Ce titre n’existe plus ou la source ne répond pas.</p><a class="btn-main" href="#/home">Retour à l’accueil</a></div>`;

  const facts = [media.year, ...(media.genres || (media.genre ? [media.genre] : [])).slice(0, 3), media.runtime].filter(Boolean);
  const people = media.director?.length ? `<p class="m-credit">${type === 'film' ? 'Réalisé par' : 'Créé par'} <b>${esc(media.director.join(', '))}</b></p>` : '';

  return `
  <article class="m">
    <header class="m-hero">
      ${media.backdrop ? `<img class="m-backdrop" src="${esc(media.backdrop)}" alt="" fetchpriority="high">` : ''}
      <div class="m-hero-inner">
        ${media.poster ? `<img class="m-poster" src="${esc(hq(media.poster, 'original'))}" alt="Affiche de ${esc(media.title)}">` : '<div class="m-poster m-poster-empty"></div>'}
        <div class="m-head">
          <p class="m-type">${esc(typeLabel(type))}</p>
          <h1 class="m-title">${esc(media.title)}${media.original ? `<span class="m-original">${esc(media.original)}</span>` : ''}</h1>
          <p class="m-facts">${facts.map(f => `<span>${esc(f)}</span>`).join('')}</p>
          <div class="m-actions">
            ${media.score ? `
            <div class="ring ring-${scoreTier(media.score)}" style="--p:${media.score * 10}" title="${media.votes} votes sur TMDB">
              <b>${media.score.toFixed(1)}</b>
            </div>
            <p class="ring-label">Note TMDB<br><span>${media.votes.toLocaleString('fr-FR')} votes</span></p>` : ''}
            ${media.trailer ? `<button type="button" class="btn-main" id="trailerBtn" data-key="${esc(media.trailer)}">
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>
              Bande-annonce</button>` : ''}
            ${media.steamUrl ? `<a class="btn-ghost" href="${esc(media.steamUrl)}" target="_blank" rel="noopener">Voir sur Steam</a>` : ''}
            ${media.tracks?.some(t => t.preview) ? `<button type="button" class="btn-main" id="playAlbum">
              <svg viewBox="0 0 24 24" width="16" height="16" aria-hidden="true"><path d="M7 4v16l13-8z" fill="currentColor"/></svg>Écouter l’album</button>` : ''}
            ${media.deezerUrl ? `<a class="btn-ghost" href="${esc(media.deezerUrl)}" target="_blank" rel="noopener">Ouvrir dans Deezer</a>` : ''}
            <button type="button" class="btn-ghost" id="rateBtn">${entry ? 'Modifier ma note' : 'Noter'}</button>
          </div>
          ${media.tagline ? `<p class="m-tagline">${esc(media.tagline)}</p>` : ''}
          ${media.overview ? `<p class="m-overview">${esc(media.overview)}</p>` : ''}
          ${people}
        </div>
      </div>
    </header>

    <div class="m-body">
      <div class="m-main">
        ${media.tracks?.length ? tracklist(media.tracks) : ''}
        ${media.providers?.length ? `
        <section class="m-section">
          <h2 class="rail-title">Où le regarder en France</h2>
          <ul class="providers">
            ${media.providers.map(p => `<li><img src="${esc(p.logo)}" alt="" width="44" height="44"><span>${esc(p.name)}</span></li>`).join('')}
          </ul>
          <p class="fine">Données JustWatch via TMDB.</p>
        </section>` : ''}

        ${media.cast?.length ? `
        <section class="rail rail-cast">
          <header class="rail-head"><h2 class="rail-title">Casting</h2>
            <div class="rail-arrows">
              <button type="button" class="rail-btn" data-dir="-1" aria-label="Précédent"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M15 5l-7 7 7 7"/></svg></button>
              <button type="button" class="rail-btn" data-dir="1" aria-label="Suivant"><svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M9 5l7 7-7 7"/></svg></button>
            </div>
          </header>
          <div class="rail-track">
            ${media.cast.map((c, i) => `
            <div class="person">
              <div class="person-img">
                ${c.photo ? `<img src="${esc(c.photo)}" alt="" loading="lazy">` : `<div class="person-empty">${esc(c.name[0])}</div>`}
                ${i < 3 ? '<span class="person-star">Tête d’affiche</span>' : ''}
              </div>
              <b>${esc(c.name)}</b>
              ${c.role ? `<span>${esc(c.role)}</span>` : ''}
            </div>`).join('')}
          </div>
        </section>` : ''}

        ${rail('Si tu as aimé', '', { items: media.recommendations || [] })}

        <section class="m-section cm" id="community">${communityHtml(rows)}</section>
      </div>

      <aside class="m-side" id="log">${verdictHtml(type, id, media, entry)}</aside>
    </div>

    <dialog class="trailer" id="trailerDlg" data-lenis-prevent>
      <button type="button" class="trailer-close" aria-label="Fermer">✕</button>
      <div class="trailer-frame"></div>
    </dialog>
  </article>`;
}

/* ── Ratings: half stars out of 5 ─────────────────────────────── */
const STAR = '<svg viewBox="-2.5 -2.5 29 29" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';
const starsRow = STAR.repeat(5);
const WORDS = { 0: 'Pas encore noté', 0.5: 'Nul', 1: 'Très mauvais', 1.5: 'Mauvais', 2: 'Bof', 2.5: 'Passable', 3: 'Correct', 3.5: 'Bien', 4: 'Très bien', 4.5: 'Excellent', 5: 'Chef-d’œuvre' };
const fmt = (v) => (+v).toLocaleString('fr-FR', { maximumFractionDigits: 1 });
const mini = (v) => `<span class="mini-stars" style="--v:${+v}" role="img" aria-label="${fmt(v)} sur 5"><span>${starsRow}</span><span class="fg">${starsRow}</span></span>`;
const DATE_LABEL = { book: 'Lu le', game: 'Joué le', music: 'Écouté le' };
const ICON = {
  done: '<path d="M5 12.5l4.5 4.5L19 7.5"/>',
  doing: '<path d="M8 5.5v13l11-6.5z"/>',
  want: '<path d="M7 4h10v16l-5-4-5 4z"/>',
  dropped: '<path d="M6 6l12 12M18 6L6 18"/>',
};
const iconFor = (v) => ICON[{ watched: 'done', played: 'done', read: 'done', listened: 'done', want: 'want', dropped: 'dropped' }[v] || 'doing'];
const VERB = { watched: 'a vu', watching: 'regarde', want: 'veut voir', dropped: 'a abandonné', played: 'a joué', playing: 'joue', read: 'a lu', reading: 'lit', listened: 'a écouté', listening: 'écoute' };

function ago(iso) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  if (d < 30) return `il y a ${d} jour${d > 1 ? 's' : ''}`;
  return new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' });
}

async function communityRows(type, id) {
  const { data } = await window.supabase.from('entries')
    .select('rating, review, liked, spoiler, status, created_at, updated_at, profiles(username, display_name, avatar_url)')
    .eq('media_type', type).eq('media_id', id)
    .or('rating.not.is.null,review.not.is.null,liked.eq.true')
    .order('updated_at', { ascending: false }).limit(300);
  return data || [];
}

function communityHtml(rows) {
  const rated = rows.filter(r => r.rating);
  const reviews = rows.filter(r => r.review);
  const likes = rows.filter(r => r.liked).length;
  const avg = rated.length ? rated.reduce((s, r) => s + +r.rating, 0) / rated.length : 0;
  const steps = [0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5];
  const counts = steps.map(v => rated.filter(r => +r.rating === v).length);
  const max = Math.max(1, ...counts);
  return `
    <header class="cm-head">
      <h2 class="rail-title">La communauté</h2>
      ${reviews.length > 1 ? `<div class="seg" role="group" aria-label="Trier les avis">
        <button type="button" class="on" data-sort="recent" aria-pressed="true">Récents</button>
        <button type="button" data-sort="top" aria-pressed="false">Mieux notés</button>
      </div>` : ''}
    </header>
    ${rated.length ? `
    <div class="cm-summary">
      <div class="cm-avg">
        <b>${fmt(avg.toFixed(1))}</b>
        <div>${mini(avg)}<small>${rated.length} note${rated.length > 1 ? 's' : ''}${likes ? `, ${likes} coup${likes > 1 ? 's' : ''} de cœur` : ''}</small></div>
      </div>
      <div class="cm-hist" role="img" aria-label="Répartition des notes">
        ${steps.map((v, i) => `<i style="--h:${counts[i] / max}" title="${counts[i]} × ${fmt(v)} étoile${v > 1 ? 's' : ''}"></i>`).join('')}
      </div>
      <div class="cm-scale" aria-hidden="true"><span>½</span><span>5 ★</span></div>
    </div>` : ''}
    ${reviews.length ? `<ul class="cm-list" id="cmList">${reviews.map(reviewHtml).join('')}</ul>`
      : `<div class="cm-empty"><p>${rated.length ? 'Pas encore d’avis écrit.' : 'Personne n’a encore donné son avis.'}</p><button type="button" class="btn-ghost" data-go-log>Donner le mien</button></div>`}`;
}

function reviewHtml(r) {
  const p = r.profiles || {};
  const name = p.display_name || p.username || '?';
  return `
    <li class="rv" data-r="${+r.rating || 0}" data-t="${new Date(r.updated_at || r.created_at).getTime()}">
      <a class="rv-av" href="#/u/${esc(p.username || '')}" aria-hidden="true" tabindex="-1">${p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="" loading="lazy">` : `<span>${esc(name[0].toUpperCase())}</span>`}</a>
      <div class="rv-body">
        <p class="rv-who">
          <a href="#/u/${esc(p.username || '')}"><b>${esc(name)}</b><span>@${esc(p.username || '')}</span></a>
          ${r.rating ? mini(r.rating) : ''}
          ${r.liked ? '<svg class="rv-heart" viewBox="0 0 24 24" width="15" height="15" role="img" aria-label="Coup de cœur"><path fill="currentColor" d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z"/></svg>' : ''}
        </p>
        <div class="rv-text${r.spoiler ? ' is-spoiler' : ''}">
          <p>${esc(r.review)}</p>
          ${r.spoiler ? '<button type="button" class="rv-reveal">Contient des spoilers. Afficher</button>' : ''}
        </div>
        <p class="rv-when">${VERB[r.status] ? `${esc(name)} ${VERB[r.status]}, ` : ''}${ago(r.updated_at || r.created_at)}</p>
      </div>
    </li>`;
}

function verdictHtml(type, id, media, entry) {
  const opts = STATUS_OPTIONS[type] || STATUS_OPTIONS.film;
  const v = +(entry?.rating || 0);
  return `
    <form id="logForm" class="vd" novalidate>
      <header class="vd-head">
        ${media.poster ? `<img src="${esc(hq(media.poster, 'w342'))}" alt="">` : ''}
        <div><p class="vd-kicker">Ton journal</p><h2 class="vd-title">${entry ? 'Ton verdict' : 'Donne ton verdict'}</h2></div>
      </header>
      <input type="hidden" name="media_type" value="${esc(type)}">
      <input type="hidden" name="media_id" value="${esc(id)}">
      <input type="hidden" name="media_title" value="${esc(media.title)}">
      <input type="hidden" name="media_poster" value="${esc(media.poster || '')}">

      <fieldset class="vd-status">
        <legend class="sr-only">Statut</legend>
        ${opts.map(([val, l]) => `<label class="vs"><input type="radio" name="status" value="${val}"${entry?.status === val ? ' checked' : ''}>
          <span><svg viewBox="0 0 24 24" width="17" height="17" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${iconFor(val)}</svg>${l}</span></label>`).join('')}
      </fieldset>

      <div class="vd-rate">
        <div class="vd-rate-top"><span>Ta note</span><output id="rateOut">${v ? `${fmt(v)} / 5` : ''}</output></div>
        <div class="stars" id="stars" style="--v:${v};--h:${v}">
          <span class="stars-bg">${starsRow}</span><span class="stars-fg">${starsRow}</span>
          <input type="range" name="rating" min="0" max="5" step="0.5" value="${v}" aria-label="Ta note sur 5" aria-valuetext="${v ? `${fmt(v)} sur 5, ${WORDS[v]}` : 'Pas de note'}">
        </div>
        <p class="vd-word"><span id="rateWord">${WORDS[v]}</span>${v ? '' : ''}<button type="button" class="link-btn" id="rateClear"${v ? '' : ' hidden'}>Effacer</button></p>
      </div>

      <div class="vd-row">
        <label class="vd-like"><input type="checkbox" name="liked"${entry?.liked ? ' checked' : ''}>
          <span><svg viewBox="0 0 24 24" width="17" height="17" aria-hidden="true"><path d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z"/></svg>Coup de cœur</span></label>
        <label class="vd-date"><span>${DATE_LABEL[type] || 'Vu le'}</span><input type="date" name="watched_on" value="${esc(entry?.watched_on || '')}" max="${new Date().toISOString().slice(0, 10)}"></label>
      </div>

      <label class="vd-review"><span>Ton avis <small id="revCount"></small></span>
        <textarea name="review" rows="5" maxlength="4000" placeholder="Ce qui t’a marqué, ce qui t’a déçu…">${esc(entry?.review || '')}</textarea>
      </label>
      <label class="vd-spoil"><input type="checkbox" name="spoiler"${entry?.spoiler ? ' checked' : ''}> Mon avis révèle des éléments de l’intrigue</label>

      <button type="submit" class="btn-main btn-block">${entry ? 'Mettre à jour' : 'Enregistrer dans mon journal'}</button>
      <p class="form-msg" id="logMsg" role="status"></p>
    </form>`;
}

function bindCommunity(view) {
  const cm = view.querySelector('#community');
  cm.querySelectorAll('[data-sort]').forEach(b => b.onclick = () => {
    cm.querySelectorAll('[data-sort]').forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b); });
    const key = b.dataset.sort === 'top' ? 'r' : 't';
    const list = cm.querySelector('#cmList');
    [...list.children].sort((x, y) => y.dataset[key] - x.dataset[key] || y.dataset.t - x.dataset.t).forEach(li => list.append(li));
  });
  cm.querySelectorAll('.rv-reveal').forEach(b => b.onclick = () => { b.parentElement.classList.remove('is-spoiler'); b.remove(); });
  cm.querySelector('[data-go-log]')?.addEventListener('click', () => view.querySelector('#log').scrollIntoView({ behavior: 'smooth', block: 'center' }));
}

function bindVerdict(view) {
  const form = view.querySelector('#logForm');
  if (!form) return;
  const stars = form.querySelector('#stars');
  const range = form.rating;
  const out = form.querySelector('#rateOut');
  const word = form.querySelector('#rateWord');
  const clear = form.querySelector('#rateClear');
  const set = (v) => {
    range.value = v;
    stars.style.setProperty('--v', v); stars.style.setProperty('--h', v);
    out.textContent = +v ? `${fmt(v)} / 5` : '';
    word.textContent = WORDS[+v];
    clear.hidden = !+v;
    range.setAttribute('aria-valuetext', +v ? `${fmt(v)} sur 5, ${WORDS[+v]}` : 'Pas de note');
  };
  // Pointer: the half of the star under the cursor; keyboard uses the native range
  const at = (e) => { const r = stars.getBoundingClientRect(); return Math.min(5, Math.max(0.5, Math.ceil(((e.clientX - r.left) / r.width) * 10) / 2)); };
  stars.addEventListener('pointermove', (e) => { const h = at(e); stars.style.setProperty('--h', h); stars.classList.add('hovering'); word.textContent = WORDS[h]; if (e.buttons) set(h); });
  stars.addEventListener('pointerleave', () => { stars.classList.remove('hovering'); stars.style.setProperty('--h', range.value); word.textContent = WORDS[+range.value]; });
  stars.addEventListener('pointerdown', (e) => { e.preventDefault(); set(at(e)); range.focus({ focusVisible: false }); });
  range.addEventListener('input', () => set(range.value));
  clear.onclick = () => set(0);

  const ta = form.review;
  const count = form.querySelector('#revCount');
  const upd = () => { count.textContent = ta.value.length ? `${ta.value.length}/4000` : ''; };
  ta.addEventListener('input', upd); upd();

  const msg = form.querySelector('#logMsg');
  form.onsubmit = async (e) => {
    e.preventDefault();
    const { currentUser } = await import('../auth.js');
    if (!currentUser) return;
    const d = Object.fromEntries(new FormData(form));
    const btn = form.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = 'Enregistrement…';
    const { error } = await window.supabase.from('entries').upsert({
      user_id: currentUser.id,
      media_type: d.media_type, media_id: d.media_id, media_title: d.media_title, media_poster: d.media_poster,
      status: d.status || null,
      rating: +d.rating ? +d.rating : null,
      review: d.review.trim() || null,
      liked: d.liked === 'on',
      spoiler: d.spoiler === 'on',
      watched_on: d.watched_on || null,
      updated_at: new Date().toISOString(),
    }, { onConflict: 'user_id,media_type,media_id' });
    btn.disabled = false;
    if (error) {
      btn.textContent = 'Enregistrer dans mon journal';
      msg.className = 'form-msg err';
      msg.textContent = error.code === '23503' ? 'Ton profil est introuvable. Déconnecte-toi puis reconnecte-toi.' : error.message;
      return;
    }
    btn.textContent = 'Mettre à jour';
    msg.className = 'form-msg ok';
    msg.textContent = 'C’est dans ton journal.';
    form.querySelector('.vd-title').textContent = 'Ton verdict';
    const cm = view.querySelector('#community');
    cm.innerHTML = communityHtml(await communityRows(d.media_type, d.media_id));
    bindCommunity(view);
  };
}

// Album tracklist, played through the site-wide player (js/player.js)
let albumTracks = [];
const dur = (s) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
function tracklist(tracks) {
  albumTracks = tracks.filter(t => t.preview);
  return `
        <section class="m-section">
          <h2 class="rail-title">Titres <small class="trk-count">${tracks.length}</small></h2>
          <ol class="trks">${tracks.map((t, k) => {
            const j = albumTracks.indexOf(t);
            return `<li><button type="button" class="trk"${j < 0 ? ' disabled' : ` data-trk="${j}"`} data-id="${esc(t.id)}">
              <span class="trk-n"><span>${k + 1}</span><svg class="trk-play" viewBox="0 0 24 24" width="14" height="14" aria-hidden="true"><path d="M7 4.5v15l13-7.5z" fill="currentColor"/></svg><span class="trk-eq" aria-hidden="true"><i></i><i></i><i></i></span></span>
              <span class="trk-t"><b>${esc(t.title)}</b><small>${esc(t.artist)}</small></span>
              <span class="trk-d">${dur(t.duration)}</span></button></li>`; }).join('')}</ol>
          <p class="fine">Extraits de 30 secondes fournis par Deezer.</p>
        </section>`;
}
async function bindTracks(view) {
  const P = await import('../player.js');
  const queue = albumTracks;
  const sync = () => {
    if (!view.isConnected) return window.removeEventListener('player:change', sync);
    const s = P.state();
    view.querySelectorAll('.trk[data-id]').forEach(b => {
      const cur = s.track?.id === b.dataset.id;
      b.classList.toggle('is-current', cur);
      b.classList.toggle('is-playing', cur && s.playing);
    });
    const pa = view.querySelector('#playAlbum');
    if (pa) {
      const on = queue.some(t => t.id === s.track?.id) && s.playing;
      pa.lastChild.textContent = on ? 'Pause' : 'Écouter l’album';
      pa.querySelector('path').setAttribute('d', on ? 'M6 4h4v16H6zM14 4h4v16h-4z' : 'M7 4v16l13-8z');
    }
  };
  window.addEventListener('player:change', sync);
  view.querySelectorAll('.trk[data-trk]').forEach(b => b.onclick = () => {
    const s = P.state();
    if (s.track?.id === b.dataset.id) P.toggle(); else P.play(queue, +b.dataset.trk);
  });
  view.querySelector('#playAlbum')?.addEventListener('click', () => {
    const s = P.state();
    if (queue.some(t => t.id === s.track?.id)) P.toggle(); else P.play(queue, 0);
  });
  sync();
}

export function bindMediaExtras(view) {
  if (view.querySelector('.trks')) bindTracks(view);
  if (view.querySelector('#community')) bindCommunity(view);
  bindVerdict(view);
  view.querySelector('#rateBtn')?.addEventListener('click', () => {
    view.querySelector('#log').scrollIntoView({ behavior: 'smooth', block: 'center' });
    view.querySelector('#logForm input[name=status]')?.focus({ preventScroll: true });
  });
  const btn = view.querySelector('#trailerBtn');
  const dlg = view.querySelector('#trailerDlg');
  if (!btn || !dlg) return;
  const frame = dlg.querySelector('.trailer-frame');
  btn.onclick = () => {
    frame.innerHTML = `<iframe src="https://www.youtube-nocookie.com/embed/${encodeURIComponent(btn.dataset.key)}?autoplay=1" title="Bande-annonce" allow="autoplay; encrypted-media; fullscreen" allowfullscreen></iframe>`;
    dlg.showModal();
  };
  dlg.querySelector('.trailer-close').onclick = () => dlg.close();
  dlg.addEventListener('click', (e) => { if (e.target === dlg) dlg.close(); });
  dlg.addEventListener('close', () => { frame.innerHTML = ''; });
}
