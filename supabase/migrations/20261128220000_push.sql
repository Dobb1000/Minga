-- Web-Push: Geräte-Abos speichern. Senden nur über die Edge Function send-push (Admins).

create table if not exists public.push_subscriptions (
  id           uuid primary key default gen_random_uuid(),
  user_id      uuid references auth.users (id) on delete cascade, -- null = ohne Login abonniert
  endpoint     text not null unique,
  p256dh       text not null,
  auth         text not null,
  user_agent   text,
  created_at   timestamptz not null default now(),
  last_used_at timestamptz
);
create index if not exists push_subscriptions_user_idx on public.push_subscriptions (user_id);

-- Kein direkter Zugriff aus der App – nur über die Funktionen unten bzw. die Service Role
alter table public.push_subscriptions enable row level security;
revoke all on public.push_subscriptions from anon, authenticated;

-- Abo speichern/aktualisieren (Gerät gehört danach dem eingeloggten Nutzer, sonst anonym)
create or replace function public.save_push_subscription(p_endpoint text, p_p256dh text, p_auth text, p_user_agent text default null)
returns void language plpgsql security definer set search_path = '' as $$
begin
  if p_endpoint is null or p_endpoint !~ '^https://' or length(p_endpoint) > 1000 then
    raise exception 'Ungültiger Push-Endpoint';
  end if;
  if coalesce(length(p_p256dh), 0) not between 20 and 200 or coalesce(length(p_auth), 0) not between 8 and 100 then
    raise exception 'Ungültige Push-Schlüssel';
  end if;
  insert into public.push_subscriptions (user_id, endpoint, p256dh, auth, user_agent)
  values (auth.uid(), p_endpoint, p_p256dh, p_auth, left(p_user_agent, 300))
  on conflict (endpoint) do update
    set user_id = excluded.user_id, p256dh = excluded.p256dh, auth = excluded.auth, user_agent = excluded.user_agent;
end; $$;

create or replace function public.delete_push_subscription(p_endpoint text)
returns void language sql security definer set search_path = '' as $$
  delete from public.push_subscriptions where endpoint = p_endpoint;
$$;

-- Zahlen fürs Admin-Panel
create or replace function public.admin_push_stats()
returns json language plpgsql stable security definer set search_path = '' as $$
begin
  if not public.is_admin() then raise exception 'Nur für Admins'; end if;
  return json_build_object(
    'devices',   (select count(*) from public.push_subscriptions),
    'users',     (select count(distinct user_id) from public.push_subscriptions where user_id is not null),
    'anonymous', (select count(*) from public.push_subscriptions where user_id is null),
    'mine',      (select count(*) from public.push_subscriptions where user_id = auth.uid()),
    'morning',   (select count(*) from public.push_subscriptions s join public.profiles p on p.id = s.user_id where p.notify_morning),
    'challenge', (select count(*) from public.push_subscriptions s join public.profiles p on p.id = s.user_id where p.notify_challenge),
    'moments',   (select count(*) from public.push_subscriptions s join public.profiles p on p.id = s.user_id where p.notify_moments)
  );
end; $$;

revoke execute on function public.save_push_subscription(text, text, text, text), public.delete_push_subscription(text),
  public.admin_push_stats() from public;
grant execute on function public.save_push_subscription(text, text, text, text), public.delete_push_subscription(text)
  to anon, authenticated;
grant execute on function public.admin_push_stats() to authenticated;
