export function renderLanding() {
  return `
  <div class="landing-wrap">
    <div class="landing-hero">
      <div class="hero-bg">
        ${MOCK_POSTERS.map((p, i) => `<div class="hero-poster" style="--i:${i};background-image:url('${p}')"></div>`).join('')}
        <div class="hero-overlay"></div>
      </div>
      <div class="hero-content">
                <h1 class="landing-title">Rewind</h1>
        <p class="hero-sub">Le journal de tout ce que tu regardes, lis et écoutes. Note, commente et partage tes goûts.</p>
        <div class="auth-card">
          <div class="auth-tabs">
            <button class="auth-tab active" data-tab="loginPanel">Connexion</button>
            <button class="auth-tab" data-tab="registerPanel">Inscription</button>
          </div>

          <div id="loginPanel" class="auth-panel">
            <form id="loginForm" class="auth-form" autocomplete="on">
              <input name="email" type="email" placeholder="E-mail" required autocomplete="email">
              <input name="password" type="password" placeholder="Mot de passe" required autocomplete="current-password">
              <button type="submit">Se connecter</button>
              <p id="loginErr" class="form-msg"></p>
            </form>
          </div>

          <div id="registerPanel" class="auth-panel" hidden>
            <form id="registerForm" class="auth-form" autocomplete="on">
              <input name="username" type="text" placeholder="Pseudo" required pattern="[a-z0-9_]{2,24}" title="2 à 24 caractères : lettres, chiffres ou _" oninput="this.value=this.value.toLowerCase().replace(/[^a-z0-9_]/g,'')">
              <input name="email" type="email" placeholder="E-mail" required autocomplete="email">
              <input name="password" type="password" placeholder="Mot de passe (8 caractères minimum)" required minlength="8" autocomplete="new-password">
              <button type="submit">Créer mon compte</button>
              <p id="registerErr" class="form-msg"></p>
            </form>
          </div>
        </div>
      </div>
    </div>

    <section class="landing-features">
      <div class="feature">
        <div class="feat-icon">◎</div>
        <h3>Tout au même endroit</h3>
        <p>Films, séries, anime, livres et musique, dans un seul journal.</p>
      </div>
      <div class="feature">
        <div class="feat-icon">◈</div>
        <h3>Un profil à partager</h3>
        <p>Envoie ton lien : on voit ce que tu as vu et les notes que tu as données.</p>
      </div>
      <div class="feature">
        <div class="feat-icon">◉</div>
        <h3>Ton historique</h3>
        <p>Chaque titre noté reste daté, avec ta note et ton avis.</p>
      </div>
    </section>
  </div>`;
}

const MOCK_POSTERS = [
  'https://image.tmdb.org/t/p/w300/8cdWjvZQUExUUTzyp4t6EDMubfO.jpg',
  'https://image.tmdb.org/t/p/w300/pB8BM7pdSp6B6Ih7QZ4DrQ3PmJK.jpg',
  'https://image.tmdb.org/t/p/w300/1pdfLvkbY9ohJlCjQH2CZjjYVvJ.jpg',
  'https://image.tmdb.org/t/p/w300/eHuGQ10FUzK1mdOY69wF5pGgEf5.jpg',
  'https://image.tmdb.org/t/p/w300/jRXYjXNq0Cs2TcJjLkki24MLp7u.jpg',
  'https://image.tmdb.org/t/p/w300/udDclJoHjfjb8Ekgsd4FDteOkCU.jpg',
  'https://image.tmdb.org/t/p/w300/hek3koDUyRQk7FIhPXsa6mT2Zc3.jpg',
  'https://image.tmdb.org/t/p/w300/velWPhVMQeQKcxggNEU8YmIo52R.jpg',
  'https://image.tmdb.org/t/p/w300/vZloFAK7NmvMGKE7VkF5UHaz0I.jpg',
  'https://image.tmdb.org/t/p/w300/39wmItIWsg5sZMyRUHLkWBcuVCM.jpg',
  'https://image.tmdb.org/t/p/w300/qNBAXBIQlnOThrVvA6mA2B5ggkb.jpg',
  'https://image.tmdb.org/t/p/w300/arw2vcBveWOVZr6pxd9XTd1TdQa.jpg',
];
