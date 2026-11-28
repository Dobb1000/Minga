-- =============================================================
-- minga. – Grundschema
-- Tabellen, RLS, Trigger (Streak/Punkte), Storage, RPCs
-- =============================================================

-- ---------- Helper ----------
create or replace function public.today_munich()
returns date
language sql
stable
as $$ select (now() at time zone 'Europe/Berlin')::date $$;

create type public.post_status as enum ('pending', 'approved', 'rejected');

-- ---------- Stadtbezirke ----------
create table public.districts (
  id   smallint primary key,
  name text not null unique
);

insert into public.districts (id, name) values
  (1,  'Altstadt-Lehel'),
  (2,  'Ludwigsvorstadt-Isarvorstadt'),
  (3,  'Maxvorstadt'),
  (4,  'Schwabing-West'),
  (5,  'Au-Haidhausen'),
  (6,  'Sendling'),
  (7,  'Sendling-Westpark'),
  (8,  'Schwanthalerhöhe'),
  (9,  'Neuhausen-Nymphenburg'),
  (10, 'Moosach'),
  (11, 'Milbertshofen-Am Hart'),
  (12, 'Schwabing-Freimann'),
  (13, 'Bogenhausen'),
  (14, 'Berg am Laim'),
  (15, 'Trudering-Riem'),
  (16, 'Ramersdorf-Perlach'),
  (17, 'Obergiesing-Fasangarten'),
  (18, 'Untergiesing-Harlaching'),
  (19, 'Thalkirchen-Obersendling-Forstenried-Fürstenried-Solln'),
  (20, 'Hadern'),
  (21, 'Pasing-Obermenzing'),
  (22, 'Aubing-Lochhausen-Langwied'),
  (23, 'Allach-Untermenzing'),
  (24, 'Feldmoching-Hasenbergl'),
  (25, 'Laim');

-- ---------- Profile ----------
create table public.profiles (
  id             uuid primary key references auth.users (id) on delete cascade,
  username       text not null unique check (char_length(username) between 3 and 24),
  district_id    smallint references public.districts (id),
  points         integer not null default 0 check (points >= 0),
  streak         integer not null default 0,
  longest_streak integer not null default 0,
  last_post_date date,
  created_at     timestamptz not null default now()
);

-- Profil automatisch bei Sign-up anlegen (username + district aus user_metadata)
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, username, district_id)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'username', ''), 'user_' || substr(new.id::text, 1, 8)),
    nullif(new.raw_user_meta_data ->> 'district_id', '')::smallint
  );
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- ---------- Posts ----------
create table public.posts (
  id                uuid primary key default gen_random_uuid(),
  user_id           uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  district_id       smallint references public.districts (id),
  image_path        text not null,
  caption           text check (char_length(caption) <= 280),
  status            public.post_status not null default 'pending',
  moderation_reason text,
  positivity        smallint check (positivity between 0 and 10),
  post_date         date not null default public.today_munich(),
  created_at        timestamptz not null default now()
);

-- 1 Post pro Tag – abgelehnte Posts blockieren den Tag nicht
create unique index posts_one_per_day
  on public.posts (user_id, post_date)
  where status <> 'rejected';

create index posts_feed_idx on public.posts (status, district_id, created_at desc);

-- Beim Insert: Viertel aus Profil übernehmen, Status immer pending
create or replace function public.before_post_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  new.status := 'pending';
  new.post_date := public.today_munich();
  if new.district_id is null then
    select district_id into new.district_id from public.profiles where id = new.user_id;
  end if;
  return new;
end;
$$;

create trigger posts_before_insert
  before insert on public.posts
  for each row execute function public.before_post_insert();

-- Nach Freigabe: Streak + Punkte
create or replace function public.after_post_approved()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  p          public.profiles;
  new_streak integer;
begin
  if new.status <> 'approved' or old.status = 'approved' then
    return new;
  end if;

  select * into p from public.profiles where id = new.user_id for update;

  if p.last_post_date = new.post_date then
    return new; -- heute schon gezählt
  elsif p.last_post_date = new.post_date - 1 then
    new_streak := p.streak + 1;
  else
    new_streak := 1;
  end if;

  update public.profiles
     set streak         = new_streak,
         longest_streak = greatest(longest_streak, new_streak),
         last_post_date = new.post_date,
         points         = points + 10 + least(new_streak, 7) * 2  -- Streak-Bonus, max +14
   where id = new.user_id;

  return new;
