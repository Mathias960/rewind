// One audio element for the whole site and a bar at the bottom of the screen.
// Tracks: { id, title, artist, cover, href?, preview? }. Deezer previews are signed and
// expire, so a missing or stale preview is fetched again from the track id.

const audio = new Audio();
audio.preload = 'auto';
const S = { queue: [], i: -1, source: '', base: +(localStorage.getItem('rv-vol') ?? .7) };
audio.volume = S.base;
let bar = null;

const fmt = (s) => (isFinite(s) ? `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}` : '0:30');
export const state = () => ({ track: S.queue[S.i] || null, playing: !audio.paused && !!audio.src, source: S.source, t: audio.currentTime, d: audio.duration || 30 });
const emit = (type = 'player:change') => { window.dispatchEvent(new CustomEvent(type, { detail: state() })); };

async function load() {
  const t = S.queue[S.i];
  if (!t) return;
  ensureBar();
  paint();
  let url = t.preview;
  if (!url) { const { trackPreview } = await import('./api/deezer.js'); url = await trackPreview(t.id); }
  if (S.queue[S.i] !== t) return;            // another track was chosen meanwhile
  if (!url) { if (S.i < S.queue.length - 1) { S.i++; return load(); } return; }
  audio.src = url;
  audio.loop = S.source === 'profile' && S.queue.length === 1;
  try { await audio.play(); } catch { /* the browser waits for a click */ }
  session(t);
  emit();
}

export function play(queue, i = 0, { source = 'site', volume } = {}) {
  S.queue = queue; S.i = i; S.source = source;
  audio.volume = volume ?? S.base;
  return load();
}
export function toggle() { if (!audio.src) return load(); audio.paused ? audio.play().catch(() => {}) : audio.pause(); }
export function next() { if (S.i < S.queue.length - 1) { S.i++; load(); } }
export function prev() { if (audio.currentTime > 3 || S.i === 0) audio.currentTime = 0; else { S.i--; load(); } }
export function seek(f) { if (audio.duration) audio.currentTime = f * audio.duration; }
export function setVolume(v, { keep = true } = {}) {
  audio.volume = v;
  if (keep) { S.base = v; localStorage.setItem('rv-vol', String(v)); }
  paint();
}
export function stop() {
  audio.pause(); audio.removeAttribute('src'); audio.load();
  S.queue = []; S.i = -1; S.source = '';
  bar?.classList.remove('is-on');
  document.body.classList.remove('has-pbar');
  emit();
}
// Route change: music started by a profile belongs to that profile
export function leave() { if (S.source === 'profile') stop(); }

audio.addEventListener('play', () => { emit(); paint(); });
audio.addEventListener('pause', () => { emit(); paint(); });
audio.addEventListener('ended', () => { if (S.i < S.queue.length - 1) next(); else { emit(); paint(); } });
let raf = 0;
audio.addEventListener('timeupdate', () => {
  if (raf) return;
  raf = requestAnimationFrame(() => { raf = 0; emit('player:time'); paintTime(); });
});

