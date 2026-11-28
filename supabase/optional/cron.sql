-- Optional: Foto des Tages automatisch um 00:05 (UTC) für den Vortag wählen.
-- Vorher im Dashboard unter Database → Extensions „pg_cron“ aktivieren,
-- dann dieses Skript im SQL-Editor ausführen.
select cron.schedule(
  'minga-photo-of-the-day',
  '5 0 * * *',
  $$ select public.pick_photos_of_the_day(); $$
);
