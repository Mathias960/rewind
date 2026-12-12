import { currentUser } from '../auth.js';
import { esc } from '../utils.js';

const TABS = [
  ['#/home', 'Accueil'],
  ['#/catalog?type=film', 'Films'],
  ['#/catalog?type=series', 'Séries'],
  ['#/catalog?type=anime', 'Anime'],
  ['#/catalog?type=book', 'Livres'],
  ['#/catalog?type=music', 'Musique'],
  ['#/catalog?type=game', 'Jeux'],
];

const ICON = {
  search: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>',
  diary: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M5 4h11a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z"/><path d="M5 17a3 3 0 0 1 3-3h11"/></svg>',
  down: '<svg viewBox="0 0 24 24" width="13" height="13" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M7 7l10 10M17 8v9H8"/></svg>',
};

export function renderNav() {
  const name = currentUser?.user_metadata?.username || currentUser?.email?.split('@')[0] || 'Profil';
  const tabs = TABS.map(([href, label]) => `<a href="${href}" class="nv-link">${label}</a>`).join('') + '<i class="nv-ind" aria-hidden="true"></i>';
  return `
  <header class="nav">
    <div class="nv-main">
      <a class="nv-logo" href="#/home" aria-label="Rewind, accueil">Rewind</a>
      <nav class="nv-tabs" aria-label="Catégories">${tabs}</nav>
      <div class="nv-right">
        <form class="nv-search" role="search" id="navSearch">
          ${ICON.search}
          <input name="q" type="search" placeholder="Rechercher un titre" aria-label="Rechercher un titre" autocomplete="off">
          <kbd class="nv-kbd" aria-hidden="true">/</kbd>
        </form>
        <a class="nv-btn" href="#/diary" data-match="#/diary">${ICON.diary}<span>Journal</span></a>
        <a class="nv-me" href="#/me" id="navMe" aria-label="Mon profil">
          <span class="nv-me-av"><span>${esc(name[0].toUpperCase())}</span></span>
          <span class="nv-me-txt"><b>${esc(name)}</b><small>Mon profil</small></span>
        </a>
      </div>
    </div>
    <div class="nv-sub">
      <nav class="nv-tabs" aria-label="Catégories">${tabs}</nav>
    </div>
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
  me.title = `${name} (@${p.username})`;
  me.setAttribute('aria-label', `Mon profil : ${name}`);
  me.style.setProperty('--me', color);
  me.querySelector('.nv-me-av').innerHTML = p.avatar_url ? `<img src="${esc(p.avatar_url)}" alt="">` : `<span>${esc(name[0].toUpperCase())}</span>`;
  me.querySelector('.nv-me-txt').innerHTML = `<b>${esc(name)}</b><small>${p.status_text ? `${esc(p.status_emoji || '')} ${esc(p.status_text)}` : `@${esc(p.username)}`}</small>`;
}

export function bindNav(nav) {
  loadMe(nav);
  // the pill turns more solid once the page scrolls under it
  const solid = () => nav.classList.toggle('scrolled', scrollY > 24);
  addEventListener('scroll', solid, { passive: true });
  solid();
  window.addEventListener('profile-updated', () => loadMe(nav));

  const markActive = () => {
    const h = location.hash || '#/home';
    nav.querySelectorAll('.nv-link, .nv-btn').forEach(a => {
      const on = a.getAttribute('href') === h || h.startsWith(`${a.getAttribute('href')}?`);
      a.classList.toggle('active', on);
      if (on) a.setAttribute('aria-current', 'page'); else a.removeAttribute('aria-current');
    });
  };
  // the marker under the current tab is placed once the page is in place: the page transition
  // (js/motion.js) then carries it from the old tab to the new one
  const place = () => nav.querySelectorAll('.nv-tabs').forEach(t => {
    const a = t.querySelector('.nv-link.active'), ind = t.querySelector('.nv-ind');
    ind.hidden = !a;
    if (a) Object.assign(ind.style, { left: `${a.offsetLeft}px`, width: `${a.offsetWidth}px` });
  });
  const sync = () => { markActive(); place(); };
  sync();
  window.addEventListener('route-rendered', sync);
  window.addEventListener('resize', place);

  nav.querySelector('#navSearch').addEventListener('submit', (e) => {
    e.preventDefault();
    const q = e.target.q.value.trim();
    location.hash = q ? `#/search?q=${encodeURIComponent(q)}` : '#/search';
    e.target.q.blur();
  });
  // "/" jumps to the search field (the search page has its own field)
  document.addEventListener('keydown', (e) => {
    if (e.key !== '/' || e.ctrlKey || e.metaKey || location.hash.startsWith('#/search')) return;
    if (e.target.closest?.('input, textarea, select, [contenteditable], dialog')) return;
    e.preventDefault();
    nav.querySelector('#navSearch input').focus();
  });
}