/* ── Media Session: lock screen and media keys ──────────────── */
function session(t) {
  if (!('mediaSession' in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({ title: t.title, artist: t.artist, artwork: t.cover ? [{ src: t.cover, sizes: '500x500' }] : [] });
  const ms = navigator.mediaSession;
  ms.setActionHandler('play', () => audio.play());
  ms.setActionHandler('pause', () => audio.pause());
  ms.setActionHandler('previoustrack', prev);
  ms.setActionHandler('nexttrack', next);
}

/* ── The bar ─────────────────────────────────────────────────── */
const I = {
  play: '<path d="M7 4.5v15l13-7.5z" fill="currentColor"/>',
  pause: '<rect x="6" y="4.5" width="4" height="15" rx="1" fill="currentColor"/><rect x="14" y="4.5" width="4" height="15" rx="1" fill="currentColor"/>',
  prev: '<path d="M18 5v14L8 12zM6 5v14" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  next: '<path d="M6 5v14l10-7zM18 5v14" fill="currentColor" stroke="currentColor" stroke-width="2" stroke-linecap="round"/>',
  vol: '<path d="M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 6a9 9 0 0 1 0 12" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/>',
  close: '<path d="M6 6l12 12M18 6L6 18" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"/>',
};
const svg = (k, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" aria-hidden="true">${I[k]}</svg>`;

function ensureBar() {
  if (bar) return;
  bar = document.createElement('div');
  bar.className = 'pbar';
  bar.setAttribute('role', 'region');
  bar.setAttribute('aria-label', 'Lecteur de musique');
  bar.innerHTML = `
    <div class="pbar-in">
      <a class="pbar-now"><img alt=""></a>
      <div class="pbar-mid">
        <p class="pbar-txt"><b></b><small></small></p>
        <div class="pbar-seek"><span data-t>0:00</span><div class="pbar-track" role="slider" tabindex="0" aria-label="Position" aria-valuemin="0" aria-valuemax="100"><i></i></div><span data-d>0:30</span></div>
      </div>
      <div class="pbar-ctrl">
        <button type="button" data-p="prev" aria-label="Titre précédent">${svg('prev', 15)}</button>
        <button type="button" data-p="toggle" class="pbar-play" aria-label="Lecture">${svg('play', 17)}</button>
        <button type="button" data-p="next" aria-label="Titre suivant">${svg('next', 15)}</button>
      </div>
      <div class="pbar-side">
        <label class="pbar-vol">${svg('vol', 16)}<input type="range" min="0" max="100" aria-label="Volume"></label>
        <button type="button" data-p="stop" class="pbar-x" aria-label="Fermer le lecteur">${svg('close', 16)}</button>
      </div>
    </div>`;
  document.body.append(bar);
  bar.addEventListener('click', (e) => {
    const b = e.target.closest('[data-p]');
    if (b) ({ prev, next, toggle, stop })[b.dataset.p]();
  });
  const track = bar.querySelector('.pbar-track');
  const at = (e) => { const r = track.getBoundingClientRect(); seek(Math.min(1, Math.max(0, (e.clientX - r.left) / r.width))); };
  track.addEventListener('pointerdown', (e) => { at(e); track.setPointerCapture(e.pointerId); track.onpointermove = at; });
  track.addEventListener('pointerup', () => { track.onpointermove = null; });
  track.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight') audio.currentTime = Math.min(audio.duration || 30, audio.currentTime + 5);
    if (e.key === 'ArrowLeft') audio.currentTime = Math.max(0, audio.currentTime - 5);
  });
  bar.querySelector('.pbar-vol input').oninput = (e) => setVolume(e.target.value / 100, { keep: S.source !== 'profile' });
}

function paint() {
  if (!bar) return;
  const t = S.queue[S.i];
  const on = !!t && S.source !== 'profile';   // a profile shows its own player in the card
  bar.classList.toggle('is-on', on);
  document.body.classList.toggle('has-pbar', on);
  if (!t) return;
  const now = bar.querySelector('.pbar-now');
  if (t.href) now.href = t.href; else now.removeAttribute('href');
  const img = now.querySelector('img');
  if (img.getAttribute('src') !== (t.cover || '')) {
    img.src = t.cover || '';
    // the bar takes the colour of the cover
    bar.style.removeProperty('--pb');
    if (t.cover) import('./profile/design.js').then(m => m.accentFrom(t.cover)).then(c => { if (c && S.queue[S.i] === t) bar.style.setProperty('--pb', c); });
  }
  bar.querySelector('.pbar-txt b').textContent = t.title;
  bar.querySelector('.pbar-txt small').textContent = t.artist;
  bar.querySelector('.pbar-play').innerHTML = svg(audio.paused ? 'play' : 'pause', 18);
  bar.querySelector('.pbar-play').setAttribute('aria-label', audio.paused ? 'Lecture' : 'Pause');
  bar.querySelector('[data-p="prev"]').disabled = S.i <= 0 && S.queue.length < 2;
  bar.querySelector('[data-p="next"]').disabled = S.i >= S.queue.length - 1;
  bar.querySelector('.pbar-vol input').value = Math.round(audio.volume * 100);
  bar.classList.toggle('is-playing', !audio.paused);
  paintTime();
}
function paintTime() {
  if (!bar) return;
  const d = audio.duration || 30;
  bar.querySelector('.pbar-track i').style.transform = `scaleX(${audio.currentTime / d})`;
  bar.querySelector('.pbar-track').setAttribute('aria-valuenow', String(Math.round(audio.currentTime / d * 100)));
  bar.querySelector('[data-t]').textContent = fmt(audio.currentTime);
  bar.querySelector('[data-d]').textContent = fmt(d);
}
export { fmt };
