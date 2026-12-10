import { currentUser } from '../auth.js';
import { esc, hq } from '../utils.js';

export async function renderProfile(username) {
  const { data: profile } = await window.supabase
    .from('profiles')
    .select('*')
    .eq('username', username)
    .single();

  if (!profile) return `<div class="error-wrap"><h1>Utilisateur introuvable</h1><a class="btn-main" href="#/home">Retour à l’accueil</a></div>`;

  const { data: entries, count } = await window.supabase
    .from('entries')
    .select('*', { count: 'exact' })
    .eq('user_id', profile.id)
    .order('created_at', { ascending: false });

  const stats = computeStats(entries || []);
  const isMe = currentUser?.id === profile.id;
  const recentPosters = (entries || []).filter(e => e.media_poster).slice(0, 24);

  return `
  <div class="profile-wrap">
    <div class="profile-header">
      <div class="profile-avatar">${esc((profile.display_name || username)[0].toUpperCase())}</div>
      <div class="profile-info">
        <h1 class="profile-name">${esc(profile.display_name || username)}</h1>
        <div class="profile-handle">@${esc(username)}</div>
        ${profile.bio ? `<p class="profile-bio">${esc(profile.bio)}</p>` : ''}
        ${isMe ? `
        <div class="profile-actions">
          <a href="#/diary" class="btn-sm">Journal</a>
          <button type="button" class="btn-sm" id="signOutBtn">Se déconnecter</button>
        </div>
        <details class="profile-edit">
          <summary class="btn-sm">Modifier le profil</summary>
          <form id="profileForm" class="log-form">
            <label>Nom affiché
              <input name="display_name" maxlength="40" value="${esc(profile.display_name || '')}">
            </label>
            <label>Bio
              <textarea name="bio" rows="3" maxlength="300">${esc(profile.bio || '')}</textarea>
            </label>
            <button type="submit" class="btn-main">Enregistrer</button>
            <div class="form-msg" id="profileMsg"></div>
          </form>
        </details>` : ''}
      </div>
      <div class="profile-stats">
        <div class="stat-block"><span class="stat-n">${stats.total}</span><span class="stat-l">Titres</span></div>
        <div class="stat-block"><span class="stat-n">${stats.films}</span><span class="stat-l">Films</span></div>
        <div class="stat-block"><span class="stat-n">${stats.series}</span><span class="stat-l">Séries</span></div>
        <div class="stat-block"><span class="stat-n">${stats.anime}</span><span class="stat-l">Anime</span></div>
        <div class="stat-block"><span class="stat-n">${stats.books}</span><span class="stat-l">Livres</span></div>
        <div class="stat-block"><span class="stat-n">${stats.avg}</span><span class="stat-l">Note moyenne</span></div>
      </div>
    </div>

    ${recentPosters.length ? `
    <section class="profile-section">
      <h2 class="rail-title">Derniers titres notés</h2>
      <div class="poster-grid">
        ${recentPosters.map(e => `
          <a href="#/m/${esc(e.media_type)}/${esc(e.media_id)}" class="poster-card" title="${esc(e.media_title)}">
            <img src="${esc(hq(e.media_poster))}" alt="${esc(e.media_title)}" loading="lazy">
            ${e.rating ? `<div class="poster-rating">${'★'.repeat(Math.round(e.rating))}</div>` : ''}
          </a>`).join('')}
      </div>
    </section>` : ''}

    ${(entries || []).length === 0 ? `<p class="muted" style="margin-top:40px">Aucun titre noté pour l’instant.</p>` : ''}
  </div>`;
}

function computeStats(entries) {
  const rated = entries.filter(e => e.rating);
  return {
    avg: rated.length ? (rated.reduce((s, e) => s + +e.rating, 0) / rated.length).toFixed(1) : '–',
    total: entries.length,
    films: entries.filter(e => e.media_type === 'film').length,
    series: entries.filter(e => e.media_type === 'series').length,
    anime: entries.filter(e => e.media_type === 'anime').length,
    books: entries.filter(e => e.media_type === 'book').length,
  };
}
