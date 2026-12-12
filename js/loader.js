// The "Rewind" screen: shown once, on the first load of the site, and lifted when the
// first page and its top image are ready. Later navigations use a plain cross-fade.
import { transition, rendered } from './motion.js';
const wait = (ms) => new Promise(r => setTimeout(r, ms));
let first = true;

// the first big image of the page (hero, title backdrop, profile banner), 2.5 s at most
function topImage() {
  const img = document.querySelector('#view .hero-slide.on .hero-img, #view .m-backdrop, #view .pf-banner img');
  if (!img) return Promise.resolve();
  return Promise.race([img.decode().catch(() => {}), wait(2500)]);
}

export async function withLoader(update) {
  if (!first) return transition(update);
  first = false;
  await Promise.all([update(), wait(1300)]);   // let the letters finish rising
  rendered();
  await topImage();
  const el = document.getElementById('loader');
  el?.classList.add('done');
  setTimeout(() => el?.remove(), 1100);
}
