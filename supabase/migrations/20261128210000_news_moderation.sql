-- News: Die KI prüft jede Nachricht (Edge Function moderate-news), bevor sie in der App erscheint.
-- Öffentlich sichtbar sind nur freigegebene News; Admins sehen alles (Policy "admin news").

alter table public.news
  add column if not exists status            public.moment_status not null default 'pending',
  add column if not exists moderation_reason text,
  add column if not exists positivity        smallint check (positivity between 1 and 10),
  add column if not exists concerns          text[] not null default '{}',
  add column if not exists checked_by        text check (checked_by in ('ai', 'filter', 'admin', 'auto', 'error')),
  add column if not exists checked_at        timestamptz;

create index if not exists news_status_idx on public.news (status, published_at desc);

-- Bestehende News: mit KI-Filter erst nach der Prüfung sichtbar (Admin → Inhalte → „Alle News prüfen“)
update public.news
   set status     = case when coalesce((select moderation_enabled from public.app_settings limit 1), false)
                         then 'pending'::public.moment_status else 'approved'::public.moment_status end,
       checked_by = case when coalesce((select moderation_enabled from public.app_settings limit 1), false)
                         then null else 'auto' end,
       checked_at = null;

-- Neue oder inhaltlich geänderte News müssen (wieder) geprüft werden.
-- Reine Status-Änderungen (KI-Ergebnis, Admin-Entscheidung) lassen den Inhalt in Ruhe und gehen durch.
create or replace function public.before_news_write()
returns trigger language plpgsql security definer set search_path = '' as $$
declare
  ki_an boolean := coalesce((select moderation_enabled from public.app_settings limit 1), false);
begin
  if tg_op = 'INSERT'
     or (new.category, new.title, new.summary, new.body, new.source, new.source_url, new.image_url)
        is distinct from (old.category, old.title, old.summary, old.body, old.source, old.source_url, old.image_url)
  then
    new.status            := case when ki_an then 'pending'::public.moment_status else 'approved'::public.moment_status end;
    new.checked_by        := case when ki_an then null else 'auto' end;
    new.checked_at        := null;
    new.positivity        := null;
    new.concerns          := '{}';
    new.moderation_reason := null;
  end if;
  return new;
end; $$;

drop trigger if exists news_before_write on public.news;
create trigger news_before_write
  before insert or update on public.news
  for each row execute function public.before_news_write();

-- Nur freigegebene News sind öffentlich lesbar
drop policy if exists "news lesbar" on public.news;
create policy "news lesbar" on public.news for select using (status = 'approved');
