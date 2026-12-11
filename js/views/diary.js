// Journal: everything the user logged, with stats, a 12-month activity chart, filters and month groups.
import { currentUser } from '../auth.js';
import { esc, hq } from '../utils.js';

const TYPES = [['', 'Tout'], ['film', 'Films'], ['series', 'Séries'], ['anime', 'Anime'], ['book', 'Livres'], ['music', 'Musique'], ['game', 'Jeux']];
const TYPE_ONE = { film: 'Film', series: 'Série', anime: 'Anime', book: 'Livre', music: 'Album', game: 'Jeu' };
// statuses differ per medium; group them into four buckets for filtering
const BUCKET = { watched: 'done', played: 'done', read: 'done', listened: 'done', watching: 'now', playing: 'now', reading: 'now', listening: 'now', want: 'want', dropped: 'drop' };
const BUCKETS = [['', 'Tous les statuts'], ['done', 'Terminés'], ['now', 'En cours'], ['want', 'À découvrir'], ['drop', 'Abandonnés']];
const STATUS_FR = { watched: 'Vu', watching: 'En cours', want: 'À découvrir', dropped: 'Abandonné', played: 'Joué', playing: 'En cours', read: 'Lu', reading: 'En cours', listened: 'Écouté', listening: 'En cours' };
const SORTS = [['recent', 'Plus récents'], ['old', 'Plus anciens'], ['rating', 'Mieux notés'], ['title', 'Titre A à Z']];

const STAR = '<svg viewBox="-2.5 -2.5 29 29" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';
const mini = (v) => `<span class="mini-stars" style="--v:${+v}" role="img" aria-label="${(+v).toLocaleString('fr-FR')} sur 5"><span>${STAR.repeat(5)}</span><span class="fg">${STAR.repeat(5)}</span></span>`;
const I = {
  heart: '<svg viewBox="0 0 24 24" width="15" height="15" aria-label="Coup de cœur"><path fill="currentColor" d="M12 20.5s-8-4.6-8-10.4A4.6 4.6 0 0 1 12 7a4.6 4.6 0 0 1 8 3.1c0 5.8-8 10.4-8 10.4z"/></svg>',
  review: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linejoin="round" aria-label="Avis écrit"><path d="M4 5h16v11H8l-4 4z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/></svg>',
};

const when = (e) => new Date(e.watched_on || e.created_at);
let rows = [];

