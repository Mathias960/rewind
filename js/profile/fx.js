// What a profile page does once on screen: its music and the views counter.
// Nothing decorative runs here.

export function mountProfile(root, design, { preview = false } = {}) {
  // YouTube: the official embed, loaded on click only (no YouTube request before that)
  const yt = root.querySelector('.pf-yt');
  // not every video has a maxres thumbnail: YouTube then sends a 120 px placeholder or a 404
  const th = yt?.querySelector('img');
  if (th) {
    const low = () => { if (!th.src.includes('hqdefault')) th.src = th.src.replace('maxresdefault', 'hqdefault'); };
    th.onerror = low;
    th.onload = () => { if (th.naturalWidth <= 120) low(); };
    if (th.complete && th.naturalWidth && th.naturalWidth <= 120) low();
  }
  if (yt) yt.querySelector('.pf-yt-cover').onclick = async () => {
    (await import('../player.js')).stop();   // one music at a time
    const f = document.createElement('iframe');
    f.src = `https://www.youtube-nocookie.com/embed/${encodeURIComponent(yt.dataset.yt)}?autoplay=1&rel=0&playsinline=1`;
    f.title = 'Musique du profil';
    f.referrerPolicy = 'strict-origin-when-cross-origin'; // YouTube refuses embeds without a referrer
    f.allow = 'autoplay; encrypted-media; picture-in-picture';
    f.allowFullscreen = true;
    yt.replaceChildren(f);
  };
  if (design.music?.id) bindDeezer(root, design.music);
  if (!preview) bumpViews(root);
}

/* ── Older profiles: a Deezer extract through the site-wide player ─ */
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
