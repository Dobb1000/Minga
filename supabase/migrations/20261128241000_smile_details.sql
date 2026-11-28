-- Lächel-Index aufgeschlüsselt (für die Erklär-Ansicht): Rohwerte heute und gestern.
-- Formel wie smile_index(): 50 Grundstimmung + 6 je Moment + 2 je geschaffter Challenge + 1 je 10 Herzen, max. 100.
create or replace function public.smile_index_details(p_district smallint)
returns table (day date, moments integer, challenges integer, hearts integer, score integer)
language sql stable security definer set search_path = '' as $$
  with d as (
    select v.d,
      (select count(*) from public.moments m where m.district_id = p_district and m.day = v.d and m.status = 'approved')::int as moments,
      (select count(*) from public.challenge_completions cc where cc.district_id = p_district and cc.day = v.d)::int as challenges,
      coalesce((select sum(hearts) from public.moments m where m.district_id = p_district and m.day = v.d and m.status = 'approved'), 0)::int as hearts
    from (values (public.today_munich()), (public.today_munich() - 1)) v(d)
  )
  select d, moments, challenges, hearts, least(100, 50 + 6 * moments + 2 * challenges + hearts / 10)::int
  from d order by d desc;
$$;
grant execute on function public.smile_index_details(smallint) to anon, authenticated;
