// The "card" profile layout: a glass card over a full-screen background, in the spirit of
// bio-link pages. cardHtml() is pure; mountCard() runs the effects, music, likes and comments.
import { esc, hq } from '../utils.js';
import { cssVars } from './design.js';
import { avatarHtml, linkInfo, badges, BADGE_ICON, TIERS, heroStyle } from './render.js';

const I = (d, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const DOT = (x, y) => `<circle cx="${x}" cy="${y}" r="1" fill="currentColor"/>`;
const SOCIAL = {
  Instagram: `<rect x="3" y="3" width="18" height="18" rx="5"/><circle cx="12" cy="12" r="4"/>${DOT(17.5, 6.5)}`,
  X: '<path d="M4 4h4l12 16h-4zM20 4l-6.5 7.2M4 20l6.5-7.2"/>',
  TikTok: '<path d="M14 3v11.5a3.5 3.5 0 1 1-3.5-3.5"/><path d="M14 3c.5 2.5 2.5 4 5 4"/>',
  YouTube: '<rect x="2.5" y="5.5" width="19" height="13" rx="4"/><path d="M10 9.5v5l4.5-2.5z" fill="currentColor"/>',
  Twitch: '<path d="M4 3h16v11l-4 4h-4l-3 3v-3H4z"/><path d="M11 8v4M15 8v4"/>',
  Discord: `<path d="M8 7c2.7-1 5.3-1 8 0l1.5-1c1.7 2.5 2.7 5.5 2.5 9-1.3 1.2-2.8 2-4.5 2.5L14.5 16c-1.7.4-3.3.4-5 0l-1 1.5C6.8 17 5.3 16.2 4 15c-.2-3.5.8-6.5 2.5-9z"/>${DOT(9.5, 12)}${DOT(14.5, 12)}`,
  Spotify: '<circle cx="12" cy="12" r="9"/><path d="M7.5 9.5c3-1 6.5-.7 9 .8M8 12.5c2.5-.7 5.3-.4 7.5.8M8.5 15.3c2-.5 4-.3 5.7.6"/>',
  GitHub: '<path d="M9 19c-4 1.5-4-2-6-2.5M15 21v-3.5c0-1 .1-1.4-.5-2 2.8-.3 5.5-1.4 5.5-6a4.6 4.6 0 0 0-1.3-3.2 4.2 4.2 0 0 0-.1-3.2s-1.1-.3-3.5 1.3a12 12 0 0 0-6.2 0C6.5 2.8 5.4 3.1 5.4 3.1a4.2 4.2 0 0 0-.1 3.2A4.6 4.6 0 0 0 4 9.5c0 4.6 2.7 5.7 5.5 6-.6.6-.6 1.2-.5 2V21"/>',
  Steam: '<circle cx="12" cy="12" r="9"/><circle cx="15" cy="10" r="2.5"/><path d="M3.5 14l5 2a2.5 2.5 0 1 0 4-2.5L15 12.5"/>',
  Letterboxd: '<circle cx="6.5" cy="12" r="3.2"/><circle cx="12" cy="12" r="3.2"/><circle cx="17.5" cy="12" r="3.2"/>',
};
const GLOBE = '<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3a14 14 0 0 1 0 18M12 3a14 14 0 0 0 0 18"/>';
const PLAY = '<path d="M8 5.5v13l11-6.5z" fill="currentColor" stroke="none"/>';
const PAUSE = '<path d="M8 5v14M16 5v14" stroke-width="3"/>';
const NOW = { watching: 'Regarde', reading: 'Lit', playing: 'Joue à', listening: 'Écoute' };
const href = (e) => `#/m/${esc(e.media_type)}/${esc(String(e.media_id))}`;

function background(d) {
  const c = d.card;
  const img = c.bgType === 'image' && c.bg ? c.bg : c.bgType !== 'color' && c.bgType !== 'video' ? d.hero.image : '';
  const style = `filter:blur(${c.blur}px);transform:scale(${1 + c.zoom / 100 + (c.blur ? .06 : 0)})`;
  if (c.bgType === 'video' && c.bg) return `<video class="pc-bg-m" src="${esc(c.bg)}" autoplay muted loop playsinline style="${style}"></video>`;
  if (img) return `<img class="pc-bg-m" src="${esc(hq(img, 'original'))}" alt="" style="${c.bgType === 'hero' ? `${heroStyle({ ...d.hero, zoom: 100 })};` : ''}${style}" fetchpriority="high">`;
  return '';
}

// ctx: { p, d, list, isMe, preview }
export function cardHtml({ p, d, list, isMe, preview }) {
  const c = d.card;
  const name = p.display_name || p.username;
  const links = (p.links || []).map(linkInfo).filter(Boolean);
  const bs = c.showBadges ? badges(p, list).filter(([k]) => !d.badges.hidden.includes(k)) : [];
  const now = list.find(e => NOW[e.status]);
  const m = d.music?.id ? d.music : null;
  const since = p.created_at ? new Date(p.created_at).toLocaleDateString('fr-FR', { month: 'short', year: 'numeric' }) : '';
  const vars = `${cssVars(d)};--glass:${c.glass / 100};--gblur:${c.glassBlur}px;--rad:${c.radius}px;--dim:${c.dim / 100};--bgc:${c.bgColor}`;
  const cls = ['pf', 'pc', `pc-f-${c.font}`, `pc-n-${c.nameFx}`, `pc-r-${c.ring}`, `pc-s-${c.shape}`,
    c.glow && 'pc-glow', c.border && 'pc-border', preview && 'pf-preview', `pf-t-${d.theme}`].filter(Boolean).join(' ');
  return `
  <div class="${cls}" style="${vars}">
    <div class="pc-bg" aria-hidden="true">${background(d)}<i class="pc-dim"></i></div>
    <canvas class="pc-fx" aria-hidden="true"></canvas>
    ${isMe && !preview ? `
    <div class="pf-actions pc-actions">
      <button type="button" class="pf-btn pf-btn-main" id="editProfileBtn">${I('<path d="M12 20h9M16.5 3.5a2.1 2.1 0 1 1 3 3L7 19l-4 1 1-4z"/>', 16)}Personnaliser</button>
      <button type="button" class="pf-btn pf-btn-icon" id="signOutBtn" aria-label="Se déconnecter" title="Se déconnecter">${I('<path d="M15 4h4v16h-4M10 8l-4 4 4 4M6 12h10"/>', 16)}</button>
    </div>` : ''}
    <div class="pc-stage">
      <article class="pc-card" data-edit="card">
        <header class="pc-head">
          <div class="pc-av">${c.ring === 'halo' ? '<i class="pc-halo" aria-hidden="true"></i>' : ''}${avatarHtml(p, 108)}</div>
          <div class="pc-id">
            <h1 class="pc-name" data-text="${esc(name)}"><span>${esc(name)}</span></h1>
            <p class="pc-handle">@${esc(p.username)}${p.pronouns ? ` <span>${esc(p.pronouns)}</span>` : ''}</p>
            ${bs.length ? `<ul class="pc-badges">${bs.slice(0, 6).map(([k, label, why, tier, col]) => `<li style="--c:${col}" title="${esc(`${label} (${TIERS[tier]}) : ${why}`)}">${I(BADGE_ICON[k], 14)}<span>${esc(label)}</span></li>`).join('')}</ul>` : ''}
          </div>
        </header>
        ${d.tagline || p.bio ? `<div class="pc-bio">${d.tagline ? `<p class="pc-tag">${esc(d.tagline)}</p>` : ''}${p.bio ? `<p>${esc(p.bio)}</p>` : ''}</div>` : ''}
        ${p.status_text || now ? `<p class="pc-now">${now ? `<a href="${href(now)}">${now.media_poster ? `<img src="${esc(hq(now.media_poster, 'w92'))}" alt="">` : ''}<span>${NOW[now.status]} <b>${esc(now.media_title)}</b></span></a>` : `<span>${esc(p.status_text)}</span>`}</p>` : ''}
        ${links.length ? `<ul class="pc-links">${links.map(l => `<li><a href="${esc(l.url)}" target="_blank" rel="noopener nofollow ugc" style="--c:${l.color}" aria-label="${esc(`${l.name} : ${l.handle}`)}" title="${esc(l.name)}">${I(SOCIAL[l.name] || GLOBE, 19)}</a></li>`).join('')}</ul>` : ''}
        ${m ? `
        <div class="pc-music" data-edit="music">
          <div class="pc-mu-top">${m.cover ? `<img src="${esc(m.cover)}" alt="">` : `<span class="pc-mu-ph">${I('<path d="M9 18V5l11-2v13"/><circle cx="6" cy="18" r="3"/><circle cx="17" cy="16" r="3"/>')}</span>`}
            <span class="pc-mu-t"><b>${esc(m.title)}</b><small>${esc(m.artist)}</small></span>
            <span class="pc-eq" aria-hidden="true"><i></i><i></i><i></i></span></div>
          <div class="pc-mu-bar"><time class="pc-t0">0:00</time><span class="pc-seek" role="slider" tabindex="0" aria-label="Position dans l’extrait" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></span><time class="pc-t1">0:30</time></div>
          <div class="pc-mu-ctl">
            <button type="button" class="pc-play" aria-label="Lecture">${I(PLAY, 20)}</button>
            <label class="pc-vol">${I('<path d="M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7"/>', 16)}<input type="range" min="0" max="100" value="${c.volume}" aria-label="Volume"></label>
          </div>
        </div>` : ''}
        <footer class="pc-foot">
          ${d.views && p.views != null ? `<span class="pf-views pc-views"${p.id && !isMe && !preview ? ` data-pid="${esc(p.id)}"` : ''} title="Vues du profil">${I('<path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>', 15)}<dd>${(+p.views).toLocaleString('fr-FR')}</dd></span>` : ''}
          ${since ? `<span title="Membre depuis">${I('<rect x="3" y="5" width="18" height="16" rx="2"/><path d="M3 10h18M8 3v4M16 3v4"/>', 15)}${esc(since)}</span>` : ''}
          ${c.likes ? `<span class="pc-likes"><button type="button" data-vote="1" aria-label="J’aime" title="J’aime"${isMe ? ' disabled' : ''}>${I('<path d="M7 10v11H3V10zM7 10l4-8a3 3 0 0 1 3 3v4h5.5a2 2 0 0 1 2 2.3l-1.4 8A2 2 0 0 1 18 21H7"/>', 15)}<b>0</b></button><button type="button" data-vote="-1" aria-label="Je n’aime pas" title="Je n’aime pas"${isMe ? ' disabled' : ''}>${I('<path d="M17 14V3h4v11zM17 14l-4 8a3 3 0 0 1-3-3v-4H4.5a2 2 0 0 1-2-2.3l1.4-8A2 2 0 0 1 6 3h11"/>', 15)}<b>0</b></button></span>` : ''}
          <span class="pc-foot-end">
            ${c.comments ? `<button type="button" class="pc-cbtn" aria-expanded="false" aria-controls="pcSide" title="Commentaires">${I('<path d="M4 5h16v11H8l-4 4z"/>', 15)}<b>0</b></button>` : ''}
            <button type="button" class="pc-full" data-pc-full title="Journal, favoris, statistiques…">Profil complet ${I('<path d="M7 17L17 7M8 7h9v9"/>', 14)}</button>
          </span>
        </footer>
      </article>
      ${c.comments ? `
      <aside class="pc-side" id="pcSide" hidden aria-label="Commentaires">
        <header><div><b>Commentaires</b><small class="pc-ccount">Les plus récents d’abord</small></div>
          <button type="button" class="pc-x" aria-label="Fermer les commentaires">${I('<path d="M18 6L6 18M6 6l12 12"/>')}</button></header>
        <ul class="pc-clist"></ul>
        ${preview ? '' : `<form class="pc-form"><textarea name="body" maxlength="280" rows="2" placeholder="Laisse un mot à ${esc(name)}…" required></textarea><button type="submit" class="pf-btn pf-btn-main">Envoyer</button></form>`}
      </aside>` : ''}
    </div>
  </div>`;
}

/* ── Live part ────────────────────────────────────────────────── */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const FONTS = { serif: 'Instrument+Serif:ital@0;1', grotesk: 'Space+Grotesk:wght@400..700', mono: 'JetBrains+Mono:wght@400..700', pixel: 'Pixelify+Sans:wght@400..700' };

export function mountCard(root, d, { preview = false, profileId, isMe = false, me = null } = {}) {
  const c = d.card;
  const alive = () => root.isConnected;
  const fam = FONTS[c.font];
  if (fam && !document.querySelector(`link[data-font="${c.font}"]`)) {
    document.head.append(Object.assign(document.createElement('link'), { rel: 'stylesheet', href: `https://fonts.googleapis.com/css2?family=${fam}&display=swap` }));
    document.head.lastChild.dataset.font = c.font;
  }
  particles(root, c.particles, alive);
  nameFx(root, c.nameFx, preview);
  if (preview) return;
  if (c.tilt && !calm()) tilt(root);
  if (c.cursor !== 'none' && !calm() && matchMedia('(pointer: fine)').matches) cursor(root, c.cursor, alive);
  const music = d.music?.id ? bindMusic(root, d.music, c.volume) : null;
  if (c.titleFx) titleFx(root, root.querySelector('.pc-name').dataset.text);
  // music starts on arrival; a browser that blocks sound waits for the first click or key
  if (music) {
    const kick = () => { off(); music.start(); };
    const off = () => ['pointerdown', 'keydown'].forEach(t => removeEventListener(t, kick, true));
    music.start().then(ok => { if (!ok) ['pointerdown', 'keydown'].forEach(t => addEventListener(t, kick, { capture: true, once: true })); });
    addEventListener('hashchange', off, { once: true });
  }
  if (c.likes && profileId) likes(root, profileId, isMe, me);
  if (c.comments && profileId) comments(root, profileId, isMe, me);
}

/* name effects that need script: letters typed one by one, sparkles around */
function nameFx(root, fx, preview) {
  const el = root.querySelector('.pc-name span');
  if (!el) return;
  if (fx === 'sparkle') {
    const h = root.querySelector('.pc-name');
    for (let k = 0; k < 7; k++) {
      const s = document.createElement('i');
      s.className = 'pc-spark';
      s.style.cssText = `left:${8 + Math.random() * 84}%;top:${Math.random() * 100}%;animation-delay:${(Math.random() * 2.4).toFixed(2)}s;--sz:${(6 + Math.random() * 6).toFixed(1)}px`;
      h.append(s);
    }
  }
  if (fx !== 'typewriter' || preview || calm()) return;
  const full = el.textContent;
  let i = 0, dir = 1;
  el.textContent = '';
  const go = () => {
    if (!root.isConnected) return;
    i += dir;
    el.textContent = full.slice(0, i);
    let wait = dir > 0 ? 110 : 55;
    if (i >= full.length) { dir = -1; wait = 2600; }
    if (i <= 0) { dir = 1; wait = 500; }
    setTimeout(go, wait);
  };
  setTimeout(go, 600);
}

/* the browser tab spells the user's handle */
function titleFx(root, name) {
  const base = document.title, txt = `@${name}`;
  let i = 0;
  const id = setInterval(() => {
    if (!root.isConnected) { clearInterval(id); document.title = base; return; }
    i = (i + 1) % (txt.length * 2 + 6);
    document.title = txt.slice(0, Math.min(i, txt.length)) + (i < txt.length ? '|' : '') || base;
  }, 220);
}

function tilt(root) {
  const card = root.querySelector('.pc-card');
  let raf = 0;
  root.addEventListener('pointermove', (e) => {
    if (e.pointerType !== 'mouse' || raf) return;
    raf = requestAnimationFrame(() => {
      raf = 0;
      const r = card.getBoundingClientRect();
      const x = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width / 2) / r.width));
      const y = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height / 2) / r.height));
      card.style.transform = `perspective(1100px) rotateY(${x * 7}deg) rotateX(${-y * 7}deg)`;
      card.style.setProperty('--mx', `${(x + 1) * 50}%`); card.style.setProperty('--my', `${(y + 1) * 50}%`);
    });
  });
  root.addEventListener('pointerleave', () => { card.style.transform = ''; });
}

