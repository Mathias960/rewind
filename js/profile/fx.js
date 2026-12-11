// Live effects for a profile page: canvas particles that react to the pointer,
// a spotlight that follows the cursor, 3D tilt, count-ups and a typed tagline.
// mountFx(root) starts everything inside root (.pp); it stops by itself when root leaves the DOM.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

/* ── Particles ─────────────────────────────────────────────────── */
const rnd = (a, b) => a + Math.random() * (b - a);
const KINDS = {
  stars: {
    n: 140, make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(.3, 1.5), p: rnd(0, 6.28), s: rnd(.6, 2) }),
    step(o, t) { o.a = .25 + .75 * (.5 + .5 * Math.sin(t * o.s * .002 + o.p)); },
    draw(c, o) { c.globalAlpha = o.a; c.fillStyle = '#fff'; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.28); c.fill(); },
  },
  rain: {
    n: 160, make: (w, h) => ({ x: rnd(0, w), y: rnd(-h, h), l: rnd(8, 22), vy: rnd(7, 13), a: rnd(.15, .45) }),
    step(o, t, w, h) { o.y += o.vy; o.x -= o.vy * .12; if (o.y > h + 20) { o.y = -20; o.x = rnd(0, w + 60); } },
    draw(c, o) { c.globalAlpha = o.a; c.strokeStyle = '#cfe3ff'; c.lineWidth = 1; c.beginPath(); c.moveTo(o.x, o.y); c.lineTo(o.x + o.l * .12, o.y - o.l); c.stroke(); },
  },
  snow: {
    n: 110, make: (w, h) => ({ x: rnd(0, w), y: rnd(-h, h), r: rnd(.8, 3.2), vy: rnd(.3, 1.1), p: rnd(0, 6.28) }),
    step(o, t, w, h) { o.y += o.vy; o.x += Math.sin(t * .001 + o.p) * .4; if (o.y > h + 5) { o.y = -5; o.x = rnd(0, w); } },
    draw(c, o) { c.globalAlpha = .55 + o.r / 8; c.fillStyle = '#fff'; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.28); c.fill(); },
  },
  petals: {
    n: 46, make: (w, h) => ({ x: rnd(0, w), y: rnd(-h, h), s: rnd(5, 10), vy: rnd(.5, 1.3), vx: rnd(.2, .8), rot: rnd(0, 6.28), vr: rnd(-.03, .03), p: rnd(0, 6.28), c: ['#ffc2d6', '#ff9cbd', '#ffd9e6'][Math.random() * 3 | 0] }),
    step(o, t, w, h) { o.y += o.vy; o.x += o.vx + Math.sin(t * .0015 + o.p) * .7; o.rot += o.vr; if (o.y > h + 12 || o.x > w + 12) { o.y = -12; o.x = rnd(-w * .2, w); } },
    draw(c, o) {
      c.save(); c.translate(o.x, o.y); c.rotate(o.rot); c.scale(1, Math.abs(Math.sin(o.rot * 2)) * .6 + .4);
      c.globalAlpha = .9; c.fillStyle = o.c; c.beginPath(); c.moveTo(0, -o.s);
      c.bezierCurveTo(o.s * .9, -o.s * .6, o.s * .7, o.s * .6, 0, o.s); c.bezierCurveTo(-o.s * .7, o.s * .6, -o.s * .9, -o.s * .6, 0, -o.s); c.fill(); c.restore();
    },
  },
  embers: {
    n: 70, glow: true, make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h * 1.4), r: rnd(.8, 2.4), vy: rnd(.4, 1.4), p: rnd(0, 6.28), life: rnd(0, 1) }),
    step(o, t, w, h) { o.y -= o.vy; o.x += Math.sin(t * .002 + o.p) * .6; o.life += .004; if (o.y < -10) { o.y = h + 10; o.x = rnd(0, w); o.life = 0; } },
    draw(c, o) { const a = .5 + .5 * Math.sin(o.life * 20 + o.p); c.globalAlpha = .4 + .6 * a; c.fillStyle = a > .7 ? '#ffd36b' : '#ff7a30'; c.shadowColor = '#ff6b20'; c.shadowBlur = 10; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.28); c.fill(); },
  },
  bubbles: {
    n: 40, make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h * 1.3), r: rnd(3, 11), vy: rnd(.3, .9), p: rnd(0, 6.28) }),
    step(o, t, w, h) { o.y -= o.vy; o.x += Math.sin(t * .0018 + o.p) * .5; if (o.y < -20) { o.y = h + 20; o.x = rnd(0, w); } },
    draw(c, o) {
      c.globalAlpha = .55; c.strokeStyle = 'rgba(200,240,255,.8)'; c.lineWidth = 1; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.28); c.stroke();
      c.globalAlpha = .7; c.fillStyle = '#fff'; c.beginPath(); c.arc(o.x - o.r * .35, o.y - o.r * .35, o.r * .18, 0, 6.28); c.fill();
    },
  },
  fireflies: {
    n: 38, glow: true, make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), a: rnd(0, 6.28), v: rnd(.2, .6), p: rnd(0, 6.28), r: rnd(1.4, 2.6) }),
    step(o, t, w, h) { o.a += rnd(-.15, .15); o.x += Math.cos(o.a) * o.v; o.y += Math.sin(o.a) * o.v; if (o.x < 0 || o.x > w) o.a = Math.PI - o.a; if (o.y < 0 || o.y > h) o.a = -o.a; },
    draw(c, o, t, col) { c.globalAlpha = .25 + .75 * Math.max(0, Math.sin(t * .002 + o.p)); c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 16; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.28); c.fill(); },
  },
  meteors: {
    n: 90, make: (w, h) => ({ x: rnd(0, w), y: rnd(0, h), r: rnd(.3, 1.2), p: rnd(0, 6.28) }),
    step() {},
    draw(c, o, t) { c.globalAlpha = .3 + .5 * (.5 + .5 * Math.sin(t * .0015 + o.p)); c.fillStyle = '#fff'; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.28); c.fill(); },
    extra(c, w, h, t, st, col) {
      // a few shooting stars crossing diagonally
      st.m ??= [];
      if (st.m.length < 3 && Math.random() < .012) st.m.push({ x: rnd(w * .1, w * 1.1), y: rnd(-h * .1, h * .4), v: rnd(7, 12), l: rnd(80, 180), life: 1 });
      for (const m of st.m) {
        m.x -= m.v; m.y += m.v * .55; m.life -= .012;
        const g = c.createLinearGradient(m.x, m.y, m.x + m.l, m.y - m.l * .55);
        g.addColorStop(0, '#fff'); g.addColorStop(.25, col); g.addColorStop(1, 'transparent');
        c.globalAlpha = Math.max(0, m.life); c.strokeStyle = g; c.lineWidth = 2; c.lineCap = 'round';
        c.beginPath(); c.moveTo(m.x, m.y); c.lineTo(m.x + m.l, m.y - m.l * .55); c.stroke();
      }
      st.m = st.m.filter(m => m.life > 0 && m.x > -200);
    },
  },
};
export const PARTICLE_KINDS = Object.keys(KINDS);

