import { bindHeat } from '../heat.js';
import { mountCard } from './card.js';
// What a profile page does once on screen: its music and the views counter.
// Nothing decorative runs here.

export function mountProfile(root, design, { preview = false, ...who } = {}) {
  if (root.classList.contains('pc')) {
    mountCard(root, design, { preview, ...who });
    if (!preview) bumpViews(root);
    return;
  }
  bindTabs(root, preview);
  bindHeat(root);
  if (design.music?.id) bindDeezer(root, design.music);
  if (!preview) bumpViews(root);
}

/* ── Tabs: one section on screen at a time (the editor picks them itself) ─ */
const calm = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

// items of a list come in one after the other
function cascade(els, from = 0) {
  if (calm()) return;
  els.forEach((e, k) => {
    e.classList.remove('pf-rise'); void e.offsetWidth;
    e.style.setProperty('--i', Math.min(from + k, 14));
    e.classList.add('pf-rise');
    e.addEventListener('animationend', () => e.classList.remove('pf-rise'), { once: true });
  });
}
const items = (panel) => [...panel.querySelectorAll(':scope > ul > li, :scope > ol > li, .pf-month, .pf-nums > div, .pf-split, .pf-hist, .pf-gallery > a, .pf-quote')];

function bindTabs(root, preview) {
  const bar = root.querySelector('.pf-tabs');
  if (!bar) return;
  const tabs = [...bar.querySelectorAll('.pf-tab')];
  // one underline that slides from tab to tab
  const ind = Object.assign(document.createElement('i'), { className: 'pf-tab-ind' });
  ind.setAttribute('aria-hidden', 'true');
  bar.append(ind); bar.classList.add('has-ind');
  const place = (t, animate = true) => {
    const pad = t === tabs[0] ? 0 : 12;
    if (!animate) ind.style.transition = 'none';
    ind.style.transform = `translateX(${t.offsetLeft + pad}px) scaleX(${t.offsetWidth - pad - 12})`;
    if (!animate) { void ind.offsetWidth; ind.style.transition = ''; }
  };
  let cur = tabs.find(t => t.getAttribute('aria-selected') === 'true') || tabs[0];
  place(cur, false);
  new ResizeObserver(() => place(cur, false)).observe(bar);
  if (preview) return;

  const whoEls = [...root.querySelectorAll('.pf-who > [data-edit] > *:not(.pf-av), .pf-who > .pf-counts, .pf-who > .pf-music')];
  cascade(whoEls);
  cascade([bar], 2);
  cascade(items(root.querySelector(`#pfp-${cur.dataset.tab}`)), 3);

  const show = (t) => {
    if (t === cur) return;
    const dir = tabs.indexOf(t) > tabs.indexOf(cur) ? 1 : -1;
    tabs.forEach(x => { const on = x === t; x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1; });
    root.querySelector(`#pfp-${cur.dataset.tab}`).hidden = true;
    const panel = root.querySelector(`#pfp-${t.dataset.tab}`);
    panel.hidden = false;
    cur = t; place(t);
    root.querySelector('.pf-panels').scrollTop = 0;
    if (calm()) return;
    panel.animate([{ opacity: 0, transform: `translateX(${dir * 28}px)`, filter: 'blur(4px)' }, { opacity: 1, transform: 'none', filter: 'blur(0)' }],
      { duration: 420, easing: 'cubic-bezier(.2,.75,.25,1)' });
    cascade(items(panel));
  };
  tabs.forEach((t, k) => {
    t.onclick = () => show(t);
    t.onkeydown = (e) => {
      const j = { ArrowRight: k + 1, ArrowLeft: k - 1, Home: 0, End: tabs.length - 1 }[e.key];
      if (j === undefined) return;
      e.preventDefault();
      const n = tabs[(j + tabs.length) % tabs.length];
      show(n); n.focus();
    };
  });
}

/* ── Music: a Deezer extract through the site-wide player ─ */
async function bindDeezer(root, m) {
  const el = root.querySelector('.pf-dz');
  if (!el) return;
  const P = await import('../player.js');
  const tr = { id: m.id, title: m.title, artist: m.artist, cover: m.cover };
  const mine = () => P.state().track?.id === tr.id;
  const bar = el.querySelector('.pf-dz-bar i');
  const paint = () => {
    if (!el.isConnected) { window.removeEventListener('player:change', paint); window.removeEventListener('player:time', paint); return; }
    const s = P.state(), on = mine();
    el.classList.toggle('is-playing', on && s.playing);
    bar.style.transform = `scaleX(${on ? s.t / s.d : 0})`;
  };
  window.addEventListener('player:change', paint);
  window.addEventListener('player:time', paint);
  el.querySelector('.pf-dz-play').onclick = () => (mine() ? P.toggle() : P.play([tr], 0, { source: 'profile' }));
  paint();
}

async function bumpViews(root) {
  const el = root.querySelector('.pf-views[data-pid]');
  if (!el) return;
  const pid = el.dataset.pid, key = `rv-view-${pid}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  const { data } = await window.supabase.rpc('bump_profile_view', { p_id: pid });
  if (typeof data === 'number' && el.isConnected) el.querySelector('dd').textContent = data.toLocaleString('fr-FR');
}