/* background particles on one canvas; paused when the tab is hidden */
function particles(root, kind, alive) {
  const cv = root.querySelector('.pc-fx');
  if (!cv || kind === 'none' || calm()) return;
  const x = cv.getContext('2d');
  const ac = getComputedStyle(root).getPropertyValue('--ac').trim() || '#ffffff';
  let W = 0, H = 0, ps = [];
  const R = Math.random;
  const make = (any) => {
    const p = { x: R() * W, y: any ? R() * H : -10, r: 1, vx: 0, vy: 0, a: 1, t: R() * 6.28 };
    if (kind === 'stars') Object.assign(p, { r: R() * 1.4 + .3, y: R() * H, vy: 0 });
    if (kind === 'snow') Object.assign(p, { r: R() * 2.4 + .8, vy: R() * .6 + .3, vx: R() * .4 - .2 });
    if (kind === 'rain') Object.assign(p, { r: R() * 12 + 10, vy: R() * 6 + 9, vx: -1.2 });
    if (kind === 'embers') Object.assign(p, { y: any ? R() * H : H + 10, r: R() * 2 + .6, vy: -(R() * .7 + .3), vx: R() * .4 - .2 });
    if (kind === 'petals') Object.assign(p, { r: R() * 4 + 3, vy: R() * .7 + .4, vx: R() * .8 + .2 });
    if (kind === 'fireflies') Object.assign(p, { y: R() * H, r: R() * 1.8 + .8, vx: R() * .4 - .2, vy: R() * .4 - .2 });
    return p;
  };
  const size = () => {
    const r = cv.getBoundingClientRect(), k = Math.min(2, devicePixelRatio || 1);
    W = r.width; H = r.height; cv.width = W * k; cv.height = H * k; x.setTransform(k, 0, 0, k, 0, 0);
    const n = Math.round(W * H / ({ stars: 5000, rain: 9000, snow: 9000, petals: 30000, embers: 14000, fireflies: 22000 }[kind]));
    ps = Array.from({ length: Math.min(n, 260) }, () => make(true));
  };
  size();
  const ro = new ResizeObserver(size); ro.observe(cv);
  const step = () => {
    if (!alive()) { ro.disconnect(); return; }
    requestAnimationFrame(step);
    if (document.hidden) return;
    x.clearRect(0, 0, W, H);
    for (const p of ps) {
      p.t += .02; p.x += p.vx; p.y += p.vy;
      if (kind === 'snow' || kind === 'petals') p.x += Math.sin(p.t) * .3;
      if (kind === 'fireflies') { p.vx += (R() - .5) * .04; p.vy += (R() - .5) * .04; p.vx *= .98; p.vy *= .98; }
      const out = p.y > H + 20 || p.y < -20 || p.x < -20 || p.x > W + 20;
      if (out) Object.assign(p, make(kind === 'fireflies'));
      x.globalAlpha = kind === 'stars' ? .35 + Math.sin(p.t * 1.5) * .35 + .3 : kind === 'fireflies' ? .5 + Math.sin(p.t * 2) * .5 : .8;
      if (kind === 'rain') { x.strokeStyle = 'rgba(200,215,255,.45)'; x.lineWidth = 1; x.beginPath(); x.moveTo(p.x, p.y); x.lineTo(p.x + p.vx * 2, p.y - p.r); x.stroke(); continue; }
      if (kind === 'petals') { x.fillStyle = '#ffb7d0'; x.save(); x.translate(p.x, p.y); x.rotate(p.t); x.beginPath(); x.ellipse(0, 0, p.r, p.r * .55, 0, 0, 6.28); x.fill(); x.restore(); continue; }
      x.fillStyle = kind === 'embers' ? '#ff8a3d' : kind === 'fireflies' ? ac : '#ffffff';
      if (kind === 'embers' || kind === 'fireflies') { x.shadowColor = x.fillStyle; x.shadowBlur = 8; }
      x.beginPath(); x.arc(p.x, p.y, p.r, 0, 6.28); x.fill(); x.shadowBlur = 0;
    }
  };
  step();
}

