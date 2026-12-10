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
  arrow: '<svg viewBox="0 0 24 24" width="14" height="14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 12h14M13 6l6 6-6 6"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7l10 10M17 8v9H8"/></svg>',
};

export function renderNav() {
  const name = currentUser?.user_metadata?.username || currentUser?.email?.split('@')[0] || 'Profil';
  return `
  <header class="nav">
    <div class="nav-top"><div class="nav-in">
      <a class="nav-logo" href="#/home" aria-label="Rewind, accueil">
        <svg viewBox="0 0 28 18" width="24" height="16" aria-hidden="true"><path d="M13 1 1 9l12 8z" fill="currentColor"/><path d="M27 1 15 9l12 8z" fill="currentColor" opacity=".5"/></svg>
        <span>Rewind</span>
      </a>
      <div class="nav-actions">
        <form class="nav-search" role="search" id="navSearch">
          ${ICON.search}
          <input name="q" type="search" placeholder="Rechercher un titre" aria-label="Rechercher un titre" autocomplete="off">
        </form>
        <a class="pill" href="#/diary">${ICON.diary}<span>Journal</span></a>
        <a class="pill pill-red" href="#/me"><span>@${esc(name)}</span>${ICON.arrow}</a>
      </div>
    </div></div>
    <nav class="nav-tabs" aria-label="Catégories"><div class="nav-in">
      ${TABS.map(([href, label]) => `<a href="${href}" class="nav-link">${label}</a>`).join('')}
      <a href="#/search" class="nav-aside">Recherche avancée ${ICON.down}</a>
    </div></nav>
  </header>`;
}

export function bindNav(nav) {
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
