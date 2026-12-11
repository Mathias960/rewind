// Profile editor: three zones (sections, live preview, settings), undo/redo,
// draft save, publish, and a guard against losing unsaved changes.
import { esc } from '../utils.js';
import { defaults, normalise } from './design.js';
import { pageHtml } from './render.js';
import { mountFx } from './fx.js';
import { PANELS, RENDER, bindPanel, PANEL_HINT } from './panels.js';
import { saveDraft, publish, identityOf } from './store.js';

const icon = (d, s = 18) => `<svg viewBox="0 0 24 24" width="${s}" height="${s}" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">${d}</svg>`;
const snap = (S) => JSON.stringify(S);

// opts: { profile, list, designs (from loadDesigns), onPublished }
export function openEditor({ profile, list, designs, onPublished }) {
  const original = identityOf(profile);
  const start = designs.draft ? { design: designs.draft, identity: designs.draftIdentity || original } : { design: designs.published, identity: original };
  let S = structuredClone(start);
  let saved = snap(S);                                                // last draft or publish
  let published = snap({ design: designs.published, identity: original });
  let past = [], future = [], lastKey = '', lastAt = 0;
  let panel = 'identity', selected = null, device = 'desktop', closing = false;

  const dlg = document.createElement('dialog');
  dlg.className = 'pe';
  dlg.setAttribute('aria-label', 'Personnaliser le profil');
  dlg.setAttribute('data-lenis-prevent', '');
  dlg.innerHTML = `
    <header class="pe-top">
      <button type="button" class="pe-icon" data-do="close" aria-label="Fermer l’éditeur">${icon('<path d="M18 6L6 18M6 6l12 12"/>')}</button>
      <div class="pe-title"><b>Personnaliser le profil</b><span class="pe-state" id="peState" role="status"></span></div>
      <div class="pe-tools">
        <button type="button" class="pe-icon" data-do="undo" aria-label="Annuler" title="Annuler (Ctrl+Z)">${icon('<path d="M9 14L4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/>')}</button>
        <button type="button" class="pe-icon" data-do="redo" aria-label="Rétablir" title="Rétablir (Ctrl+Maj+Z)">${icon('<path d="M15 14l5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/>')}</button>
        <button type="button" class="pe-icon" data-do="reset" aria-label="Réinitialiser" title="Réinitialiser">${icon('<path d="M3 12a9 9 0 1 0 3-6.7L3 8"/><path d="M3 3v5h5"/>')}</button>
        <span class="pe-sep" aria-hidden="true"></span>
        <div class="pe-device" role="radiogroup" aria-label="Taille de l’aperçu">
          <button type="button" data-device="desktop" aria-label="Aperçu ordinateur" title="Ordinateur">${icon('<rect x="3" y="4" width="18" height="12" rx="2"/><path d="M8 20h8M12 16v4"/>', 16)}</button>
          <button type="button" data-device="mobile" aria-label="Aperçu mobile" title="Mobile">${icon('<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', 16)}</button>
        </div>
        <button type="button" class="pp-btn pe-preview-btn" data-do="preview">Aperçu</button>
        <button type="button" class="pp-btn" data-do="save">Enregistrer</button>
        <button type="button" class="pp-btn pp-btn-main" data-do="publish">Publier</button>
      </div>
    </header>
    <nav class="pe-nav" aria-label="Catégories">
      ${PANELS.map(([k, l, d]) => `<button type="button" data-panel="${k}">${icon(d)}<span>${l}</span></button>`).join('')}
    </nav>
    <main class="pe-stage" id="peStage"><div class="pe-frame" id="peFrame"></div></main>
    <aside class="pe-panel" id="pePanel" aria-live="polite"></aside>
    <div class="pe-toast" id="peToast" role="status" hidden></div>
    <div class="pe-busy" id="peBusy" hidden><span></span><b></b></div>`;
  document.body.append(dlg);

  const $ = (s) => dlg.querySelector(s);
  const frame = $('#peFrame'), side = $('#pePanel'), stateEl = $('#peState');

  /* ── state ──────────────────────────────────────────────────── */
  const identityView = (st = S) => ({ ...profile, ...st.identity, links: st.identity.links.filter(Boolean) });
  const backdrops = (st = S) => [...new Set(st.design.widgets.flatMap(w => (w.data.items || []).map(i => i.backdrop)).filter(Boolean))].slice(0, 8);
  const ctx = () => ({ profile, list, selected, identityView, backdrops });

  function record(key) {
    const now = Date.now();
    if (key && key === lastKey && now - lastAt < 800) { lastAt = now; return; } // typing/dragging = one step
    past.push(snap(S)); if (past.length > 100) past.shift();
    future = []; lastKey = key; lastAt = now;
  }
  function setPath(obj, path, value) {
    const keys = path.split('.');
    const last = keys.pop();
    const parent = keys.reduce((o, k) => o[k], obj);
    parent[last] = value;
  }
  const clean = () => { S.design = normalise(S.design); };

  const api = {
    get state() { return S; }, get selected() { return selected; }, userId: profile.id, original,
    set(path, value, { panel: re = false } = {}) {
      record(path);
      setPath(S, path, value);
      if (path.startsWith('design.')) clean();
      refresh(re);
    },
    mutate(fn, { select } = {}) {
      record('');
      fn(S.design); clean();
      if (select !== undefined) selected = select;
      refresh(true);
    },
    // continuous change to several fields at once (one undo step per gesture), panel kept as is
    patch(fn, key) { record(key); fn(S.design); clean(); refresh(false); },
    replaceDesign(d) { record(''); S.design = d; refresh(true); },
    select(id) { selected = id; if (panel !== 'widgets') panel = 'widgets'; refresh(true); },
    renderPanel: () => renderPanel(),
    toast, busy, ask, pickEmoji,
  };

  /* ── drawing ───────────────────────────────────────────────── */
  let raf = 0;
  function drawStage() {
    cancelAnimationFrame(raf);
    raf = requestAnimationFrame(() => {
      const y = $('#peStage').scrollTop;
      const keep = frame.querySelector('.pp-canvas');
      frame.innerHTML = pageHtml({ p: identityView(), d: S.design, list, isMe: true, preview: true, selected });
      mountFx(frame.querySelector('.pp'), S.design, { preview: true, keep });
      frame.className = `pe-frame pe-${device}`;
      $('#peStage').scrollTop = y;
    });
  }
  function renderPanel() {
    dlg.querySelectorAll('[data-panel]').forEach(b => b.setAttribute('aria-current', b.dataset.panel === panel ? 'page' : 'false'));
    const y = side.scrollTop;
    const title = PANELS.find(([k]) => k === panel)[1];
    side.innerHTML = `<header class="pe-panel-head"><h2 class="pe-panel-title">${title}</h2><p>${PANEL_HINT[panel]}</p></header>${RENDER[panel](S, ctx())}`;
    bindPanel(panel, side, api);
    side.scrollTop = y;
  }
  function status() {
    const cur = snap(S);
    const dirty = cur !== saved;
    const unpublished = cur !== published;
    stateEl.textContent = dirty ? 'Modifications non enregistrées' : unpublished ? 'Brouillon enregistré, pas encore publié' : 'Publié, à jour';
    stateEl.dataset.s = dirty ? 'dirty' : unpublished ? 'draft' : 'ok';
    $('[data-do="undo"]').disabled = !past.length;
    $('[data-do="redo"]').disabled = !future.length;
    $('[data-do="publish"]').disabled = !unpublished;
    dlg.querySelectorAll('[data-device]').forEach(b => b.setAttribute('aria-pressed', b.dataset.device === device));
  }
  function refresh(rePanel) { if (rePanel) renderPanel(); drawStage(); status(); }

  /* ── generic controls: data-k="design.x" | "identity.x" ─────── */
  function read(el) {
    if (el.type === 'checkbox') return el.checked;
    if (el.type === 'range') return +el.value;
    const cur = el.dataset.k.split('.').reduce((o, k) => o?.[k], S);
    return typeof cur === 'number' ? +el.value : el.value;
  }
  side.addEventListener('input', (e) => {
    const el = e.target.closest('[data-k]');
    if (!el || el.type === 'radio' || el.type === 'checkbox') return;
    api.set(el.dataset.k, read(el));
    if (el.type === 'range') el.previousElementSibling?.querySelector('output')?.replaceChildren(`${el.value}${el.dataset.unit || ''}`);
    if (el.type === 'color') el.nextElementSibling?.querySelector('code')?.replaceChildren(el.value);
    const count = side.querySelector(`[data-count-for="${el.dataset.k}"]`);
    if (count) count.textContent = `${el.value.length}/${el.maxLength}`;
    if (el.dataset.k === 'identity.display_name') side.querySelectorAll('[data-name]').forEach(n => { n.textContent = el.value || S.identity.username; });
  });
  side.addEventListener('change', (e) => {
    const el = e.target.closest('[data-k]');
    if (!el || (el.type !== 'radio' && el.type !== 'checkbox')) return;
    api.set(el.dataset.k, read(el), { panel: true });
  });

  /* ── preview clicks: widgets open their settings, links do nothing ─ */
  frame.addEventListener('click', (e) => {
    const w = e.target.closest('[data-wid]');
    if (e.target.closest('a')) e.preventDefault();
    if (w) { api.select(w.dataset.wid); return; }
    if (e.target.closest('.pp-banner')) { panel = 'banner'; refresh(true); }
    else if (e.target.closest('.pp-av')) { panel = 'avatar'; refresh(true); }
    else if (e.target.closest('.pp-name, .pp-handle, .pp-tagline')) { panel = 'identity'; refresh(true); }
  });

  /* ── toolbar ───────────────────────────────────────────────── */
  dlg.querySelectorAll('[data-panel]').forEach(b => b.onclick = () => {
    panel = b.dataset.panel; if (panel !== 'widgets') selected = null;
    dlg.classList.remove('show-preview'); refresh(true); side.scrollTop = 0;
  });
  dlg.querySelectorAll('[data-device]').forEach(b => b.onclick = () => { device = b.dataset.device; drawStage(); status(); });

  const undo = () => { if (!past.length) return; future.push(snap(S)); S = JSON.parse(past.pop()); lastKey = ''; refresh(true); };
  const redo = () => { if (!future.length) return; past.push(snap(S)); S = JSON.parse(future.pop()); lastKey = ''; refresh(true); };

  async function doSave() {
    busy(true, 'Enregistrement…');
    const err = await saveDraft(profile.id, S.design, S.identity);
    busy(false);
    if (err) return toast(err, 'err'), false;
    saved = snap(S); status(); toast('Brouillon enregistré. Il reste privé tant que tu ne publies pas.');
    return true;
  }
  async function doPublish() {
    busy(true, 'Publication…');
    const err = await publish(profile.id, S.design, S.identity);
    busy(false);
    if (err) return toast(err, 'err'), false;
    saved = published = snap(S); status();
    toast('Profil publié.');
    window.dispatchEvent(new Event('profile-updated'));
    return true;
  }
  async function doReset() {
    const r = await ask({
      title: 'Réinitialiser',
      text: 'Revenir à la version publiée efface tes changements non publiés. L’apparence par défaut remet couleurs, fond, bannière et effets à zéro, sans toucher à tes textes, ton avatar ni tes widgets. Ctrl+Z annule dans les deux cas.',
      actions: [['cancel', 'Annuler'], ['look', 'Apparence par défaut'], ['pub', 'Version publiée', 'danger']],
    });
    if (r === 'pub') { record(''); S = JSON.parse(published); selected = null; refresh(true); }
    if (r === 'look') { const d = defaults(); api.replaceDesign(normalise({ ...d, widgets: S.design.widgets, tagline: S.design.tagline, badges: S.design.badges })); }
  }
  async function close() {
    if (closing) return;
    if (snap(S) !== saved) {
      const r = await ask({
        title: 'Quitter sans enregistrer ?',
        text: 'Tu as des modifications non enregistrées.',
        actions: [['stay', 'Continuer'], ['drop', 'Quitter sans enregistrer', 'danger'], ['save', 'Enregistrer et quitter', 'main']],
      });
      if (r === 'stay' || !r) return;
      if (r === 'save' && !(await doSave())) return;
    }
    closing = true;
    window.removeEventListener('beforeunload', guard);
    document.removeEventListener('keydown', keys, true);
    dlg.close(); dlg.remove();
    if (published !== snap({ design: designs.published, identity: original })) onPublished?.(JSON.parse(published).identity.username);
  }

  const ACTIONS = { close, undo, redo, reset: doReset, save: doSave, publish: doPublish, preview: () => { dlg.classList.toggle('show-preview'); } };
  dlg.querySelectorAll('[data-do]').forEach(b => b.onclick = () => ACTIONS[b.dataset.do]());
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); if (!dlg.querySelector('.pe-ask, .crop')) close(); });

  const typing = (t) => t.matches?.('input[type=text], input[type=url], input[type=search], textarea');
  function keys(e) {
    if (!(e.ctrlKey || e.metaKey)) return;
    const k = e.key.toLowerCase();
    if (k === 's') { e.preventDefault(); doSave(); }
    else if (k === 'z' && !typing(e.target)) { e.preventDefault(); e.shiftKey ? redo() : undo(); }
    else if (k === 'y' && !typing(e.target)) { e.preventDefault(); redo(); }
  }
  const guard = (e) => { if (snap(S) !== saved) { e.preventDefault(); e.returnValue = ''; } };
  document.addEventListener('keydown', keys, true);
  window.addEventListener('beforeunload', guard);

  /* ── small UI helpers ──────────────────────────────────────── */
  let tt;
  function toast(msg, kind = '') {
    const t = $('#peToast');
    t.textContent = msg; t.dataset.kind = kind; t.hidden = false;
    clearTimeout(tt); tt = setTimeout(() => { t.hidden = true; }, kind === 'err' ? 6000 : 3200);
  }
  function busy(on, label = '') {
    const b = $('#peBusy');
    b.hidden = !on; b.querySelector('b').textContent = label;
    dlg.querySelectorAll('[data-do="save"], [data-do="publish"]').forEach(x => { x.disabled = on || (x.dataset.do === 'publish' && snap(S) === published); });
  }
  function ask({ title, text, actions }) {
    return new Promise((res) => {
      const el = document.createElement('div');
      el.className = 'pe-ask';
      el.setAttribute('role', 'alertdialog');
      el.setAttribute('aria-label', title);
      el.innerHTML = `<div class="pe-ask-card"><h3>${esc(title)}</h3><p>${esc(text)}</p>
        <div class="pe-ask-actions">${actions.map(([v, l, kind]) => `<button type="button" class="pp-btn${kind === 'main' ? ' pp-btn-main' : kind === 'danger' ? ' pp-btn-danger' : ''}" data-v="${v}">${esc(l)}</button>`).join('')}</div></div>`;
      const done = (v) => { el.remove(); document.removeEventListener('keydown', esc_, true); res(v); };
      const esc_ = (e) => { if (e.key === 'Escape') { e.preventDefault(); e.stopPropagation(); done(null); } };
      el.addEventListener('click', (e) => { const b = e.target.closest('[data-v]'); if (b) done(b.dataset.v); else if (e.target === el) done(null); });
      document.addEventListener('keydown', esc_, true);
      dlg.append(el);
      el.querySelector('[data-v]').focus();
    });
  }
  // Full emoji library with French search, loaded on first use
  let picker;
  function pickEmoji(anchor) {
    return new Promise(async (res) => {
      const pop = document.createElement('div');
      pop.className = 'pe-emoji-pop emoji-pop';
      pop.textContent = 'Chargement des emojis…';
      const r = anchor.getBoundingClientRect();
      Object.assign(pop.style, { top: `${Math.min(r.bottom + 8, innerHeight - 360)}px`, left: `${Math.max(8, Math.min(r.left, innerWidth - 360))}px` });
      dlg.append(pop);
      const done = (v) => { pop.remove(); document.removeEventListener('pointerdown', out, true); res(v); };
      const out = (e) => { if (!pop.contains(e.target)) done(null); };
      setTimeout(() => document.addEventListener('pointerdown', out, true));
      if (!picker) {
        const V = 'https://cdn.jsdelivr.net/npm/emoji-picker-element@1.30.0';
        const [{ Picker }, { default: fr }] = await Promise.all([import(`${V}/index.js`), import(`${V}/i18n/fr.js`)]);
        picker = new Picker({ locale: 'fr', i18n: fr, dataSource: 'https://cdn.jsdelivr.net/npm/emoji-picker-element-data@1/fr/emojibase/data.json' });
        picker.classList.add('dark');
      }
      picker.addEventListener('emoji-click', (e) => done(e.detail.unicode), { once: true });
      pop.replaceChildren(picker);
    });
  }

  dlg.showModal();
  dlg.querySelector('[data-panel]').focus({ focusVisible: false });
  if (designs.draft && saved !== published) toast('Ton brouillon a été repris là où tu l’avais laissé.');
  refresh(true);
}