/* cursor effects on a canvas over the page */
function cursor(root, kind, alive) {
  const cv = Object.assign(document.createElement('canvas'), { className: 'pc-cursor' });
  cv.setAttribute('aria-hidden', 'true');
  root.append(cv);
  const x = cv.getContext('2d');
  const ac = getComputedStyle(root).getPropertyValue('--ac').trim() || '#ffffff';
  let W, H, pts = [], m = { x: -99, y: -99 }, ring = { x: -99, y: -99 };
  const size = () => { const k = Math.min(2, devicePixelRatio || 1); W = innerWidth; H = innerHeight; cv.width = W * k; cv.height = H * k; x.setTransform(k, 0, 0, k, 0, 0); };
  size(); addEventListener('resize', size);
  root.addEventListener('pointermove', (e) => {
    m = { x: e.clientX, y: e.clientY };
    if (kind === 'trail') pts.push({ x: m.x, y: m.y, a: 1 });
    if (kind === 'sparkle' && Math.random() < .5) pts.push({ x: m.x, y: m.y, a: 1, vx: (Math.random() - .5) * 2, vy: Math.random() * 1.5 + .3, r: Math.random() * 3 + 2 });
  });
  const step = () => {
    if (!alive()) { removeEventListener('resize', size); return; }
    requestAnimationFrame(step);
    x.clearRect(0, 0, W, H);
    if (kind === 'ring') {
      ring.x += (m.x - ring.x) * .18; ring.y += (m.y - ring.y) * .18;
      x.strokeStyle = ac; x.lineWidth = 1.5; x.beginPath(); x.arc(ring.x, ring.y, 16, 0, 6.28); x.stroke();
      x.fillStyle = ac; x.beginPath(); x.arc(m.x, m.y, 2.5, 0, 6.28); x.fill();
      return;
    }
    pts = pts.filter(p => (p.a -= kind === 'trail' ? .05 : .025) > 0).slice(-80);
    for (const p of pts) {
      x.globalAlpha = p.a; x.fillStyle = ac;
      if (kind === 'trail') { x.beginPath(); x.arc(p.x, p.y, 5 * p.a, 0, 6.28); x.fill(); continue; }
      p.x += p.vx; p.y += p.vy;
      x.save(); x.translate(p.x, p.y); x.rotate(p.a * 3); x.beginPath();
      for (let k = 0; k < 4; k++) { x.rotate(Math.PI / 2); x.lineTo(0, p.r); x.lineTo(p.r * .25, p.r * .25); }
      x.fill(); x.restore();
    }
    x.globalAlpha = 1;
  };
  step();
}

