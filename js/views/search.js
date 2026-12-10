import { esc } from '../utils.js';
import { card, typeLabel } from './ui.js';

const TYPES = [['', 'Tout'], ['film', 'Films'], ['series', 'Séries'], ['anime', 'Anime'], ['book', 'Livres'], ['music', 'Musique'], ['game', 'Jeux']];
const SCREEN = ['film', 'series', 'anime']; // the kinds TMDB can filter
const DECADES = [['', 'Toutes les époques'], ['d2020', 'Années 2020'], ['d2010', 'Années 2010'], ['d2000', 'Années 2000'], ['d1990', 'Années 1990'], ['d1980', 'Années 1980'], ['old', 'Avant 1980']];
const MINS = [['', 'Toutes les notes'], ['6', '6 et plus'], ['7', '7 et plus'], ['8', '8 et plus']];
const SORTS = [['pop', 'Les plus populaires'], ['top', 'Les mieux notés'], ['new', 'Les plus récents'], ['old', 'Les plus anciens']];
const COUNTRIES = [['', 'Tous les pays'], ['FR', 'France'], ['US', 'États-Unis'], ['GB', 'Royaume-Uni'], ['JP', 'Japon'], ['KR', 'Corée du Sud'], ['ES', 'Espagne'], ['IT', 'Italie'], ['DE', 'Allemagne'], ['IN', 'Inde']];
const KEYS = ['q', 'type', 'genre', 'decade', 'min', 'sort', 'country'];

const readState = () => {
  const p = new URLSearchParams(location.hash.split('?')[1] || '');
  const st = Object.fromEntries(KEYS.map(k => [k, p.get(k) || '']));
  if (!TYPES.some(([t]) => t === st.type)) st.type = '';
  return st;
};
const select = (name, opts, cur, label) => `
  <label class="sf"><span>${label}</span>
    <select name="${name}">${opts.map(([v, l]) => `<option value="${v}"${v === cur ? ' selected' : ''}>${esc(l)}</option>`).join('')}</select>
  </label>`;

export function renderSearch() {
  const st = readState();
  return `
  <div class="sx">
    <header class="sx-head">
      <h1 class="sx-title">Recherche avancée</h1>
      <p class="sx-sub">Cherche un titre, ou explore par genre, époque, note et pays.</p>
    </header>

    <form class="sx-bar" id="sxForm" role="search" autocomplete="off">
      <div class="sx-field">
        <svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
        <input id="searchInput" name="q" type="search" placeholder="Un film, une série, un livre, un album, un jeu…" aria-label="Titre à rechercher" value="${esc(st.q)}">
        <kbd aria-hidden="true">/</kbd>
      </div>

      <div class="sx-types" role="radiogroup" aria-label="Catégorie">
        ${TYPES.map(([t, l]) => `<label class="sx-type"><input type="radio" name="type" value="${t}"${st.type === t ? ' checked' : ''}><span>${l}</span></label>`).join('')}
      </div>

      <div class="sx-filters" id="sxFilters"${SCREEN.includes(st.type) ? '' : ' hidden'}>
        <label class="sf"><span>Genre</span><select name="genre" id="genreSel"><option value="">Tous les genres</option></select></label>
        ${select('decade', DECADES, st.decade, 'Époque')}
        ${select('min', MINS, st.min, 'Note TMDB')}
        ${select('country', COUNTRIES, st.country, 'Pays d’origine')}
        ${select('sort', SORTS, st.sort || 'pop', 'Trier par')}
        <button type="button" class="sx-reset" id="sxReset">Réinitialiser</button>
      </div>
    </form>

    <div class="sx-status" id="sxStatus" aria-live="polite"></div>
    <div id="searchResults"></div>
    <div class="sx-more"><button type="button" class="btn-ghost" id="sxMore" hidden>Afficher plus</button></div>
  </div>`;
}

