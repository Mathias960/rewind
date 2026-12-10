import { list, genreOfDay } from '../api/tmdb.js';
import { esc, hq } from '../utils.js';
import { hero, rail } from './ui.js';

export async function renderHome() {
  const [heroItems, { data: entries }] = await Promise.all([
    list('trending'),
    window.supabase
      .from('entries')
      .select('*, profiles(username)')
      .order('created_at', { ascending: false })
      .limit(12),
  ]);

  return `
  ${await hero(heroItems, 'Tendance aujourd’hui')}
  <div class="shelves">
    ${rail('Top 10 des films cette semaine', 'list:trending-film', { top10: true })}
    ${rail(`Le genre du jour : ${genreOfDay()[1]}`, 'list:genre-day', { sub: 'Un nouveau genre chaque jour' })}
    ${rail('En ce moment au cinéma', 'list:now-playing')}
    ${rail('Les séries dont tout le monde parle', 'list:trending-series')}
    ${rail('Anime populaires', 'list:popular-anime')}
    ${rail('Les jeux les plus joués', 'games:top', { sub: 'Classement Steam, mis à jour chaque jour' })}
    ${rail('Les albums les plus écoutés', 'music:chart', { sub: 'Classement Deezer du jour' })}
    ${rail('Pépites du jour', 'list:gems', { sub: 'Des films très bien notés, une sélection différente chaque jour' })}
    ${rail('Les livres du moment', 'books:daily', { sub: 'Les plus consultés aujourd’hui' })}
    ${rail('Oscar du meilleur film', 'award:oscar', { sub: 'Les derniers lauréats, du plus récent au plus ancien' })}
    ${rail('Séries coréennes', 'list:korean')}
    ${rail('Palme d’or', 'award:palme', { sub: 'Les derniers films primés à Cannes' })}
    ${rail('Nouveautés musicales', 'music:releases')}
    ${rail('Bientôt en salle', 'list:upcoming', { showDate: true })}
    ${activity(entries || [])}
  </div>`;
}

function activity(entries) {
  if (!entries.length) {
    return `
    <section class="activity-empty">
      <h2 class="rail-title">Personne n’a encore rien noté</h2>
      <p>Ouvre la fiche d’un film ou d’une série et donne ta note. Elle apparaîtra ici pour toute la communauté.</p>
    </section>`;
  }
  return `
  <section class="activity">
    <h2 class="rail-title">Activité de la communauté</h2>
    <ul class="activity-list">
      ${entries.map(e => `
      <li class="activity-item">
        <a href="#/m/${esc(e.media_type)}/${esc(e.media_id)}" class="activity-poster">
          ${e.media_poster ? `<img src="${esc(hq(e.media_poster, 'w342'))}" alt="" loading="lazy">` : ''}
        </a>
        <div>
          <p><a class="activity-user" href="#/u/${esc(e.profiles?.username || '')}">@${esc(e.profiles?.username || '?')}</a>
          ${esc(verb(e.status))} <a class="activity-title" href="#/m/${esc(e.media_type)}/${esc(e.media_id)}">${esc(e.media_title)}</a></p>
          ${e.rating ? `<p class="activity-stars" aria-label="${e.rating} sur 5">${'★'.repeat(Math.round(e.rating))}<span>${'★'.repeat(5 - Math.round(e.rating))}</span></p>` : ''}
          ${e.review ? `<p class="activity-review">${esc(e.review.slice(0, 180))}${e.review.length > 180 ? '…' : ''}</p>` : ''}
          <p class="activity-when">${timeAgo(e.created_at)}</p>
        </div>
      </li>`).join('')}
    </ul>
  </section>`;
}

const VERBS = { watched: 'a vu', watching: 'regarde', want: 'veut voir', dropped: 'a abandonné', playing: 'joue à', played: 'a joué à', reading: 'lit', read: 'a lu', listening: 'écoute', listened: 'a écouté' };
const verb = (s) => VERBS[s] || 'a noté';

export function timeAgo(iso) {
  const m = Math.floor((Date.now() - new Date(iso).getTime()) / 60000);
  if (m < 1) return 'à l’instant';
  if (m < 60) return `il y a ${m} min`;
  const h = Math.floor(m / 60);
  if (h < 24) return `il y a ${h} h`;
  const d = Math.floor(h / 24);
  return `il y a ${d} jour${d > 1 ? 's' : ''}`;
}
