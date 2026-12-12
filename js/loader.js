// The "Rewind" curtain: covers the screen while a page renders, lifts once its top image is ready.
// First load: it is already on screen. Each later navigation: it rises from the bottom first.
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise(r => setTimeout(r, ms));
const frame = () => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)));
let first = true;
let run = 0;

// the first big image of the new page (hero, title backdrop, profile banner), 2.5 s at most
function topImage() {
  const img = document.querySelector('#view .hero-slide.on .hero-img, #view .m-backdrop, #view .pf-banner img');
  if (!img) return Promise.resolve();
  return Promise.race([img.decode().catch(() => {}), wait(2500)]);
}

export async function withLoader(update) {
  const el = document.getElementById('loader');
  if (!el || (reduce && !first)) return update();
  const id = ++run;
  if (first) {
    first = false;
    await Promise.all([update(), wait(1300)]);   // let the letters finish rising
  } else {
    el.className = 'loader-screen below';         // parked under the screen, no transition
    await frame();
    el.className = 'loader-screen curtain cover';     // rises over the page
    await wait(480);                              // fully covered before the old page goes away
    await Promise.all([update(), wait(250)]);
  }
  await topImage();
  if (id !== run) return;                         // a newer navigation owns the curtain now
  el.classList.add('done');
}
