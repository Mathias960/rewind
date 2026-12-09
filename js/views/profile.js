import { currentUser } from '../auth.js';
import { esc } from '../utils.js';

export async function renderProfile(username) {
  const { data: profile } = await window.supabase
    .from('profiles')
    .select('*')
    .eq('username', username)
    .single();

  if (!profile) return `<div class="error-wrap"><h2>User not found</h2><a href="#/home">Back</a></div>`;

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
      <div class="profile-avatar">${(profile.display_name || username)[0].toUpperCase()}</div>
      <div class="profile-info">
        <h1 class="profile-name">${esc(profile.display_name || username)}</h1>
        <div class="profile-handle">@${esc(username)}</div>
        ${profile.bio ? `<p class="profile-bio">${esc(profile.bio)}</p>` : ''}
        ${isMe ? `<a href="#/diary" class="btn-sm">Edit diary</a>` : ''}
      </div>
      <div class="profile-stats">
        <div class="stat-block"><span class="stat-n">${stats.total}</span><span class="stat-l">Logged</span></div>
        <div class="stat-block"><span class="stat-n">${stats.films}</span><span class="stat-l">Films</span></div>
        <div class="stat-block"><span class="stat-n">${stats.series}</span><span class="stat-l">Series</span></div>
        <div class="stat-block"><span class="stat-n">${stats.anime}</span><span class="stat-l">Anime</span></div>
        <div class="stat-block"><span class="stat-n">${stats.books}</span><span class="stat-l">Books</span></div>
      </div>
    </div>

    ${recentPosters.length ? `
    <section class="profile-section">
      <h3 class="section-title">Recent</h3>
      <div class="poster-grid">
        ${recentPosters.map(e => `
          <a href="#/m/${esc(e.media_type)}/${esc(e.media_id)}" class="poster-card" title="${esc(e.media_title)}">
            <img src="${esc(e.media_poster)}" alt="${esc(e.media_title)}" loading="lazy">
            ${e.rating ? `<div class="poster-rating">${'★'.repeat(Math.round(e.rating))}</div>` : ''}
          </a>`).join('')}
      </div>
    </section>` : ''}

    ${(entries || []).length === 0 ? `<p class="muted" style="margin-top:40px">Nothing logged yet.</p>` : ''}
  </div>`;
}

function computeStats(entries) {
  return {
    total: entries.length,
    films: entries.filter(e => e.media_type === 'film').length,
    series: entries.filter(e => e.media_type === 'series').length,
    anime: entries.filter(e => e.media_type === 'anime').length,
    books: entries.filter(e => e.media_type === 'book').length,
  };
}
