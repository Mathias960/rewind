import { currentUser } from '../auth.js';
import { esc } from '../router.js';

export async function renderHome() {
  const { data: entries } = await window.supabase
    .from('entries')
    .select('*, profiles(username, display_name)')
    .order('created_at', { ascending: false })
    .limit(40);

  const { data: profile } = await window.supabase
    .from('profiles')
    .select('*')
    .eq('id', currentUser.id)
    .single();

  const username = profile?.username || currentUser.id;

  return `
  <div class="home-wrap">
    <div class="home-feed">
      <h2 class="section-title">Recent activity</h2>
      ${entries?.length ? entries.map(e => feedCard(e)).join('') : '<p class="muted">Nothing logged yet. <a href="#/search">Search for something to log.</a></p>'}
    </div>
    <aside class="home-aside">
      <div class="aside-block">
        <div class="aside-username">@${esc(username)}</div>
        <a href="#/u/${esc(username)}" class="btn-sm">View profile</a>
        <a href="#/search" class="btn-sm">Log something</a>
      </div>
      <div class="aside-block">
        <h4>Log types</h4>
        <div class="type-pills">
          ${['film','series','anime','game','book','music'].map(t => `<a href="#/search?type=${t}" class="pill">${t}</a>`).join('')}
        </div>
      </div>
    </aside>
  </div>`;
}

function feedCard(e) {
  const user = e.profiles?.username || 'unknown';
  const stars = e.rating ? '★'.repeat(Math.round(e.rating)) + '☆'.repeat(5 - Math.round(e.rating)) : '';
  const ago = timeAgo(e.created_at);
  return `
  <div class="feed-card">
    ${e.media_poster ? `<a href="#/m/${esc(e.media_type)}/${esc(e.media_id)}"><img class="feed-poster" src="${esc(e.media_poster)}" alt="" loading="lazy"></a>` : ''}
    <div class="feed-body">
      <div class="feed-top">
        <a href="#/u/${esc(user)}" class="feed-user">@${esc(user)}</a>
        <span class="feed-verb">${verbLabel(e.status)}</span>
        <a href="#/m/${esc(e.media_type)}/${esc(e.media_id)}" class="feed-title">${esc(e.media_title)}</a>
      </div>
      ${stars ? `<div class="feed-stars">${stars}</div>` : ''}
      ${e.review ? `<p class="feed-review">${esc(e.review.slice(0, 160))}${e.review.length > 160 ? '…' : ''}</p>` : ''}
      <div class="feed-meta">${esc(e.media_type)} · ${ago}</div>
    </div>
  </div>`;
}

function verbLabel(status) {
  const m = { watched: 'watched', watching: 'watching', want: 'wants to watch', dropped: 'dropped', playing: 'playing', played: 'played', reading: 'reading', read: 'read', listening: 'listening', listened: 'listened' };
  return m[status] || esc(status || '');
}

function timeAgo(iso) {
  const diff = Date.now() - new Date(iso).getTime();
  const m = Math.floor(diff / 60000);
  if (m < 1) return 'just now';
  if (m < 60) return `${m}m ago`;
  const h = Math.floor(m / 60);
  if (h < 24) return `${h}h ago`;
  return `${Math.floor(h / 24)}d ago`;
}
