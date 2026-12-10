import { currentUser } from '../auth.js';
import { esc } from '../utils.js';

const TABS = [
  ['#/home', 'Accueil'],
  ['#/catalog?type=film', 'Films'],
  ['#/catalog?type=series', 'Séries'],
  ['#/catalog?type=anime', 'Anime'],
  ['#/catalog?type=book', 'Livres'],
  ['#/catalog?type=music', 'Musique'],
];

const ICON = {
  search: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  diary: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7l10 10M17 8v9H8"/></svg>',
};

export function renderNav() {
  const name = currentUser?.user_metadata?.username || currentUser?.email?.split('@')[0] || 'Profil';
  return `
  <header class="nav">
    <div class="nav-top"><div class="nav-in">
      <a class="nav-logo" href="#/home">Rewind</a>
      <div class="nav-actions">
        <form class="nav-search" role="search" id="navSearch">
          ${ICON.search}
          <input name="q" type="search" placeholder="Rechercher un titre" aria-label="Rechercher un titre" autocomplete="off">
        </form>
        <a class="pill" href="#/diary">${ICON.diary}<span>Journal</span></a>
        <a class="nav-me" href="#/me" id="navMe" aria-label="Mon profil">
          <span class="nav-me-av"><span>${esc(name[0].toUpperCase())}</span></span>
          <span class="nav-me-txt"><b>${esc(name)}</b><small>Voir mon profil</small></span>
        </a>
      </div>
    </div></div>
    <nav class="nav-tabs" aria-label="Catégories"><div class="nav-in">
      ${TABS.map(([href, label]) => `<a href="${href}" class="nav-link">${label}</a>`).join('')}
      <a href="#/search" class="nav-aside">Recherche avancée ${ICON.down}</a>
    </div></nav>
  </header>`;
}

// Fill the profile chip with the real avatar, name and colour; refreshed after a profile save.
async function loadMe(nav) {
  if (!currentUser) return;
  const { data: p } = await window.supabase.from('profiles')
    .select('username, display_name, avatar_url, theme_primary, accent, status_emoji, status_text')
    .eq('id', currentUser.id).maybeSingle();
  if (!p) return;
  const me = nav.querySelector('#navMe');
  const name = p.display_name || p.username;
  const color = /^#[0-9a-f]{6}$/i.test(p.theme_primary || p.accent || '') ? (p.theme_primary || p.accent) : '#e8173c';
  me.href = `#/u/${encodeURIComponent(p.username)}`;
  me.style.setProperty('--me', color);
  me.querySelector('.nav-me-av').innerHTML = p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="">` : `<span>${esc(name[0].toUpperCase())}</span>`;
  me.querySelector('.nav-me-txt').innerHTML = `<b>${esc(name)}</b><small>${p.status_text ? `${esc(p.status_emoji || '')} ${esc(p.status_text)}` : `@${esc(p.username)}`}</small>`;
}

export function bindNav(nav) {
  loadMe(nav);
  window.addEventListener('profile-updated', () => loadMe(nav));

  const markActive = () => {
    const h = location.hash || '#/home';
    nav.querySelectorAll('.nav-link').forEach(a => {
      const on = a.getAttribute('href') === h;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  };
  markActive();
  window.addEventListener('hashchange', markActive);

  nav.querySelector('#navSearch').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = e.target.q.value.trim();
    location.hash = q ? `#/search?q=${encodeURIComponent(q)}` : '#/search';
    e.target.q.blur();
  });
}
