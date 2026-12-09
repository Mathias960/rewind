import { currentUser } from '../auth.js';
import { fetchMedia } from '../api/index.js';
import { esc } from '../router.js';

const STATUS_OPTIONS = {
  film: [['watched','Watched'],['watching','Watching'],['want','Want to watch'],['dropped','Dropped']],
  series: [['watching','Watching'],['watched','Completed'],['want','Want to watch'],['dropped','Dropped']],
  anime: [['watching','Watching'],['watched','Completed'],['want','Want to watch'],['dropped','Dropped']],
  game: [['played','Played'],['playing','Playing'],['want','Want to play'],['dropped','Dropped']],
  book: [['read','Read'],['reading','Reading'],['want','Want to read'],['dropped','Dropped']],
  music: [['listened','Listened'],['listening','Listening'],['want','Want to listen']],
};

export async function renderMedia(type, id) {
  const media = await fetchMedia(type, id);
  if (!media) return `<div class="error-wrap"><h2>Not found</h2><a href="#/search">Back</a></div>`;

  const { data: entry } = currentUser ? await window.supabase
    .from('entries')
    .select('*')
    .eq('user_id', currentUser.id)
    .eq('media_type', type)
    .eq('media_id', id)
    .maybeSingle() : { data: null };

  const { data: allEntries } = await window.supabase
    .from('entries')
    .select('rating, review, profiles(username, display_name)')
    .eq('media_type', type)
    .eq('media_id', id)
    .not('rating', 'is', null)
    .limit(20);

  const opts = STATUS_OPTIONS[type] || STATUS_OPTIONS.film;

  return `
  <div class="media-wrap">
    <div class="media-hero" style="${media.backdrop ? `background-image:url('${esc(media.backdrop)}')` : ''}">
      <div class="media-hero-overlay"></div>
      <div class="media-hero-content">
        ${media.poster ? `<img class="media-poster" src="${esc(media.poster)}" alt="">` : '<div class="media-poster-empty"></div>'}
        <div class="media-meta">
          <div class="media-type-badge">${esc(type)}</div>
          <h1 class="media-title">${esc(media.title)}</h1>
          <div class="media-sub">${[media.year, media.genre, media.runtime].filter(Boolean).map(esc).join(' · ')}</div>
          ${media.overview ? `<p class="media-overview">${esc(media.overview)}</p>` : ''}
        </div>
      </div>
    </div>

    <div class="media-body">
      <div class="media-log-col">
        <h3>Your log</h3>
        <form id="logForm" class="log-form">
          <input type="hidden" name="media_type" value="${esc(type)}">
          <input type="hidden" name="media_id" value="${esc(id)}">
          <input type="hidden" name="media_title" value="${esc(media.title)}">
          <input type="hidden" name="media_poster" value="${esc(media.poster || '')}">

          <label>Status
            <select name="status">
              <option value="">—</option>
              ${opts.map(([v, l]) => `<option value="${v}"${entry?.status === v ? ' selected' : ''}>${l}</option>`).join('')}
            </select>
          </label>

          <label>Rating
            <div class="star-row" id="starRow">
              ${[1,2,3,4,5].map(n => `<button type="button" class="star-btn${(entry?.rating || 0) >= n ? ' on' : ''}" data-v="${n}">★</button>`).join('')}
            </div>
            <input type="hidden" name="rating" id="ratingInput" value="${entry?.rating || ''}">
          </label>

          <label>Review
            <textarea name="review" rows="4" placeholder="Your thoughts…">${esc(entry?.review || '')}</textarea>
          </label>

          <button type="submit" class="btn-primary">Save</button>
        </form>
      </div>

      <div class="media-reviews-col">
        <h3>Community (${allEntries?.length || 0} ratings)</h3>
        ${allEntries?.length ? allEntries.map(r => `
          <div class="review-row">
            <span class="rev-user">@${esc(r.profiles?.username || '?')}</span>
            ${r.rating ? `<span class="rev-stars">${'★'.repeat(Math.round(r.rating))}</span>` : ''}
            ${r.review ? `<p class="rev-text">${esc(r.review.slice(0, 200))}</p>` : ''}
          </div>`).join('') : '<p class="muted">No ratings yet.</p>'}
      </div>
    </div>
  </div>

  <script type="module">
    document.getElementById('starRow')?.querySelectorAll('.star-btn').forEach(btn => {
      btn.onclick = () => {
        const v = +btn.dataset.v;
        document.getElementById('ratingInput').value = v;
        document.querySelectorAll('.star-btn').forEach(b => b.classList.toggle('on', +b.dataset.v <= v));
      };
    });
  </script>`;
}
