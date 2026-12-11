import { esc, hq } from '../utils.js';
import { list, awardWinners } from '../api/tmdb.js';
import { catalog } from '../api/index.js';

const TYPE_LABEL = { film: 'Film', series: 'Série', anime: 'Anime', book: 'Livre', music: 'Album', game: 'Jeu' };
export const typeLabel = (t) => TYPE_LABEL[t] || t;

export function scoreTier(s) { return s >= 7.5 ? 'hi' : s >= 6 ? 'mid' : 'lo'; }
export function scoreBadge(s) {
  return s ? `<span class="score score-${scoreTier(s)}" title="Note TMDB : ${s.toFixed(1)} sur 10"><svg viewBox="0 0 24 24" width="11" height="11" aria-hidden="true"><path fill="currentColor" d="M12 2.5l2.9 6 6.6.8-4.9 4.5 1.3 6.5L12 17l-5.9 3.3 1.3-6.5L2.5 9.3l6.6-.8z"/></svg>${s.toFixed(1)}</span>` : '';
}

const fmtDate = (d) => new Date(d).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });

export function card(item, { rank, showDate } = {}) {
  const href = `#/m/${esc(item.type)}/${esc(String(item.id))}`;
  // Top 10 with artwork: wide backdrop card, giant numeral overlaid
  if (rank && item.backdrop) {
    return `
    <a href="${href}" class="ct" data-type="${esc(item.type)}">
      <div class="ct-img"><img src="${esc(hq(item.backdrop, 'original'))}" alt="" loading="lazy" decoding="async"></div>
      <span class="ct-rank" aria-hidden="true">${rank}</span>
      <div class="ct-info">
        <b><span class="sr-only">N° ${rank} : </span>${esc(item.title)}</b>
        <span>${esc([item.sub || typeLabel(item.type), item.year].filter(Boolean).join(', '))}${item.score ? ` <i class="ct-score score-${scoreTier(item.score)}">★ ${item.score.toFixed(1)}</i>` : ''}</span>
      </div>
    </a>`;
  }
  const sub = showDate && item.date ? `Sortie le ${fmtDate(item.date)}` : [item.sub || typeLabel(item.type), item.year].filter(Boolean).join(', ');
  return `
  <a href="${href}" class="card${rank ? ' card-ranked' : ''}" data-type="${esc(item.type)}">
    ${rank ? `<span class="rank" aria-hidden="true">${rank}</span>` : ''}
    <div class="card-poster">
      ${item.poster ? `<img src="${esc(hq(item.poster))}" alt="" loading="lazy" decoding="async">` : `<div class="no-poster"></div>`}
      ${scoreBadge(item.score)}
    </div>
    <div class="card-text">
      <b>${rank ? `<span class="sr-only">N° ${rank} : </span>` : ''}${esc(item.title)}</b>
      <span>${esc(sub)}</span>
    </div>
  </a>`;
}

/* A horizontal shelf. Filled after paint by fillRails() so the page shows instantly. */
export function rail(title, src, { sub = '', top10 = false, showDate = false, items = null } = {}) {
  if (items && !items.length) return '';
  const body = items
    ? items.map(i => card(i, { showDate })).join('')
    : Array.from({ length: 8 }, () => '<div class="card card-skel"><div class="card-poster"></div></div>').join('');
  return `
  <section class="rail${top10 ? ' rail-top10' : ''}"${src ? ` data-src="${esc(src)}"` : ''}${top10 ? ' data-top10' : ''}${showDate ? ' data-date' : ''}>
    <header class="rail-head">
      <div>
        <h2 class="rail-title">${esc(title)}</h2>
        ${sub ? `<p class="rail-sub">${esc(sub)}</p>` : ''}
      </div>
      <div class="rail-arrows">
        <button type="button" class="rail-btn" data-dir="-1" aria-label="Précédent">${chevron(-1)}</button>
        <button type="button" class="rail-btn" data-dir="1" aria-label="Suivant">${chevron(1)}</button>
      </div>
    </header>
    <div class="rail-track">${body}</div>
  </section>`;
}

function chevron(dir) {
  return `<svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="${dir < 0 ? 'M15 5l-7 7 7 7' : 'M9 5l7 7-7 7'}"/></svg>`;
}

async function resolve(src) {
  const [kind, ...rest] = src.split(':');
  const name = rest.join(':');
  if (kind === 'list') return list(name);
  if (kind === 'award') return awardWinners(name);
  if (kind === 'catalog') return catalog(name);
  if (kind === 'games') return (await import('../api/games.js')).games(name);
  if (kind === 'music') return (await import('../api/deezer.js')).albums(name);
  if (kind === 'books') return (await import('../api/index.js')).books(name);
  return [];
}

export function bindUI(root) {
  // Shelves load when they come near the screen, so long pages stay light
  const fill = async (sec) => {
    const items = (await resolve(sec.dataset.src).catch(() => [])).slice(0, sec.hasAttribute('data-top10') ? 10 : 40);
    if (!items.length) { sec.remove(); return; }
    sec.querySelector('.rail-track').innerHTML = items.map((it, i) =>
      card(it, { rank: sec.hasAttribute('data-top10') ? i + 1 : 0, showDate: sec.hasAttribute('data-date') })).join('');
    bindArrows(sec);
  };
  const io = new IntersectionObserver((entries) => entries.forEach(e => {
    if (e.isIntersecting) { io.unobserve(e.target); fill(e.target); }
  }), { rootMargin: '800px 0px' });
  root.querySelectorAll('.rail[data-src]').forEach(sec => io.observe(sec));
  root.querySelectorAll('.rail:not([data-src])').forEach(bindArrows);
  root.querySelectorAll('.tk-list').forEach(bindChart);
  root.querySelectorAll('.hero').forEach(bindHero);
}

