import { currentUser } from '../auth.js';
import { esc, hq } from '../utils.js';

export async function renderDiary() {
  const { data: entries } = await window.supabase
    .from('entries')
    .select('*')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });

  const grouped = groupByMonth(entries || []);

  return `
  <div class="diary-wrap">
    <div class="page-head"><h1 class="page-title">Mon journal</h1></div>
    ${Object.keys(grouped).length === 0 ? '<p class="muted">Ton journal est vide. <a href="#/search">Cherche un titre</a> et donne-lui une note.</p>' : ''}
    ${Object.entries(grouped).map(([month, items]) => `
      <div class="diary-month">
        <h3 class="diary-month-title">${month}</h3>
        <div class="diary-rows">
          ${items.map(e => `
            <div class="diary-row">
              <a href="#/m/${esc(e.media_type)}/${esc(e.media_id)}" class="diary-row-link">
                ${e.media_poster ? `<img class="diary-thumb" src="${esc(hq(e.media_poster, 'w342'))}" alt="" loading="lazy">` : '<div class="diary-thumb-empty"></div>'}
                <div class="diary-info">
                  <span class="diary-title">${esc(e.media_title)}</span>
                  <span class="diary-type">${esc(TYPE_FR[e.media_type] || e.media_type)}${e.rating ? '  ' + '★'.repeat(Math.round(e.rating)) : ''}</span>
                </div>
              </a>
              <div class="diary-right">
                <span class="diary-status">${esc(STATUS_FR[e.status] || '')}</span>
                <button class="diary-delete" data-id="${esc(e.id)}" title="Supprimer" aria-label="Supprimer ${esc(e.media_title)} du journal">✕</button>
              </div>
            </div>`).join('')}
        </div>
      </div>`).join('')}
  </div>`;
}

function groupByMonth(entries) {
  const out = {};
  for (const e of entries) {
    const d = new Date(e.created_at);
    const key = d.toLocaleString('fr-FR', { month: 'long', year: 'numeric' });
    (out[key] = out[key] || []).push(e);
  }
  return out;
}

const TYPE_FR = { film: 'Film', series: 'Série', anime: 'Anime', book: 'Livre', music: 'Album', game: 'Jeu' };
const STATUS_FR = { watched: 'Vu', watching: 'En cours', want: 'À voir', dropped: 'Abandonné', played: 'Joué', playing: 'En cours', read: 'Lu', reading: 'En cours', listened: 'Écouté', listening: 'En cours' };