end;
$$;

create trigger posts_after_approved
  after update of status on public.posts
  for each row execute function public.after_post_approved();

-- ---------- Likes ----------
create table public.likes (
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (post_id, user_id)
);

-- +1 Punkt für den/die Autor:in pro erhaltenem Like
create or replace function public.on_like_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  author uuid;
begin
  if tg_op = 'INSERT' then
    select user_id into author from public.posts where id = new.post_id;
    if author <> new.user_id then
      update public.profiles set points = points + 1 where id = author;
    end if;
    return new;
  else
    select user_id into author from public.posts where id = old.post_id;
    if author is not null and author <> old.user_id then
      update public.profiles set points = greatest(points - 1, 0) where id = author;
    end if;
    return old;
  end if;
end;
$$;

create trigger likes_points
  after insert or delete on public.likes
  for each row execute function public.on_like_change();

-- ---------- Kommentare ----------
create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  post_id    uuid not null references public.posts (id) on delete cascade,
  user_id    uuid not null default auth.uid() references public.profiles (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 300),
  created_at timestamptz not null default now()
);

create index comments_post_idx on public.comments (post_id, created_at);

-- ---------- Open-Data-Fakten ----------
create table public.facts (
  id          uuid primary key default gen_random_uuid(),
  district_id smallint references public.districts (id), -- null = ganz München
  text        text not null,
  source      text,
  created_at  timestamptz not null default now()
);

-- ---------- „Im Viertel“: Events & Kultur ----------
create table public.events (
  id          uuid primary key default gen_random_uuid(),
  district_id smallint references public.districts (id),
  title       text not null,
  description text,
  location    text,
  starts_at   timestamptz not null,
  url         text,
  created_at  timestamptz not null default now()
);

create index events_district_idx on public.events (district_id, starts_at);

-- ---------- Rewards ----------
create table public.rewards (
  id          uuid primary key default gen_random_uuid(),
  title       text not null,
  partner     text not null,
  description text,
  cost_points integer not null check (cost_points > 0),
  active      boolean not null default true
);

create table public.redemptions (
  id         uuid primary key default gen_random_uuid(),
  user_id    uuid not null references public.profiles (id) on delete cascade,
  reward_id  uuid not null references public.rewards (id),
  code       text not null,
  created_at timestamptz not null default now()
);

create or replace function public.redeem_reward(p_reward_id uuid)
returns text
language plpgsql
security definer
set search_path = ''
as $$
declare
  r    public.rewards;
  code text;
begin
  if auth.uid() is null then
    raise exception 'Nicht eingeloggt';
  end if;

  select * into r from public.rewards where id = p_reward_id and active;
  if not found then
    raise exception 'Gutschein nicht gefunden';
  end if;

  update public.profiles
     set points = points - r.cost_points
   where id = auth.uid() and points >= r.cost_points;
  if not found then
    raise exception 'Nicht genug Punkte';
  end if;

  code := upper(substr(md5(random()::text || clock_timestamp()::text), 1, 8));
  insert into public.redemptions (user_id, reward_id, code) values (auth.uid(), r.id, code);
  return code;
end;
$$;

-- ---------- Foto des Tages ----------
create table public.daily_highlights (
  day         date not null,
  district_id smallint not null references public.districts (id),
  post_id     uuid not null references public.posts (id) on delete cascade,
  primary key (day, district_id)
);

-- Pro Viertel: freigegebener Post mit den meisten Likes (Tie-Break: positivity)
create or replace function public.pick_photos_of_the_day(p_day date default public.today_munich() - 1)
returns void
language sql
security definer
set search_path = ''
as $$
  insert into public.daily_highlights (day, district_id, post_id)
  select distinct on (p.district_id) p_day, p.district_id, p.id
    from public.posts p
    left join public.likes l on l.post_id = p.id
   where p.post_date = p_day and p.status = 'approved' and p.district_id is not null
   group by p.id
   order by p.district_id, count(l.*) desc, p.positivity desc nulls last, p.created_at
  on conflict (day, district_id) do update set post_id = excluded.post_id;
$$;

revoke execute on function public.pick_photos_of_the_day(date) from public, anon, authenticated;

