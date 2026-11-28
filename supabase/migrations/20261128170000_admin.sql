-- =============================================================
-- minga. – Admin-Dashboard
-- Ersten Admin setzen (SQL-Editor):
--   update public.profiles set is_admin = true
--    where id = (select id from auth.users where email = 'deine@mail.de');
-- =============================================================

alter table public.profiles add column if not exists is_admin boolean not null default false;
-- is_admin ist NICHT in den update-Grants → User können sich nicht selbst zum Admin machen

create or replace function public.is_admin()
returns boolean language sql stable security definer set search_path = '' as $$
  select coalesce((select is_admin from public.profiles where id = auth.uid()), false);
$$;
grant execute on function public.is_admin() to anon, authenticated;

-- ---------- Übersicht ----------
create or replace function public.admin_overview()
returns json language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  return json_build_object(
    'users',            (select count(*) from auth.users),
    'users_today',      (select count(*) from auth.users where (created_at at time zone 'Europe/Berlin')::date = public.today_munich()),
    'moments',          (select count(*) from public.moments where status = 'approved'),
    'moments_today',    (select count(*) from public.moments where day = public.today_munich() and status = 'approved'),
    'moments_pending',  (select count(*) from public.moments where status = 'pending'),
    'hearts',           (select coalesce(sum(hearts), 0) from public.moments),
    'challenge_today',  (select count(*) from public.challenge_completions where day = public.today_munich()),
    'news',             (select count(*) from public.news),
    'moderation',       (select moderation_enabled from public.app_settings limit 1),
    'districts',        (select coalesce(json_agg(t), '[]'::json) from (
                           select d.name, count(*) as n
                             from public.moments m join public.districts d on d.id = m.district_id
                            where m.status = 'approved'
                            group by d.name order by count(*) desc limit 5) t)
  );
end; $$;

-- ---------- Momente ----------
create or replace function public.admin_moments(p_status text default null)
returns table (
  id uuid, text text, author_name text, author_avatar text, image_path text,
  status public.moment_status, moderation_reason text, hearts integer,
  created_at timestamptz, day date, district_id smallint, user_email text
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  return query
    select m.id, m.text, m.author_name, m.author_avatar, m.image_path, m.status, m.moderation_reason,
           m.hearts, m.created_at, m.day, m.district_id, u.email::text
      from public.moments m
      left join auth.users u on u.id = m.user_id
     where p_status is null or m.status::text = p_status
     order by m.created_at desc
     limit 500;
end; $$;

create or replace function public.admin_set_moment_status(p_id uuid, p_status public.moment_status)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  update public.moments set status = p_status, moderation_reason = null where id = p_id;
end; $$;

-- Gibt den Bildpfad zurück, damit der Client das Foto aus dem Storage entfernen kann
create or replace function public.admin_delete_moment(p_id uuid)
returns text language plpgsql security definer set search_path = '' as $$
declare img text;
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  delete from public.moments where id = p_id returning image_path into img;
  return img;
end; $$;

-- ---------- Nutzer ----------
create or replace function public.admin_users()
returns table (
  id uuid, email text, name text, district_id smallint, avatar_path text, is_admin boolean,
  created_at timestamptz, last_sign_in_at timestamptz, provider text, moments bigint, challenges bigint
)
language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  return query
    select u.id, u.email::text, p.name, p.district_id, p.avatar_path, coalesce(p.is_admin, false),
           u.created_at, u.last_sign_in_at,
           coalesce(u.raw_app_meta_data ->> 'provider', 'email'),
           (select count(*) from public.moments m where m.user_id = u.id and m.status = 'approved'),
           (select count(*) from public.challenge_completions c where c.user_id = u.id)
      from auth.users u
      left join public.profiles p on p.id = u.id
     order by u.created_at desc;
end; $$;

create or replace function public.admin_delete_user(p_id uuid)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  if p_id = auth.uid() then raise exception 'Du kannst dich nicht selbst löschen'; end if;
  update public.moments set author_name = null, author_avatar = null where user_id = p_id;
  delete from auth.users where id = p_id;
end; $$;

create or replace function public.admin_set_admin(p_id uuid, p_admin boolean)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  if p_id = auth.uid() and not p_admin then raise exception 'Du kannst dir nicht selbst die Admin-Rechte nehmen'; end if;
  update public.profiles set is_admin = p_admin where id = p_id;
end; $$;

-- ---------- Alles zurücksetzen (Pitch-Vorbereitung) ----------
create or replace function public.admin_reset_activity()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  delete from public.moments;
  delete from public.challenge_completions;
end; $$;

revoke execute on function
  public.admin_overview(), public.admin_moments(text), public.admin_set_moment_status(uuid, public.moment_status),
  public.admin_delete_moment(uuid), public.admin_users(), public.admin_delete_user(uuid),
  public.admin_set_admin(uuid, boolean), public.admin_reset_activity()
  from public, anon;
grant execute on function
  public.admin_overview(), public.admin_moments(text), public.admin_set_moment_status(uuid, public.moment_status),
  public.admin_delete_moment(uuid), public.admin_users(), public.admin_delete_user(uuid),
  public.admin_set_admin(uuid, boolean), public.admin_reset_activity()
  to authenticated;

-- ---------- Inhalte pflegen (News, Challenges, Termine, KI-Schalter) ----------
grant insert, update, delete on public.news, public.challenges, public.events to authenticated;
grant update (moderation_enabled) on public.app_settings to authenticated;

create policy "admin news" on public.news for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin challenges" on public.challenges for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin events" on public.events for all to authenticated
  using (public.is_admin()) with check (public.is_admin());
create policy "admin settings" on public.app_settings for update to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Fakten-Tabelle (falls vorhanden – wird ggf. per supabase/facts.sql angelegt)
do $$
begin
  if to_regclass('public.facts') is not null then
    execute 'grant insert, update, delete on public.facts to authenticated';
    execute 'drop policy if exists "admin facts" on public.facts';
    execute 'create policy "admin facts" on public.facts for all to authenticated using (public.is_admin()) with check (public.is_admin())';
  end if;
end $$;

-- Storage: Admins dürfen Fotos/Avatare löschen; User ihre eigenen Avatare
create policy "admin storage löschen" on storage.objects for delete to authenticated
  using (bucket_id in ('posts', 'avatars') and public.is_admin());
create policy "avatar löschen (eigener ordner)" on storage.objects for delete to authenticated
  using (bucket_id = 'avatars' and (storage.foldername(name))[1] = (select auth.uid())::text);

-- Konto löschen ohne direkten Storage-Zugriff per SQL (Avatar entfernt der Client vorher)
create or replace function public.delete_my_account()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then raise exception 'Nicht eingeloggt'; end if;
  update public.moments set author_name = null, author_avatar = null where user_id = auth.uid();
  delete from auth.users where id = auth.uid();
end; $$;