// One running particle field on a canvas. Returns stop().
export function particles(canvas, kind, { density = 60, color = '#e8173c', mouse = true, still = false } = {}) {
  const K = KINDS[kind];
  if (!K) return () => {};
  const ctx = canvas.getContext('2d');
  const dpr = Math.min(1.5, devicePixelRatio || 1);
  let w = 0, h = 0, list = [], raf = 0, alive = true;
  const st = {};
  const ptr = { x: -1e4, y: -1e4 };
  const size = () => {
    const r = canvas.getBoundingClientRect();
    if (!r.width) return;
    const nw = Math.round(r.width), nh = Math.round(r.height);
    if (nw === w && nh === h) return;
    w = nw; h = nh; canvas.width = w * dpr; canvas.height = h * dpr;
    const n = Math.round(K.n * (density / 60) * Math.min(2.5, (w * h) / (1280 * 800)));
    list = Array.from({ length: Math.max(6, n) }, () => K.make(w, h));
  };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();
  const host = canvas.closest('.pp') || canvas.parentElement;
  const onMove = (e) => { const r = canvas.getBoundingClientRect(); ptr.x = e.clientX - r.left; ptr.y = e.clientY - r.top; };
  const onLeave = () => { ptr.x = ptr.y = -1e4; };
  if (mouse) { host.addEventListener('pointermove', onMove); host.addEventListener('pointerleave', onLeave); }
  const frame = (t) => {
    if (!alive) return;
    if (!canvas.isConnected) return stop();
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.clearRect(0, 0, w, h);
    ctx.globalCompositeOperation = K.glow ? 'lighter' : 'source-over';
    for (const o of list) {
      if (!still) K.step(o, t, w, h);
      if (mouse) { // push particles away from the pointer
        const dx = o.x - ptr.x, dy = o.y - ptr.y, d2 = dx * dx + dy * dy;
        if (d2 < 14400) { const d = Math.sqrt(d2) || 1, f = (120 - d) / 120 * 3; o.x += dx / d * f; o.y += dy / d * f; }
      }
      ctx.shadowBlur = 0;
      K.draw(ctx, o, t, color);
    }
    ctx.shadowBlur = 0;
    if (K.extra && !still) K.extra(ctx, w, h, t, st, color);
    ctx.globalAlpha = 1;
    if (!still) raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);
  function stop() { alive = false; cancelAnimationFrame(raf); ro.disconnect(); host.removeEventListener('pointermove', onMove); host.removeEventListener('pointerleave', onLeave); }
  return stop;
}

