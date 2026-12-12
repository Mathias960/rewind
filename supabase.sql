-- Run this in Supabase SQL Editor (project > SQL Editor > New query)

create table if not exists profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null,
  display_name text,
  bio text,
  avatar_url text,
  created_at timestamptz default now()
);

create table if not exists entries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid references profiles(id) on delete cascade not null,
  media_type text not null,
  media_id text not null,
  media_title text not null,
  media_poster text,
  status text,
  rating numeric(3,1) check (rating >= 0.5 and rating <= 5),
  review text,
  created_at timestamptz default now(),
  unique(user_id, media_type, media_id)
);

-- Enable Row Level Security
alter table profiles enable row level security;
alter table entries  enable row level security;

-- profiles: readable by all, writable only by owner
create policy "profiles public read"  on profiles for select using (true);
create policy "profiles owner write"  on profiles for insert with check (auth.uid() = id);
create policy "profiles owner update" on profiles for update using (auth.uid() = id);

-- entries: readable by all, writable only by owner
create policy "entries public read"   on entries for select using (true);
create policy "entries owner insert"  on entries for insert with check (auth.uid() = user_id);
create policy "entries owner update"  on entries for update using (auth.uid() = user_id);
create policy "entries owner delete"  on entries for delete using (auth.uid() = user_id);

-- ── v2 ─ if you already ran the part above, run ONLY from here ──────────────
-- Create the profile server-side on signup. The client can't do it when email
-- confirmation is on (no session yet → RLS rejects the insert).
create or replace function public.handle_new_user() returns trigger
language plpgsql security definer set search_path = public as $$
declare
  base text := lower(coalesce(nullif(trim(new.raw_user_meta_data->>'username'), ''), split_part(new.email, '@', 1)));
begin
  insert into profiles (id, username, display_name) values (new.id, base, base)
  on conflict (username) do nothing;
  if not found then
    insert into profiles (id, username, display_name)
    values (new.id, base || '_' || substr(new.id::text, 1, 4), base);
  end if;
  return new;
end $$;

create or replace trigger on_auth_user_created after insert on auth.users
  for each row execute function public.handle_new_user();

-- Backfill users who signed up before the trigger existed
insert into profiles (id, username, display_name)
select u.id,
       lower(coalesce(nullif(u.raw_user_meta_data->>'username', ''), split_part(u.email, '@', 1))) || '_' || substr(u.id::text, 1, 4),
       coalesce(nullif(u.raw_user_meta_data->>'username', ''), split_part(u.email, '@', 1))
from auth.users u
where not exists (select 1 from profiles p where p.id = u.id)
on conflict do nothing;

-- ── v3 ─ profile customisation + avatar storage ───────────────────────────
alter table public.profiles
  add column if not exists banner_url text check (banner_url is null or banner_url ~ '^https://image\.tmdb\.org/t/p/'),
  add column if not exists accent text check (accent is null or accent ~ '^#[0-9a-fA-F]{6}$'),
  add column if not exists location text check (char_length(location) <= 40),
  add column if not exists website text check (website is null or (website ~ '^https?://' and char_length(website) <= 120)),
  add column if not exists favorites jsonb not null default '[]'::jsonb check (jsonb_typeof(favorites) = 'array' and jsonb_array_length(favorites) <= 4);

alter table public.profiles
  add constraint profiles_bio_len check (char_length(bio) <= 300) not valid,
  add constraint profiles_display_len check (char_length(display_name) <= 40) not valid,
  add constraint profiles_avatar_src check (avatar_url is null or avatar_url ~ '^https://mlyvhtsnwxerobosdyuy\.supabase\.co/storage/v1/object/public/avatars/') not valid;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg','image/png','image/webp','image/gif'])
on conflict (id) do nothing;

create policy "avatars owner insert" on storage.objects for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars owner update" on storage.objects for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);
create policy "avatars owner delete" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- ── v4 ─ Discord-style profile customisation ──────────────────────────────
alter table public.profiles
  add column if not exists pronouns text check (char_length(pronouns) <= 30),
  add column if not exists status_emoji text check (char_length(status_emoji) <= 16),
  add column if not exists status_text text check (char_length(status_text) <= 80),
  add column if not exists banner_color text check (banner_color is null or banner_color ~ '^#[0-9a-fA-F]{6}$'),
  add column if not exists theme_primary text check (theme_primary is null or theme_primary ~ '^#[0-9a-fA-F]{6}$'),
  add column if not exists theme_accent text check (theme_accent is null or theme_accent ~ '^#[0-9a-fA-F]{6}$'),
  add column if not exists name_font text not null default 'default' check (name_font in ('default','serif','mono','hand','arcade','impact')),
  add column if not exists name_effect text not null default 'none' check (name_effect in ('none','gradient','glow','neon','rainbow')),
  add column if not exists avatar_deco text not null default 'none' check (avatar_deco in ('none','ring','halo','orbit','cat')),
  add column if not exists profile_effect text not null default 'none' check (profile_effect in ('none','stars','snow','grain','beam')),
  add column if not exists links jsonb not null default '[]'::jsonb check (jsonb_typeof(links) = 'array' and jsonb_array_length(links) <= 6);

alter table public.profiles drop constraint if exists profiles_banner_url_check;
alter table public.profiles add constraint profiles_banner_src check (
  banner_url is null
  or banner_url ~ '^https://image\.tmdb\.org/t/p/'
  or banner_url ~ '^https://mlyvhtsnwxerobosdyuy\.supabase\.co/storage/v1/object/public/avatars/'
) not valid;

update public.profiles set links = jsonb_build_array(website)
where website is not null and links = '[]'::jsonb;

-- v6: profile look (ambiance, frame, name effect, font) in one jsonb column
alter table public.profiles
  add column if not exists style jsonb not null default '{}'::jsonb
  check (jsonb_typeof(style) = 'object' and pg_column_size(style) < 1000);

-- v7: richer journal entries (heart, spoiler flag, date watched)
alter table public.entries
  add column if not exists liked boolean not null default false,
  add column if not exists spoiler boolean not null default false,
  add column if not exists watched_on date,
  add column if not exists updated_at timestamptz not null default now();
alter table public.entries add constraint entries_review_len check (review is null or char_length(review) <= 4000) not valid;

-- ── v8: profile designer (applied as migrations profile_designs_v1,
--    profile_designs_image_fields, profile_designs_more_image_hosts) ──
-- public.profile_designs(user_id, kind 'draft'|'published', data jsonb, updated_at)
--   PK (user_id, kind); RLS: published rows public, drafts owner-only; owner-only writes.
--   check valid_profile_design(data): version, hex colours, widget types and text sizes,
--     image URLs restricted to known hosts, no javascript:/data: strings, 64 KB max.
--   check valid_design_images(data): banner / background / avatar images on allowed hosts.
--   check published_is_public: the published copy has no identity and no private widget.
-- profiles_username_format: username ~ '^[a-z0-9_]{2,24}$' (not valid: existing rows untouched).
-- Full function bodies: see the Supabase migrations of the same names.

-- v10 (applied): profile views counter. profiles.views, trigger protect_profile_views (only
-- bump_profile_view may change it), bump_profile_view(uuid) security definer, owner visits ignored.

-- v11 (applied): card profile layout. Bucket "media" (public, 15 MB, video/mp4|webm, owner folder
-- policies like avatars). profile_likes (profile_id, user_id, value ±1; own rows only, no self vote).
-- profile_comments (body 1..280; insert as self, delete by author or profile owner; trigger
-- comment_rate_limit: one comment per 15 s per author). Design JSON gains layout + card (no check change).
