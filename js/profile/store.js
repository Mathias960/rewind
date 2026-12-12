// Loading and saving profile designs (public.profile_designs) and identity (public.profiles).
import { normalise, fromLegacy, publicCopy } from './design.js';

const sb = () => window.supabase;
const IDENTITY = ['display_name', 'username', 'bio', 'pronouns', 'status_emoji', 'status_text', 'avatar_url', 'links'];

export const identityOf = (p) => Object.fromEntries(IDENTITY.map(k => [k, k === 'links' ? [...(p.links || [])] : (p[k] ?? '')]));

// Visitors get the published copy; the owner also gets their draft (RLS hides it from others).
export async function loadDesigns(profile) {
  const { data } = await sb().from('profile_designs').select('kind, data, updated_at').eq('user_id', profile.id);
  const rows = Object.fromEntries((data || []).map(r => [r.kind, r]));
  const published = rows.published ? normalise(rows.published.data) : fromLegacy(profile);
  const draftRaw = rows.draft?.data;
  return {
    published,
    hasPublished: !!rows.published,
    draft: draftRaw ? normalise(draftRaw) : null,
    draftIdentity: draftRaw?.identity && typeof draftRaw.identity === 'object' ? { ...identityOf(profile), ...draftRaw.identity } : null,
    draftAt: rows.draft?.updated_at || null,
  };
}

const friendly = (error) => {
  if (!error) return '';
  if (error.code === '23505') return 'Ce pseudo est déjà pris. Choisis-en un autre.';
  if (error.code === '23514') return 'Une valeur n’est pas acceptée (texte trop long, pseudo ou image non valide). Vérifie tes réglages.';
  if (/fetch|network/i.test(error.message || '')) return 'Connexion impossible. Vérifie ton réseau et réessaie.';
  return error.message || 'Une erreur est survenue.';
};

function cleanIdentity(id) {
  const t = (v, n) => String(v ?? '').trim().slice(0, n);
  return {
    display_name: t(id.display_name, 40) || null,
    username: t(id.username, 24).toLowerCase(),
    bio: t(id.bio, 300) || null,
    pronouns: t(id.pronouns, 30) || null,
    status_emoji: t(id.status_emoji, 16) || null,
    status_text: t(id.status_text, 80) || null,
    avatar_url: id.avatar_url || null,
    links: (id.links || []).map(l => String(l).trim()).filter(Boolean).slice(0, 6),
  };
}

// Save a private working copy. Identity rides along so nothing is lost before publishing.
export async function saveDraft(userId, design, identity) {
  const data = { ...design, identity: cleanIdentity(identity) };
  const { error } = await sb().from('profile_designs').upsert({ user_id: userId, kind: 'draft', data, updated_at: new Date().toISOString() });
  return friendly(error);
}

// Publish: identity first (it can fail on a taken username), then the public design, then the draft.
export async function publish(userId, design, identity) {
  const id = cleanIdentity(identity);
  if (!/^[a-z0-9_]{2,24}$/.test(id.username)) return 'Le pseudo doit faire de 2 à 24 caractères : lettres minuscules, chiffres ou _.';
  const banner = design.hero.image || '';
  let { error } = await sb().from('profiles').update({ ...id, banner_url: banner.includes('/storage/v1/object/public/avatars/') ? banner : null }).eq('id', userId);
  if (error) return friendly(error);
  ({ error } = await sb().from('profile_designs').upsert({ user_id: userId, kind: 'published', data: publicCopy(design), updated_at: new Date().toISOString() }));
  if (error) return friendly(error);
  return saveDraft(userId, design, identity);
}

export async function usernameFree(name, userId) {
  const { data } = await sb().from('profiles').select('id').eq('username', name).maybeSingle();
  return !data || data.id === userId;
}

/* ── Images ───────────────────────────────────────────────────── */
export const MAX_INPUT = 15 * 1024 * 1024; // what we accept from the picker
const MAX_STORED = 2 * 1024 * 1024;        // what the storage bucket accepts

export function checkFile(file, { gif = false } = {}) {
  const types = ['image/jpeg', 'image/png', 'image/webp', ...(gif ? ['image/gif'] : [])];
  if (!types.includes(file.type)) return gif ? 'Formats acceptés : JPG, PNG, WebP ou GIF.' : 'Formats acceptés : JPG, PNG ou WebP.';
  if (file.size > MAX_INPUT) return 'Cette image dépasse 15 Mo. Choisis-en une plus légère.';
  if (file.type === 'image/gif' && file.size > MAX_STORED) return 'Les GIF doivent faire moins de 2 Mo.';
  return '';
}

// Re-encode to WebP at the largest size that fits the bucket limit.
export async function encode(canvasDraw, w, h) {
  for (const [k, q] of [[1, 0.95], [1, 0.88], [0.85, 0.88], [0.7, 0.85], [0.55, 0.82]]) {
    const c = Object.assign(document.createElement('canvas'), { width: Math.round(w * k), height: Math.round(h * k) });
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    canvasDraw(ctx, c.width, c.height);
    const blob = await new Promise(r => c.toBlob(r, 'image/webp', q));
    if (blob && blob.size <= MAX_STORED) return blob;
  }
  throw new Error('Image trop lourde, même compressée.');
}

// Resize without cropping (banners, backgrounds, gallery): positioning is done in CSS.
export async function resized(file, maxW) {
  if (file.type === 'image/gif') return file;
  const bmp = await createImageBitmap(file);
  const k = Math.min(1, maxW / bmp.width);
  return encode((ctx, w, h) => ctx.drawImage(bmp, 0, 0, w, h), bmp.width * k, bmp.height * k);
}

export async function uploadVideo(userId, file) {
  if (!['video/mp4', 'video/webm'].includes(file.type)) throw new Error('Formats acceptés : MP4 ou WebM.');
  if (file.size > 15 * 1024 * 1024) throw new Error('Cette vidéo dépasse 15 Mo. Raccourcis-la ou compresse-la.');
  const path = `${userId}/bg-${Date.now()}.${file.type === 'video/webm' ? 'webm' : 'mp4'}`;
  const { error } = await sb().storage.from('media').upload(path, file, { contentType: file.type, cacheControl: '31536000' });
  if (error) throw new Error(`L’envoi a échoué : ${error.message}`);
  return sb().storage.from('media').getPublicUrl(path).data.publicUrl;
}

export async function upload(userId, blob, kind) {
  const ext = blob.type === 'image/gif' ? 'gif' : 'webp';
  const path = `${userId}/${kind}-${Date.now()}.${ext}`;
  const { error } = await sb().storage.from('avatars').upload(path, blob, { contentType: blob.type || 'image/webp', cacheControl: '31536000' });
  if (error) throw new Error(`L’envoi a échoué : ${error.message}`);
  return sb().storage.from('avatars').getPublicUrl(path).data.publicUrl;
}
