export function esc(s) {
  return String(s ?? '').replace(/&/g,'&amp;').replace(/</g,'&lt;').replace(/>/g,'&gt;').replace(/"/g,'&quot;').replace(/'/g,'&#39;');
}

// Ask every image host for a sharp size, including posters saved in old entries.
export function hq(url, tmdbSize = 'w500') {
  if (!url) return '';
  return String(url)
    .replace(/(image\.tmdb\.org\/t\/p\/)(w\d+|original)\//, `$1${tmdbSize}/`)
    .replace(/(covers\.openlibrary\.org\/b\/id\/\d+)-[SM]\.jpg/, '$1-L.jpg')
    .replace('/medium_portrait/', '/original_untouched/')
    .replace(/(myanimelist\.net\/images\/anime\/\d+\/\d+)\.jpg/, '$1l.jpg');
}