-- ---------- Feed-View ----------
create view public.feed_posts
with (security_invoker = true)
as
select
  p.id,
  p.user_id,
  pr.username,
  p.district_id,
  d.name as district_name,
  p.image_path,
  p.caption,
  p.status,
  p.moderation_reason,
  p.positivity,
  p.post_date,
  p.created_at,
  (select count(*) from public.likes l where l.post_id = p.id)::int    as like_count,
  (select count(*) from public.comments c where c.post_id = p.id)::int as comment_count,
  exists (select 1 from public.likes l where l.post_id = p.id and l.user_id = auth.uid()) as liked_by_me
from public.posts p
join public.profiles pr on pr.id = p.user_id
left join public.districts d on d.id = p.district_id;

-- =============================================================
-- Row Level Security
-- =============================================================
alter table public.districts        enable row level security;
alter table public.profiles         enable row level security;
alter table public.posts            enable row level security;
alter table public.likes            enable row level security;
alter table public.comments         enable row level security;
alter table public.facts            enable row level security;
alter table public.events           enable row level security;
alter table public.rewards          enable row level security;
alter table public.redemptions      enable row level security;
alter table public.daily_highlights enable row level security;

-- Öffentliche Stammdaten
create policy "districts lesbar" on public.districts for select using (true);
create policy "facts lesbar"     on public.facts     for select using (true);
create policy "events lesbar"    on public.events    for select using (true);
create policy "rewards lesbar"   on public.rewards   for select using (active);
create policy "highlights lesbar" on public.daily_highlights for select using (true);

-- Profile
create policy "profiles lesbar" on public.profiles
  for select to authenticated using (true);
create policy "eigenes profil ändern" on public.profiles
  for update to authenticated
  using (id = (select auth.uid())) with check (id = (select auth.uid()));

-- Posts: freigegebene für alle eingeloggten, eigene immer
create policy "posts lesbar" on public.posts
  for select to authenticated
  using (status = 'approved' or user_id = (select auth.uid()));
create policy "eigene posts erstellen" on public.posts
  for insert to authenticated
  with check (user_id = (select auth.uid()));
create policy "eigene posts löschen" on public.posts
  for delete to authenticated
  using (user_id = (select auth.uid()));
-- Update nur über Service Role (Edge Function)

-- Likes
create policy "likes lesbar" on public.likes
  for select to authenticated using (true);
create policy "selbst liken" on public.likes
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "like entfernen" on public.likes
  for delete to authenticated using (user_id = (select auth.uid()));

-- Kommentare
create policy "comments lesbar" on public.comments
  for select to authenticated using (true);
create policy "kommentieren" on public.comments
  for insert to authenticated with check (user_id = (select auth.uid()));
create policy "eigenen kommentar löschen" on public.comments
  for delete to authenticated using (user_id = (select auth.uid()));

-- Einlösungen
create policy "eigene einlösungen" on public.redemptions
  for select to authenticated using (user_id = (select auth.uid()));

-- =============================================================
-- Grants (Spalten-Rechte schützen points/status vor Manipulation)
-- =============================================================
grant usage on schema public to anon, authenticated;

grant select on public.districts, public.facts, public.events, public.rewards, public.daily_highlights
  to anon, authenticated;
grant select on public.profiles, public.posts, public.likes, public.comments, public.redemptions, public.feed_posts
  to authenticated;

revoke insert, update, delete on public.profiles from anon, authenticated;
grant update (username, district_id) on public.profiles to authenticated;

revoke insert, update, delete on public.posts from anon, authenticated;
grant insert (district_id, image_path, caption) on public.posts to authenticated;
grant delete on public.posts to authenticated;

revoke update on public.likes, public.comments from anon, authenticated;
grant insert, delete on public.likes, public.comments to authenticated;

revoke insert, update, delete on public.redemptions from anon, authenticated;

grant execute on function public.redeem_reward(uuid) to authenticated;

-- =============================================================
-- Storage: Bucket für Fotos (öffentlich lesbar, Upload nur in eigenen Ordner)
-- =============================================================
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('posts', 'posts', true, 5242880, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "fotos hochladen (eigener ordner)" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'posts' and (storage.foldername(name))[1] = (select auth.uid())::text);

create policy "eigene fotos löschen" on storage.objects
  for delete to authenticated
  using (bucket_id = 'posts' and (storage.foldername(name))[1] = (select auth.uid())::text);
