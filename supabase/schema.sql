create extension if not exists pgcrypto;

create table if not exists public.artist_profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  role text not null default 'artist',
  art_description text,
  slug text,
  art_form text not null default 'Folk Arts',
  categories text[] not null default '{}',
  city text not null default '',
  state text not null default '',
  region text not null default '',
  image_url text not null default '',
  tagline text not null default '',
  bio text not null default '',
  story text[] not null default '{}',
  price text not null default 'Quote available',
  price_note text not null default '',
  available boolean not null default true,
  availability_note text not null default 'Available for bookings',
  available_days integer[] not null default '{}',
  rating numeric(2, 1) not null default 0,
  review_count integer not null default 0,
  experience_years integer not null default 0,
  languages text[] not null default '{}',
  available_for text[] not null default '{}',
  formats text[] not null default '{}',
  portfolio text[] not null default '{}',
  reviews jsonb not null default '[]'::jsonb,
  featured boolean not null default false,
  quote text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.artist_profiles add column if not exists slug text;
alter table public.artist_profiles add column if not exists art_form text not null default 'Folk Arts';
alter table public.artist_profiles add column if not exists categories text[] not null default '{}';
alter table public.artist_profiles add column if not exists city text not null default '';
alter table public.artist_profiles add column if not exists state text not null default '';
alter table public.artist_profiles add column if not exists region text not null default '';
alter table public.artist_profiles add column if not exists image_url text not null default '';
alter table public.artist_profiles add column if not exists tagline text not null default '';
alter table public.artist_profiles add column if not exists bio text not null default '';
alter table public.artist_profiles add column if not exists story text[] not null default '{}';
alter table public.artist_profiles add column if not exists price text not null default 'Quote available';
alter table public.artist_profiles add column if not exists price_note text not null default '';
alter table public.artist_profiles add column if not exists available boolean not null default true;
alter table public.artist_profiles add column if not exists availability_note text not null default 'Available for bookings';
alter table public.artist_profiles add column if not exists available_days integer[] not null default '{}';
alter table public.artist_profiles add column if not exists rating numeric(2, 1) not null default 0;
alter table public.artist_profiles add column if not exists review_count integer not null default 0;
alter table public.artist_profiles add column if not exists experience_years integer not null default 0;
alter table public.artist_profiles add column if not exists languages text[] not null default '{}';
alter table public.artist_profiles add column if not exists available_for text[] not null default '{}';
alter table public.artist_profiles add column if not exists formats text[] not null default '{}';
alter table public.artist_profiles add column if not exists portfolio text[] not null default '{}';
alter table public.artist_profiles add column if not exists reviews jsonb not null default '[]'::jsonb;
alter table public.artist_profiles add column if not exists featured boolean not null default false;
alter table public.artist_profiles add column if not exists quote text;
alter table public.artist_profiles add column if not exists is_published boolean not null default true;
alter table public.artist_profiles add column if not exists updated_at timestamptz not null default now();

create unique index if not exists artist_profiles_slug_idx on public.artist_profiles (slug) where slug is not null;
create index if not exists artist_profiles_published_created_idx on public.artist_profiles (is_published, created_at desc);

alter table public.artist_profiles enable row level security;

drop policy if exists "Public can read published artist profiles" on public.artist_profiles;
create policy "Public can read published artist profiles"
  on public.artist_profiles for select
  using (is_published = true);

drop policy if exists "Admins can insert artist profiles" on public.artist_profiles;
create policy "Admins can insert artist profiles"
  on public.artist_profiles for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update artist profiles" on public.artist_profiles;
create policy "Admins can update artist profiles"
  on public.artist_profiles for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete artist profiles" on public.artist_profiles;
create policy "Admins can delete artist profiles"
  on public.artist_profiles for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

insert into storage.buckets (id, name, public)
values ('artist-images', 'artist-images', true)
on conflict (id) do update set public = excluded.public;

drop policy if exists "Public can view artist images" on storage.objects;
create policy "Public can view artist images"
  on storage.objects for select
  using (bucket_id = 'artist-images');

