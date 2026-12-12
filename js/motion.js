// Motion that answers what the visitor does (see DESIGN.md):
//  - a page change cross-fades (View Transitions API);
//  - the poster you click flies to its place on the title page, and back again;
//  - images fade in once loaded instead of painting in pieces;
//  - after each page change, 'route-rendered' fires inside the transition (the nav moves its marker then).
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;
const wait = (ms) => new Promise(r => setTimeout(r, ms));

// Images: hidden only when this script runs (html.js-fade), shown on load or on error
document.documentElement.classList.add('js-fade');
const shown = (e) => e.target.tagName === 'IMG' && e.target.classList.add('ld');
document.addEventListener('load', shown, true);
document.addEventListener('error', shown, true);

// The poster that was clicked, and the title page we are on (to fly back to its card)
let clicked = null, lastTitle = '';
document.addEventListener('click', (e) => {
  const a = e.target.closest?.('a[href^="#/m/"]');
  clicked = a?.querySelector('.card-poster') || null;
}, true);

const inView = (el) => { const r = el.getBoundingClientRect(); return r.bottom > 0 && r.top < innerHeight && r.width > 0; };
const name = (el, n) => { if (el) el.style.viewTransitionName = n; };

// called once a page is in place
export function rendered() {
  lastTitle = location.hash.startsWith('#/m/') ? location.hash : '';
  dispatchEvent(new Event('route-rendered'));
}

async function fly(update) {
  const from = clicked && inView(clicked) ? clicked : document.querySelector('#view .m-poster');
  const back = lastTitle;
  clicked = null;
  name(from, 'poster');
  return async () => {
    await update();
    name(from, '');
    let to = document.querySelector('#view .m-poster');
    if (!to && back) to = [...document.querySelectorAll(`#view a[href="${back}"] .card-poster`)].find(inView);
    if (from && to) {
      const img = to.tagName === 'IMG' ? to : to.querySelector('img');
      img?.classList.add('ld');
      if (img) await Promise.race([img.decode().catch(() => {}), wait(300)]);
      name(to, 'poster');
    }
    rendered();
    return to;
  };
}

export async function transition(update) {
  if (reduce || !document.startViewTransition) {
    await update();
    return rendered();
  }
  const run = await fly(update);
  let to = null;
  const vt = document.startViewTransition(async () => { to = await run(); });
  // a quick second click skips the first transition: that is expected, not an error
  vt.ready.catch(() => {});
  vt.finished.catch(() => {}).finally(() => name(to, ''));
  return vt.updateCallbackDone;
}

export const toTop = () => scrollTo(0, 0);
