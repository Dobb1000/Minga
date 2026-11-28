-- =============================================================
-- minga. – Konten: Profil, Avatar, Einstellungen, Statistik
-- Login ist optional: ohne Konto funktioniert alles wie bisher.
-- =============================================================

create table public.profiles (
  id               uuid primary key references auth.users (id) on delete cascade,
  name             text not null default '' check (char_length(name) <= 40),
  district_id      smallint references public.districts (id),
  avatar_path      text,
  notify_morning   boolean not null default true,
  notify_challenge boolean not null default true,
  notify_moments   boolean not null default false,
  share_anon       boolean not null default true,
  use_location     boolean not null default false,
  created_at       timestamptz not null default now()
);

-- Profil bei Registrierung anlegen (name + district_id aus user_metadata)
create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path = '' as $$
begin
  insert into public.profiles (id, name, district_id)
  values (
    new.id,
    coalesce(nullif(new.raw_user_meta_data ->> 'name', ''),
             nullif(new.raw_user_meta_data ->> 'full_name', ''),  -- Google/Apple
             split_part(coalesce(new.email, ''), '@', 1)),
    nullif(new.raw_user_meta_data ->> 'district_id', '')::smallint
  )
  on conflict (id) do nothing;
  return new;
end; $$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

alter table public.profiles enable row level security;
create policy "eigenes profil lesen" on public.profiles
  for select to authenticated using (id = (select auth.uid()));
create policy "eigenes profil ändern" on public.profiles
  for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()));

revoke all on public.profiles from anon, authenticated;
grant select on public.profiles to authenticated;
grant update (name, district_id, avatar_path, notify_morning, notify_challenge, notify_moments, share_anon, use_location)
  on public.profiles to authenticated;

-- ---------- Momente & Challenges dem Konto zuordnen ----------
alter table public.moments
  add column user_id uuid default auth.uid() references auth.users (id) on delete set null;
create index moments_user_idx on public.moments (user_id, day);

create policy "eigene momente lesen" on public.moments
  for select to authenticated using (user_id = (select auth.uid()));

alter table public.challenge_completions
  add column user_id uuid references auth.users (id) on delete set null;
create index completions_user_idx on public.challenge_completions (user_id, day);

create or replace function public.set_challenge_done(p_day date, p_client uuid, p_district smallint, p_done boolean)
returns bigint language plpgsql security definer set search_path = '' as $$
begin
  if p_done then
    insert into public.challenge_completions (day, client_id, district_id, user_id)
    values (p_day, p_client, p_district, auth.uid())
    on conflict (day, client_id) do update set user_id = coalesce(excluded.user_id, public.challenge_completions.user_id);
  else
    delete from public.challenge_completions where day = p_day and client_id = p_client;
  end if;
  return (select count(*) from public.challenge_completions where day = p_day);
end; $$;

-- Hat der eingeloggte User die Challenge heute schon? (geräteübergreifend)
create or replace function public.my_challenge_done(p_day date)
returns boolean language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.challenge_completions where day = p_day and user_id = auth.uid());
$$;

-- ---------- Statistik fürs Profil ----------
-- Streak = Tage am Stück mit Moment oder erledigter Challenge (bis heute bzw. gestern)
create or replace function public.my_stats()
returns table (moments integer, challenges integer, streak integer, joined timestamptz)
language plpgsql stable security definer set search_path = '' as $$
declare
  uid uuid := auth.uid();
  d   date := public.today_munich();
  s   integer := 0;
begin
  if uid is null then return; end if;

  -- Wenn heute noch nichts passiert ist, zählt die Streak ab gestern
  if not exists (select 1 from public.moments where user_id = uid and day = d)
     and not exists (select 1 from public.challenge_completions where user_id = uid and day = d) then
    d := d - 1;
  end if;

  while exists (select 1 from public.moments where user_id = uid and day = d)
     or exists (select 1 from public.challenge_completions where user_id = uid and day = d) loop
    s := s + 1;
    d := d - 1;
  end loop;

  return query select
    (select count(*)::int from public.moments m where m.user_id = uid),
    (select count(*)::int from public.challenge_completions c where c.user_id = uid),
    s,
    (select p.created_at from public.profiles p where p.id = uid);
end; $$;

-- ---------- Konto löschen ----------
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Nicht eingeloggt'; end if;
  delete from storage.objects where bucket_id = 'avatars' and (storage.foldername(name))[1] = auth.uid()::text;
  delete from auth.users where id = auth.uid();
end; $$;

revoke execute on function public.my_stats(), public.my_challenge_done(date), public.delete_my_account() from public, anon;
grant execute on function public.my_stats(), public.my_challenge_done(date), public.delete_my_account() to authenticated;

-- ---------- Avatare ----------
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('avatars', 'avatars', true, 2097152, array['image/jpeg', 'image/png', 'image/webp'])
on conflict (id) do nothing;

create policy "avatar hochladen" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatar ersetzen" on storage.objects
  for update to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
create policy "avatar lesen (eigener ordner)" on storage.objects
  for select to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);
