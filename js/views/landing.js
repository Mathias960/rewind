import { esc } from '../utils.js';

// Landing: a still from a film people are watching this week, full screen, credited in the
// corner; the pitch and the sign-in form sit on it. No fake app screen.
export function renderLanding() {
  return `
  <div class="lp">
    <div class="lp-still" aria-hidden="true"></div>
    <header class="lp-top"><span class="lp-mark">Rewind</span></header>

    <section class="lp-copy">
      <h1 class="lp-title">Note ce que tu regardes, lis, écoutes et joues.</h1>
      <p class="lp-sub">Films, séries, anime, livres, albums et jeux, dans un journal daté. Gratuit.</p>

      <div class="lp-auth">
        <div class="auth-tabs" role="tablist">
          <button class="auth-tab active" data-tab="loginPanel" role="tab">Se connecter</button>
          <button class="auth-tab" data-tab="registerPanel" role="tab">Créer un compte</button>
        </div>

        <div id="loginPanel" class="auth-panel">
          <form id="loginForm" class="auth-form" autocomplete="on">
            <label class="float"><input name="email" type="email" placeholder=" " required autocomplete="email"><span>E-mail</span></label>
            <label class="float"><input name="password" type="password" placeholder=" " required autocomplete="current-password"><span>Mot de passe</span></label>
            <button type="submit">Se connecter</button>
            <p id="loginErr" class="form-msg" role="alert"></p>
          </form>
        </div>

        <div id="registerPanel" class="auth-panel" hidden>
          <form id="registerForm" class="auth-form" autocomplete="on">
            <label class="float"><input name="username" type="text" placeholder=" " required pattern="[a-z0-9_]{2,24}" title="2 à 24 caractères : lettres, chiffres ou _" oninput="this.value=this.value.toLowerCase().replace(/[^a-z0-9_]/g,'')"><span>Pseudo</span></label>
            <label class="float"><input name="email" type="email" placeholder=" " required autocomplete="email"><span>E-mail</span></label>
            <label class="float"><input name="password" type="password" placeholder=" " required minlength="8" autocomplete="new-password"><span>Mot de passe (8 caractères minimum)</span></label>
            <button type="submit">Créer mon compte</button>
            <p id="registerErr" class="form-msg" role="alert"></p>
          </form>
        </div>
      </div>
    </section>

    <p class="lp-credit"></p>
  </div>`;
}

// The week's most watched film that has a sharp backdrop becomes the page's image
export async function hydrateLanding(view) {
  const { list } = await import('../api/tmdb.js');
  const it = (await list('trending-film')).find(i => i.backdrop);
  const still = view.querySelector('.lp-still');
  if (!it || !still) return;
  const img = new Image();
  img.src = it.backdrop.replace(/\/w\d+\//, '/original/');
  await img.decode().catch(() => {});
  if (!still.isConnected) return;
  still.style.backgroundImage = `url("${img.src}")`;
  still.classList.add('on');
  view.querySelector('.lp-credit').textContent = `${it.title}${it.year ? ` (${it.year})` : ''}`;
}
