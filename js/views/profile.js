// Profile page. Rendering lives in ../profile/render.js, the editor in ../profile/editor.js.
import { currentUser } from '../auth.js';
import { pageHtml } from '../profile/render.js';
import { loadDesigns } from '../profile/store.js';

let page = null; // what the editor needs, kept from the last render
let shown = null; // design on screen, for the live effects

export async function renderProfile(username) {
  ensureFonts();
  const { data: profile } = await window.supabase.from('profiles').select('*').eq('username', username).maybeSingle();
  if (!profile) return `<div class="error-wrap"><h1>Utilisateur introuvable</h1><a class="btn-main" href="#/home">Retour à l’accueil</a></div>`;

  const [{ data: entries }, designs] = await Promise.all([
    window.supabase.from('entries').select('*').eq('user_id', profile.id).order('created_at', { ascending: false }),
    loadDesigns(profile),
  ]);
  const list = entries || [];
  const isMe = currentUser?.id === profile.id;
  let d = designs.published;
  // The owner also sees their private widgets, in the order of their draft
  if (isMe && designs.draft) {
    const pub = new Map(d.widgets.map(w => [w.id, w]));
    const priv = designs.draft.widgets.filter(w => w.visible === 'private');
    if (priv.length) d = { ...d, widgets: designs.draft.widgets.map(w => pub.get(w.id) || (w.visible === 'private' ? w : null)).filter(Boolean) };
  }
  page = isMe ? { profile, list, designs } : null;
  shown = d;
  return pageHtml({ p: profile, d, list, isMe });
}

export function bindProfile(view, rerender) {
  const root = view.querySelector('.pp');
  if (root && shown) import('../profile/fx.js').then(({ mountFx }) => mountFx(root, shown));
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

let fontsLoaded = false;
function ensureFonts() {
  if (fontsLoaded) return;
  fontsLoaded = true;
  const l = document.createElement('link');
  l.rel = 'stylesheet';
  l.href = 'https://fonts.googleapis.com/css2?family=Instrument+Serif:ital@0;1&family=Space+Mono:wght@700&family=Caveat:wght@700&family=Press+Start+2P&family=Anton&display=swap';
  document.head.append(l);
}
