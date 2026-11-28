-- KI-Moderation an/aus.
-- Aus  → Posts werden direkt nach dem Insert freigegeben (Punkte/Streak laufen normal).
-- An   → Posts bleiben 'pending', bis die Edge Function moderate-post entscheidet.
--
-- Umschalten (SQL-Editor):
--   update public.app_settings set moderation_enabled = true;

create table public.app_settings (
  id                 boolean primary key default true check (id), -- genau eine Zeile
  moderation_enabled boolean not null default false
);

insert into public.app_settings (id, moderation_enabled) values (true, false);

alter table public.app_settings enable row level security;
create policy "settings lesbar" on public.app_settings for select using (true);
revoke insert, update, delete on public.app_settings from anon, authenticated;
grant select on public.app_settings to anon, authenticated;

create or replace function public.auto_approve_if_unmoderated()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if not coalesce((select moderation_enabled from public.app_settings limit 1), false) then
    -- Update statt direktem Insert-Status, damit der Streak/Punkte-Trigger feuert
    update public.posts
       set status = 'approved', moderation_reason = null
     where id = new.id;
  end if;
  return null;
end;
$$;

create trigger posts_auto_approve
  after insert on public.posts
  for each row execute function public.auto_approve_if_unmoderated();