/* ── Page wiring ───────────────────────────────────────────────── */
const stops = new WeakMap();
// The particle loop stops by itself once its canvas leaves the page.
// preview: no count-up or typing (the editor redraws on every change), and a running
// canvas from the previous draw (same settings) is passed in to keep particles going.
export const particleKey = (d) => [d.fx.particles, d.fx.density, d.fx.mouse, d.fx.motion, d.colors.accent].join('|');
export function mountFx(root, design, { preview = false, keep = null } = {}) {
  stops.get(root)?.forEach(f => f());
  const off = [];
  stops.set(root, off);
  const still = reduce || !design.fx.motion;
  const gated = root.classList.contains('pp-gated');

  const canvas = root.querySelector('.pp-canvas');
  if (canvas && design.fx.particles !== 'none') {
    if (keep && keep.dataset.key === particleKey(design)) canvas.replaceWith(keep);
    else {
      canvas.dataset.key = particleKey(design);
      particles(canvas, design.fx.particles, { density: design.fx.density, color: design.colors.accent, mouse: design.fx.mouse, still });
    }
  }

  // Spotlight + tilt: one pointer listener for the whole page
  if (design.fx.spotlight || design.fx.tilt) {
    let cur = null;
    const move = (e) => {
      const el = e.target.closest('.pw, .pp-card');
      if (cur && cur !== el) { cur.style.removeProperty('transform'); cur.classList.remove('is-tilt'); }
      cur = el;
      if (!el) return;
      const r = el.getBoundingClientRect();
      const x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--mx', `${x * 100}%`); el.style.setProperty('--my', `${y * 100}%`);
      if (design.fx.tilt && !still && !el.classList.contains('pp-card')) {
        el.classList.add('is-tilt');
        el.style.transform = `perspective(1100px) rotateX(${(.5 - y) * 5}deg) rotateY(${(x - .5) * 5}deg) translateY(-2px)`;
      }
    };
    const leave = () => { if (cur) { cur.style.removeProperty('transform'); cur.classList.remove('is-tilt'); cur = null; } };
    root.addEventListener('pointermove', move); root.addEventListener('pointerleave', leave);
    off.push(() => { root.removeEventListener('pointermove', move); root.removeEventListener('pointerleave', leave); });
  }

  // Numbers count up the first time they are seen
  const run = (el) => {
    const to = parseFloat(el.dataset.to), dec = +el.dataset.dec || 0;
    if (still || preview || !to) { el.textContent = to.toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec }); return; }
    const t0 = performance.now(), dur = 1400;
    const tick = (t) => {
      const k = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - k, 4);
      el.textContent = (to * e).toLocaleString('fr-FR', { minimumFractionDigits: dec, maximumFractionDigits: dec });
      if (k < 1 && el.isConnected) requestAnimationFrame(tick);
    };
    requestAnimationFrame(tick);
  };
  const io = new IntersectionObserver((es) => es.forEach(en => {
    if (!en.isIntersecting) return;
    en.target.classList.add('is-in');
    en.target.querySelectorAll('[data-to]').forEach(run);
    io.unobserve(en.target);
  }), { threshold: .15 });
  root.querySelectorAll('.pw, .pp-card').forEach(el => io.observe(el));
  off.push(() => io.disconnect());

  // Typed tagline
  const tag = root.querySelector('.pp-tagline[data-text]');
  if (tag) {
    const full = tag.dataset.text;
    if (still || preview || !design.fx.typing) tag.textContent = full;
    else {
      let i = 0, alive = true;
      tag.textContent = '';
      tag.classList.add('is-typing');
      const step = () => {
        if (!alive || !tag.isConnected) return;
        tag.textContent = full.slice(0, ++i);
        if (i < full.length) setTimeout(step, 28 + Math.random() * 50);
        else setTimeout(() => tag.classList.remove('is-typing'), 1600);
      };
      const go = () => setTimeout(step, 700);
      if (gated) root.addEventListener('pp-enter', go, { once: true }); else go();
      off.push(() => { alive = false; tag.textContent = full; });
    }
  }
  // guns.lol-style extras
  const cur = root.querySelector('.pp-cursor');
  if (cur && !still) off.push(cursorTrail(cur, design.fx.cursor, design.colors.accent));
  const play = bindPlayer(root, design, preview);
  const enter = root.parentElement?.querySelector('.pp-enter');
  if (enter) enter.onclick = () => {
    enter.classList.add('is-gone');
    root.classList.remove('pp-gated');
    root.dispatchEvent(new Event('pp-enter'));
    play?.();
    setTimeout(() => enter.remove(), 900);
  };
  else if (play && !preview) {
    // no entry screen: try now, browsers usually wait for a first click
    play();
    const once = () => { if (music.audio?.paused) play(); };
    root.addEventListener('pointerdown', once, { once: true });
  }
  if (!preview) {
    bumpViews(root);
    if (design.fx.title) off.push(tabTitle(root, root.querySelector('.pp-name')?.dataset.text || ''));
  }
  return () => off.forEach(f => f());
}

