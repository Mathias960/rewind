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
  const [media, { data: entry }, { data: allEntries }] = await Promise.all([
    fetchMedia(type, id),
    currentUser
      ? window.supabase.from('entries').select('*').eq('user_id', currentUser.id).eq('media_type', type).eq('media_id', id).maybeSingle()
      : { data: null },
    window.supabase.from('entries').select('rating, review, profiles(username)')
      .eq('media_type', type).eq('media_id', id).not('rating', 'is', null).limit(20),
  ]);
  if (!media) return `<div class="error-wrap"><h1>Fiche introuvable</h1><p class="muted">Ce titre n’existe plus ou la source ne répond pas.</p><a class="btn-main" href="#/home">Retour à l’accueil</a></div>`;

  const opts = STATUS_OPTIONS[type] || STATUS_OPTIONS.film;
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
            ${media.deezerUrl ? `<a class="btn-ghost" href="${esc(media.deezerUrl)}" target="_blank" rel="noopener">Écouter sur Deezer</a>` : ''}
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

        <section class="m-section">
          <h2 class="rail-title">Avis de la communauté</h2>
          ${allEntries?.length ? allEntries.map(r => `
          <div class="review">
            <p><a class="activity-user" href="#/u/${esc(r.profiles?.username || '')}">@${esc(r.profiles?.username || '?')}</a>
            <span class="activity-stars" aria-label="${r.rating} sur 5">${'★'.repeat(Math.round(r.rating))}<span>${'★'.repeat(5 - Math.round(r.rating))}</span></span></p>
            ${r.review ? `<p class="activity-review">${esc(r.review)}</p>` : ''}
          </div>`).join('') : '<p class="muted">Personne n’a encore noté ce titre. Sois le premier.</p>'}
        </section>
      </div>

      <aside class="m-side" id="log">
        <form id="logForm" class="log-card">
          <h2 class="log-title">${entry ? 'Ta note' : 'Ajouter à ton journal'}</h2>
          <input type="hidden" name="media_type" value="${esc(type)}">
          <input type="hidden" name="media_id" value="${esc(id)}">
          <input type="hidden" name="media_title" value="${esc(media.title)}">
          <input type="hidden" name="media_poster" value="${esc(media.poster || '')}">

          <fieldset class="status-set">
            <legend>Statut</legend>
            ${opts.map(([v, l]) => `<label class="chip"><input type="radio" name="status" value="${v}"${entry?.status === v ? ' checked' : ''}><span>${l}</span></label>`).join('')}
          </fieldset>

          <fieldset>
            <legend>Ta note</legend>
            <div class="star-row" id="starRow">
              ${[1,2,3,4,5].map(n => `<button type="button" class="star-btn${(entry?.rating || 0) >= n ? ' on' : ''}" data-v="${n}" aria-label="${n} étoile${n > 1 ? 's' : ''}">★</button>`).join('')}
            </div>
            <input type="hidden" name="rating" id="ratingInput" value="${entry?.rating || ''}">
          </fieldset>

          <label class="field">Ton avis
            <textarea name="review" rows="4" placeholder="Qu’en as-tu pensé ?">${esc(entry?.review || '')}</textarea>
          </label>

          <button type="submit" class="btn-main btn-block">Enregistrer</button>
          <div class="form-msg" id="logMsg" role="status"></div>
        </form>
      </aside>
    </div>

    <dialog class="trailer" id="trailerDlg" data-lenis-prevent>
      <button type="button" class="trailer-close" aria-label="Fermer">✕</button>
      <div class="trailer-frame"></div>
    </dialog>
  </article>`;
}

export function bindMediaExtras(view) {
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
