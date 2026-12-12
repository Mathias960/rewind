// Route changes cross-fade with the View Transitions API where available.
// No scroll hijacking, reveals, parallax or tilt: the page scrolls like a page (see DESIGN.md).
const reduce = matchMedia('(prefers-reduced-motion: reduce)').matches;

export function transition(update) {
  if (reduce || !document.startViewTransition) return update();
  const vt = document.startViewTransition(update);
  // a quick second click skips the first transition: that is expected, not an error
  vt.ready.catch(() => {}); vt.finished.catch(() => {});
  return vt.updateCallbackDone;
}

export const toTop = () => scrollTo(0, 0);
