-- =============================================================
-- minga. – Autor:innen an Momenten + echte Anonymität
-- * Nicht anonym: Name + Profilbild aus dem Profil (serverseitig gesetzt)
-- * Anonym: kein Name, kein Bild – und user_id ist nicht mehr öffentlich lesbar
-- * Abgelehnte Momente werden gelöscht (siehe Edge Function), Altlasten hier
-- =============================================================

alter table public.moments add column if not exists author_avatar text;

-- Beim Einreichen: Autor:in aus dem Profil übernehmen (nicht vom Client)
create or replace function public.before_moment_insert()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  p_name   text;
  p_avatar text;
begin
  new.status  := 'pending';
  new.hearts  := 0;
  new.day     := public.today_munich();
  new.user_id := auth.uid();
  new.author_avatar := null;

  if new.author_name is not null and auth.uid() is not null then
    select nullif(p.name, ''), p.avatar_path into p_name, p_avatar
      from public.profiles p where p.id = auth.uid();
    new.author_name   := coalesce(p_name, nullif(trim(new.author_name), ''));
    new.author_avatar := p_avatar;
  else
    new.author_name := null; -- anonym
  end if;
  return new;
end; $$;

-- user_id nicht mehr öffentlich lesbar (sonst wären anonyme Momente zuordenbar)
revoke select on public.moments from anon, authenticated;
grant select (id, district_id, text, author_name, author_avatar, image_path, hearts, created_at, day, status)
  on public.moments to anon, authenticated;

-- Eigene Momente (fürs Profil) und Tageslimit – ohne user_id preiszugeben
create or replace function public.my_moments()
returns table (id uuid, text text, image_path text, hearts integer, created_at timestamptz, day date)
language sql stable security definer set search_path = '' as $$
  select m.id, m.text, m.image_path, m.hearts, m.created_at, m.day
    from public.moments m
   where m.user_id = auth.uid() and m.status = 'approved'
   order by m.created_at desc
   limit 60;
$$;

create or replace function public.my_moment_today()
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (
    select 1 from public.moments
     where user_id = auth.uid() and day = public.today_munich() and status <> 'rejected'
  );
$$;

revoke execute on function public.my_moments(), public.my_moment_today() from public, anon;
grant execute on function public.my_moments(), public.my_moment_today() to authenticated;

-- Statistik: nur freigegebene Momente zählen
create or replace function public.my_stats()
returns table (moments integer, challenges integer, streak integer, joined timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  d   date := public.today_munich();
  s   integer := 0;
begin
  if uid is null then return; end if;
  if not exists (select 1 from public.moments where user_id = uid and day = d and status = 'approved')
     and not exists (select 1 from public.challenge_completions where user_id = uid and day = d) then
    d := d - 1;
  end if;
  while exists (select 1 from public.moments where user_id = uid and day = d and status = 'approved')
     or exists (select 1 from public.challenge_completions where user_id = uid and day = d) loop
    s := s + 1;
    d := d - 1;
  end loop;
  return query select
    (select count(*)::int from public.moments m where m.user_id = uid and m.status = 'approved'),
    (select count(*)::int from public.challenge_completions c where c.user_id = uid),
    s,
    (select p.created_at from public.profiles p where p.id = uid);
end; $$;

-- Konto löschen: Momente bleiben, werden aber anonymisiert
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Nicht eingeloggt'; end if;
  update public.moments set author_name = null, author_avatar = null where user_id = auth.uid();
  delete from storage.objects where bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text;
  delete from auth.users where id = auth.uid();
end; $$;

-- Altlasten: bereits abgelehnte Momente entfernen
delete from public.moments where status = 'rejected';