drop policy if exists "Admins can upload artist images" on storage.objects;
create policy "Admins can upload artist images"
  on storage.objects for insert to authenticated
  with check (
    bucket_id = 'artist-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Admins can update artist images" on storage.objects;
create policy "Admins can update artist images"
  on storage.objects for update to authenticated
  using (
    bucket_id = 'artist-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  )
  with check (
    bucket_id = 'artist-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

drop policy if exists "Admins can delete artist images" on storage.objects;
create policy "Admins can delete artist images"
  on storage.objects for delete to authenticated
  using (
    bucket_id = 'artist-images'
    and (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin'
  );

-- Admins need to see unpublished (draft) artist profiles too.
drop policy if exists "Admins can read all artist profiles" on public.artist_profiles;
create policy "Admins can read all artist profiles"
  on public.artist_profiles for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ---------------------------------------------------------------------------
-- Artist applications (submitted from the public Join page)
-- ---------------------------------------------------------------------------
create table if not exists public.artist_applications (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  role text not null default 'artist',
  art_description text,
  status text not null default 'pending',
  admin_notes text,
  reviewed_at timestamptz,
  created_at timestamptz not null default now()
);

-- The table may already exist from an earlier setup; make sure the columns exist.
alter table public.artist_applications add column if not exists id uuid default gen_random_uuid();
alter table public.artist_applications add column if not exists status text not null default 'pending';
alter table public.artist_applications add column if not exists admin_notes text;
alter table public.artist_applications add column if not exists reviewed_at timestamptz;
alter table public.artist_applications add column if not exists created_at timestamptz not null default now();
update public.artist_applications set id = gen_random_uuid() where id is null;
create unique index if not exists artist_applications_id_idx on public.artist_applications (id);

alter table public.artist_applications enable row level security;

drop policy if exists "Anyone can submit an artist application" on public.artist_applications;
create policy "Anyone can submit an artist application"
  on public.artist_applications for insert to anon, authenticated
  with check (true);

drop policy if exists "Admins can read artist applications" on public.artist_applications;
create policy "Admins can read artist applications"
  on public.artist_applications for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update artist applications" on public.artist_applications;
create policy "Admins can update artist applications"
  on public.artist_applications for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete artist applications" on public.artist_applications;
create policy "Admins can delete artist applications"
  on public.artist_applications for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ---------------------------------------------------------------------------
-- Booker sign-ups
-- ---------------------------------------------------------------------------
create table if not exists public.booker_profiles (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  phone text not null,
  role text not null default 'booker',
  created_at timestamptz not null default now()
);

alter table public.booker_profiles add column if not exists id uuid default gen_random_uuid();
alter table public.booker_profiles add column if not exists created_at timestamptz not null default now();
update public.booker_profiles set id = gen_random_uuid() where id is null;
create unique index if not exists booker_profiles_id_idx on public.booker_profiles (id);

alter table public.booker_profiles enable row level security;

drop policy if exists "Anyone can sign up as a booker" on public.booker_profiles;
create policy "Anyone can sign up as a booker"
  on public.booker_profiles for insert to anon, authenticated
  with check (true);

drop policy if exists "Admins can read bookers" on public.booker_profiles;
create policy "Admins can read bookers"
  on public.booker_profiles for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete bookers" on public.booker_profiles;
create policy "Admins can delete bookers"
  on public.booker_profiles for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ---------------------------------------------------------------------------
-- Events
-- ---------------------------------------------------------------------------
create table if not exists public.events (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  name text not null,
  event_date date not null,
  venue text not null default '',
  city text not null default '',
  lineup text[] not null default '{}',
  category text not null default 'Music',
  image_url text not null default '',
  blurb text not null default '',
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.events enable row level security;

drop policy if exists "Public can read published events" on public.events;
create policy "Public can read published events"
  on public.events for select using (is_published = true);

drop policy if exists "Admins can read all events" on public.events;
create policy "Admins can read all events"
  on public.events for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert events" on public.events;
create policy "Admins can insert events"
  on public.events for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update events" on public.events;
create policy "Admins can update events"
  on public.events for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete events" on public.events;
create policy "Admins can delete events"
  on public.events for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ---------------------------------------------------------------------------
-- Stories
-- ---------------------------------------------------------------------------
create table if not exists public.stories (
  id uuid primary key default gen_random_uuid(),
  slug text not null unique,
  title text not null,
  category text not null default 'Artist Stories',
  excerpt text not null default '',
  author text not null default '',
  published_on date not null default current_date,
  image_url text not null default '',
  lede text not null default '',
  body text[] not null default '{}',
  pull_quote text not null default '',
  related_artist text,
  is_published boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

alter table public.stories enable row level security;

drop policy if exists "Public can read published stories" on public.stories;
create policy "Public can read published stories"
  on public.stories for select using (is_published = true);

drop policy if exists "Admins can read all stories" on public.stories;
create policy "Admins can read all stories"
  on public.stories for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can insert stories" on public.stories;
create policy "Admins can insert stories"
  on public.stories for insert to authenticated
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update stories" on public.stories;
create policy "Admins can update stories"
  on public.stories for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete stories" on public.stories;
create policy "Admins can delete stories"
  on public.stories for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- ---------------------------------------------------------------------------
-- Partner enquiries (submitted from the public Partner With Us page)
-- ---------------------------------------------------------------------------
create table if not exists public.partner_enquiries (
  id uuid primary key default gen_random_uuid(),
  organisation text not null,
  contact_name text not null,
  email text not null,
  phone text not null default '',
  organisation_type text not null default '',
  interests text[] not null default '{}',
  message text not null default '',
  status text not null default 'new',
  created_at timestamptz not null default now()
);

alter table public.partner_enquiries enable row level security;

drop policy if exists "Anyone can submit a partner enquiry" on public.partner_enquiries;
create policy "Anyone can submit a partner enquiry"
  on public.partner_enquiries for insert to anon, authenticated
  with check (true);

drop policy if exists "Admins can read partner enquiries" on public.partner_enquiries;
create policy "Admins can read partner enquiries"
  on public.partner_enquiries for select to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update partner enquiries" on public.partner_enquiries;
create policy "Admins can update partner enquiries"
  on public.partner_enquiries for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete partner enquiries" on public.partner_enquiries;
create policy "Admins can delete partner enquiries"
  on public.partner_enquiries for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- After creating the admin account in Supabase Auth, run this as project owner:
-- update auth.users
-- set raw_app_meta_data = coalesce(raw_app_meta_data, '{}'::jsonb) || '{"role":"admin"}'::jsonb
-- where email = lower('admin@example.com');
-- ---------------------------------------------------------------------------
-- Member features (signed-in artists / bookers)
-- Run after the sections above. Members are ordinary Supabase Auth users;
-- only app_metadata.role = 'admin' grants admin access.
-- ---------------------------------------------------------------------------

-- Stories submitted by artists for the editorial team to review.
create table if not exists public.story_submissions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  author_name text not null,
  author_email text not null default '',
  title text not null,
  story text not null,
  image_url text not null default '',
  status text not null default 'pending',
  admin_notes text,
  created_at timestamptz not null default now()
);

alter table public.story_submissions enable row level security;

drop policy if exists "Members can submit stories" on public.story_submissions;
create policy "Members can submit stories"
  on public.story_submissions for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Members can read own story submissions" on public.story_submissions;
create policy "Members can read own story submissions"
  on public.story_submissions for select to authenticated
  using (user_id = auth.uid() or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update story submissions" on public.story_submissions;
create policy "Admins can update story submissions"
  on public.story_submissions for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete story submissions" on public.story_submissions;
create policy "Admins can delete story submissions"
  on public.story_submissions for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

-- Availability / booking enquiries about a specific artist or event.
create table if not exists public.enquiries (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null default auth.uid() references auth.users (id) on delete cascade,
  kind text not null check (kind in ('artist', 'event')),
  subject_slug text not null,
  subject_name text not null,
  name text not null,
  email text not null,
  phone text not null default '',
  preferred_date date,
  message text not null default '',
  status text not null default 'new',
  created_at timestamptz not null default now()
);

alter table public.enquiries enable row level security;

drop policy if exists "Members can send enquiries" on public.enquiries;
create policy "Members can send enquiries"
  on public.enquiries for insert to authenticated
  with check (user_id = auth.uid());

drop policy if exists "Members can read own enquiries" on public.enquiries;
create policy "Members can read own enquiries"
  on public.enquiries for select to authenticated
  using (user_id = auth.uid() or (auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can update enquiries" on public.enquiries;
create policy "Admins can update enquiries"
  on public.enquiries for update to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin')
  with check ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');

drop policy if exists "Admins can delete enquiries" on public.enquiries;
create policy "Admins can delete enquiries"
  on public.enquiries for delete to authenticated
  using ((auth.jwt() -> 'app_metadata' ->> 'role') = 'admin');