/* music: the site-wide player, started on arrival */
function bindMusic(root, m, vol) {
  const el = root.querySelector('.pc-music');
  if (!el) return null;
  let P = null;
  const ready = import('../player.js').then(mod => { P = mod; paint(); return mod; });
  const tr = { id: m.id, title: m.title, artist: m.artist, cover: m.cover };
  const mine = () => P?.state().track?.id === tr.id;
  const t = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
  const seek = el.querySelector('.pc-seek'), btn = el.querySelector('.pc-play'), range = el.querySelector('.pc-vol input');
  function paint() {
    if (!el.isConnected) { removeEventListener('player:change', paint); removeEventListener('player:time', paint); return; }
    if (!P) return;
    const s = P.state(), on = mine(), playing = on && s.playing;
    root.classList.toggle('pc-playing', playing);
    btn.innerHTML = I(playing ? PAUSE : PLAY, 20);
    btn.setAttribute('aria-label', playing ? 'Pause' : 'Lecture');
    const f = on && s.d ? s.t / s.d : 0;
    seek.firstElementChild.style.transform = `scaleX(${f})`;
    seek.setAttribute('aria-valuenow', Math.round(f * 100));
    el.querySelector('.pc-t0').textContent = t(on ? s.t : 0);
    el.querySelector('.pc-t1').textContent = t(on ? s.d : 30);
  }
  addEventListener('player:change', paint); addEventListener('player:time', paint);
  const start = async () => { const mod = await ready; if (!mine()) mod.play([tr], 0, { source: 'profile', volume: +range.value / 100 }); else mod.toggle(); };
  btn.onclick = start;
  range.oninput = () => { if (mine()) P.setVolume(+range.value / 100, { keep: false }); };
  seek.onclick = (e) => { if (!mine()) return; const r = seek.getBoundingClientRect(); P.seek((e.clientX - r.left) / r.width); };
  seek.onkeydown = (e) => { if (!mine()) return; const s = P.state(); const d = { ArrowRight: 5, ArrowLeft: -5 }[e.key]; if (d) { e.preventDefault(); P.seek(Math.max(0, Math.min(1, (s.t + d) / s.d))); } };
  // resolves to true once sound is actually playing
  return { start: async () => { const mod = await ready; if (!mine()) await mod.play([tr], 0, { source: 'profile', volume: +range.value / 100 }); return mod.state().playing; } };
}

