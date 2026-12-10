// Image cropper: drag to position, slider or wheel to zoom. Resolves to a WebP blob, or null if cancelled.
import { encode } from './store.js';

export function cropImage(file, { aspect = 1, out = 1024, title = 'Recadrer', round = false } = {}) {
  return new Promise(async (resolve) => {
    let bmp;
    try { bmp = await createImageBitmap(file); } catch { return resolve(Promise.reject(new Error('Cette image ne peut pas être lue.'))); }
    const url = URL.createObjectURL(file);
    const el = document.createElement('div');
    el.className = 'crop';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', title);
    el.innerHTML = `
      <div class="crop-card">
        <h3>${title}</h3>
        <div class="crop-view${round ? ' is-round' : ''}" style="aspect-ratio:${aspect}"><img src="${url}" alt="" draggable="false"></div>
        <label class="crop-zoom"><span>Zoom</span><input type="range" min="1" max="4" step="0.01" value="1" aria-label="Zoom"></label>
        <p class="fine">Fais glisser l’image pour la placer.</p>
        <div class="crop-actions"><button type="button" class="pp-btn" data-x>Annuler</button><button type="button" class="pp-btn pp-btn-main" data-ok>Valider</button></div>
      </div>`;
    document.querySelector('dialog[open]')?.append(el) ?? document.body.append(el);
    const view = el.querySelector('.crop-view');
    const img = el.querySelector('img');
    const zoomIn = el.querySelector('input');
    let W, H, base, zoom = 1, ox = 0, oy = 0;

    const layout = () => {
      W = view.clientWidth; H = view.clientHeight;
      base = Math.max(W / bmp.width, H / bmp.height);
      clamp(); paint();
    };
    const scale = () => base * zoom;
    const clamp = () => {
      const s = scale();
      ox = Math.min(0, Math.max(W - bmp.width * s, ox));
      oy = Math.min(0, Math.max(H - bmp.height * s, oy));
    };
    const paint = () => { img.style.transform = `translate(${ox}px, ${oy}px) scale(${scale()})`; };
    const zoomTo = (z, cx = W / 2, cy = H / 2) => {
      const s0 = scale();
      zoom = Math.min(4, Math.max(1, z));
      const s1 = scale();
      ox = cx - (cx - ox) * (s1 / s0); oy = cy - (cy - oy) * (s1 / s0);
      zoomIn.value = zoom; clamp(); paint();
    };
    img.style.width = `${bmp.width}px`; img.style.height = `${bmp.height}px`;
    requestAnimationFrame(() => { layout(); ox = (W - bmp.width * scale()) / 2; oy = (H - bmp.height * scale()) / 2; clamp(); paint(); });

    let drag = null;
    view.addEventListener('pointerdown', (e) => { drag = { x: e.clientX - ox, y: e.clientY - oy }; view.setPointerCapture(e.pointerId); });
    view.addEventListener('pointermove', (e) => { if (!drag) return; ox = e.clientX - drag.x; oy = e.clientY - drag.y; clamp(); paint(); });
    view.addEventListener('pointerup', () => { drag = null; });
    view.addEventListener('wheel', (e) => { e.preventDefault(); const r = view.getBoundingClientRect(); zoomTo(zoom * (e.deltaY < 0 ? 1.08 : 0.92), e.clientX - r.left, e.clientY - r.top); }, { passive: false });
    zoomIn.addEventListener('input', () => zoomTo(+zoomIn.value));
    view.tabIndex = 0;
    view.addEventListener('keydown', (e) => {
      const step = { ArrowLeft: [12, 0], ArrowRight: [-12, 0], ArrowUp: [0, 12], ArrowDown: [0, -12] }[e.key];
      if (step) { e.preventDefault(); ox += step[0]; oy += step[1]; clamp(); paint(); }
    });

    const done = async (ok) => {
      if (!ok) { cleanup(); return resolve(null); }
      const s = scale();
      const sx = -ox / s, sy = -oy / s, sw = W / s, sh = H / s;
      // Never upscale past the source pixels, never go below 256px
      const w = Math.max(256, Math.min(out, Math.round(sw)));
      const h = Math.round(w / aspect);
      try {
        const blob = await encode((ctx, cw, ch) => ctx.drawImage(bmp, sx, sy, sw, sh, 0, 0, cw, ch), w, h);
        cleanup(); resolve(blob);
      } catch (err) { cleanup(); resolve(Promise.reject(err)); }
    };
    const cleanup = () => { URL.revokeObjectURL(url); el.remove(); document.removeEventListener('keydown', onEsc, true); };
    const onEsc = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(false); } };
    document.addEventListener('keydown', onEsc, true);
    el.querySelector('[data-x]').onclick = () => done(false);
    el.querySelector('[data-ok]').onclick = () => done(true);
    el.querySelector('[data-ok]').focus();
  });
}
