import { currentUser } from '../auth.js';
import { esc } from '../utils.js';

const LINKS = [
  ['#/home', 'Accueil'],
  ['#/catalog?type=film', 'Films'],
  ['#/catalog?type=series', 'Séries'],
  ['#/catalog?type=anime', 'Anime'],
  ['#/catalog?type=book', 'Livres'],
  ['#/catalog?type=music', 'Musique'],
  ['#/diary', 'Journal'],
];

export function renderNav() {
  const name = currentUser?.user_metadata?.username || currentUser?.email || '?';
  return `
  <nav class="nav" aria-label="Navigation principale">
    <a class="nav-logo" href="#/home" aria-label="Rewind, accueil">
      <svg viewBox="0 0 28 18" width="28" height="18" aria-hidden="true"><path d="M13 1 1 9l12 8z" fill="currentColor"/><path d="M27 1 15 9l12 8z" fill="currentColor" opacity=".55"/></svg>
      <span>Rewind</span>
    </a>
    <div class="nav-links">
      ${LINKS.map(([href, label]) => `<a href="${href}" class="nav-link">${label}</a>`).join('')}
    </div>
    <form class="nav-search" role="search" id="navSearch">
      <svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
      <input name="q" type="search" placeholder="Rechercher un titre" aria-label="Rechercher un titre" autocomplete="off">
    </form>
    <details class="nav-user">
      <summary aria-label="Mon compte"><span class="nav-avatar">${esc(name[0].toUpperCase())}</span></summary>
      <div class="nav-menu">
        <p class="nav-menu-name">@${esc(name)}</p>
        <a href="#/me">Mon profil</a>
        <a href="#/diary">Mon journal</a>
        <button type="button" id="navSignOut">Se déconnecter</button>
      </div>
    </details>
  </nav>`;
}

export function bindNav(nav) {
  const markActive = () => {
    const h = location.hash || '#/home';
    nav.querySelectorAll('.nav-link').forEach(a => {
      const on = a.getAttribute('href') === h;
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
    nav.querySelector('.nav-user').open = false;
  };
  markActive();
  window.addEventListener('hashchange', markActive);

  const onScroll = () => nav.classList.toggle('scrolled', scrollY > 40);
  onScroll();
  window.addEventListener('scroll', onScroll, { passive: true });

  nav.querySelector('#navSearch').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = e.target.q.value.trim();
    location.hash = q ? `#/search?q=${encodeURIComponent(q)}` : '#/search';
    e.target.q.blur();
  });

  nav.querySelector('#navSignOut').onclick = async () => {
    const { signOut } = await import('../auth.js');
    await signOut();
  };

  document.addEventListener('click', (e) => {
    const d = nav.querySelector('.nav-user');
    if (d.open && !d.contains(e.target)) d.open = false;
  });
}
