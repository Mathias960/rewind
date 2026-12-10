import { currentUser } from './auth.js';
import { esc } from './utils.js';
import { renderLanding } from './views/landing.js';
import { renderHome } from './views/home.js';
import { renderProfile } from './views/profile.js';
import { renderMedia } from './views/media.js';
import { renderSearch } from './views/search.js';
import { renderDiary } from './views/diary.js';
import { renderCatalog } from './views/catalog.js';
import { renderNav } from './views/nav.js';

const app = document.getElementById('app');

function getRoute() {
  const hash = location.hash.slice(1) || '/';
  const parts = hash.split('/').filter(Boolean);
  return { path: hash, parts };
}

async function route() {
  const { path, parts } = getRoute();

  if (!currentUser && path !== '/') {
    location.hash = '#/';
    return;
  }

  // Persistent nav for logged-in users
  let navEl = document.getElementById('rewind-nav');
  if (currentUser && !navEl) {
    navEl = document.createElement('div');
    navEl.id = 'rewind-nav';
    document.body.prepend(navEl);
    navEl.innerHTML = renderNav();
    bindNav(navEl);
  } else if (!currentUser && navEl) {
    navEl.remove();
  }

  let view = document.getElementById('view');
  if (!view) {
    view = document.createElement('main');
    view.id = 'view';
    app.innerHTML = '';
    app.append(view);
  }

  view.innerHTML = '';
  view.className = 'view';

  if (!currentUser || path === '/') {
    document.body.className = 'landing';
    view.innerHTML = renderLanding();
    bindLanding(view);
    return;
  }

  document.body.className = '';

  if (path === '/me') {
    const { data } = await window.supabase.from('profiles').select('username').eq('id', currentUser.id).maybeSingle();
    if (data) location.replace(`#/u/${encodeURIComponent(data.username)}`);
    else view.innerHTML = `<div class="error-wrap"><h2>No profile yet</h2><p class="muted">Your profile row is missing. Run the v2 block of supabase.sql.</p></div>`;
  } else if (path === '/home') {
    view.innerHTML = await renderHome();
  } else if (parts[0] === 'u' && parts[1]) {
    view.innerHTML = await renderProfile(parts[1]);
    bindProfile(view);
  } else if (parts[0] === 'm' && parts[1] && parts[2]) {
    view.innerHTML = await renderMedia(parts[1], parts[2]);
    bindMedia(view);
  } else if (path === '/search') {
    view.innerHTML = renderSearch();
    bindSearch(view);
  } else if (path === '/diary') {
    view.innerHTML = await renderDiary();
    bindDiary(view);
  } else if (path.startsWith('/catalog')) {
    const type = new URLSearchParams(path.split('?')[1] || '').get('type') || '';
    view.innerHTML = await renderCatalog(type);
    bindCatalog(view);
  } else {
    location.hash = '#/home';
  }
}

function bindNav(nav) {
  nav.querySelectorAll('[data-href]').forEach(el => {
    el.onclick = (e) => { e.preventDefault(); location.hash = el.dataset.href; };
  });
  function markActive() {
    const h = location.hash.split('?')[0];
    nav.querySelectorAll('.nav-link').forEach(el => {
      const href = el.dataset.href?.split('?')[0];
      el.classList.toggle('active', !!href && h === href);
    });
  }
  markActive();
  window.addEventListener('hashchange', markActive);
}

function bindLanding(view) {
  view.querySelector('#loginForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = e.target.email.value;
    const password = e.target.password.value;
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = '...';
    try {
      const { signIn } = await import('./auth.js');
      await signIn(email, password);
      location.hash = '#/home';
    } catch (err) {
      showFormError(view, '#loginErr', friendlyError(err));
    } finally { btn.disabled = false; btn.textContent = 'Sign in'; }
  });

  view.querySelector('#registerForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const email = e.target.email.value;
    const password = e.target.password.value;
    const username = e.target.username.value;
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true; btn.textContent = '...';
    try {
      const { signUp } = await import('./auth.js');
      await signUp(email, password, username);
      // Show email confirmation UI
      e.target.innerHTML = `
        <div class="email-sent">
          <div class="email-sent-icon">✉</div>
          <p>Confirmation email sent to <b>${esc(email)}</b>.</p>
          <p class="email-sent-sub">Click the link in the email to activate your account.</p>
        </div>`;
    } catch (err) {
      showFormError(view, '#registerErr', friendlyError(err));
    } finally { btn.disabled = false; btn.textContent = 'Create account'; }
  });

  // Tab switching (Sign in / Create account)
  view.querySelectorAll('[data-tab]').forEach(btn => {
    btn.onclick = () => {
      view.querySelectorAll('[data-tab]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      view.querySelectorAll('.auth-panel').forEach(p => p.hidden = true);
      view.querySelector(`#${btn.dataset.tab}`).hidden = false;
    };
  });
}

function bindProfile(view) {
  view.querySelector('#signOutBtn')?.addEventListener('click', async () => {
    const { signOut } = await import('./auth.js');
    await signOut();
  });

  view.querySelector('#profileForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    const { error } = await window.supabase.from('profiles').update({
      display_name: e.target.display_name.value.trim() || null,
      bio: e.target.bio.value.trim() || null,
    }).eq('id', currentUser.id);
    btn.disabled = false;
    if (error) return showFormError(view, '#profileMsg', error.message);
    route(); // re-render with new values
  });
}

