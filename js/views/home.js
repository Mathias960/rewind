import { currentUser } from '../auth.js';
import { trending, hasKey } from '../api/tmdb.js';
import { esc } from '../router.js';

export async function renderHome() {
  const [{ data: entries }, { data: profile }, trendingItems] = await Promise.all([
    window.supabase
      .from('entries')
      .select('*, profiles(username, display_name)')
      .order('created_at', { ascending: false })
      .limit(40),
    window.supabase
      .from('profiles')
      .select('*')
      .eq('id', currentUser.id)
      .single(),
    hasKey() ? trending() : Promise.resolve([]),
  ]);

  const username = profile?.username || currentUser.id;
  const hasEntries = entries?.length > 0;

  return `
  <div class="home-wrap">
    <div class="home-feed">
      ${hasEntries ? `
        <div class="section-title">Recent activity</div>
        ${entries.map(e => feedCard(e)).join('')}
      ` : `
        <div class="section-title">Recent activity</div>
        <div class="empty-feed">
          <p class="empty-title">Nothing logged yet</p>
          <p class="empty-sub">Be the first. <a href="#/catalog">Browse the catalogue</a> or <a href="#/search">search for something</a> to log.</p>
        </div>
      `}

      ${trendingItems.length ? `
        <div class="section-title" style="margin-top:40px">Trending this week</div>
        <div class="mini-grid">
          ${trendingItems.slice(0, 12).map(item => `
            <a href="#/m/${esc(item.type)}/${esc(String(item.id))}" class="search-card">
              <div class="poster-wrap">
                ${item.poster ? `<img src="${esc(item.poster)}" alt="" loading="lazy">` : '<div class="no-poster">◎</div>'}
              </div>
              <div class="card-info">
                <b>${esc(item.title)}</b>
                <span>${[item.year, esc(item.type)].filter(Boolean).join(' · ')}</span>
              </div>
            </a>`).join('')}
        </div>
      ` : !hasKey() ? `
        <div class="no-key-banner" style="margin-top:32px">
          <h3>Add your TMDB key</h3>
          <p>Get a free key at <a href="https://www.themoviedb.org/signup" target="_blank">themoviedb.org</a> and add it to <code>js/config.js</code> to browse films, series and anime.</p>
        </div>
      ` : ''}
    </div>

    <aside class="home-aside">
      <div class="aside-block">
        <div class="aside-username">@${esc(username)}</div>
        <a href="#/u/${esc(username)}" class="btn-sm">View profile</a>
        <a href="#/catalog" class="btn-sm">Browse catalogue</a>
        <a href="#/search" class="btn-sm">Log something</a>
      </div>
      <div class="aside-block">
        <div class="section-title" style="margin-bottom:12px">Categories</div>
        <div class="type-pills">
          ${['film','series','anime','game','book','music'].map(t =>
            `<a href="#/catalog?type=${t}" class="pill">${t}</a>`).join('')}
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
      <div class="feed-meta"><span>${esc(e.media_type)}</span> · ${ago}</div>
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
