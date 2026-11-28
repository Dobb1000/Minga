-- Herz wieder zurücknehmen (Entliken). Ohne Login, daher einfach runterzählen, nie unter 0.
create or replace function public.unheart_moment(p_id uuid)
returns integer language sql security definer set search_path = '' as $$
  update public.moments set hearts = greatest(hearts - 1, 0)
   where id = p_id and status = 'approved'
  returning hearts;
$$;

revoke all on function public.unheart_moment(uuid) from public;
grant execute on function public.unheart_moment(uuid) to anon, authenticated;