/* ── Cursor trails ────────────────────────────────────────────── */
const TRAILS = {
  sparkle: { every: 1, make: (x, y) => ({ x, y, vx: rnd(-.6, .6), vy: rnd(-.8, .4), r: rnd(2, 4.5), life: 1, d: rnd(.018, .03), rot: rnd(0, 6.28) }),
    draw(c, o, col) { c.save(); c.translate(o.x, o.y); c.rotate(o.rot); c.globalAlpha = o.life; c.fillStyle = o.life > .6 ? '#fff' : col; c.shadowColor = col; c.shadowBlur = 10;
      const r = o.r * (.5 + o.life * .5); c.beginPath(); for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4, rr = k % 2 ? r * .35 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.fill(); c.restore(); } },
  comet: { every: 1, make: (x, y) => ({ x, y, vx: 0, vy: 0, r: 7, life: 1, d: .045 }),
    draw(c, o, col) { c.globalAlpha = o.life * .8; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 18; c.beginPath(); c.arc(o.x, o.y, o.r * o.life, 0, 6.28); c.fill(); } },
  glow: { every: 3, make: (x, y) => ({ x, y, vx: 0, vy: 0, r: 26, life: 1, d: .035 }),
    draw(c, o, col) { const g = c.createRadialGradient(o.x, o.y, 0, o.x, o.y, o.r); g.addColorStop(0, col); g.addColorStop(1, 'transparent'); c.globalAlpha = o.life * .35; c.fillStyle = g; c.beginPath(); c.arc(o.x, o.y, o.r, 0, 6.28); c.fill(); } },
  hearts: { every: 4, make: (x, y) => ({ x, y, vx: rnd(-.4, .4), vy: rnd(-1.4, -.6), r: rnd(9, 15), life: 1, d: .02 }),
    draw(c, o, col) { c.globalAlpha = o.life; c.fillStyle = col; c.shadowColor = col; c.shadowBlur = 8; c.font = `${o.r}px sans-serif`; c.textAlign = 'center'; c.fillText('♥', o.x, o.y); } },
  pixel: { every: 1, make: (x, y) => ({ x: Math.round(x / 6) * 6, y: Math.round(y / 6) * 6, vx: 0, vy: rnd(.5, 1.6), r: 5, life: 1, d: .03 }),
    draw(c, o, col) { c.globalAlpha = o.life; c.fillStyle = Math.random() > .5 ? col : '#fff'; c.fillRect(o.x, o.y, o.r, o.r); } },
};
function cursorTrail(canvas, kind, color) {
  const T = TRAILS[kind], ctx = canvas.getContext('2d'), dpr = Math.min(devicePixelRatio || 1, 1.5);
  let ps = [], n = 0, raf = 0;
  const fit = () => { const r = canvas.getBoundingClientRect(); canvas.width = r.width * dpr; canvas.height = r.height * dpr; };
  fit();
  const ro = new ResizeObserver(fit); ro.observe(canvas);
  const host = canvas.parentElement;
  const move = (e) => {
    if (n++ % T.every) return;
    const r = canvas.getBoundingClientRect();
    ps.push(T.make(e.clientX - r.left, e.clientY - r.top));
    if (ps.length > 140) ps.shift();
    if (!raf) raf = requestAnimationFrame(loop);
  };
  const loop = () => {
    raf = 0;
    if (!canvas.isConnected) { ro.disconnect(); host.removeEventListener('pointermove', move); return; }
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0); ctx.clearRect(0, 0, canvas.width, canvas.height);
    ps = ps.filter(o => (o.life -= o.d) > 0);
    ps.forEach(o => { o.x += o.vx; o.y += o.vy; ctx.save(); T.draw(ctx, o, color); ctx.restore(); });
    if (ps.length) raf = requestAnimationFrame(loop);
  };
  host.addEventListener('pointermove', move);
  return () => { host.removeEventListener('pointermove', move); ro.disconnect(); };
}