function bindChart(list) {
  const rows = [...list.querySelectorAll('.tk-row')];
  const queue = rows.map(r => ({ id: r.dataset.id, title: r.dataset.title, artist: r.dataset.artist, cover: r.dataset.cover, href: r.dataset.href }));
  const mark = ({ detail: d }) => rows.forEach(r => {
    const on = d.source === 'chart' && d.track?.id === r.dataset.id;
    r.classList.toggle('is-on', on);
    r.classList.toggle('is-playing', on && d.playing);
  });
  import('../player.js').then(P => {
    mark({ detail: P.state() });
    list.addEventListener('click', (e) => {
      const row = e.target.closest('.tk-row');
      if (!row) return;
      const s = P.state();
      if (s.source === 'chart' && s.track?.id === row.dataset.id) P.toggle();
      else P.play(queue, +row.dataset.i, { source: 'chart' });
    });
  });
  window.addEventListener('player:change', mark);
  window.addEventListener('hashchange', () => window.removeEventListener('player:change', mark), { once: true });
}

function bindArrows(sec) {
  const track = sec.querySelector('.rail-track');
  const [prev, next] = sec.querySelectorAll('.rail-btn');
  if (!track || !prev) return;
  const sync = () => {
    prev.disabled = track.scrollLeft < 8;
    next.disabled = track.scrollLeft + track.clientWidth > track.scrollWidth - 8;
  };
  sec.querySelectorAll('.rail-btn').forEach(b => b.onclick = () =>
    track.scrollBy({ left: +b.dataset.dir * track.clientWidth * 0.85, behavior: 'smooth' }));
  track.addEventListener('scroll', sync, { passive: true });
  requestAnimationFrame(sync);
}

/* ── Hero: rotating backdrops with a picker list ─────────────────── */
export async function hero(items, kicker) {
  const { bestBackdrop } = await import('../api/tmdb.js');
  const picked = await Promise.all(items.filter(i => i.backdrop).slice(0, 10).map(async (i) => {
    const b = await bestBackdrop(i.type, i.id);
    return b === null ? i : b ? { ...i, backdrop: b } : null;
  }));
  const slides = picked.filter(Boolean).slice(0, 6);
  if (!slides.length) return '';
  return `
  <section class="hero" aria-roledescription="carrousel">
    ${slides.map((s, i) => `
    <article class="hero-slide${i === 0 ? ' on' : ''}" data-i="${i}" ${i ? 'aria-hidden="true"' : ''}>
      <img class="hero-img" src="${esc(s.backdrop)}" alt="" ${i ? 'fetchpriority="low"' : 'fetchpriority="high"'} decoding="async">
      <div class="hero-copy">
        <p class="hero-kicker">${esc(kicker)}</p>
        <h1 class="hero-title">${esc(s.title)}<span class="hero-alt">${esc([typeLabel(s.type), s.year].filter(Boolean).join(', '))}</span></h1>
        ${s.score ? `<p class="hero-meta">${scoreBadge(s.score)}<span>sur TMDB</span></p>` : ''}
        ${s.overview ? `<p class="hero-overview">${esc(s.overview)}</p>` : ''}
        <a class="btn-light" href="#/m/${esc(s.type)}/${esc(String(s.id))}" ${i ? 'tabindex="-1"' : ''}>Voir la fiche<span class="btn-dot" aria-hidden="true"><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><path d="M5 12h14M13 6l6 6-6 6"/></svg></span></a>
      </div>
    </article>`).join('')}
    <div class="hero-next" role="group" aria-label="Choisir un titre">
      ${slides.map((s, i) => `
      <button type="button" class="hn${i === 0 ? ' on' : ''}" data-i="${i}" aria-label="${esc(s.title)}">
        <span class="hn-img"><img src="${esc(hq(s.backdrop, 'w780'))}" alt="" decoding="async"></span>
        <span class="hn-t">${esc(s.title)}</span>
        <i class="hn-bar" aria-hidden="true"><i></i></i>
      </button>`).join('')}
    </div>
  </section>`;
}

// Autoplay is driven by the active progress bar: when its animation ends, the next slide
// shows. Hover pauses the animation, so it resumes where it stopped instead of restarting.
function bindHero(el) {
  const slides = [...el.querySelectorAll('.hero-slide')];
  const picks = [...el.querySelectorAll('.hn')];
  let cur = 0;
  const show = (n) => {
    cur = (n + slides.length) % slides.length;
    slides.forEach((s, i) => {
      s.classList.toggle('on', i === cur);
      s.toggleAttribute('aria-hidden', i !== cur);
      s.querySelector('a').tabIndex = i === cur ? 0 : -1;
    });
    picks.forEach((p, i) => { p.classList.remove('on'); if (i === cur) { void p.offsetWidth; p.classList.add('on'); } });
  };
  picks.forEach((p, i) => {
    p.onclick = () => show(i);
    p.querySelector('.hn-bar i').addEventListener('animationend', () => { if (i === cur && document.body.contains(el)) show(cur + 1); });
  });
  // Pause only while the pointer is on the strip itself (the hero fills the screen)
  const strip = el.querySelector('.hero-next');
  strip?.addEventListener('mouseenter', () => el.classList.add('paused'));
  strip?.addEventListener('mouseleave', () => el.classList.remove('paused'));
}
