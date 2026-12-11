// What a profile page does once on screen: its music and the views counter.
// Nothing decorative runs here.

export function mountProfile(root, design, { preview = false } = {}) {
  if (!preview) bindTabs(root);
  if (design.music?.id) bindDeezer(root, design.music);
  if (!preview) bumpViews(root);
}

/* ── Tabs: one section on screen at a time (the editor picks them itself) ─ */
function bindTabs(root) {
  const tabs = [...root.querySelectorAll('.pf-tab')];
  const show = (t) => {
    tabs.forEach(x => {
      const on = x === t;
      x.setAttribute('aria-selected', on); x.tabIndex = on ? 0 : -1;
      root.querySelector(`#pfp-${x.dataset.tab}`).hidden = !on;
    });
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
