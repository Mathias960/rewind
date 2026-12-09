import { currentUser } from '../auth.js';
import { esc } from '../utils.js';

export async function renderDiary() {
  const { data: entries } = await window.supabase
    .from('entries')
    .select('*')
    .eq('user_id', currentUser.id)
    .order('created_at', { ascending: false });

  const grouped = groupByMonth(entries || []);

  return `
  <div class="diary-wrap">
    <h2>Your diary</h2>
    ${Object.keys(grouped).length === 0 ? '<p class="muted">Nothing logged yet. <a href="#/search">Log something</a>.</p>' : ''}
    ${Object.entries(grouped).map(([month, items]) => `
      <div class="diary-month">
        <h3 class="diary-month-title">${month}</h3>
        <div class="diary-rows">
          ${items.map(e => `
            <div class="diary-row">
              <a href="#/m/${esc(e.media_type)}/${esc(e.media_id)}" class="diary-row-link">
                ${e.media_poster ? `<img class="diary-thumb" src="${esc(e.media_poster)}" alt="" loading="lazy">` : '<div class="diary-thumb-empty"></div>'}
                <div class="diary-info">
                  <span class="diary-title">${esc(e.media_title)}</span>
                  <span class="diary-type">${esc(e.media_type)}${e.rating ? ' · ' + '★'.repeat(Math.round(e.rating)) : ''}</span>
                </div>
              </a>
              <div class="diary-right">
                <span class="diary-status">${esc(e.status || '')}</span>
                <button class="diary-delete" data-id="${esc(e.id)}" title="Delete">✕</button>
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
    const key = d.toLocaleString('en', { month: 'long', year: 'numeric' });
    (out[key] = out[key] || []).push(e);
  }
  return out;
}
