-- Tre cirkler: database til Supabase (Postgres).
-- Kør i Supabase: SQL Editor -> New query -> indsæt -> Run.
-- Hver bruger ser kun sine egne data. Kun administratorer kan ændre indhold.

-- ---------- roller ----------
create type public.app_role as enum ('admin', 'editor');

create table public.user_roles (
  user_id uuid references auth.users on delete cascade,
  role public.app_role not null,
  primary key (user_id, role)
);
alter table public.user_roles enable row level security;

create or replace function public.is_admin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role in ('admin', 'editor'));
$$;

-- Security definer-funktioner læser uden om RLS, så politikkerne ikke kalder sig selv i ring.
create or replace function public.is_superadmin() returns boolean
language sql stable security definer set search_path = public as $$
  select exists (select 1 from public.user_roles where user_id = auth.uid() and role = 'admin');
$$;

create policy "se egne roller" on public.user_roles for select using (user_id = auth.uid() or public.is_admin());
create policy "admin styrer roller" on public.user_roles for all
  using (public.is_superadmin()) with check (public.is_superadmin());

-- ---------- profiler ----------
create table public.profiles (
  id uuid primary key references auth.users on delete cascade,
  username text unique not null check (username ~ '^[a-z0-9_.-]{3,30}$'),
  display_name text,
  avatar_url text,
  settings jsonb not null default '{"theme":"auto","voice":"alle","text":"normal","haptics":true}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table public.profiles enable row level security;
create policy "se egen profil" on public.profiles for select using (id = auth.uid() or public.is_admin());
create policy "ret egen profil" on public.profiles for update using (id = auth.uid()) with check (id = auth.uid());
create policy "opret egen profil" on public.profiles for insert with check (id = auth.uid());

-- ---------- brugerdata ----------
create table public.checkins (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  day date not null,
  threat smallint not null check (threat between 0 and 100),
  drive smallint not null check (drive between 0 and 100),
  soothing smallint not null check (soothing between 0 and 100),
  note text,
  updated_at timestamptz not null default now(),
  primary key (user_id, day)
);

create table public.journal (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  kind text not null default 'note',
  title text,
  body text not null,
  created_at timestamptz not null default now()
);

create table public.listens (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  track_id text not null,
  day date not null default current_date,
  seconds integer not null default 0,
  position_seconds integer,
  primary key (user_id, track_id, day)
);

create table public.favorites (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  track_id text not null,
  created_at timestamptz not null default now(),
  primary key (user_id, track_id)
);

create table public.lesson_progress (
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  course_id text not null,
  lesson_id text not null,
  done boolean not null default false,
  reflection text,
  updated_at timestamptz not null default now(),
  primary key (user_id, course_id, lesson_id)
);

create table public.my_cards (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade default auth.uid(),
  title text not null,
  steps text[] not null default '{}',
  intention text,
  created_at timestamptz not null default now()
);

do $$ declare t text; begin
  foreach t in array array['checkins','journal','listens','favorites','lesson_progress','my_cards'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "egne rækker" on public.%I for all using (user_id = auth.uid()) with check (user_id = auth.uid())', t);
  end loop;
end $$;

-- ---------- indhold (alle kan læse det udgivne, admins ændrer) ----------
create table public.tracks (
  id text primary key,
  title text not null,
  speaker text,
  voice text,
  session smallint,
  url text not null,
  description text default '',
  minutes numeric,
  source text,
  sort integer default 0,
  published boolean not null default true,
  updated_at timestamptz not null default now()
);

create table public.courses (
  id text primary key,
  title text not null,
  subtitle text,
  color text,
  sort integer default 0,
  published boolean not null default true
);

create table public.lessons (
  id text not null,
  course_id text not null references public.courses on delete cascade,
  title text not null,
  minutes smallint,
  body text not null default '',
  reflection text,
  practice text,
  audio text[] not null default '{}',
  sort integer default 0,
  published boolean not null default true,
  primary key (course_id, id)
);

create table public.card_folders (
  id text primary key,
  title text not null,
  subtitle text,
  color text,
  sort integer default 0
);

create table public.action_cards (
  id text primary key,
  folder_id text references public.card_folders on delete set null,
  data jsonb not null,           -- samme felter som content/actioncards.json
  sort integer default 0,
  published boolean not null default true
);

do $$ declare t text; begin
  foreach t in array array['tracks','courses','lessons','action_cards'] loop
    execute format('alter table public.%I enable row level security', t);
    execute format('create policy "læs udgivet" on public.%I for select using (published or public.is_admin())', t);
    execute format('create policy "admin ændrer" on public.%I for all using (public.is_admin()) with check (public.is_admin())', t);
  end loop;
end $$;
alter table public.card_folders enable row level security;
create policy "læs mapper" on public.card_folders for select using (true);
create policy "admin mapper" on public.card_folders for all using (public.is_admin()) with check (public.is_admin());

-- ---------- lagring ----------
insert into storage.buckets (id, name, public) values ('avatars', 'avatars', true), ('audio', 'audio', true)
on conflict (id) do nothing;

-- Profilbilleder: hver bruger skriver kun i sin egen mappe: avatars/<user_id>/...
create policy "læs avatarer" on storage.objects for select using (bucket_id = 'avatars');
create policy "egen avatar" on storage.objects for all
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text);

-- Lyd: alle kan lytte, kun admins uploader.
create policy "læs lyd" on storage.objects for select using (bucket_id = 'audio');
create policy "admin lyd" on storage.objects for all
  using (bucket_id = 'audio' and public.is_admin())
  with check (bucket_id = 'audio' and public.is_admin());

-- Første administrator sættes i hånden, efter personen har oprettet sig:
-- insert into public.user_roles (user_id, role) select id, 'admin' from auth.users where email = '<admin-email>';
