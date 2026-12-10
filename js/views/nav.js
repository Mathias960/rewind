import { currentUser } from '../auth.js';
import { esc } from '../utils.js';

export function renderNav() {
  return `
  <nav class="nav">
    <a class="nav-logo" data-href="#/home">REWIND</a>
    <div class="nav-links">
      <a data-href="#/home" class="nav-link">Home</a>
      <a data-href="#/catalog" class="nav-link">Catalogue</a>
      <a data-href="#/search" class="nav-link">Search</a>
      <a data-href="#/diary" class="nav-link">Diary</a>
    </div>
    <div class="nav-right">
      <a data-href="#/me" class="nav-avatar" title="Profile">
        <span class="avatar-dot">${esc((currentUser?.user_metadata?.username || currentUser?.email || 'U')[0].toUpperCase())}</span>
      </a>
    </div>
  </nav>`;
}