function bindMedia(view) {
  // Star rating — was in a dead <script> tag, now works
  view.querySelectorAll('.star-btn').forEach(btn => {
    btn.onclick = () => {
      const v = +btn.dataset.v;
      view.querySelector('#ratingInput').value = v;
      view.querySelectorAll('.star-btn').forEach(b => b.classList.toggle('on', +b.dataset.v <= v));
    };
  });

  view.querySelector('#logForm')?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const { currentUser } = await import('./auth.js');
    if (!currentUser) return;
    const data = Object.fromEntries(new FormData(e.target));
    const btn = e.target.querySelector('button[type=submit]');
    btn.disabled = true;
    const { error } = await window.supabase.from('entries').upsert({
      user_id: currentUser.id,
      media_type: data.media_type,
      media_id: data.media_id,
      media_title: data.media_title,
      media_poster: data.media_poster,
      status: data.status,
      rating: data.rating ? parseFloat(data.rating) : null,
      review: data.review || null,
    }, { onConflict: 'user_id,media_type,media_id' });
    if (error) {
      btn.disabled = false;
      btn.textContent = 'Save';
      return showFormError(view, '#logMsg', error.code === '23503' ? 'Profile missing — run the v2 block of supabase.sql.' : error.message);
    }
    showFormError(view, '#logMsg', '');
    btn.textContent = 'Saved ✓';
    setTimeout(() => { btn.disabled = false; btn.textContent = 'Save'; }, 1500);
  });
}

function bindSearch(view) {
  const input = view.querySelector('#searchInput');
  const results = view.querySelector('#searchResults');
  const typeHidden = view.querySelector('#searchTypeFilter');

  function cardHtml(item, i) {
    return `<a href="#/m/${esc(item.type)}/${esc(String(item.id))}" class="search-card" style="animation-delay:${i * 0.04}s">
      <div class="poster-wrap">
        ${item.poster ? `<img src="${esc(item.poster)}" alt="" loading="lazy">` : `<div class="no-poster">◎</div>`}
        <span class="card-type">${esc(item.type)}</span>
      </div>
      <div class="card-info">
        <b>${esc(item.title)}</b>
        <span>${[item.year, esc(item.type)].filter(Boolean).join(' · ')}</span>
      </div>
    </a>`;
  }

  function skeleton(n = 12) {
    return `<div class="skeleton-grid">${Array.from({length: n}, () =>
      `<div class="skeleton-card"><div class="skeleton-poster"></div><div class="skeleton-info"></div></div>`
    ).join('')}</div>`;
  }

  function showCards(items) {
    results.innerHTML = items.length ? items.map((item, i) => cardHtml(item, i)).join('') : '<p class="search-status">No results.</p>';
  }

  async function loadTrending(type) {
    results.innerHTML = skeleton(16);
    const { catalog } = await import('./api/index.js');
    const items = await catalog(type);
    if (!input.value.trim()) showCards(items);
  }

  loadTrending(typeHidden?.value || '');

  view.querySelectorAll('[data-search-type-btn]').forEach(btn => {
    btn.onclick = () => {
      view.querySelectorAll('[data-search-type-btn]').forEach(b => b.classList.remove('active'));
      btn.classList.add('active');
      const t = btn.dataset.searchTypeBtn;
      if (typeHidden) typeHidden.value = t;
      if (!input.value.trim()) loadTrending(t);
      else input.dispatchEvent(new Event('input'));
    };
  });

  let timer;
  input?.addEventListener('input', () => {
    clearTimeout(timer);
    const q = input.value.trim();
    if (q.length < 2) { loadTrending(typeHidden?.value || ''); return; }
    timer = setTimeout(async () => {
      results.innerHTML = skeleton(12);
      const { search } = await import('./api/index.js');
      const items = await search(q, typeHidden?.value || '');
      showCards(items);
    }, 300);
  });
}

function bindDiary(view) {
  view.querySelectorAll('.diary-delete').forEach(btn => {
    btn.onclick = async (e) => {
      e.preventDefault();
      e.stopPropagation();
      const row = btn.closest('.diary-row');
      btn.disabled = true;
      await window.supabase.from('entries').delete().eq('id', btn.dataset.id);
      row.style.transition = 'opacity .25s';
      row.style.opacity = '0';
      setTimeout(() => row.remove(), 260);
    };
  });
}

function bindCatalog(view) {
  view.querySelectorAll('[data-type]').forEach(btn => {
    btn.onclick = () => {
      const t = btn.dataset.type;
      location.hash = t ? `#/catalog?type=${t}` : '#/catalog';
    };
  });
}

function showFormError(view, selector, msg, type = 'err') {
  const el = view.querySelector(selector);
  if (el) { el.textContent = msg; el.className = `form-msg ${type}`; }
}

function friendlyError(err) {
  const m = err.message || String(err);
  if (m.includes('Failed to fetch') || m.includes('fetch')) return 'Cannot connect. Add your Supabase keys to js/config.js.';
  if (m.includes('Invalid login credentials')) return 'Wrong email or password.';
  if (m.includes('Email not confirmed')) return 'Please confirm your email first.';
  if (m.includes('User already registered')) return 'This email is already registered. Sign in instead.';
  if (m.includes('duplicate') || m.includes('unique')) return 'Username already taken.';
  if (m.includes('Password should be')) return 'Password must be at least 8 characters.';
  return m;
}

export { esc };

export async function initRouter() {
  window.addEventListener('hashchange', route);
  await route();
}
