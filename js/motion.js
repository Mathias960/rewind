// Site-wide motion: smooth scrolling, scroll reveals, hero parallax, count-ups, tilt.
// Everything is skipped when the visitor asks for reduced motion.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export async function initMotion() {
  if (reduce) { document.documentElement.classList.add('no-motion'); return; }

  try {
    const { default: Lenis } = await import('https://cdn.jsdelivr.net/npm/lenis@1.3.30/+esm');
    const lenis = new Lenis({ lerp: 0.09, wheelMultiplier: 1, smoothWheel: true });
    window.lenis = lenis;
    const raf = (t) => { lenis.raf(t); requestAnimationFrame(raf); };
    requestAnimationFrame(raf);
    // A modal stops the page from scrolling behind it
    new MutationObserver(() => (document.querySelector('dialog[open]') ? lenis.stop() : lenis.start()))
      .observe(document.body, { subtree: true, attributes: true, attributeFilter: ['open'] });
  } catch { /* CDN unreachable: native scrolling still works */ }

  // Reveal blocks as they enter the viewport
  const io = new IntersectionObserver((entries) => {
    for (const e of entries) {
      if (!e.isIntersecting) continue;
      e.target.classList.add('in');
      countUp(e.target);
      io.unobserve(e.target);
    }
  }, { rootMargin: '0px 0px -8% 0px', threshold: 0.08 });

  const SEL = '.rail, .activity, .activity-empty, .m-section, .pf-section, .pf-stats, .page-head, .pc-block, .grid > .card';
  const scan = (root) => root.querySelectorAll?.(SEL).forEach(el => {
    if (el.classList.contains('reveal')) return;
    el.classList.add('reveal');
    io.observe(el);
  });
  scan(document);
  new MutationObserver((muts) => muts.forEach(m => m.addedNodes.forEach(n => n.nodeType === 1 && scan(n.parentElement || n))))
    .observe(document.getElementById('app'), { childList: true, subtree: true });

  // Hero parallax: backdrop drifts slower than the page, copy fades out
  let ticking = false;
  addEventListener('scroll', () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      const y = scrollY;
      const hero = document.querySelector('.hero, .m-hero, .pf-top');
      if (!hero || y > innerHeight * 1.2) return;
      hero.style.setProperty('--py', `${y * 0.35}px`);
      hero.style.setProperty('--fade', Math.max(0, 1 - y / (innerHeight * 0.7)).toFixed(3));
    });
  }, { passive: true });

  // Gentle 3D tilt on anything marked data-tilt
  document.addEventListener('pointermove', (e) => {
    const el = e.target.closest?.('[data-tilt]');
    document.querySelectorAll('[data-tilt].tilting').forEach(t => { if (t !== el) { t.classList.remove('tilting'); t.style.transform = ''; } });
    if (!el) return;
    const r = el.getBoundingClientRect();
    const x = (e.clientX - r.left) / r.width - 0.5, y = (e.clientY - r.top) / r.height - 0.5;
    el.classList.add('tilting');
    el.style.transform = `perspective(900px) rotateY(${x * 14}deg) rotateX(${-y * 14}deg) translateZ(10px)`;
    el.style.setProperty('--gx', `${(x + 0.5) * 100}%`);
    el.style.setProperty('--gy', `${(y + 0.5) * 100}%`);
  });
}

function countUp(root) {
  root.querySelectorAll?.('[data-count]').forEach(el => {
    const to = parseFloat(el.dataset.count);
    if (!isFinite(to) || to === 0) return;
    const dec = String(el.dataset.count).includes('.') ? 1 : 0;
    const t0 = performance.now(), dur = 1200;
    const step = (t) => {
      const k = Math.min(1, (t - t0) / dur), ease = 1 - Math.pow(1 - k, 4);
      el.textContent = (to * ease).toFixed(dec);
      if (k < 1) requestAnimationFrame(step);
    };
    requestAnimationFrame(step);
  });
}

// Route changes cross-fade with the View Transitions API where available
export function transition(update) {
  if (reduce || !document.startViewTransition) return update();
  const vt = document.startViewTransition(update);
  // a quick second click skips the first transition: that is expected, not an error
  vt.ready.catch(() => {}); vt.finished.catch(() => {});
  return vt.updateCallbackDone;
}

export function toTop() {
  if (window.lenis) window.lenis.scrollTo(0, { immediate: true });
  else scrollTo(0, 0);
}
