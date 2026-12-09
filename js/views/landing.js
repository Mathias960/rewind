export function renderLanding() {
  return `
  <div class="landing-wrap">
    <div class="landing-hero">
      <div class="hero-bg">
        ${MOCK_POSTERS.map((p, i) => `<div class="hero-poster" style="--i:${i};background-image:url('${p}')"></div>`).join('')}
        <div class="hero-overlay"></div>
      </div>
      <div class="hero-content">
        <span class="hero-eyebrow">Your cultural diary</span>
        <h1 class="hero-title">REWIND</h1>
        <p class="hero-sub">Log every film, series, anime, game and album you experience. Share your taste with the world.</p>
        <div class="auth-card">
          <div class="auth-tabs">
            <button class="auth-tab active" data-tab="loginPanel">Sign in</button>
            <button class="auth-tab" data-tab="registerPanel">Create account</button>
          </div>

          <div id="loginPanel" class="auth-panel">
            <form id="loginForm" class="auth-form" autocomplete="on">
              <input name="email" type="email" placeholder="Email" required autocomplete="email">
              <input name="password" type="password" placeholder="Password" required autocomplete="current-password">
              <button type="submit">Sign in</button>
              <p id="loginErr" class="form-msg"></p>
            </form>
          </div>

          <div id="registerPanel" class="auth-panel" hidden>
            <form id="registerForm" class="auth-form" autocomplete="on">
              <input name="username" type="text" placeholder="Username" required pattern="[a-z0-9_]{2,24}" title="2–24 chars: letters, numbers or _" oninput="this.value=this.value.toLowerCase().replace(/[^a-z0-9_]/g,'')">
              <input name="email" type="email" placeholder="Email" required autocomplete="email">
              <input name="password" type="password" placeholder="Password (8+ chars)" required minlength="8" autocomplete="new-password">
              <button type="submit">Create account</button>
              <p id="registerErr" class="form-msg"></p>
            </form>
          </div>
        </div>
      </div>
    </div>

    <section class="landing-features">
      <div class="feature">
        <div class="feat-icon">◎</div>
        <h3>Log everything</h3>
        <p>Films, series, anime, games, books, music. One place for all your culture.</p>
      </div>
      <div class="feature">
        <div class="feat-icon">◈</div>
        <h3>Your public profile</h3>
        <p>Share a link. Everyone can see what you've watched, your ratings, your lists.</p>
      </div>
      <div class="feature">
        <div class="feat-icon">◉</div>
        <h3>Keep a diary</h3>
        <p>Every watch logged with date, rating and review. Your cultural timeline.</p>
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
