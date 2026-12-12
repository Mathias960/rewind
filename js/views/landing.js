import { esc } from '../utils.js';

// Landing: the pitch and the forms on the left, a page of journal on the right that shows
// what Rewind is, filled with today's trending titles dated back from today.
const STAR = '<svg viewBox="-2.5 -2.5 29 29" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';
const stars = (v) => `<span class="mini-stars" style="--v:${v}" role="img" aria-label="${v.toLocaleString('fr-FR')} sur 5"><span>${STAR.repeat(5)}</span><span class="fg">${STAR.repeat(5)}</span></span>`;
const KIND = { film: 'Film', series: 'Série', anime: 'Anime' };
const BACK = [0, 1, 1, 3, 4, 6, 8];   // days before today, one per line

export function renderLanding() {
  const today = new Date();
  const month = today.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return `
  <div class="lp">
    <header class="lp-top"><span class="lp-mark">Rewind</span></header>

    <section class="lp-copy">
      <h1 class="lp-title">Garde une trace de tout ce que tu regardes, lis, écoutes et joues.</h1>
      <p class="lp-sub">Films, séries, anime, livres, albums et jeux, notés au jour le jour dans ton journal. Gratuit.</p>

      <div class="lp-auth">
        <div class="auth-tabs" role="tablist">
          <button class="auth-tab active" data-tab="loginPanel" role="tab">Se connecter</button>
          <button class="auth-tab" data-tab="registerPanel" role="tab">Créer un compte</button>
        </div>

        <div id="loginPanel" class="auth-panel">
          <form id="loginForm" class="auth-form" autocomplete="on">
            <label class="float"><input name="email" type="email" placeholder=" " required autocomplete="email"><span>E-mail</span></label>
            <label class="float"><input name="password" type="password" placeholder=" " required autocomplete="current-password"><span>Mot de passe</span></label>
            <button type="submit">Se connecter</button>
            <p id="loginErr" class="form-msg" role="alert"></p>
          </form>
        </div>

        <div id="registerPanel" class="auth-panel" hidden>
          <form id="registerForm" class="auth-form" autocomplete="on">
            <label class="float"><input name="username" type="text" placeholder=" " required pattern="[a-z0-9_]{2,24}" title="2 à 24 caractères : lettres, chiffres ou _" oninput="this.value=this.value.toLowerCase().replace(/[^a-z0-9_]/g,'')"><span>Pseudo</span></label>
            <label class="float"><input name="email" type="email" placeholder=" " required autocomplete="email"><span>E-mail</span></label>
            <label class="float"><input name="password" type="password" placeholder=" " required minlength="8" autocomplete="new-password"><span>Mot de passe (8 caractères minimum)</span></label>
            <button type="submit">Créer mon compte</button>
            <p id="registerErr" class="form-msg" role="alert"></p>
          </form>
        </div>
      </div>
    </section>

    <aside class="lp-diary" aria-label="Exemple de journal">
      <p class="lp-month">${esc(month[0].toUpperCase() + month.slice(1))}</p>
      <ol class="lp-log">${BACK.map(() => '<li class="lp-row is-empty"><span></span></li>').join('')}</ol>
    </aside>
  </div>`;
}

// Fill the journal with today's trending titles, newest first
export async function hydrateLanding(view) {
  const { list } = await import('../api/tmdb.js');
  const items = (await list('trending')).filter(i => i.poster && i.score).slice(0, BACK.length);
  const log = view.querySelector('.lp-log');
  if (!log || items.length < 4) return;
  const now = Date.now();
  log.innerHTML = items.map((it, k) => {
    const day = new Date(now - BACK[k] * 864e5);
    const same = k && BACK[k] === BACK[k - 1];
    const v = Math.max(1, Math.min(5, Math.round(it.score) / 2));
    return `<li class="lp-row" style="--i:${k}">
      <time datetime="${day.toISOString().slice(0, 10)}"${same ? ' class="same"' : ''}><b>${day.getDate()}</b><small>${day.toLocaleDateString('fr-FR', { weekday: 'short' })}</small></time>
      <img src="${esc(it.poster.replace(/\/w\d+\//, '/w185/'))}" alt="">
      <span class="lp-t"><b>${esc(it.title)}</b><small>${KIND[it.type] || 'Film'}${it.year ? `, ${esc(it.year)}` : ''}</small></span>
      ${stars(v)}
    </li>`;
  }).join('');
}
