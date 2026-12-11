// Activity grid: one square per day over the last 53 weeks, Monday on top, like a contributions graph.
// Colour comes from --heat (set by the page), intensity from how many titles were logged that day.
import { esc } from './utils.js';

const key = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
const dayOf = (e) => (e.watched_on || '').slice(0, 10) || key(new Date(e.created_at));

export function heatmap(list) {
  const byDay = new Map();
  for (const e of list) {
    const k = dayOf(e);
    if (k) byDay.set(k, [...(byDay.get(k) || []), e.media_title || '']);
  }
  const today = new Date(); today.setHours(0, 0, 0, 0);
  const start = new Date(today);
  start.setDate(start.getDate() - 52 * 7 - ((today.getDay() + 6) % 7));   // Monday, 52 weeks back
  const days = [];
  for (const d = new Date(start); d <= today; d.setDate(d.getDate() + 1)) days.push(new Date(d));
  const counts = days.map(d => byDay.get(key(d))?.length || 0);
  const max = Math.max(1, ...counts);
  const total = counts.reduce((a, b) => a + b, 0);
  return `
  <figure class="heat">
    <div class="heat-grid" role="img" aria-label="${total} titre${total > 1 ? 's' : ''} consigné${total > 1 ? 's' : ''} sur les 12 derniers mois">
      ${days.map((d, i) => {
        const n = counts[i];
        const titles = byDay.get(key(d)) || [];
        return `<i style="--l:${n ? Math.ceil(n / max * 4) : 0};--c:${Math.floor(i / 7)}" data-d="${d.toLocaleDateString('fr-FR', { day: 'numeric', month: 'long' })}" data-n="${n}"${n ? ` data-t="${esc(titles.slice(0, 2).join(', ') + (titles.length > 2 ? '…' : ''))}"` : ''}></i>`;
      }).join('')}
    </div>
    <figcaption><b>${total.toLocaleString('fr-FR')}</b> titre${total > 1 ? 's' : ''} consigné${total > 1 ? 's' : ''} sur les 12 derniers mois</figcaption>
  </figure>`;
}

// Hover bubble with the day and what was logged
export function bindHeat(root) {
  root.querySelectorAll('.heat-grid').forEach(grid => {
    const tip = document.createElement('div');
    tip.className = 'heat-tip';
    tip.setAttribute('aria-hidden', 'true');
    const [day, what] = [document.createElement('b'), document.createElement('span')];
    tip.append(day, what);
    grid.append(tip);
    grid.addEventListener('pointerover', (e) => {
      const c = e.target.closest('i');
      if (!c) return;
      const n = +c.dataset.n;
      day.textContent = c.dataset.d;
      what.textContent = n ? `${n} titre${n > 1 ? 's' : ''}${c.dataset.t ? ` : ${c.dataset.t}` : ''}` : 'Rien ce jour-là';
      const g = grid.getBoundingClientRect(), r = c.getBoundingClientRect();
      const half = tip.offsetWidth / 2;
      const x = Math.min(Math.max(r.left - g.left + r.width / 2, half), g.width - half);   // stay inside the grid
      const below = r.top - g.top < g.height / 2;                                            // top rows: bubble under the cell
      tip.style.setProperty('--x', `${x}px`);
      tip.style.setProperty('--y', `${below ? r.bottom - g.top : r.top - g.top}px`);
      tip.classList.toggle('below', below);
      tip.classList.add('on');
    });
    grid.addEventListener('pointerleave', () => tip.classList.remove('on'));
  });
}