export function bindSearch(view) {
  const form = view.querySelector('#sxForm');
  const input = form.q;
  const results = view.querySelector('#searchResults');
  const status = view.querySelector('#sxStatus');
  const more = view.querySelector('#sxMore');
  const filters = view.querySelector('#sxFilters');
  const genreSel = view.querySelector('#genreSel');
  let page = 1, run = 0, timer;

  const state = () => Object.fromEntries(KEYS.map(k => [k, (form.elements[k]?.value ?? '').trim()]));
  const skeleton = (n) => `<div class="grid">${'<div class="card card-skel"><div class="card-poster"></div></div>'.repeat(n)}</div>`;
  const grid = (items) => `<div class="grid">${items.map(i => card(i)).join('')}</div>`;

  // Keep the URL shareable without re-routing the page
  const syncUrl = (st) => {
    const p = new URLSearchParams(Object.entries(st).filter(([k, v]) => v && !(k === 'sort' && v === 'pop')));
    history.replaceState(null, '', `#/search${p.size ? `?${p}` : ''}`);
  };

  async function loadGenres(type) {
    if (!SCREEN.includes(type)) return;
    const { genreList } = await import('../api/tmdb.js');
    const cur = readState().genre || genreSel.value;
    const gs = await genreList(type);
    genreSel.innerHTML = `<option value="">Tous les genres</option>${gs.map(([id, n]) => `<option value="${id}"${String(id) === cur ? ' selected' : ''}>${esc(n)}</option>`).join('')}`;
  }

  async function go({ append = false } = {}) {
    const st = state();
    const id = ++run;
    syncUrl(st);
    filters.hidden = !SCREEN.includes(st.type);
    if (!append) { page = 1; results.innerHTML = skeleton(18); status.textContent = ''; more.hidden = true; }
    const api = await import('../api/index.js');
    const tm = await import('../api/tmdb.js');

    // 1. A text query: search, grouped by category when "Tout"
    if (st.q.length >= 2) {
      if (!st.type) {
        const kinds = ['film', 'series', 'anime', 'book', 'music', 'game'];
        const lists = await Promise.all(kinds.map(k => api.search(st.q, k).catch(() => [])));
        if (id !== run) return;
        const groups = kinds.map((k, i) => [k, lists[i].filter(x => x.poster)]).filter(([, l]) => l.length);
        const n = groups.reduce((s, [, l]) => s + l.length, 0);
        status.textContent = n ? `${n} résultat${n > 1 ? 's' : ''} pour « ${st.q} »` : '';
        results.innerHTML = groups.length ? groups.map(([k, l]) => `
          <section class="sx-group">
            <header><h2>${esc(TYPES.find(([t]) => t === k)[1])}</h2><button type="button" class="link-btn" data-only="${k}">Voir seulement ${esc(TYPES.find(([t]) => t === k)[1].toLowerCase())}</button></header>
            ${grid(l.slice(0, 12))}
          </section>`).join('') : empty(st.q);
        results.querySelectorAll('[data-only]').forEach(b => b.onclick = () => { form.querySelector(`[name=type][value="${b.dataset.only}"]`).checked = true; loadGenres(b.dataset.only); go(); });
        return;
      }
      let items = (await api.search(st.q, st.type)).filter(x => x.poster);
      if (id !== run) return;
      // Filters still narrow text results where the data allows it
      const [from, to] = { d2020: [2020, 2029], d2010: [2010, 2019], d2000: [2000, 2009], d1990: [1990, 1999], d1980: [1980, 1989], old: [0, 1979] }[st.decade] || [];
      if (from !== undefined) items = items.filter(i => +i.year >= from && +i.year <= to);
      if (st.min) items = items.filter(i => (i.score || 0) >= +st.min);
      status.textContent = items.length ? `${items.length} résultat${items.length > 1 ? 's' : ''} pour « ${st.q} »` : '';
      results.innerHTML = items.length ? grid(items) : empty(st.q);
      return;
    }

    // 2. No query, a screen category: explore with TMDB filters, page by page
    if (SCREEN.includes(st.type) && tm.hasKey()) {
      const { items, total, pages } = await tm.discover(st.type, { ...st, page });
      if (id !== run) return;
      status.textContent = total ? `${total.toLocaleString('fr-FR')} titres correspondent` : '';
      if (append) results.querySelector('.grid')?.insertAdjacentHTML('beforeend', items.map(i => card(i)).join(''));
      else results.innerHTML = items.length ? grid(items) : `<div class="sx-empty"><b>Aucun titre ne correspond à ces filtres.</b><p>Élargis l’époque ou baisse la note minimale.</p></div>`;
      more.hidden = page >= pages;
      return;
    }

    // 3. No query, other categories: what is popular right now
    const items = st.type === 'book' ? await api.books('daily')
      : st.type === 'music' ? await api.catalog('music')
      : st.type === 'game' ? await api.catalog('game')
      : await tm.list('trending');
    if (id !== run) return;
    status.textContent = st.type ? `${typeLabel(st.type)} populaires en ce moment` : 'Tendances du jour';
    results.innerHTML = grid(items.filter(x => x.poster));
  }

  const empty = (q) => `<div class="sx-empty"><b>Rien trouvé pour « ${esc(q)} ».</b><p>Vérifie l’orthographe, essaie le titre original ou une autre catégorie.</p></div>`;

  input.addEventListener('input', () => { clearTimeout(timer); timer = setTimeout(go, 320); });
  form.addEventListener('submit', (e) => { e.preventDefault(); clearTimeout(timer); go(); });
  form.querySelectorAll('[name=type]').forEach(r => r.addEventListener('change', () => { genreSel.value = ''; loadGenres(r.value); go(); }));
  form.querySelectorAll('select').forEach(s => s.addEventListener('change', () => go()));
  view.querySelector('#sxReset').onclick = () => { ['genre', 'decade', 'min', 'country'].forEach(k => { form.elements[k].value = ''; }); form.sort.value = 'pop'; go(); };
  more.onclick = () => { page++; go({ append: true }); };
  // "/" focuses the search field from anywhere on the page
  const onKey = (e) => {
    if (!document.body.contains(form)) return document.removeEventListener('keydown', onKey);
    if (e.key === '/' && !/input|textarea|select/i.test(document.activeElement.tagName)) { e.preventDefault(); input.focus(); }
  };
  document.addEventListener('keydown', onKey);

  loadGenres(readState().type);
  go();
  if (!readState().q) input.focus({ preventScroll: true });
}
