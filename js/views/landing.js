import { esc } from '../utils.js';

export function renderLanding() {
  const cols = [0, 1, 2, 3, 4, 5].map(c => `
    <div class="wall-col" style="--d:${c % 2 ? 1 : -1};--t:${46 + c * 7}s">
      <div class="wall-track">${[...FALLBACK, ...FALLBACK].map((_, i) => {
        const p = FALLBACK[(i + c * 3) % FALLBACK.length];
        return `<img src="${esc(p)}" alt="" loading="${i < 4 ? 'eager' : 'lazy'}">`;
      }).join('')}</div>
    </div>`).join('');

  return `
  <div class="lp">
    <div class="wall" aria-hidden="true"><div class="wall-tilt">${cols}</div></div>
    <div class="lp-shade" aria-hidden="true"></div>

    <div class="lp-inner">
      <section class="lp-copy">
        <h1 class="lp-title">Rewind<span>Tout ce que tu regardes, lis, écoutes et joues.</span></h1>
        <ul class="lp-points">
          <li><b>Note</b> chaque film, série, anime, livre, album ou jeu.</li>
          <li><b>Découvre</b> les tendances du jour, les primés et les pépites.</li>
          <li><b>Montre</b> ton profil, avec ton thème et ta vitrine.</li>
        </ul>
      </section>

      <div class="auth-card" data-tilt-soft>
        <div class="auth-tabs" role="tablist">
          <button class="auth-tab active" data-tab="loginPanel" role="tab">Connexion</button>
          <button class="auth-tab" data-tab="registerPanel" role="tab">Inscription</button>
          <span class="auth-pill" aria-hidden="true"></span>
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
    </div>
  </div>`;
}

// Swap the fallback posters for today's trending ones once they load
export async function hydrateLanding(view) {
  const { list } = await import('../api/tmdb.js');
  const items = (await list('trending')).map(i => i.poster).filter(Boolean);
  if (items.length < 12) return;
  view.querySelectorAll('.wall-col').forEach((col, c) => {
    col.querySelectorAll('img').forEach((img, i) => { img.src = items[(i + c * 5) % items.length]; });
  });
}

const FALLBACK = [
  '8cdWjvZQUExUUTzyp4t6EDMubfO', 'pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK', '1pdfLvkbY9ohJlCjQH2CZjjYVvJ', 'eHuGQ10FUzK1mdOY69wF5pGgEf5',
  'jRXYjXNq0Cs2TcJjLkki24MLp7u', 'udDclJoHjfjb8Ekgsd4FDteOkCU', 'hek3koDUyRQk7FIhPXsa6mT2Zc3', 'velWPhVMQeQKcxggNEU8YmIo52R',
  'vZloFAK7NmvMGKE7VkF5UHaz0I', '39wmItIWsg5sZMyRUHLkWBcuVCM', 'qNBAXBIQlnOThrVvA6mA2B5ggkb', 'arw2vcBveWOVZr6pxd9XTd1TdQa',
].map(p => `https://image.tmdb.org/t/p/w342/${p}.jpg`);
