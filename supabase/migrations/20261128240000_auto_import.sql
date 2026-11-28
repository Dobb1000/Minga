-- Automatisch neue News und Termine holen: alle 2 Stunden (pg_cron → Edge Functions import-news / import-events).
-- Einmalig nötig: das Cron-Secret in Supabase Vault (Datei supabase/.env.cron.sql im SQL-Editor ausführen)
-- und als Function-Secret (npx supabase secrets set --env-file supabase/.env.cron).

-- Dublettenschutz für importierte Artikel
alter table public.news add column if not exists ext_key text;
create unique index if not exists news_ext_key_idx on public.news (ext_key);

create extension if not exists pg_cron with schema pg_catalog;
create extension if not exists pg_net with schema extensions;

-- Ruft eine Edge Function mit dem Cron-Secret aus dem Vault auf (asynchron über pg_net)
create or replace function public.call_edge_function(fn text, payload jsonb default '{}'::jsonb)
returns void language plpgsql security definer set search_path = '' as $$
declare
  secret text;
begin
  select decrypted_secret into secret from vault.decrypted_secrets where name = 'minga_cron_secret';
  if secret is null then
    raise warning 'minga_cron_secret fehlt im Vault – supabase/.env.cron.sql ausführen';
    return;
  end if;
  perform net.http_post(
    url := 'https://jhguhbrbwfxurjthaplf.supabase.co/functions/v1/' || fn,
    body := payload,
    headers := jsonb_build_object('Content-Type', 'application/json', 'x-cron-secret', secret),
    timeout_milliseconds := 150000
  );
end; $$;
revoke execute on function public.call_edge_function(text, jsonb) from public, anon, authenticated;

-- Alle 2 Stunden, leicht versetzt, damit nicht alles gleichzeitig läuft
select cron.unschedule(jobname) from cron.job where jobname in ('minga-import-news', 'minga-import-events');
select cron.schedule('minga-import-news', '5 */2 * * *', $$select public.call_edge_function('import-news')$$);
select cron.schedule('minga-import-events', '35 */2 * * *', $$select public.call_edge_function('import-events')$$);