/* likes: one vote per visitor, the owner only sees the totals */
async function likes(root, pid, isMe, me) {
  const box = root.querySelector('.pc-likes');
  if (!box) return;
  const sb = window.supabase;
  let rows = [];
  const paint = () => {
    const mine = rows.find(r => r.user_id === me)?.value || 0;
    box.querySelectorAll('[data-vote]').forEach(b => {
      const v = +b.dataset.vote;
      b.querySelector('b').textContent = rows.filter(r => r.value === v).length;
      b.setAttribute('aria-pressed', mine === v);
    });
  };
  const load = async () => { const { data } = await sb.from('profile_likes').select('user_id, value').eq('profile_id', pid); rows = data || []; paint(); };
  await load();
  if (isMe || !me) return;
  box.querySelectorAll('[data-vote]').forEach(b => b.onclick = async () => {
    const v = +b.dataset.vote, cur = rows.find(r => r.user_id === me)?.value;
    b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    rows = rows.filter(r => r.user_id !== me);
    if (cur !== v) rows.push({ user_id: me, value: v });
    paint();
    const { error } = cur === v
      ? await sb.from('profile_likes').delete().eq('profile_id', pid).eq('user_id', me)
      : await sb.from('profile_likes').upsert({ profile_id: pid, user_id: me, value: v });
    if (error) load();
  });
}

