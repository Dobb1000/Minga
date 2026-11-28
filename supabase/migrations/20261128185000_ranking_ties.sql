-- Viertel-Ranking: Gleichstand = gleicher Platz (1, 1, 3 …).
-- Liefert alle Viertel mit Platz 1–3, also bei Gleichstand auch mehr als 3 Zeilen.
create or replace function public.challenge_ranking(p_day date)
returns table (district_id smallint, name text, n bigint)
language sql stable security definer set search_path = '' as $$
  select r.id, r.name, r.n
    from (
      select d.id, d.name, count(*) as n,
             rank() over (order by count(*) desc) as place
        from public.challenge_completions cc
        join public.districts d on d.id = cc.district_id
       where cc.day = p_day
       group by d.id, d.name
    ) r
   where r.place <= 3
   order by r.n desc, r.name;
$$;
