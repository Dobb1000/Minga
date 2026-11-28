-- Profile für Konten nachtragen, die vor der Profil-Tabelle angelegt wurden
insert into public.profiles (id, name)
select u.id,
       coalesce(nullif(u.raw_user_meta_data ->> 'name', ''),
                nullif(u.raw_user_meta_data ->> 'full_name', ''),
                split_part(coalesce(u.email, ''), '@', 1))
  from auth.users u
 where not exists (select 1 from public.profiles p where p.id = u.id);

-- Sicherheitsnetz: fehlt das eigene Profil, legt die App es hiermit an
create or replace function public.ensure_profile()
returns void language plpgsql security definer set search_path = '' as $$
begin
  if auth.uid() is null then return; end if;
  insert into public.profiles (id, name)
  select u.id,
         coalesce(nullif(u.raw_user_meta_data ->> 'name', ''),
                  nullif(u.raw_user_meta_data ->> 'full_name', ''),
                  split_part(coalesce(u.email, ''), '@', 1))
    from auth.users u
   where u.id = auth.uid()
  on conflict (id) do nothing;
end; $$;

revoke execute on function public.ensure_profile() from public, anon;
grant execute on function public.ensure_profile() to authenticated;
