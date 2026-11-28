-- Termine automatisch von muenchen.de holen (Edge Function import-events, KI wählt aus und bewertet)
alter table public.events
  add column if not exists score    smallint check (score between 1 and 10), -- wie schön/passend laut KI
  add column if not exists category text,
  add column if not exists source   text not null default 'manual',          -- 'manual' | 'muenchen.de'
  add column if not exists ext_key  text;                                    -- Dublettenschutz beim Import

create unique index if not exists events_ext_key_idx on public.events (ext_key);
create index if not exists events_upcoming_idx on public.events (starts_at, district_id);
