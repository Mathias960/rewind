import { esc } from '../utils.js';

// Landing: the pitch and the forms on the left, a page of journal on the right that shows
// what Rewind is, filled with today's trending titles dated back from today.
const STAR = '<svg viewBox="-2.5 -2.5 29 29" aria-hidden="true"><path d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>';
const stars = (v) => `<span class="mini-stars" style="--v:${v}" role="img" aria-label="${v.toLocaleString('fr-FR')} sur 5"><span>${STAR.repeat(5)}</span><span class="fg">${STAR.repeat(5)}</span></span>`;
const KIND = { film: 'Film', series: 'Série', anime: 'Anime' };
const BACK = [0, 1, 1, 3, 4, 6, 8];   // days before today, one per line
const TITLE = 'Garde une trace de tout ce que tu regardes, lis, écoutes et joues.';
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

export function renderLanding() {
  const today = new Date();
  const month = today.toLocaleDateString('fr-FR', { month: 'long', year: 'numeric' });
  return `
  <div class="lp">
    <header class="lp-top"><span class="lp-mark">Rewind</span></header>

    <section class="lp-copy">
      <h1 class="lp-title" aria-label="${TITLE}">${TITLE.split(' ').map((w, k) => `<span class="w" aria-hidden="true"><i style="--k:${k}">${w}</i></span>`).join(' ')}</h1>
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

    <div class="lp-glow" aria-hidden="true"></div>
    <aside class="lp-diary" aria-label="Exemple de journal">
      <p class="lp-month">${esc(month[0].toUpperCase() + month.slice(1))}</p>
      <ol class="lp-log">${BACK.map(() => '<li class="lp-row is-empty"><span></span></li>').join('')}</ol>
    </aside>
  </div>`;
}

const row = (it, day, k) => {
  const v = Math.max(1, Math.min(5, Math.round(it.score) / 2));
  return `<li class="lp-row" style="--i:${k}" data-day="${day.toDateString()}">
    <time datetime="${day.toISOString().slice(0, 10)}"><b>${day.getDate()}</b><small>${day.toLocaleDateString('fr-FR', { weekday: 'short' })}</small></time>
    <img src="${esc(it.poster.replace(/\/w\d+\//, '/w185/'))}" alt="">
    <span class="lp-t"><b>${esc(it.title)}</b><small>${KIND[it.type] || 'Film'}${it.year ? `, ${esc(it.year)}` : ''}</small></span>
    ${stars(v)}
  </li>`;
};
// each line keeps the date of its place in the journal (the list moves, the dates stay)
function redate(log) {
  [...log.children].slice(0, BACK.length).forEach((li, k) => {
    const day = new Date(Date.now() - BACK[k] * 864e5);
    li.dataset.day = day.toDateString();
    const t = li.querySelector('time');
    t.setAttribute('datetime', day.toISOString().slice(0, 10));
    t.querySelector('b').textContent = day.getDate();
    t.querySelector('small').textContent = day.toLocaleDateString('fr-FR', { weekday: 'short' });
  });
}
// a row repeats the date of the row above it: hide its date
const marks = (log) => [...log.children].forEach((li, k, all) => li.querySelector('time')?.classList.toggle('same', k > 0 && all[k - 1].dataset.day === li.dataset.day));

// Fill the journal with today's trending titles, then keep logging new ones at the top
export async function hydrateLanding(view) {
  const { list } = await import('../api/tmdb.js');
  const items = (await list('trending')).filter(i => i.poster && i.score);
  const log = view.querySelector('.lp-log'), glow = view.querySelector('.lp-glow');
  if (!log || items.length < BACK.length) return;
  const now = Date.now();
  log.innerHTML = items.slice(0, BACK.length).map((it, k) => row(it, new Date(now - BACK[k] * 864e5), k)).join('');
  marks(log);
  const ambient = (it) => {
    if (!glow || !it.backdrop) return;
    const img = new Image();
    img.src = it.backdrop.replace(/\/(w\d+|original)\//, '/w780/');
    img.onload = () => { glow.style.setProperty('--bg', `url("${img.src}")`); glow.classList.remove('on'); void glow.offsetWidth; glow.classList.add('on'); };
  };
  ambient(items[0]);
  bindTilt(view);
  if (calm()) return;

  // live: every few seconds a new title is logged at the top, the oldest line leaves
  let next = BACK.length;
  const tick = () => {
    if (!log.isConnected) return clearInterval(timer);
    if (document.hidden) return;
    const it = items[next++ % items.length];
    log.insertAdjacentHTML('afterbegin', row(it, new Date(), 0));
    const li = log.firstElementChild;
    li.classList.add('is-new');
    setTimeout(() => li.classList.add('was-new'), 1600);
    // never more than one line on its way out, whatever the animations did
    while (log.children.length > BACK.length + 1) log.lastElementChild.remove();
    redate(log); marks(log);
    const h = li.offsetHeight;
    li.animate([{ height: '0px', opacity: 0, paddingTop: '0px', paddingBottom: '0px', filter: 'blur(6px)' }, { height: `${h}px`, opacity: 1, filter: 'blur(0)' }],
      { duration: 650, easing: 'cubic-bezier(.2,.8,.2,1)' });
    li.querySelector('img').animate([{ transform: 'rotateY(90deg) scale(.8)' }, { transform: 'none' }], { duration: 700, delay: 120, easing: 'cubic-bezier(.2,.8,.2,1)', fill: 'backwards' });
    const last = log.lastElementChild;
    last.animate([{ opacity: 1, height: `${last.offsetHeight}px` }, { opacity: 0, height: '0px', paddingTop: '0px', paddingBottom: '0px' }], { duration: 500, easing: 'ease-in', fill: 'forwards' });
    setTimeout(() => last.remove(), 520);
    ambient(it);
  };
  const timer = setInterval(tick, 3600);
}

// the journal leans slightly towards the pointer
function bindTilt(view) {
  const d = view.querySelector('.lp-diary');
  if (!d || calm() || !matchMedia('(pointer: fine)').matches) return;
  let raf = 0;
  view.querySelector('.lp').addEventListener('pointermove', (e) => {
    if (raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = d.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / r.width));
      const y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / r.height));
      d.style.transform = `perspective(1200px) rotateY(${x * 5}deg) rotateX(${-y * 4}deg)`;
      d.style.setProperty('--gx', `${(x + 1) * 50}%`); d.style.setProperty('--gy', `${(y + 1) * 50}%`);
    });
  });
  view.querySelector('.lp').addEventListener('pointerleave', () => { d.style.transform = ''; });
}
