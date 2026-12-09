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