export async function renderDiary() {
  const { data } = await window.supabase.from('entries').select('*').eq('user_id', currentUser.id).order('created_at', { ascending: false });
  rows = data || [];
  const year = new Date().getFullYear();
  const rated = rows.filter(e => e.rating);
  const avg = rated.length ? (rated.reduce((s, e) => s + +e.rating, 0) / rated.length).toLocaleString('fr-FR', { maximumFractionDigits: 1 }) : '–';
  const count = (t) => rows.filter(e => !t || e.media_type === t).length;

  // last 12 months, oldest first
  const now = new Date();
  const months = Array.from({ length: 12 }, (_, k) => new Date(now.getFullYear(), now.getMonth() - 11 + k, 1));
  const perMonth = months.map(m => rows.filter(e => { const d = when(e); return d.getFullYear() === m.getFullYear() && d.getMonth() === m.getMonth(); }).length);
  const peak = Math.max(1, ...perMonth);

  return `
  <div class="dy">
    <header class="dy-head">
      <div>
        <h1 class="dy-title">Mon journal</h1>
        <p class="dy-sub">${rows.length ? `${rows.length} titre${rows.length > 1 ? 's' : ''} consigné${rows.length > 1 ? 's' : ''}, dont ${rows.filter(e => when(e).getFullYear() === year).length} en ${year}.` : 'Tout ce que tu regardes, lis, écoutes et joues, au même endroit.'}</p>
      </div>
      ${rows.length ? `
      <dl class="dy-stats">
        <div><dt>Note moyenne</dt><dd>${avg}</dd></div>
        <div><dt>Avis écrits</dt><dd>${rows.filter(e => e.review).length}</dd></div>
        <div><dt>Coups de cœur</dt><dd>${rows.filter(e => e.liked).length}</dd></div>
        <div><dt>À découvrir</dt><dd>${rows.filter(e => e.status === 'want').length}</dd></div>
      </dl>` : ''}
    </header>

    ${rows.length ? `
    <section class="dy-chart" aria-label="Titres consignés par mois, sur 12 mois">
      ${months.map((m, k) => `
        <div class="dy-bar${k === 11 ? ' is-now' : ''}${perMonth[k] ? '' : ' is-zero'}" title="${perMonth[k]} en ${m.toLocaleString('fr-FR', { month: 'long', year: 'numeric' })}">
          <i style="--h:${perMonth[k] / peak}"></i><span>${m.toLocaleString('fr-FR', { month: 'short' }).replace('.', '')}</span>
        </div>`).join('')}
    </section>

    <form class="dy-bar-tools" id="dyTools">
      <div class="dy-types" role="radiogroup" aria-label="Type">
        ${TYPES.filter(([t]) => !t || count(t)).map(([t, l], k) => `<label><input type="radio" name="type" value="${t}"${k ? '' : ' checked'}><span>${l}<small>${count(t)}</small></span></label>`).join('')}
      </div>
      <div class="dy-filters">
        <label class="dy-find"><svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><circle cx="11" cy="11" r="7"/><path d="m20 20-3.5-3.5"/></svg>
          <input type="search" name="q" placeholder="Filtrer par titre" aria-label="Filtrer par titre" autocomplete="off"></label>
        <label class="sf dy-sf"><select name="status" aria-label="Statut">${BUCKETS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
        <label class="sf dy-sf"><select name="sort" aria-label="Trier">${SORTS.map(([v, l]) => `<option value="${v}">${l}</option>`).join('')}</select></label>
      </div>
    </form>
    <div id="dyList"></div>` : `
    <div class="dy-empty">
      <p>Ton journal est vide. Ouvre la fiche d’un film, d’une série, d’un livre ou d’un jeu et donne ton verdict : il apparaîtra ici.</p>
      <a class="btn-main" href="#/search">Chercher un titre</a>
    </div>`}
  </div>`;
}

function rowHtml(e) {
  const d = when(e);
  return `
    <li class="dy-row" data-id="${esc(e.id)}">
      <time class="dy-day" datetime="${d.toISOString().slice(0, 10)}"><b>${d.getDate()}</b><small>${d.toLocaleString('fr-FR', { weekday: 'short' }).replace('.', '')}</small></time>
      <a class="dy-link" href="#/m/${esc(e.media_type)}/${esc(e.media_id)}">
        ${e.media_poster ? `<img src="${esc(hq(e.media_poster, 'w342'))}" alt="" loading="lazy">` : '<span class="dy-noposter"></span>'}
        <span class="dy-info">
          <b>${esc(e.media_title)}</b>
          <small><span class="dy-type dy-t-${esc(e.media_type)}">${esc(TYPE_ONE[e.media_type] || e.media_type)}</span>${e.status ? `<span>${esc(STATUS_FR[e.status] || e.status)}</span>` : ''}</small>
          ${e.review ? `<span class="dy-review${e.spoiler ? ' is-spoiler' : ''}">${esc(e.review)}</span>` : ''}
        </span>
      </a>
      <span class="dy-marks">${e.rating ? mini(e.rating) : '<span class="dy-norate">Pas de note</span>'}${e.liked ? `<i class="dy-heart">${I.heart}</i>` : ''}${e.review ? `<i class="dy-rv">${I.review}</i>` : ''}</span>
      <button type="button" class="dy-del" data-del="${esc(e.id)}" aria-label="Retirer ${esc(e.media_title)} du journal">${I.trash}<span>Retirer</span></button>
    </li>`;
}

function listHtml({ type, q, status, sort }) {
  const needle = q.trim().toLocaleLowerCase('fr');
  let list = rows.filter(e => (!type || e.media_type === type) && (!status || BUCKET[e.status] === status) && (!needle || (e.media_title || '').toLocaleLowerCase('fr').includes(needle)));
  if (!list.length) return '<p class="dy-none">Aucun titre ne correspond à ces filtres.</p>';
  if (sort === 'rating' || sort === 'title') {
    list = [...list].sort(sort === 'title' ? (a, b) => a.media_title.localeCompare(b.media_title, 'fr') : (a, b) => (+b.rating || 0) - (+a.rating || 0));
    return `<ul class="dy-rows">${list.map(rowHtml).join('')}</ul>`;
  }
  list = [...list].sort((a, b) => (when(b) - when(a)) * (sort === 'old' ? -1 : 1));
  const groups = new Map();
  for (const e of list) {
    const key = when(e).toLocaleString('fr-FR', { month: 'long', year: 'numeric' });
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key).push(e);
  }
  return [...groups].map(([month, items]) => `
    <section class="dy-month">
      <h2><span>${esc(month)}</span><small>${items.length}</small></h2>
      <ul class="dy-rows">${items.map(rowHtml).join('')}</ul>
    </section>`).join('');
}

export function bindDiary(view) {
  const form = view.querySelector('#dyTools');
  const out = view.querySelector('#dyList');
  if (!form) return;
  const draw = () => { out.innerHTML = listHtml(Object.fromEntries(new FormData(form))); };
  form.addEventListener('input', draw);
  form.addEventListener('submit', (e) => e.preventDefault());
  draw();

  // Two-step removal: first click arms the button, second click deletes
  out.addEventListener('click', async (e) => {
    const btn = e.target.closest('[data-del]');
    if (!btn) return;
    if (!btn.classList.contains('is-armed')) {
      out.querySelectorAll('.is-armed').forEach(b => { b.classList.remove('is-armed'); b.querySelector('span').textContent = 'Retirer'; });
      btn.classList.add('is-armed');
      btn.querySelector('span').textContent = 'Confirmer';
      return;
    }
    btn.disabled = true;
    const { error } = await window.supabase.from('entries').delete().eq('id', btn.dataset.del);
    if (error) { btn.disabled = false; btn.querySelector('span').textContent = 'Échec, réessayer'; return; }
    rows = rows.filter(r => String(r.id) !== btn.dataset.del);
    const li = btn.closest('.dy-row');
    li.classList.add('is-gone');
    setTimeout(draw, 260);
  });
}
