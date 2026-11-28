-- =============================================================
-- minga. – Umbau aufs finale Design (4 Bereiche, ohne Login)
-- Raus: Profile, Posts, Likes, Kommentare, Punkte, Gutscheine, Fakten
-- Rein: moments, news, challenges (+ completions), Lächel-Index
-- =============================================================

-- ---------- Altlasten entfernen ----------
drop trigger if exists on_auth_user_created on auth.users;
drop view if exists public.feed_posts;
drop table if exists public.likes, public.comments, public.redemptions, public.rewards,
  public.daily_highlights, public.posts, public.facts, public.profiles cascade;
drop function if exists public.handle_new_user() cascade;
drop function if exists public.before_post_insert() cascade;
drop function if exists public.after_post_approved() cascade;
drop function if exists public.on_like_change() cascade;
drop function if exists public.redeem_reward(uuid) cascade;
drop function if exists public.pick_photos_of_the_day(date) cascade;
drop function if exists public.auto_approve_if_unmoderated() cascade;
drop type if exists public.post_status;

drop policy if exists "fotos hochladen (eigener ordner)" on storage.objects;
drop policy if exists "eigene fotos löschen" on storage.objects;

-- Events behalten, alte Demo-Einträge leeren
delete from public.events;

-- ---------- Momente ----------
create type public.moment_status as enum ('pending', 'approved', 'rejected');

create table public.moments (
  id                uuid primary key default gen_random_uuid(),
  district_id       smallint references public.districts (id),
  text              text not null check (char_length(text) between 3 and 280),
  author_name       text check (char_length(author_name) <= 40), -- null = anonym
  image_path        text,
  status            public.moment_status not null default 'pending',
  moderation_reason text,
  hearts            integer not null default 0,
  created_at        timestamptz not null default now(),
  day               date not null default public.today_munich()
);

create index moments_feed_idx on public.moments (status, day desc, hearts desc);

create or replace function public.before_moment_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  new.status := 'pending';
  new.hearts := 0;
  new.day := public.today_munich();
  return new;
end; $$;

create trigger moments_before_insert
  before insert on public.moments
  for each row execute function public.before_moment_insert();

-- KI-Filter aus → sofort freigeben
create or replace function public.auto_approve_moment()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  if not coalesce((select moderation_enabled from public.app_settings limit 1), false) then
    update public.moments set status = 'approved' where id = new.id;
  end if;
  return null;
end; $$;

create trigger moments_auto_approve
  after insert on public.moments
  for each row execute function public.auto_approve_moment();

-- Herz geben (ohne Login, daher einfach hochzählen)
create or replace function public.heart_moment(p_id uuid)
returns integer language sql security definer set search_path = '' as $$
  update public.moments set hearts = hearts + 1
   where id = p_id and status = 'approved'
  returning hearts;
$$;

-- Status eines eigenen Moments abfragen (pending/rejected sind sonst nicht lesbar)
create or replace function public.get_moment_status(p_id uuid)
returns table (status public.moment_status, moderation_reason text)
language sql security definer set search_path = '' as $$
  select status, moderation_reason from public.moments where id = p_id;
$$;

-- ---------- Gute Nachrichten ----------
create table public.news (
  id           uuid primary key default gen_random_uuid(),
  category     text not null check (category in ('Wissenschaft', 'Politik', 'Kultur', 'Sport')),
  title        text not null,
  summary      text not null,         -- 2 Sätze, KI-Zusammenfassung
  body         text,
  source       text not null,
  source_url   text,
  image_url    text,
  district_id  smallint references public.districts (id),
  published_at timestamptz not null default now()
);

create index news_published_idx on public.news (published_at desc);

-- ---------- Tageschallenge ----------
create table public.challenges (
  day  date primary key,
  text text not null
);

create table public.challenge_completions (
  day         date not null references public.challenges (day) on delete cascade,
  client_id   uuid not null,                       -- zufällige ID aus dem Browser
  district_id smallint references public.districts (id),
  created_at  timestamptz not null default now(),
  primary key (day, client_id)
);

-- Heutige Challenge (Fallback: letzte vorhandene)
create or replace function public.today_challenge()
returns table (day date, text text, total bigint)
language sql stable security definer set search_path = '' as $$
  select c.day, c.text,
         (select count(*) from public.challenge_completions cc where cc.day = c.day)
    from public.challenges c
   where c.day <= public.today_munich()
   order by c.day desc
   limit 1;
$$;

create or replace function public.challenge_ranking(p_day date)
returns table (district_id smallint, name text, n bigint)
language sql stable security definer set search_path = '' as $$
  select d.id, d.name, count(*)
    from public.challenge_completions cc
    join public.districts d on d.id = cc.district_id
   where cc.day = p_day
   group by d.id, d.name
   order by count(*) desc
   limit 3;
$$;

create or replace function public.set_challenge_done(p_day date, p_client uuid, p_district smallint, p_done boolean)
returns bigint language plpgsql security definer set search_path = '' as $$
begin
  if p_done then
    insert into public.challenge_completions (day, client_id, district_id)
    values (p_day, p_client, p_district)
    on conflict do nothing;
  else
    delete from public.challenge_completions where day = p_day and client_id = p_client;
  end if;
  return (select count(*) from public.challenge_completions where day = p_day);
end; $$;

-- ---------- Lächel-Index pro Viertel ----------
-- Einfache Formel: Basis 50 + Momente + Challenge-Teilnahmen des Tages (max 100)
create or replace function public.smile_index(p_district smallint)
returns table (today integer, yesterday integer)
language sql stable security definer set search_path = '' as $$
  with s as (
    select d,
      least(100, 50
        + 6 * (select count(*) from public.moments m
                where m.district_id = p_district and m.day = d and m.status = 'approved')
        + 2 * (select count(*) from public.challenge_completions cc
                where cc.district_id = p_district and cc.day = d)
        + 1 * coalesce((select sum(hearts) from public.moments m
                where m.district_id = p_district and m.day = d and m.status = 'approved'), 0) / 10
      )::int as score
    from (values (public.today_munich()), (public.today_munich() - 1)) v(d)
  )
  select (select score from s where d = public.today_munich()),
         (select score from s where d = public.today_munich() - 1);
$$;

-- =============================================================
-- RLS & Grants (alles öffentlich lesbar, Schreiben nur über erlaubte Wege)
-- =============================================================
alter table public.moments               enable row level security;
alter table public.news                  enable row level security;
alter table public.challenges            enable row level security;
alter table public.challenge_completions enable row level security;

create policy "freigegebene momente lesbar" on public.moments
  for select using (status = 'approved');
create policy "momente einreichen" on public.moments
  for insert with check (true);
create policy "news lesbar" on public.news for select using (true);
create policy "challenges lesbar" on public.challenges for select using (true);

revoke all on public.moments, public.news, public.challenges, public.challenge_completions from anon, authenticated;
grant select on public.moments, public.news, public.challenges to anon, authenticated;
grant insert (id, district_id, text, author_name, image_path) on public.moments to anon, authenticated;

grant execute on function public.heart_moment(uuid),
  public.get_moment_status(uuid),
  public.today_challenge(),
  public.challenge_ranking(date),
  public.set_challenge_done(date, uuid, smallint, boolean),
  public.smile_index(smallint)
  to anon, authenticated;

-- Storage: Fotos für Momente (Upload ohne Login in den Ordner moments/)
create policy "moment-fotos hochladen" on storage.objects
  for insert to anon, authenticated
  with check (bucket_id = 'posts' and (storage.foldername(name))[1] = 'moments');
