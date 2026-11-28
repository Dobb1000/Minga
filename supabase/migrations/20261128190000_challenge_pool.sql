-- =============================================================
-- Tageschallenge aus einem Pool
-- Jeden Tag kommt automatisch die nächste aktive Challenge aus dem Pool dran.
-- Admins pflegen den Pool im Dashboard (Inhalte → Challenges) und können
-- einzelne Tage weiterhin gezielt festlegen (Tabelle challenges = Plan/Historie).
-- =============================================================

create table public.challenge_pool (
  id         bigint generated always as identity primary key,
  text       text not null check (char_length(btrim(text)) between 3 and 200),
  active     boolean not null default true,
  created_at timestamptz not null default now()
);

insert into public.challenge_pool (text) values
  ('Hör ganz bewusst einem Geräusch der Stadt zu.'),
  ('Schreibe dir auf: Was war dein Highlight der Woche bisher?'),
  ('Gehe eine Straße, die du heute noch nie gegangen bist.'),
  ('Sage dem Busfahrer: Servus!'),
  ('Lächle jemand Fremden auf der Straße an.'),
  ('Halte jemandem die Tür auf oder lass jemanden an der Kasse vor.'),
  ('Hebe Müll auf, der nicht deiner ist.'),
  ('Schreibe eine positive Bewertung über einen Ort in München, den du sehr magst.'),
  ('Frage eine Person, wie es ihr geht, und höre ihr aufmerksam zu.'),
  ('Schreibe dir auf: Wofür bist du heute dankbar?'),
  ('Mach jemandem ein ehrliches Kompliment.'),
  ('Ruf jemanden an, mit dem du lange nicht gesprochen hast.');

alter table public.challenge_pool enable row level security;
revoke all on public.challenge_pool from anon, authenticated;
grant select, insert, update, delete on public.challenge_pool to authenticated;
create policy "admin challenge_pool" on public.challenge_pool for all to authenticated
  using (public.is_admin()) with check (public.is_admin());

-- Welche Pool-Challenge an einem Tag dran ist: reihum in der Reihenfolge des Anlegens
create or replace function public.pool_challenge_for(p_day date)
returns text language plpgsql stable security definer set search_path = '' as $$
declare
  n int;
  i int;
begin
  select count(*) into n from public.challenge_pool where active;
  if n = 0 then return null; end if;
  i := (((p_day - date '2026-01-01') % n) + n) % n;
  return (select p.text from public.challenge_pool p where p.active order by p.id offset i limit 1);
end; $$;
revoke execute on function public.pool_challenge_for(date) from public, anon, authenticated;

-- Heutige Challenge: festgelegter Tag gewinnt, sonst aus dem Pool ziehen und für heute festschreiben
-- (festschreiben, damit Teilnahmen und Text über den Tag stabil bleiben, auch wenn der Pool geändert wird)
create or replace function public.today_challenge()
returns table (day date, text text, total bigint)
language plpgsql volatile security definer set search_path = '' as $$
#variable_conflict use_column
declare
  d date := public.today_munich();
  t text;
begin
  if not exists (select 1 from public.challenges c where c.day = d) then
    t := public.pool_challenge_for(d);
    if t is not null then
      insert into public.challenges (day, text) values (d, t) on conflict do nothing;
    end if;
  end if;
  return query
    select c.day, c.text,
           (select count(*) from public.challenge_completions cc where cc.day = c.day)
      from public.challenges c
     where c.day <= d
     order by c.day desc
     limit 1;
end; $$;

-- Vorschau für das Dashboard: die nächsten Tage, festgelegt oder automatisch aus dem Pool
create or replace function public.admin_challenge_plan(p_days int default 14)
returns table (day date, text text, planned boolean)
language plpgsql stable security definer set search_path = '' as $$
#variable_conflict use_column
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  return query
    select g.d::date,
           coalesce(c.text, public.pool_challenge_for(g.d::date)),
           c.day is not null
      from generate_series(public.today_munich(), public.today_munich() + (p_days - 1), interval '1 day') g(d)
      left join public.challenges c on c.day = g.d::date
     order by 1;
end; $$;
revoke execute on function public.admin_challenge_plan(int) from public, anon;
grant execute on function public.admin_challenge_plan(int) to authenticated;

-- Alte Demo-Challenges für kommende Tage entfernen, damit ab morgen der Pool greift
delete from public.challenges c
 where c.day > public.today_munich()
   and c.text in ('Setz dich 5 Minuten auf eine Parkbank und schau einfach.',
                  'Kauf deine Breze heute beim Bäcker ums Eck.')
   and not exists (select 1 from public.challenge_completions cc where cc.day = c.day);
