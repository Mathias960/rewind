# Rewind

Track every film, series, anime, game and album you've experienced.

## Setup

### 1. Supabase
1. Create a free project at [supabase.com](https://supabase.com)
2. Go to **SQL Editor** and run the contents of `supabase.sql`
3. Copy your **Project URL** and **anon public key** from Project Settings > API

### 2. TMDB API (films & series)
1. Create a free account at [themoviedb.org](https://www.themoviedb.org/signup)
2. Go to Settings > API and request an API key (free)

### 3. RAWG API (games)
1. Create a free account at [rawg.io/apidocs](https://rawg.io/apidocs)
2. Get your free API key

### 4. Configure
Edit `js/config.js` and fill in your four keys.

### 5. GitHub Pages
1. Push this repo to GitHub
2. Go to repo Settings > Pages > Source: `main` branch, `/ (root)`
3. Your site is live at `https://Mathias960.github.io/dossier`

## Stack
- Vanilla HTML/CSS/JS (no build step)
- [Supabase](https://supabase.com) — auth + database
- [TMDB](https://themoviedb.org) — films & series metadata
- [RAWG](https://rawg.io) — games metadata
- [OpenLibrary](https://openlibrary.org) — books (no key needed)
- Hosted free on GitHub Pages