/* comments: a side panel next to the card */
function comments(root, pid, isMe, me) {
  const side = root.querySelector('.pc-side'), btn = root.querySelector('.pc-cbtn');
  if (!side || !btn) return;
  const sb = window.supabase, list = side.querySelector('.pc-clist'), form = side.querySelector('.pc-form');
  const ago = (iso) => {
    const s = (Date.now() - new Date(iso)) / 1000;
    return s < 60 ? 'à l’instant' : s < 3600 ? `il y a ${Math.floor(s / 60)} min` : s < 86400 ? `il y a ${Math.floor(s / 3600)} h` : new Date(iso).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  };
  let rows = [];
  const paint = () => {
    btn.querySelector('b').textContent = rows.length;
    side.querySelector('.pc-ccount').textContent = `Les plus récents d’abord, ${rows.length}`;
    list.innerHTML = rows.length ? rows.map(r => {
      const a = r.author || {}, n = a.display_name || a.username || '?';
      return `<li><a href="#/u/${esc(a.username || '')}">${avatarHtml(a, 34)}</a><div><p><a href="#/u/${esc(a.username || '')}"><b>${esc(n)}</b></a><time>${ago(r.created_at)}</time></p><p class="pc-cbody">${esc(r.body)}</p></div>
        ${r.author_id === me || isMe ? `<button type="button" class="pc-cdel" data-del="${r.id}" aria-label="Supprimer ce commentaire" title="Supprimer">${I('<path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3"/>', 14)}</button>` : ''}</li>`;
    }).join('') : '<li class="pc-cempty">Aucun commentaire pour l’instant. Sois le premier à en laisser un.</li>';
    list.querySelectorAll('[data-del]').forEach(b => b.onclick = async () => {
      const { error } = await sb.from('profile_comments').delete().eq('id', +b.dataset.del);
      if (!error) { rows = rows.filter(r => r.id !== +b.dataset.del); paint(); }
    });
  };
  const load = async () => {
    const { data } = await sb.from('profile_comments').select('id, body, created_at, author_id, author:profiles!profile_comments_author_id_fkey(username, display_name, avatar_url)')
      .eq('profile_id', pid).order('created_at', { ascending: false }).limit(50);
    rows = data || []; paint();
  };
  load();
  const open = (on) => { side.hidden = !on; btn.setAttribute('aria-expanded', on); root.classList.toggle('pc-side-on', on); if (on) form?.body.focus({ preventScroll: true }); };
  btn.onclick = () => open(side.hidden);
  side.querySelector('.pc-x').onclick = () => open(false);
  form?.addEventListener('submit', async (e) => {
    e.preventDefault();
    const body = form.body.value.trim();
    if (!body) return;
    const b = form.querySelector('button'); b.disabled = true;
    const { error } = await sb.from('profile_comments').insert({ profile_id: pid, body });
    b.disabled = false;
    if (error) { form.body.setCustomValidity(error.message.includes('quelques secondes') ? error.message : 'Le commentaire n’a pas pu être envoyé.'); form.body.reportValidity(); setTimeout(() => form.body.setCustomValidity(''), 3000); return; }
    form.reset(); load();
  });
  form?.body.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); form.requestSubmit(); } });
}
