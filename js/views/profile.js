// Profile page. Rendering lives in ../profile/render.js, the editor in ../profile/editor.js.
import { currentUser } from '../auth.js';
import { pageHtml } from '../profile/render.js';
import { loadDesigns } from '../profile/store.js';

let page = null; // what the editor needs, kept from the last render
let shown = null; // design on screen, for the live effects
let wantFull = null;
let pid = null, mine = false, uname = ''; // a card profile asked to show its full page once

export async function renderProfile(username) {
  const { data: profile } = await window.supabase.from('profiles').select('*').eq('username', username).maybeSingle();
  if (!profile) return `<div class="error-wrap"><h1>Utilisateur introuvable</h1><a class="btn-main" href="#/home">Retour à l’accueil</a></div>`;

  const [{ data: entries }, designs] = await Promise.all([
    window.supabase.from('entries').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }),
    loadDesigns(profile),
  ]);
  const list = entries || [];
  const isMe = currentUser?.id === profile.id;
  const d = designs.published;
  page = isMe ? { profile, list, designs } : null;
  shown = d;
  pid = profile.id; mine = isMe; uname = profile.username;
  const full = d.layout === 'card' && wantFull === profile.username;
  wantFull = null;
  return pageHtml({ p: profile, d, list, isMe, full });
}

export function bindProfile(view, rerender) {
  const root = view.querySelector('.pf');
  if (root && shown) import('../profile/fx.js').then(({ mountProfile }) => mountProfile(root, shown, { profileId: pid, isMe: mine, me: currentUser?.id || null }));
  view.querySelector('[data-pc-full]')?.addEventListener('click', () => { wantFull = uname; rerender?.(); });
  view.querySelector('[data-pc-card]')?.addEventListener('click', () => rerender?.());
  // the bar at the top takes this profile's colours until the next page
  const nav = document.querySelector('#rewind-nav .nav');
  if (nav && root) {
    const cs = getComputedStyle(root);
    ['bg', 'tx', 'mu', 'ln'].forEach(k => nav.style.setProperty(`--pf-${k}`, cs.getPropertyValue(`--${k}`)));
    nav.classList.add('nav-pf');
    addEventListener('hashchange', () => nav.classList.remove('nav-pf'), { once: true });
  }
  view.querySelectorAll('.rv-reveal').forEach(b => b.onclick = () => { b.previousElementSibling?.classList.remove('is-spoiler'); b.remove(); });
  view.querySelector('#signOutBtn')?.addEventListener('click', async () => {
    const { signOut } = await import('../auth.js');
    await signOut();
  });
  const edit = view.querySelector('#editProfileBtn');
  if (!edit || !page) return;
  const ctx = page;
  edit.onclick = async () => {
    const { openEditor } = await import('../profile/editor.js');
    openEditor({ ...ctx, onPublished: (username) => {
      const target = `#/u/${encodeURIComponent(username)}`;
      if (location.hash !== target) location.hash = target; else rerender?.();
    } });
  };
}