/* ── Profile music: one player for the whole app ─────────────── */
const music = { id: '', audio: null, root: null, timer: 0 };
const fmt = (s) => `${Math.floor(s / 60)}:${String(Math.floor(s % 60)).padStart(2, '0')}`;
function stopMusic() { music.audio?.pause(); }
async function loadTrack(id, volume) {
  if (music.id === id && music.audio) return music.audio;
  stopMusic();
  const { trackPreview } = await import('../api/deezer.js');
  const url = await trackPreview(id);
  if (!url) return null;
  music.id = id;
  music.audio = Object.assign(new Audio(url), { loop: true, volume: volume / 100, preload: 'auto' });
  return music.audio;
}
function bindPlayer(root, d, preview) {
  const el = root.querySelector('.pp-player');
  if (!el) { if (music.root && !music.root.isConnected) stopMusic(); return null; }
  music.root = root;
  clearInterval(music.timer);
  // leaving the page (another route, or the editor redrew without music) stops the sound
  music.timer = setInterval(() => { if (!music.root?.isConnected) { stopMusic(); clearInterval(music.timer); } }, 400);
  const btn = el.querySelector('.pp-pl-play'), bar = el.querySelector('.pp-pl-bar i'), cur = el.querySelector('[data-cur]'), vol = el.querySelector('.pp-pl-vol input');
  const paint = () => {
    const a = music.audio;
    el.classList.toggle('is-playing', !!a && !a.paused && music.id === d.music.id);
    if (a && music.id === d.music.id && a.duration) { bar.style.transform = `scaleX(${a.currentTime / a.duration})`; cur.textContent = fmt(a.currentTime); }
  };
  const ready = loadTrack(d.music.id, d.music.volume);
  const play = async () => { const a = await ready; if (!a) return; a.volume = vol.value / 100; try { await a.play(); } catch { /* blocked until a click */ } paint(); };
  btn.onclick = async () => { const a = await ready; if (a && !a.paused) { a.pause(); paint(); } else play(); };
  vol.oninput = () => { if (music.audio) music.audio.volume = vol.value / 100; };
  const tick = setInterval(() => { if (!el.isConnected) return clearInterval(tick); paint(); }, 250);
  paint();
  return play;
}

/* ── Views counter, animated tab title ───────────────────────── */
async function bumpViews(root) {
  const el = root.querySelector('.pp-views[data-pid]');
  if (!el) return;
  const pid = el.dataset.pid, key = `rv-view-${pid}`;
  if (sessionStorage.getItem(key)) return;
  sessionStorage.setItem(key, '1');
  const { data } = await window.supabase.rpc('bump_profile_view', { p_id: pid });
  if (typeof data === 'number' && el.isConnected) el.querySelector('b').textContent = data.toLocaleString('fr-FR');
}
function tabTitle(root, name) {
  const base = document.title;
  let i = 0, dir = 1;
  const t = setInterval(() => {
    if (!root.isConnected) { clearInterval(t); document.title = base; return; }
    i += dir;
    if (i >= name.length + 6) dir = -1; else if (i <= 0) dir = 1;
    document.title = `${name.slice(0, Math.min(i, name.length)) || '•'}${i <= name.length ? '|' : ''}`;
  }, 260);
  return () => { clearInterval(t); document.title = base; };
}

// Editor tile: the trail follows a looping path so it can be seen without the mouse
export function demoTrail(canvas, kind, color) {
  cursorTrail(canvas, kind, color);
  const host = canvas.parentElement;
  let t = 0;
  const go = () => {
    if (!canvas.isConnected) return;
    const r = canvas.getBoundingClientRect();
    t += .05;
    host.dispatchEvent(new PointerEvent('pointermove', { clientX: r.left + r.width / 2 + Math.cos(t) * r.width * .32, clientY: r.top + r.height / 2 + Math.sin(t * 2) * r.height * .25 }));
    requestAnimationFrame(go);
  };
  if (!reduce) requestAnimationFrame(go);
}
